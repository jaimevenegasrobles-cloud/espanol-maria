// Utilidades de texto: pasar a minúsculas y quitar tildes para comparar
// sin que importe si María (o el micrófono) escribió "está" o "esta".
export function normalizar(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;:«»"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function contieneAlguna(texto, claves) {
  const t = ` ${normalizar(texto)} `;
  return claves.some((c) => {
    const k = normalizar(c);
    // Claves cortas (1-2 letras, como "si" o "un") se buscan como palabra completa.
    return k.length <= 3 ? t.includes(` ${k} `) : t.includes(k);
  });
}
