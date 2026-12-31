// Conexión fisio ↔ paciente. La misma interfaz en dos modos:
//   "nube": Supabase (config.js). Quién ve qué lo deciden las reglas RLS y funciones de supabase/esquema.sql.
//           El fisio entra con correo y contraseña. El paciente no tiene cuenta: al canjear el código su móvil
//           recibe una llave (token) y todo lo hace por funciones del servidor que solo aceptan esa llave.
//   "demo": todo en este navegador, para enseñar el flujo sin servidor (fisio y paciente en el mismo dispositivo).
// Al servidor solo van números (repeticiones, grados, correcciones). El vídeo de la cámara nunca sale del móvil.
import CONFIG from "./config.js";

export const MODO = CONFIG.supabaseUrl && CONFIG.supabaseKey ? "nube" : "demo";
const SUPABASE = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

export const fechaLocal = (dt = new Date()) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
const hace = (dias) => { const t = new Date(); t.setDate(t.getDate() - dias); return fechaLocal(t); };
const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
// Versión del texto de consentimiento (privacidad.html). Se guarda con la llave del móvil: qué aceptó y cuándo.
export const CONSENTIMIENTO = "2026-12-31";
export const limpiarCodigo = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);

const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ---------- Supabase: un cliente por papel, para que fisio y paciente no se pisen la sesión en el mismo navegador ----------
const clientes = {};
async function cliente(rol) {
  if (!clientes[rol]) {
    const { createClient } = await import(SUPABASE);
    clientes[rol] = createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey,
      rol === "fisio" ? { auth: { storageKey: "arco-fisio", persistSession: true } } : { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return clientes[rol];
}
const rpcPaciente = async (fn, args) => ok(await (await cliente("paciente")).rpc(fn, args));
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

// ---------- Demo: una "base de datos" en localStorage ----------
const DK = "arco-demo-clinica";
const demo = () => { const d = leer(DK) || {}; d.pacientes ||= []; d.registros ||= []; return d; };

// ======================================================= Paciente
// Vínculo local: { pacienteId, token (llave del móvil, modo nube), codigo, estado (último plan visto), cola (pendientes de enviar) }
const LK = "arco-clinica";
let enviando = false;

export const paciente = {
  vinculo: () => leer(LK),

  async canjear(codigo) {
    codigo = limpiarCodigo(codigo);
    if (codigo.length < 6) throw new Error("El código tiene 6 caracteres.");
    let id, token;
    if (MODO === "demo") {
      const d = demo(), p = d.pacientes.find(x => x.codigo === codigo);
      if (!p) throw new Error("Ese código no existe. Revísalo con tu fisio.");
      p.vinculado = true; escribir(DK, d); id = p.id;
    } else {
      const r = await rpcPaciente("canjear_codigo", { c: codigo, consiente: CONSENTIMIENTO });
      if (r?.error) throw new Error("Demasiados intentos fallidos. Espera 15 minutos y vuelve a probar.");
      if (!r) throw new Error("Ese código no existe. Revísalo con tu fisio.");
      id = r.paciente_id; token = r.token;
    }
    escribir(LK, { pacienteId: id, token, codigo, cola: [] });
    return this.estado();
  },

  // Plan actual del fisio. Sin conexión devuelve el último que se vio. null = no vinculado.
  async estado() {
    const L = leer(LK);
    if (!L?.pacienteId) return null;
    try {
      let e;
      if (MODO === "demo") {
        const d = demo(), p = d.pacientes.find(x => x.id === L.pacienteId);
        if (!p) { localStorage.removeItem(LK); return null; }
        e = { nombre: p.nombre, fisio: d.fisio?.nombre || "Tu fisio", clinica: d.fisio?.clinica || "", codigo: p.codigo, plan: p.plan, nivel: p.nivel, mensaje: p.mensaje || "", ficha: p.ficha || {} };
      } else {
        e = await rpcPaciente("mi_plan", { t: L.token });
        if (!e) { localStorage.removeItem(LK); return null; }   // el fisio generó un código nuevo o borró la ficha
      }
      const L2 = leer(LK) || L; L2.estado = e; escribir(LK, L2);
      this.enviarCola();
      return e;
    } catch { return L.estado || null; }
  },

  // Datos personales (edad, altura, peso…): los comparte con su fisio, que también puede editarlos.
  async misDatos(f) {
    const L = leer(LK);
    if (!L?.pacienteId) return null;
    if (MODO === "demo") { const d = demo(), p = d.pacientes.find(x => x.id === L.pacienteId); if (p) { p.ficha = f; escribir(DK, d); } }
    else await rpcPaciente("mis_datos", { t: L.token, f });
    const L2 = leer(LK); if (L2?.estado) { L2.estado.ficha = f; escribir(LK, L2); }
    return f;
  },

  // r: { fecha, ejercicio, tipo: "hecho" | "coach", datos }. Se encola y se envía en cuanto hay conexión.
  registrar(r) {
    const L = leer(LK);
    if (!L?.pacienteId) return;
    L.cola = [...(L.cola || []), { ...r, creado: new Date().toISOString() }];
    escribir(LK, L);
    return this.enviarCola();
  },

  async enviarCola() {
    const L = leer(LK);
    if (!L?.cola?.length || enviando) return;
    enviando = true;
    try {
      const filas = L.cola.slice(0, 50).map(r => ({ fecha: r.fecha, ejercicio: r.ejercicio, tipo: r.tipo, datos: r.datos ?? null, creado: r.creado }));
      if (MODO === "demo") { const d = demo(); d.registros.push(...filas.map(f => ({ id: crypto.randomUUID(), paciente_id: L.pacienteId, ...f }))); escribir(DK, d); }
      else await rpcPaciente("registrar", { t: L.token, filas });
      const L2 = leer(LK); if (L2) { L2.cola = L2.cola.slice(filas.length); escribir(LK, L2); }
      if (L.cola.length > 50) setTimeout(() => this.enviarCola(), 0);
    } catch (e) {
      if (/llave no válida/.test(e.message)) localStorage.removeItem(LK);   // ya no está vinculado
      /* sin conexión: se reintenta en el próximo registro o al abrir la app */
    }
    finally { enviando = false; }
  },

  async desvincular() {
    try {
      if (MODO === "nube") { const L = leer(LK); if (L?.token) await rpcPaciente("desvincular", { t: L.token }); }
      else { const L = leer(LK), d = demo(), p = d.pacientes.find(x => x.id === L?.pacienteId); if (p) { p.vinculado = false; escribir(DK, d); } }
    } catch {}
    localStorage.removeItem(LK);
  },
};

// ======================================================= Fisio
async function perfil(c, user) {
  let f = ok(await c.from("fisios").select("*").eq("id", user.id).maybeSingle());
  const m = user.user_metadata || {};
  // Primera vez: la invitación que escribió al crear la cuenta activa el perfil.
  if (!f && m.invitacion) { const r = await c.rpc("alta_fisio", { inv: m.invitacion, nombre: m.nombre || user.email, clinica: m.clinica || null }); f = r.data; }
  return f ? { ...f, email: user.email } : { pendiente: true, email: user.email, nombre: m.nombre || "", clinica: m.clinica || "" };
}

export const fisio = {
  async sesion() {
    if (MODO === "demo") return demo().fisio || null;
    const c = await cliente("fisio");
    const { data } = await c.auth.getUser();
    if (!data?.user || data.user.is_anonymous) return null;
    return perfil(c, data.user);
  },

  // Devuelve { confirmar: true } si Supabase pide confirmar el correo antes de entrar.
  async registrar({ nombre, clinica, email, pass, invitacion }) {
    if (MODO === "demo") { const d = demo(); d.fisio = { id: "demo", nombre, clinica, email }; escribir(DK, d); return d.fisio; }
    const c = await cliente("fisio");
    const data = ok(await c.auth.signUp({ email, password: pass,
      options: { data: { nombre, clinica, invitacion }, emailRedirectTo: new URL("fisio.html", location.href).href } }));
    if (!data.session) return { confirmar: true };
    return perfil(c, data.user);
  },

  async entrar(email, pass) {
    const c = await cliente("fisio");
    const data = ok(await c.auth.signInWithPassword({ email, password: pass }));
    return perfil(c, data.user);
  },

  // Cuenta creada pero sin perfil (la invitación faltaba, estaba mal o había caducado).
  async activar({ nombre, clinica, invitacion }) {
    const { error } = await (await cliente("fisio")).rpc("alta_fisio", { inv: invitacion, nombre, clinica: clinica || null });
    if (error) throw new Error(/invitaci/.test(error.message) ? "Esa invitación no vale: está mal escrita, ya se ha usado o ha caducado." : error.message);
  },

  async salir() {
    if (MODO === "demo") { const d = demo(); delete d.fisio; escribir(DK, d); return; }
    await (await cliente("fisio")).auth.signOut();
  },

  // Pacientes con sus registros de los últimos `dias` días.
  async pacientes(dias = 60) {
    const desde = hace(dias);
    let ps, rs;
    if (MODO === "demo") { const d = demo(); ps = d.pacientes; rs = d.registros.filter(r => r.fecha >= desde); }
    else {
      const c = await cliente("fisio");
      ps = ok(await c.from("pacientes").select("*").order("creado", { ascending: false }));
      rs = ok(await c.from("registros").select("*").gte("fecha", desde).order("creado"));
    }
    return ps.map(p => ({ ...p, registros: rs.filter(r => r.paciente_id === p.id) }));
  },

  async crearPaciente({ nombre, plan = [], nivel = "normal", mensaje = "", ficha = {} }) {
    const fila = { nombre, plan, nivel, mensaje, ficha, codigo: nuevoCodigo() };
    if (MODO === "demo") {
      const d = demo(); const p = { id: crypto.randomUUID(), ...fila, vinculado: false, creado: new Date().toISOString() };
      d.pacientes.unshift(p); escribir(DK, d); return p;
    }
    const c = await cliente("fisio");
    const { data: u } = await c.auth.getUser();
    for (let i = 0; i < 3; i++) {
      const { data, error } = await c.from("pacientes").insert({ ...fila, fisio_id: u.user.id }).select().single();
      if (!error) return data;
      if (!/duplicate|unique/i.test(error.message)) throw new Error(error.message);
      fila.codigo = nuevoCodigo();
    }
    throw new Error("No se pudo generar un código único.");
  },

  async guardar(id, cambios) {
    const c0 = { ...cambios, actualizado: new Date().toISOString() };
    if (MODO === "demo") { const d = demo(), p = d.pacientes.find(x => x.id === id); Object.assign(p, c0); escribir(DK, d); return p; }
    return ok(await (await cliente("fisio")).from("pacientes").update(c0).eq("id", id).select().single());
  },

  // Código nuevo: el anterior deja de valer y el paciente tendrá que introducir el nuevo.
  async renovarCodigo(id) {
    if (MODO === "demo") { const d = demo(), p = d.pacientes.find(x => x.id === id); p.codigo = nuevoCodigo(); p.vinculado = false; escribir(DK, d); return p; }
    return ok(await (await cliente("fisio")).rpc("renovar_codigo", { pid: id, nuevo: nuevoCodigo() }));
  },

  async borrar(id) {
    if (MODO === "demo") { const d = demo(); d.pacientes = d.pacientes.filter(x => x.id !== id); d.registros = d.registros.filter(r => r.paciente_id !== id); escribir(DK, d); return; }
    ok(await (await cliente("fisio")).from("pacientes").delete().eq("id", id));
  },

  // Solo demo: pacientes inventados con tres semanas de actividad, para enseñar el panel.
  ejemplo() {
    if (MODO !== "demo") return;
    const d = demo();
    d.fisio ||= { id: "demo", nombre: "Fisio de ejemplo", clinica: "Clínica de ejemplo" };
    const casos = [
      { nombre: "Ejemplo · Prótesis de rodilla", nivel: "suave", plan: ["sentadilla", "puente", "talones"], constancia: 0.9, tecnica: 0.7, dolor: [6, 2] },
      { nombre: "Ejemplo · Hombro doloroso", nivel: "normal", plan: ["abd-hombro"], constancia: 0.55, tecnica: 0.6, dolor: [4, 8], reciente: true, nota: "Hoy al subir el brazo me ha dado un pinchazo" },
      { nombre: "Ejemplo · Esguince de tobillo", nivel: "normal", plan: ["talones", "sentadilla"], constancia: 0.25, tecnica: 0.8, dolor: [3, 1] },
    ];
    const COACH = { sentadilla: ["Baja un poco más", "Pecho más erguido"], "abd-hombro": ["Sube más el brazo", "No inclines el tronco"], talones: ["Sube más, de puntillas", "Rodillas estiradas"], puente: ["Sube más la cadera, hasta alinearla"] };
    const CLAVE = { sentadilla: "sentadilla", "abd-hombro": "abdHombro", talones: "talones", puente: "puente" };
    const RANGO = { sentadilla: [62, 90], "abd-hombro": [95, 140], talones: [14, 28], puente: [150, 176] };   // grados al empezar → al cabo de 3 semanas
    for (const k of casos) {
      const p = { id: crypto.randomUUID(), nombre: k.nombre, codigo: nuevoCodigo(), vinculado: true, nivel: k.nivel, mensaje: "",
        plan: k.plan.map(id => ({ id })), creado: new Date(Date.now() - 30 * 864e5).toISOString() };
      d.pacientes.push(p);
      for (let i = 20; i >= 0; i--) {
        if (!(k.reciente && i <= 1) && Math.random() > k.constancia) continue;   // reciente: activo ayer y hoy, para que se vea la alerta de dolor
        const fecha = hace(i), prog = (20 - i) / 20;
        for (const id of k.plan) {
          const coach = COACH[id] && Math.random() < 0.6;
          let datos = null;
          if (coach) {
            const total = 10 + Math.floor(Math.random() * 4), buenas = Math.round(total * Math.min(1, k.tecnica + 0.2 * prog - 0.1 + 0.15 * Math.random()));
            const correcciones = {}; COACH[id].forEach((m, j) => { const n = Math.max(0, Math.round((total - buenas) * (j ? 0.35 : 0.65))); if (n) correcciones[m] = n; });
            datos = { ejercicio: CLAVE[id], total, buenas, correcciones, nivel: k.nivel, pico: +(RANGO[id][0] + (RANGO[id][1] - RANGO[id][0]) * prog + 4 * (Math.random() - 0.5)).toFixed(1) };
          }
          d.registros.push({ id: crypto.randomUUID(), paciente_id: p.id, fecha, ejercicio: id, tipo: coach ? "coach" : "hecho", datos, creado: new Date(fecha + "T18:00").toISOString() });
        }
        const dol = Math.max(0, Math.min(10, Math.round(k.dolor[0] + (k.dolor[1] - k.dolor[0]) * prog + (Math.random() - 0.5) * 2)));
        const nota = i === 1 && k.nota ? k.nota : "";
        d.registros.push({ id: crypto.randomUUID(), paciente_id: p.id, fecha, ejercicio: "dia", tipo: "dolor", datos: { dolor: dol, nota }, creado: new Date(fecha + "T18:05").toISOString() });
      }
    }
    escribir(DK, d);
  },
};
