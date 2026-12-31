// Núcleo del coach: separa repeticiones, construye la referencia del fisio y juzga cada repetición.
// Sin DOM ni cámara: entra una serie de ángulos por fotograma y salen repeticiones y avisos.
// La misma lógica corre en el navegador y en la evaluación con el dataset (validacion/evaluar-coach.mjs).

export const VERSION = "coach-0.5";
// 0.5: la zancada mide la pierna de delante y vigila que la rodilla no se adelante; objetivo estándar calibrado con las
//      repeticiones bien hechas de REHAB24-6 (validacion/calibrar-estandar.py). Con referencia del fisio, lo demás juzga igual que 0.4.

// Nivel de exigencia. Lo elige el paciente o, si está en un plan de clínica, su fisio.
//   tol   multiplica todos los márgenes      rango  escala el objetivo estándar (no la referencia del fisio)
//   forma / ritmo  si se juzgan la forma de la curva y la velocidad
export const NIVELES = {
  suave:    { nombre: "Suave",    tol: 1.6,  rango: 0.75, forma: false, ritmo: false, animo: true, txt: "Lesión reciente o edad avanzada: anima en vez de corregir, cuenta todas las repeticiones y pide menos recorrido." },
  normal:   { nombre: "Normal",   tol: 1,    rango: 1,    forma: true,  ritmo: true,  txt: "El nivel validado con el dataset." },
  estricto: { nombre: "Estricto", tol: 0.75, rango: 1,    forma: true,  ritmo: true,  txt: "Deportistas o fase final: márgenes más estrechos." },
};
const nivelDe = (n) => NIVELES[n] || NIVELES.normal;

