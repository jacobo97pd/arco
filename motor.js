// Motor de ángulos: geometría pura sobre los 33 puntos de MediaPipe Pose.
// Lo usan el coach (navegador) y la evaluación con el dataset (Node), para que ambos midan exactamente igual.
// Convenciones validadas con captura de movimiento (REHAB24-6): ver validacion/analizar.py.

export const P = { nose:0, lS:11, rS:12, lE:13, rE:14, lW:15, rW:16, lH:23, rH:24, lK:25, rK:26, lA:27, rA:28, lHe:29, rHe:30, lT:31, rT:32 };
export const MIN_VIS = 0.6;
export const PERFIL_MAX = 0.18, FRENTE_MIN = 0.45;

const mid = (a, b) => ({ x:(a.x+b.x)/2, y:(a.y+b.y)/2, v:Math.min(a.v,b.v) });
const vec = (a, b) => ({ x:b.x-a.x, y:b.y-a.y });
const deg = (r) => r * 180 / Math.PI;
export const between = (u, v) => {
  const d = (u.x*v.x + u.y*v.y) / (Math.hypot(u.x,u.y) * Math.hypot(v.x,v.y) || 1);
  return deg(Math.acos(Math.max(-1, Math.min(1, d))));
};
const UP = { x:0, y:-1 };

// pts: función i -> {x, y, v} en píxeles (y hacia abajo). Devuelve el esqueleto con nombres.
export function esqueleto(pts) {
  const g = {};
  for (const [k, i] of Object.entries(P)) g[k] = pts(i);
  g.mS = mid(g.lS, g.rS); g.mH = mid(g.lH, g.rH);
  return g;
}

// Diferencia de profundidad izquierda − derecha (MediaPipe world z: menor = más cerca de la cámara).
export function difProfundidad(z) {
  const m = (ids) => ids.reduce((s, i) => s + z(i), 0) / ids.length;
  return m([11, 23, 25]) - m([12, 24, 26]);
}

// Anchura de hombros y caderas / longitud del tronco: perfil < 0,18 · diagonal · frente > 0,45.
export function ratioAnchura(g) {
  const torso = Math.hypot(g.mS.x - g.mH.x, g.mS.y - g.mH.y) || 1;
  return (Math.abs(g.lS.x - g.rS.x) + Math.abs(g.lH.x - g.rH.x)) / 2 / torso;
}
export const colocado = (vista, ratio) => vista === "sag" ? ratio <= PERFIL_MAX : ratio >= FRENTE_MIN;

// Qué partes del cuerpo se ven bien (visibilidad ≥ MIN_VIS). lado: el que se ejercita o mira a la cámara;
// null = vale cualquiera de los dos (de perfil, antes de saber qué lado mira a la cámara).
// De frente hacen falta los dos hombros y las dos caderas; de perfil basta con el lado cercano.
export const ZONAS = { cabeza: "la cabeza", hombros: "los hombros", brazo: "el brazo", caderas: "la cadera", rodillas: "las rodillas", tobillos: "los tobillos", pies: "los pies" };
export function zonas(g, vista, lado) {
  const ok = (k) => g[k]?.v >= MIN_VIS;
  const lados = lado ? [lado] : ["l", "r"];
  const alguno = (...ks) => lados.some(s => ks.every(k => ok(s + k)));
  return {
    cabeza: ok("nose"),
    hombros: vista === "front" ? ok("lS") && ok("rS") : alguno("S"),
    brazo: alguno("E"),   // hasta el codo: la mano puede salirse por arriba al levantar el brazo
    caderas: vista === "front" ? ok("lH") && ok("rH") : alguno("H"),
    rodillas: alguno("K"),
    tobillos: alguno("A"),
    pies: alguno("He", "T"),
  };
}

// De frente sin las caderas a la vista (sentado y cerca del móvil): se ven los dos hombros y están anchos
// comparados con la distancia nariz–hombros (de perfil esa anchura casi desaparece).
export function deFrenteSinCaderas(g) {
  if (!(g.lS.v >= MIN_VIS && g.rS.v >= MIN_VIS)) return false;
  if (!(g.nose.v >= MIN_VIS)) return true;
  return Math.abs(g.lS.x - g.rS.x) / (Math.abs(g.mS.y - g.nose.y) || 1) >= 1;
}
// Eje del tronco sin caderas: la vertical de la imagen (persona sentada erguida y móvil recto).
// Con REHAB24-6 se desvía 1–3° del eje hombros–caderas; la perpendicular a la línea de los hombros se
// desviaba 6–12°, porque el hombro sube al levantar el brazo e inclina esa línea.
const ABAJO = { x: 0, y: 1 };

