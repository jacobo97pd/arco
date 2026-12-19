// Motor de ángulos: geometría pura sobre los 33 puntos de MediaPipe Pose.
// Lo usan el coach (navegador) y la evaluación con el dataset (Node), para que ambos midan exactamente igual.
// Convenciones validadas con captura de movimiento (REHAB24-6): ver validacion/analizar.py.

export const P = { lS:11, rS:12, lE:13, rE:14, lW:15, rW:16, lH:23, rH:24, lK:25, rK:26, lA:27, rA:28, lHe:29, rHe:30, lT:31, rT:32 };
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
export const ANGULOS = {
  // De perfil (sagital)
  rodilla:  { vista:"sag",   nombre:"Flexión rodilla", f: v3((H,K,A) => 180 - between(vec(K,H), vec(K,A)), "H","K","A") },
  cadera:   { vista:"sag",   nombre:"Flexión cadera",  f: v3((S,H,K) => 180 - between(vec(H,S), vec(H,K)), "S","H","K") },
  tronco:   { vista:"sag",   nombre:"Inclinación del tronco hacia delante", f: v3((H,S) => between(vec(H,S), UP), "H","S") },
  puente:   { vista:"sag",   nombre:"Extensión de cadera (puente)", f: v3(puente, "S","H","K") },
  talon:    { vista:"sag",   nombre:"Elevación del talón", f: v3(talon, "He","T") },
  // De frente (frontal)
  hombroAbd:{ vista:"front", nombre:"Abducción hombro", f: v3((mS,mH,S,E) => between(vec(mS,mH), vec(S,E)), "mS","mH","S","E") },
  caderaAbd:{ vista:"front", nombre:"Abducción cadera", f: v3((mS,mH,H,K) => between(vec(mS,mH), vec(H,K)), "mS","mH","H","K") },
  codo:     { vista:"front", nombre:"Flexión codo",     f: v3((S,E,W) => 180 - between(vec(E,S), vec(E,W)), "S","E","W") },
  rodillaF: { vista:"front", nombre:"Flexión rodilla (vista frontal)", f: v3((H,K,A) => 180 - between(vec(K,H), vec(K,A)), "H","K","A") },
  inclTronco:{ vista:"front", nombre:"Inclinación lateral del tronco", f: v3((mH,mS) => between(vec(mH,mS), UP), "mH","mS") },
};

// Todos los ángulos de una vista para un lado.
export function medir(g, vista, lado) {
  const out = {};
  for (const [k, a] of Object.entries(ANGULOS)) if (a.vista === vista) out[k] = a.f(g, lado);
  return out;
}
