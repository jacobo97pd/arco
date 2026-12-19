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
  { id:"zancada", nombre:"Zancada", zona:"Rodilla", nivel:"Intermedio", series:"3 × 8", min:5, coach:"zancada", beta:true, anim:"lunge",
    pasos:["Da un paso largo hacia delante.","Baja la rodilla de atrás hacia el suelo.","La rodilla de delante queda en ángulo recto, sobre el tobillo.","Sube y repite."],
    errores:["Inclinar el tronco","No bajar lo suficiente","Rodilla de delante hacia dentro"] },
  { id:"puente", nombre:"Puente de glúteo", zona:"Cadera", nivel:"Básico", series:"3 × 12", min:4, coach:"puente", beta:true, anim:"bridge",
    pasos:["Boca arriba, rodillas dobladas y pies apoyados.","Aprieta glúteos y eleva la cadera.","Hombros, cadera y rodillas en línea.","Baja vértebra a vértebra."],
    errores:["Arquear la zona lumbar","Separar las rodillas","Subir con impulso"] },
  { id:"talones", nombre:"Elevación de talones", zona:"Tobillo", nivel:"Básico", series:"3 × 15", min:3, coach:"talones", beta:true, anim:"calf",
    pasos:["De pie, con apoyo ligero si lo necesitas.","Sube de puntillas lo más alto que puedas.","Mantén un segundo arriba.","Baja despacio, sin dejarte caer."],
    errores:["Ir demasiado rápido","Cargar el peso hacia fuera del pie","Doblar las rodillas"] },
];
export const PLAN_LIBRE = ["sentadilla", "abd-cadera", "puente"];
export const ej = (id) => EJ.find(e => e.id === id);