// Cada ejercicio: vista, ángulo principal (el que marca la repetición) y ángulos secundarios
// (compensaciones). tol = margen mínimo en grados sobre lo que hizo el paciente en la referencia.
// necesita = partes del cuerpo que tienen que verse (motor.js ZONAS); el resto puede quedar fuera de la imagen.
// sinCaderas = se puede hacer sentado y cerca: si no se ve la cadera, mide contra la línea de los hombros.
export const EJERCICIOS = {
  sentadilla: {
    nombre: "Sentadilla", vista: "sag", principal: "rodilla", ampMin: 30, ficha: "Flexión rodilla", error: "±7°",
    poco: "Baja un poco más", mucho: "No bajes tanto",
    animo: { poco: "Muy bien. Si puedes, baja un poquito más", mucho: "Bien. No hace falta bajar tanto" },
    secundarios: [{ k: "tronco", tol: 10, msg: "Pecho más erguido", animo: "Genial. Intenta llevar el pecho un poco más arriba" }],
    colocacion: "de perfil",
    necesita: ["hombros", "caderas", "rodillas", "tobillos"],
    encuadre: "Apoya el móvil a la altura de la cadera, a 2–3 metros. Tienen que verse de los hombros a los tobillos; la cabeza puede quedar fuera. Si lo necesitas, apóyate en el respaldo de una silla.",
    estandar: { pico: 98, min: 76, max: 115, objMax: 125, reposo: 5, dur: 3, sec: { tronco: 42 } },
  },
  zancada: {
    nombre: "Zancada", vista: "sag", principal: "rodillaDel", segmenta: "dosRodillas", ampMin: 40, ficha: "Flexión rodilla", error: "±8°",
    poco: "Baja un poco más", mucho: "No bajes tanto",
    animo: { poco: "Muy bien. Si puedes, baja un poco más", mucho: "Bien. No hace falta bajar tanto" },
    secundarios: [
      { k: "tibiaDel", tol: 8, msg: "No adelantes tanto la rodilla de delante", animo: "Bien. Intenta dejar la rodilla encima del tobillo" },
      { k: "troncoM", tol: 10, msg: "Tronco recto, no te inclines", animo: "Bien. Intenta mantener el tronco recto" },
    ],
    colocacion: "de perfil",
    necesita: ["hombros", "caderas", "rodillas", "tobillos"],
    encuadre: "Apoya el móvil a la altura de la cadera, a 2–3 metros. Tienen que verse de los hombros a los pies, y las dos piernas al dar el paso; la cabeza puede quedar fuera.",
    estandar: { pico: 76, min: 50, max: 98, objMax: 120, reposo: 5, dur: 3, sec: { tibiaDel: 16, troncoM: 10 } },
  },
  abdHombro: {
    nombre: "Abducción de hombro", vista: "front", principal: "hombroAbd", ampMin: 40, ficha: "Abducción hombro", error: "±9°",
    poco: "Sube más el brazo", mucho: "No subas tanto el brazo",
    animo: { poco: "Muy bien. Intenta subir el brazo un poco más", mucho: "Bien. No hace falta subir tanto" },
    secundarios: [
      { k: "inclTronco", tol: 6, msg: "No inclines el tronco", animo: "Bien. Intenta no inclinarte hacia el lado" },
      { k: "codo", tol: 15, msg: "Mantén el brazo estirado", animo: "Genial. Intenta estirar el brazo" },
    ],
    colocacion: "de frente",
    necesita: ["hombros", "brazo"], sinCaderas: true,
    encuadre: "Puedes hacerlo de pie o sentado. Deja el móvil recto, de pie, a 1–2 metros: basta con que se te vea de cintura para arriba, hasta el codo. Si además se ve la cadera, vigilo también que no inclines el tronco.",
    estandar: { pico: 125, min: 100, max: 178, objMax: 180, reposo: 10, dur: 4, sec: { inclTronco: 5, codo: 17 } },
  },
  abdCadera: {
    nombre: "Abducción de cadera de pie", vista: "front", principal: "caderaAbd", ampMin: 12, ficha: "Abducción cadera", error: "±3°",
    poco: "Sube un poco más la pierna", mucho: "No subas tanto la pierna",
    animo: { poco: "Muy bien. Intenta subir la pierna un poco más", mucho: "Bien. No hace falta subir tanto" },
    secundarios: [
      { k: "inclTronco", tol: 6, msg: "Mantén el tronco recto", animo: "Bien. Intenta mantener el tronco recto" },
      { k: "rodillaF", tol: 12, msg: "Mantén la pierna estirada", animo: "Genial. Intenta estirar la pierna" },
    ],
    colocacion: "de frente",
    necesita: ["hombros", "caderas", "rodillas", "tobillos"],
    encuadre: "De pie, apoyado en una silla o en la pared si lo necesitas. Apoya el móvil a la altura de la cadera, a 2–3 metros: tienen que verse de los hombros a los tobillos.",
    estandar: { pico: 44, min: 30, max: 66, objMax: 65, reposo: 5, dur: 3, sec: { inclTronco: 15, rodillaF: 6 } },
  },
  puente: {
    nombre: "Puente de glúteo", vista: "sag", principal: "puente", ampMin: 20, ficha: "Extensión cadera", error: "sin validar",
    experimental: "Todavía no está validado con datos reales: los avisos pueden fallar.",
    poco: "Sube más la cadera, hasta alinearla", mucho: "No arquees la espalda",
    animo: { poco: "Muy bien. Intenta subir la cadera un poco más", mucho: "Bien. Sin arquear la espalda" },
    secundarios: [],
    colocacion: "de perfil, tumbado boca arriba",
    necesita: ["hombros", "caderas", "rodillas"],
    encuadre: "Deja el móvil de pie en el suelo, a unos 2 metros de tu costado. Tienen que verse hombros, cadera y rodillas; la cabeza y los pies pueden quedar fuera.",
    // Tope alto a propósito: el ángulo de la cadera no distingue si se arquea la zona lumbar y un puente completo ronda 200° en la imagen.
    estandar: { pico: 178, min: 170, max: 215, reposo: 140, dur: 3, sec: {} },
  },
  talones: {
    nombre: "Elevación de talones", vista: "sag", principal: "talon", ampMin: 12, ficha: "Flexión plantar", error: "sin validar",
    experimental: "Todavía no está validado con datos reales: los avisos pueden fallar.",
    poco: "Sube más, de puntillas", mucho: "Controla la subida",
    animo: { poco: "Muy bien. Intenta subir un poquito más", mucho: "Bien. Más despacio, con control" },
    secundarios: [
      { k: "rodilla", tol: 10, msg: "Rodillas estiradas", animo: "Genial. Intenta estirar las rodillas" },
      { k: "tronco", tol: 10, msg: "No te inclines hacia delante", animo: "Bien. Intenta no inclinarte" },
    ],
    colocacion: "de perfil",
    necesita: ["hombros", "caderas", "rodillas", "tobillos", "pies"],
    encuadre: "Apoya el móvil bajo, a la altura de las rodillas, a 2–3 metros. Tienen que verse de los hombros a los pies, con los pies bien a la vista. Apóyate en una silla si lo necesitas.",
    estandar: { pico: 32, reposo: 3, dur: 2.5, sec: { rodilla: 5, tronco: 5 } },
  },
};

