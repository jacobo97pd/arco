// Conexión con el servidor de la clínica (Supabase).
// Vacío = modo demo: todo se guarda en este navegador y el flujo fisio → paciente se puede enseñar en un solo dispositivo.
// Para activarlo de verdad: crear el proyecto en supabase.com (región UE), ejecutar supabase/esquema.sql y pegar aquí
// la URL del proyecto y la clave pública ("anon"/"publishable"). Esa clave es pública por diseño: el acceso lo limitan
// las reglas RLS del esquema.
export default {
  supabaseUrl: "",
  supabaseKey: "",
};