// Ángulos. lado: "l" o "r" (de perfil, el lado que mira a la cámara; de frente, el que se ejercita).
// Cada uno devuelve grados, o null si algún punto no se ve bien.
// Claves en minúscula al principio (mS, mH) son puntos centrales; el resto lleva delante el lado (l/r).
const v3 = (fn, ...ks) => (g, s) => {
  const p = ks.map(k => k[0] === "m" ? g[k] : g[s + k]);
  return p.some(q => !(q?.v >= MIN_VIS)) ? null : fn(...p);
};
// Puente: ángulo hombro–cadera–rodilla. 180° = los tres en línea; más de 180° = la cadera sube por encima
// de la línea (espalda arqueada). Boca arriba y de perfil, como en la sentadilla.
function puente(S, H, K) {
  let a = between(vec(H, S), vec(H, K));
  const dx = K.x - S.x;
  if (Math.abs(dx) > 1e-3 && H.y < S.y + (K.y - S.y) * (H.x - S.x) / dx) a = 360 - a;   // y crece hacia abajo
  return a;
}
// Talones: inclinación del pie (talón → punta) sobre la horizontal. 0° = pie plano; positivo = talón arriba.
const talon = (He, T) => deg(Math.atan2(T.y - He.y, Math.abs(T.x - He.x) || 1e-6));
// Zancada (de perfil): se mide la pierna de DELANTE, mire o no a la cámara. Delante = hacia donde apuntan los
// pies. Con los pies juntos no hay pierna de delante: se devuelve null y no se juzga la tibia.
const ve = (...q) => q.every(p => p?.v >= MIN_VIS);
export function piernaDelante(g) {
  if (!ve(g.lA, g.rA, g.lK, g.rK)) return null;
  let d = 0;
  for (const s of ["l", "r"]) if (ve(g[s + "He"], g[s + "T"])) d += g[s + "T"].x - g[s + "He"].x;
  if (!d) return null;
  d = Math.sign(d);
  const paso = (g.lA.x - g.rA.x) * d, tibia = Math.max(Math.hypot(g.lK.x - g.lA.x, g.lK.y - g.lA.y), Math.hypot(g.rK.x - g.rA.x, g.rK.y - g.rA.y));
  return Math.abs(paso) < 0.6 * tibia ? null : { s: paso > 0 ? "l" : "r", d };
}
const flexRodilla = (g, s) => ve(g[s + "H"], g[s + "K"], g[s + "A"]) ? 180 - between(vec(g[s + "K"], g[s + "H"]), vec(g[s + "K"], g[s + "A"])) : null;
// La rodilla menos doblada de las dos: en la zancada doblan ambas; al dar el paso, solo una (y no cuenta).
const dosRodillas = (g) => { const v = ["l", "r"].map(s => flexRodilla(g, s)).filter(x => x != null); return v.length ? Math.min(...v) : null; };
const rodillaDel = (g) => { const p = piernaDelante(g); return p ? flexRodilla(g, p.s) : dosRodillas(g); };
// Inclinación de la tibia de delante: 0° = rodilla sobre el tobillo; positivo = la rodilla se adelanta.
const tibiaDel = (g) => { const p = piernaDelante(g); if (!p) return null; const K = g[p.s + "K"], A = g[p.s + "A"]; return deg(Math.atan2((K.x - A.x) * p.d, A.y - K.y)); };
export const ANGULOS = {
  // De perfil (sagital)
  rodilla:  { vista:"sag",   nombre:"Flexión rodilla", f: v3((H,K,A) => 180 - between(vec(K,H), vec(K,A)), "H","K","A") },
  cadera:   { vista:"sag",   nombre:"Flexión cadera",  f: v3((S,H,K) => 180 - between(vec(H,S), vec(H,K)), "S","H","K") },
  tronco:   { vista:"sag",   nombre:"Inclinación del tronco hacia delante", f: v3((H,S) => between(vec(H,S), UP), "H","S") },
  puente:   { vista:"sag",   nombre:"Extensión de cadera (puente)", f: v3(puente, "S","H","K") },
  talon:    { vista:"sag",   nombre:"Elevación del talón", f: v3(talon, "He","T") },
  dosRodillas:{ vista:"sag", nombre:"Flexión de las dos rodillas", f: dosRodillas },
  rodillaDel:{ vista:"sag",  nombre:"Flexión de la rodilla de delante", f: rodillaDel },
  tibiaDel: { vista:"sag",   nombre:"Avance de la rodilla de delante", f: tibiaDel },
  troncoM:  { vista:"sag",   nombre:"Inclinación del tronco hacia delante", f: v3((mH,mS) => between(vec(mH,mS), UP), "mH","mS") },
  // De frente (frontal)
  hombroAbd:{ vista:"front", nombre:"Abducción hombro", f: v3((mS,mH,S,E) => between(vec(mS,mH), vec(S,E)), "mS","mH","S","E") },
  caderaAbd:{ vista:"front", nombre:"Abducción cadera", f: v3((mS,mH,H,K) => between(vec(mS,mH), vec(H,K)), "mS","mH","H","K") },
  codo:     { vista:"front", nombre:"Flexión codo",     f: v3((S,E,W) => 180 - between(vec(E,S), vec(E,W)), "S","E","W") },
  rodillaF: { vista:"front", nombre:"Flexión rodilla (vista frontal)", f: v3((H,K,A) => 180 - between(vec(K,H), vec(K,A)), "H","K","A") },
  inclTronco:{ vista:"front", nombre:"Inclinación lateral del tronco", f: v3((mH,mS) => between(vec(mH,mS), UP), "mH","mS") },
};

// Todos los ángulos de una vista para un lado.
// sinCaderas (solo de frente): la abducción de hombro se mide contra la vertical de la imagen y no se puede
// vigilar la inclinación del tronco. Sin esta opción mide exactamente igual que en la validación.
export function medir(g, vista, lado, { sinCaderas = false } = {}) {
  const out = {};
  for (const [k, a] of Object.entries(ANGULOS)) if (a.vista === vista) out[k] = a.f(g, lado);
  if (sinCaderas && vista === "front") {
    const S = g[lado + "S"], E = g[lado + "E"];
    out.hombroAbd = [g.lS, g.rS, S, E].every(q => q?.v >= MIN_VIS) ? between(ABAJO, vec(S, E)) : null;
    out.inclTronco = out.caderaAbd = out.rodillaF = null;
  }
  return out;
}
