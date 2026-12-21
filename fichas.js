// Datos de fichas compartidos entre el goniómetro (goniometro.html) y las fichas (pacientes.html).
// Prototipo: todo vive en localStorage de este navegador. La versión real necesita servidor cifrado (RGPD art. 9).
(() => {
  const KEY = "fichas-pacientes-v1";

  // Rango normal de referencia (AAOS, adulto sano, valores aproximados). Solo orientativo.
  const MOVIMIENTOS = [
    { nombre: "Flexión hombro", normal: 180 },
    { nombre: "Extensión hombro", normal: 60 },
    { nombre: "Abducción hombro", normal: 180 },
    { nombre: "Rotación externa hombro", normal: 90 },
    { nombre: "Rotación interna hombro", normal: 70 },
    { nombre: "Flexión codo", normal: 150 },
    { nombre: "Flexión cadera", normal: 120 },
    { nombre: "Extensión cadera", normal: 30 },
    { nombre: "Abducción cadera", normal: 45 },
    { nombre: "Flexión rodilla", normal: 135 },
    { nombre: "Extensión rodilla (déficit)", normal: 0 },
    { nombre: "Flexión dorsal tobillo", normal: 20 },
    { nombre: "Flexión plantar tobillo", normal: 50 },
    { nombre: "Flexión tronco", normal: 80 },
    { nombre: "Inclinación lateral tronco", normal: 35 },
    { nombre: "Valgo/varo rodilla", normal: null },
  ];
  const LADOS = { der: "Derecho", izq: "Izquierdo", ambos: "Ambos" };

  const empty = () => ({ version: 1, pacientes: [], medidas: [], referencias: [], sesiones: [] });
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (!d || !Array.isArray(d.pacientes) || !Array.isArray(d.medidas)) return empty();
      d.referencias ||= []; d.sesiones ||= [];
      return d;
    } catch { return empty(); }
  }
  function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  function update(fn) { const d = load(); fn(d); save(d); return d; }

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const today = () => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  };

  function addPaciente(f) {
    const p = { id: id(), nombre: f.nombre?.trim() || "Sin nombre", nacimiento: f.nacimiento || "", motivo: f.motivo || "",
      lado: f.lado || "", notas: f.notas || "", creado: new Date().toISOString() };
    update(d => d.pacientes.push(p));
    return p;
  }
  function addMedida(m) {
    const r = { id: id(), pacienteId: m.pacienteId, fecha: m.fecha || today(), mov: m.mov, lado: m.lado || "",
      valor: +m.valor, metodo: m.metodo || "goniómetro", error: m.error || "", nota: m.nota || "", creado: new Date().toISOString() };
    update(d => d.medidas.push(r));
    return r;
  }
  // Referencia del coach: una por paciente, ejercicio y lado (la última grabada sustituye a la anterior).
  function guardarReferencia(pacienteId, ejercicio, lado, ref) {
    update(d => {
      d.referencias = d.referencias.filter(r => !(r.pacienteId === pacienteId && r.ejercicio === ejercicio && r.lado === lado));
      d.referencias.push({ pacienteId, ejercicio, lado, ref, creado: new Date().toISOString() });
    });
  }
  const referencia = (pacienteId, ejercicio, lado) =>
    load().referencias.find(r => r.pacienteId === pacienteId && r.ejercicio === ejercicio && r.lado === lado) || null;
  function addSesion(s) {
    const r = { id: id(), fecha: today(), creado: new Date().toISOString(), ...s };
    update(d => d.sesiones.push(r));
    return r;
  }
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.Fichas = { MOVIMIENTOS, LADOS, load, save, update, addPaciente, addMedida, guardarReferencia, referencia, addSesion, today, download };
})();