const NCURVA = 41;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };

// Remuestrea la curva del ángulo principal a NCURVA puntos en tiempo normalizado 0–1.
function curva(fr, k) {
  const pts = fr.filter(f => f.a[k] != null);
  if (pts.length < 4) return null;
  const t0 = pts[0].t, T = pts.at(-1).t - t0 || 1;
  const out = [];
  let j = 0;
  for (let i = 0; i < NCURVA; i++) {
    const t = t0 + T * i / (NCURVA - 1);
    while (j < pts.length - 2 && pts[j + 1].t < t) j++;
    const a = pts[j], b = pts[j + 1], u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
    out.push(a.a[k] + u * (b.a[k] - a.a[k]));
  }
  return out;
}

// Rasgos de una repetición. fr: [{t (s), a: {angulo: grados|null}}] desde que empieza hasta que acaba.
export function rasgos(fr, ex) {
  const k = ex.principal;
  const vals = fr.map(f => f.a[k]).filter(v => v != null);
  if (vals.length < 4) return null;
  const sec = {};
  for (const s of ex.secundarios) {
    const v = fr.map(f => f.a[s.k]).filter(x => x != null);
    sec[s.k] = v.length ? Math.max(...v) : null;
  }
  return {
    pico: Math.max(...vals),
    inicio: vals[0],
    dur: fr.at(-1).t - fr[0].t,
    sec,
    curva: curva(fr, k),
  };
}

// Referencia: media y variabilidad de las repeticiones buenas que grabó el fisio.
export function crearReferencia(reps, ex) {
  const ok = reps.filter(Boolean);
  if (ok.length < 2) return null;
  const sec = {};
  for (const s of ex.secundarios) {
    const v = ok.map(r => r.sec[s.k]).filter(x => x != null);
    sec[s.k] = v.length ? { media: mean(v), sd: sd(v) } : null;
  }
  const cs = ok.map(r => r.curva).filter(Boolean);
  return {
    version: VERSION, n: ok.length,
    pico: mean(ok.map(r => r.pico)), sdPico: sd(ok.map(r => r.pico)),
    reposo: mean(ok.map(r => r.inicio)),
    dur: mean(ok.map(r => r.dur)), sdDur: sd(ok.map(r => r.dur)),
    sec,
    curva: cs.length ? cs[0].map((_, i) => mean(cs.map(c => c[i]))) : null,
  };
}

// Referencia estándar (objetivo genérico de un adulto sano) para usar el coach sin referencia del fisio.
// estandar.min / max: recorrido que se da por bueno (percentil 5–95 de las repeticiones bien hechas del dataset).
// Sin curva: la forma solo se juzga contra una referencia grabada.
// obj: recorrido objetivo en grados que fija el fisio para ese paciente. Si lo hay, manda sobre el estándar
// (y el nivel ya no lo recorta): el coach pide llegar ahí y avisa si se pasa mucho.
export const limitesObjetivo = (ex) => ({ min: Math.round(ex.estandar.reposo + ex.ampMin), max: ex.estandar.objMax ?? Math.round(ex.estandar.pico + 30) });
export function referenciaEstandar(ex, nivel, obj) {
  const e = ex.estandar;
  if (!e) return null;
  const L = limitesObjetivo(ex), o = Number(obj);
  const pico = o > 0 ? Math.min(L.max, Math.max(L.min, o)) : e.reposo + (e.pico - e.reposo) * nivelDe(nivel).rango;
  const sec = {};
  for (const s of ex.secundarios) sec[s.k] = e.sec[s.k] != null ? { media: e.sec[s.k], sd: 3 } : null;
  return { version: VERSION, n: 0, estandar: true, nivel: nivel || "normal", objetivo: o > 0 ? pico : null, sinTecho: !(o > 0) && !!nivelDe(nivel).animo, pico, sdPico: 4, reposo: e.reposo,
    tolPoco: !(o > 0) && e.min != null ? e.pico - e.min : null, tolMucho: !(o > 0) && e.max != null ? e.max - e.pico : null, dur: e.dur, sdDur: 0.4, sec, curva: null };
}

