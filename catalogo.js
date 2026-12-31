// Catálogo de ejercicios, compartido por la app del paciente (app.html) y el panel del fisio (fisio.html).
// Contenido de ejemplo: los textos y vídeos definitivos los hace el fisio.
// coach = clave en coach-core.js EJERCICIOS (null si no tiene coach) · anim = figura de respaldo si falta el vídeo.
export const EJ = [
  { id:"sentadilla", nombre:"Sentadilla", zona:"Rodilla", nivel:"Básico", series:"3 × 10", min:4, coach:"sentadilla", anim:"squat",
    pasos:["Pies a la anchura de las caderas, puntas ligeramente hacia fuera.","Lleva la cadera atrás como si fueras a sentarte.","Baja hasta que los muslos queden casi horizontales.","Sube empujando el suelo con todo el pie."],
    errores:["Inclinar demasiado el tronco hacia delante","Quedarse corto de recorrido","Bajar de golpe"] },
  { id:"abd-cadera", nombre:"Abducción de cadera de pie", zona:"Cadera", nivel:"Básico", series:"3 × 12", min:4, coach:"abdCadera", anim:"hipAbd",
    pasos:["De pie, apóyate en una silla o pared si lo necesitas.","Separa la pierna hacia el lado con la rodilla estirada.","Sube sin inclinar el tronco hacia el otro lado.","Vuelve despacio al centro."],
    errores:["Inclinar el tronco para subir más","Doblar la rodilla","Girar el pie hacia arriba"] },
  { id:"abd-hombro", nombre:"Abducción de hombro", zona:"Hombro", nivel:"Básico", series:"3 × 10", min:4, coach:"abdHombro", anim:"shAbd",
    pasos:["De pie, brazo estirado junto al cuerpo.","Sube el brazo hacia el lado con el codo estirado.","Llega hasta donde puedas sin dolor y sin encoger el hombro.","Baja despacio."],
    errores:["Inclinar el tronco hacia el otro lado","Doblar el codo","Subir el brazo por delante en vez de por el lado"] },
  { id:"zancada", nombre:"Zancada", zona:"Rodilla", nivel:"Intermedio", series:"3 × 8", min:5, coach:"zancada", anim:"lunge",
    pasos:["Da un paso largo hacia delante.","Baja la rodilla de atrás hacia el suelo.","La rodilla de delante queda en ángulo recto, sobre el tobillo.","Sube y repite."],
    errores:["Adelantar la rodilla de delante más allá del pie","Inclinar el tronco","No bajar lo suficiente"] },
  { id:"puente", nombre:"Puente de glúteo", zona:"Cadera", nivel:"Básico", series:"3 × 12", min:4, coach:"puente", beta:true, anim:"bridge",
    pasos:["Boca arriba, rodillas dobladas y pies apoyados.","Aprieta glúteos y eleva la cadera.","Hombros, cadera y rodillas en línea.","Baja vértebra a vértebra."],
    errores:["Arquear la zona lumbar","Separar las rodillas","Subir con impulso"] },
  { id:"talones", nombre:"Elevación de talones", zona:"Tobillo", nivel:"Básico", series:"3 × 15", min:3, coach:"talones", beta:true, anim:"calf",
    pasos:["De pie, con apoyo ligero si lo necesitas.","Sube de puntillas lo más alto que puedas.","Mantén un segundo arriba.","Baja despacio, sin dejarte caer."],
    errores:["Ir demasiado rápido","Cargar el peso hacia fuera del pie","Doblar las rodillas"] },
];
export const PLAN_LIBRE = ["sentadilla", "abd-cadera", "puente"];
export const ej = (id) => EJ.find(e => e.id === id);

// Datos personales del paciente. Los rellena el fisio en el panel o el propio usuario en su app
// (si está vinculado, los dos ven y editan los mismos). Todo opcional.
const ANIO = new Date().getFullYear();
export const DATOS = [
  { k: "nacimiento", t: "Año de nacimiento", tipo: "num", min: 1900, max: ANIO, ph: "1980" },
  { k: "sexo", t: "Sexo", tipo: "sel", ops: ["Mujer", "Hombre", "Otro"] },
  { k: "altura", t: "Altura (cm)", tipo: "num", min: 50, max: 250, ph: "170" },
  { k: "peso", t: "Peso (kg)", tipo: "num", min: 20, max: 300, ph: "70", paso: 0.1 },
  { k: "lado", t: "Lado afectado", tipo: "sel", ops: ["Izquierdo", "Derecho", "Ambos"] },
  { k: "motivo", t: "Lesión o motivo", tipo: "txt", max: 120, ph: "Por ejemplo: operación de rodilla en noviembre", ancho: true },
];
export const edad = (f) => f?.nacimiento ? ANIO - f.nacimiento : null;
export const imc = (f) => f?.altura && f?.peso ? f.peso / (f.altura / 100) ** 2 : null;
const num = (x, d = 0) => x.toLocaleString("es-ES", { maximumFractionDigits: d });

// "34 años · 1,78 m · 75 kg · IMC 23,7 · lado derecho · operación de rodilla"
export function resumenDatos(f) {
  if (!f) return "";
  const p = [];
  if (edad(f) != null) p.push(`${edad(f)} años`);
  if (f.sexo) p.push(f.sexo.toLowerCase());
  if (f.altura) p.push(`${(f.altura / 100).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`);
  if (f.peso) p.push(`${num(f.peso, 1)} kg`);
  if (imc(f)) p.push(`IMC ${num(imc(f), 1)}`);
  if (f.lado) p.push(f.lado === "Ambos" ? "ambos lados" : `lado ${f.lado.toLowerCase()}`);
  if (f.motivo) p.push(f.motivo);
  return p.join(" · ");
}

// Formulario (HTML) con los valores de f; esc escapa texto.
export function formDatos(f = {}, esc) {
  return DATOS.map(d => {
    const v = f[d.k] ?? "";
    const campo = d.tipo === "sel"
      ? `<select data-dato="${d.k}"><option value="">—</option>${d.ops.map(o => `<option${o === v ? " selected" : ""}>${o}</option>`).join("")}</select>`
      : d.tipo === "num"
        ? `<input data-dato="${d.k}" type="number" inputmode="decimal" min="${d.min}" max="${d.max}" step="${d.paso || 1}" placeholder="${d.ph}" value="${esc(v)}">`
        : `<input data-dato="${d.k}" type="text" maxlength="${d.max}" placeholder="${esc(d.ph)}" value="${esc(v)}">`;
    return `<label class="dato${d.ancho ? " ancho" : ""}"><span>${d.t}</span>${campo}</label>`;
  }).join("");
}

// Lee el formulario. Devuelve { datos } o { error } si algún número está fuera de rango.
export function leerDatos(root) {
  const datos = {};
  for (const d of DATOS) {
    const el = root.querySelector(`[data-dato="${d.k}"]`);
    const v = el?.value.trim();
    if (!v) continue;
    if (d.tipo === "num") {
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || n < d.min || n > d.max) return { error: `${d.t}: entre ${d.min} y ${d.max}.` };
      datos[d.k] = d.paso ? Math.round(n * 10) / 10 : Math.round(n);
    } else datos[d.k] = v.slice(0, d.max || 40);
  }
  return { datos };
}
