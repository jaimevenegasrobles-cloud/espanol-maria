// Progreso de María, guardado en el mismo iPhone (localStorage).
// No se envía a ningún servidor.

const CLAVE = 'espanol-maria:progreso:v1';

function vacio() {
  return { dias: [], palabras: [], unidades: {}, errores: {}, conversaciones: 0 };
}

export function cargar() {
  try {
    return { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE) || '{}') };
  } catch {
    return vacio();
  }
}

function guardar(p) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(p));
  } catch {
    /* sin almacenamiento (modo privado): seguimos sin guardar */
  }
}

// Fecha local (no UTC), para que una clase a las 22:00 en Chile cuente para ese día.
const fecha = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoy = () => fecha(new Date());

export function registrarDia() {
  const p = cargar();
  if (!p.dias.includes(hoy())) p.dias.push(hoy());
  guardar(p);
}

export function registrarPalabra(es) {
  const p = cargar();
  if (!p.palabras.includes(es)) p.palabras.push(es);
  guardar(p);
}

export function registrarError(id) {
  const p = cargar();
  p.errores[id] = p.errores[id] || [];
  p.errores[id].push(hoy());
  guardar(p);
}

export function completarUnidad(idUnidad) {
  const p = cargar();
  p.unidades[idUnidad] = { completada: hoy() };
  p.conversaciones += 1;
  guardar(p);
}

/** Resumen para la pantalla "Mi avance". */
export function resumen(ahora = new Date()) {
  const p = cargar();
  const hace7 = new Date(ahora);
  hace7.setDate(hace7.getDate() - 6);
  const desde = fecha(hace7);
  const diasSemana = p.dias.filter((d) => d >= desde).length;

  // Racha: días seguidos practicando hasta hoy (o ayer).
  let racha = 0;
  const d = new Date(ahora);
  const set = new Set(p.dias);
  if (!set.has(fecha(d))) d.setDate(d.getDate() - 1);
  while (set.has(fecha(d))) {
    racha += 1;
    d.setDate(d.getDate() - 1);
  }

  const erroresSemana = Object.entries(p.errores)
    .map(([id, fechas]) => [id, fechas.filter((f) => f >= desde).length])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  return {
    diasSemana,
    racha,
    palabras: p.palabras.length,
    conversaciones: p.conversaciones,
    unidades: p.unidades,
    erroresSemana,
  };
}