// Juzga una repetición contra la referencia. Devuelve la lista de fallos, del más importante al menos.
export function juzgar(r, ref, ex, nivel) {
  if (!r || !ref) return [];
  const N = nivelDe(nivel);
  const amp = Math.max(ex.ampMin, ref.pico - ref.reposo);
  const fallos = [];
  // Recorrido
  const tolPoco = (ref.tolPoco ?? Math.max(8, 0.12 * amp, 2 * ref.sdPico)) * N.tol;
  const tolMucho = (ref.tolMucho ?? Math.max(15, 0.2 * amp, 2 * ref.sdPico)) * N.tol;
  if (r.pico < ref.pico - tolPoco) fallos.push({ tipo: "recorrido corto", msg: ex.poco, animo: ex.animo?.poco, exceso: (ref.pico - tolPoco - r.pico) / tolPoco });
  // En suave, sin límite del fisio, pasar del objetivo estándar no es un fallo.
  else if (!ref.sinTecho && r.pico > ref.pico + tolMucho) fallos.push({ tipo: "recorrido excesivo", msg: ex.mucho, animo: ex.animo?.mucho, exceso: (r.pico - ref.pico - tolMucho) / tolMucho });
  // Compensaciones
  for (const s of ex.secundarios) {
    const v = r.sec[s.k], R = ref.sec[s.k];
    if (v == null || !R) continue;
    const tol = Math.max(s.tol, 2 * R.sd) * N.tol;
    if (v > R.media + tol) fallos.push({ tipo: "compensación: " + s.k, msg: s.msg, animo: s.animo, exceso: (v - R.media - tol) / tol });
  }
  // Ritmo
  const lo = Math.max(0.3, ref.dur * 0.6 - 2 * ref.sdDur), hi = ref.dur * 1.8 + 2 * ref.sdDur;
  if (!N.ritmo) {}
  else if (r.dur < lo) fallos.push({ tipo: "demasiado rápido", msg: "Más despacio", animo: "Muy bien. Ahora un poco más despacio", exceso: (lo - r.dur) / lo });
  else if (r.dur > hi) fallos.push({ tipo: "demasiado lento", msg: "Un poco más fluido", exceso: (r.dur - hi) / hi });
  // Forma de la curva (normalizada en amplitud, para no castigar dos veces el recorrido)
  if (N.forma && r.curva && ref.curva) {
    const ampR = Math.max(1, r.pico - Math.min(...r.curva)), ampRef = Math.max(1, ref.pico - Math.min(...ref.curva));
    const nr = r.curva.map(x => (x - Math.min(...r.curva)) / ampR), nf = ref.curva.map(x => (x - Math.min(...ref.curva)) / ampRef);
    const rmse = Math.sqrt(mean(nr.map((x, i) => (x - nf[i]) ** 2)));
    if (rmse > 0.22) fallos.push({ tipo: "movimiento irregular", msg: "Hazlo controlado, a ritmo constante", exceso: (rmse - 0.22) / 0.22 });
  }
  return fallos.sort((a, b) => b.exceso - a.exceso);
}

// Menos de medio segundo de principio a fin es un temblor del detector, no una repetición.
const DUR_MIN = 0.5;

// Suavizado exponencial igual que el goniómetro (alpha 0,35 a 30 fotogramas/s, ajustado al tiempo real entre
// fotogramas para que un móvil lento suavice lo mismo); un hueco de más de 0,5 s lo reinicia.
// Si la persona no está bien colocada, ningún ángulo vale.
export class Suavizador {
  constructor() { this.s = {}; }
  push(t, angulos, colocado) {
    const a = {};
    for (const [k, v] of Object.entries(angulos)) {
      const s = this.s[k];
      if (v == null || !colocado) { a[k] = null; if (s && t - s.t > 0.5) delete this.s[k]; continue; }
      a[k] = s ? s.v + (1 - 0.65 ** (Math.max(0, t - s.t) * 30)) * (v - s.v) : v;
      this.s[k] = { v: a[k], t };
    }
    return a;
  }
}

