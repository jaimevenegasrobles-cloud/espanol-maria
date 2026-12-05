// Utilidades compartidas entre la app y el generador de audio (tools/generar-audio.mjs).
// Ambos deben partir y nombrar las frases EXACTAMENTE igual, para que la app
// encuentre el archivo de audio pregrabado de cada frase.

/** Limpia una frase para usarla como clave: sin comillas, emojis ni espacios dobles. */
export function claveFrase(texto) {
  return String(texto)
    .replace(/[«»"]/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parte un texto en frases (después de . ! ? cuando sigue una nueva oración). */
export function partirFrases(texto) {
  return claveFrase(texto)
    .split(/(?<=[.!?])\s+(?=[¡¿A-ZÁÉÍÓÚÑ])/u)
    .map((f) => f.trim())
    .filter(Boolean);
}

/** Nombre de archivo estable para una frase (hash FNV-1a de 32 bits). */
export function archivoFrase(frase) {
  let h = 0x811c9dc5;
  for (const ch of claveFrase(frase)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${h.toString(16).padStart(8, '0')}.mp3`;
}
