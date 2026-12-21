// Conexión con el servidor de la clínica (Supabase, proyecto en la UE).
// La clave es la pública ("publishable"): va en la web por diseño. Lo que protege los datos son las reglas RLS y las
// funciones de supabase/esquema.sql. Nunca poner aquí la clave secreta (sb_secret_… / service_role).
// Vaciar los dos valores = modo demo (todo en el navegador, sin servidor).
export default {
  supabaseUrl: "https://xpxzdnpdzmxedlqplcmh.supabase.co",
  supabaseKey: "sb_publishable_nhMmLdwwCeJUE6-APPV0yA_19Ocnx00",
};