// Sesión en vivo: recibe fotogramas y avisa de repeticiones y correcciones.
//   on.rep({n, rasgos, fallos, ok})   al terminar cada repetición
//   on.aviso(texto)                    corrección inmediata a mitad de repetición
export class Sesion {
  constructor(ex, ref, on = {}, { nivel = "normal" } = {}) {
    this.ex = ex; this.ref = ref; this.on = on; this.nivel = nivel;
    this.suave = new Suavizador(); this.buf = []; this.reposo = null; this.enRep = false; this.n = 0; this.avisado = new Set();
  }
  push(t, angulos, colocado) {
    const a = this.suave.push(t, angulos, colocado);
    const f = { t, a };
    this.buf.push(f);
    while (this.buf.length && t - this.buf[0].t > 20) this.buf.shift();
    // segmenta: ángulo que separa las repeticiones, si no es el mismo que se mide (zancada).
    const k = this.ex.segmenta || this.ex.principal, v = a[k];
    if (v == null) return;

    // Umbrales fijos por ejercicio, iguales al grabar la referencia y al practicar: así las repeticiones se
    // recortan igual en los dos casos, y una repetición corta también cuenta (y se corrige).
    const amp = this.ex.ampMin;
    if (this.reposo === null) this.reposo = v;
    const sube = this.reposo + 0.5 * amp, baja = this.reposo + 0.3 * amp;

    if (!this.enRep) {
      // El reposo se adapta despacio mientras no hay repetición, y baja enseguida si el ángulo baja.
      this.reposo = v < this.reposo ? v : this.reposo + 0.03 * (v - this.reposo);
      if (v >= sube) {
        this.enRep = true; this.avisado.clear();
        // El inicio real es el último instante cerca del reposo.
        const umbral = this.reposo + 0.1 * amp;
        let i = this.buf.length - 1;
        while (i > 0 && (this.buf[i - 1].a[k] ?? Infinity) > umbral && t - this.buf[i - 1].t < 6) i--;
        this.t0 = this.buf[i].t;
      }
    } else {
      // Corrección inmediata si una compensación se pasa durante la repetición.
      if (this.ref && this.on.aviso && !nivelDe(this.nivel).animo) for (const s of this.ex.secundarios) {
        const x = a[s.k], R = this.ref.sec[s.k];
        if (x == null || !R || this.avisado.has(s.k)) continue;
        if (x > R.media + Math.max(s.tol, 2 * R.sd) * nivelDe(this.nivel).tol + 3) { this.avisado.add(s.k); this.on.aviso(s.msg); }
      }
      if (v <= baja) {
        this.enRep = false;
        const fr = this.buf.filter(x => x.t >= this.t0);
        const r = rasgos(fr, this.ex);
        if (!r || r.dur < DUR_MIN) return;
        this.n++;
        const fallos = juzgar(r, this.ref, this.ex, this.nivel);
        this.on.rep?.({ n: this.n, rasgos: r, fallos, ok: !fallos.length, avisado: [...this.avisado] });
      }
    }
  }
}

// Pasa por el coach una serie grabada con validar.html y devuelve sus repeticiones, igual que en vivo y con el objetivo
// estándar. serie.frames: [t, dz, x0, y0, v0, …] de los 33 puntos de MediaPipe. M = motor.js.
export function analizarSerie(serie, M, nivel = "normal") {
  const ex = EJERCICIOS[serie.ejercicio], out = [], ses = new Sesion(ex, referenciaEstandar(ex, nivel), { rep: (x) => out.push(x) }, { nivel });
  const gs = serie.frames.map(f => ({ t: f[0], dz: f[1], g: M.esqueleto(i => ({ x: f[2 + 3 * i], y: f[3 + 3 * i], v: f[4 + 3 * i] })) }));
  const nz = gs.slice(0, 45).filter(f => f.dz < 0).length, cerca = nz > Math.min(45, gs.length) / 2 ? "l" : "r";
  let lado = cerca;
  if (ex.vista === "front") {   // de frente, el lado que se ejercita es el que más se mueve
    const rango = (s) => { const v = gs.map(f => M.medir(f.g, "front", s)[ex.principal]).filter(x => x != null); return v.length ? Math.max(...v) - Math.min(...v) : 0; };
    lado = rango("l") > rango("r") ? "l" : "r";
  }
  let ratio = null;
  for (const f of gs) { const r = M.ratioAnchura(f.g); ratio = ratio === null ? r : ratio + 0.15 * (r - ratio); ses.push(f.t, M.medir(f.g, ex.vista, lado), M.colocado(ex.vista, ratio)); }
  return out;
}
