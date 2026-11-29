// Detector de errores típicos de una hablante de portugués.
//
// Cómo funciona (en simple): cada "regla" busca un patrón en lo que dijo María.
// Si lo encuentra, propone la frase corregida y una explicación corta y amable.
// Se devuelve SOLO la corrección más importante (la de menor "prioridad"),
// para no abrumarla con muchas correcciones a la vez.

const PARTICIPIOS_FALSOS = new Set([
  'helado', 'pescado', 'pecado', 'mercado', 'lado', 'cuidado', 'vestido',
  'sentido', 'partido', 'marido', 'resfriado', 'apellido', 'ruido', 'sonido',
  'pasado', 'estado', 'soldado', 'abogado', 'amigo', 'empleado', 'cansado',
]);

// Palabras en portugués que se cuelan al hablar español.
const PORTUGUES = {
  oi: 'hola', obrigada: 'gracias', obrigado: 'gracias', tchau: 'chao',
  sim: 'sí', 'não': 'no', nao: 'no', muito: 'muy', muita: 'mucha',
  bom: 'bueno', boa: 'buena', eu: 'yo', 'você': 'tú', voce: 'tú',
  quero: 'quiero', queres: 'quieres', pode: 'puede', posso: 'puedo',
  tenho: 'tengo', sou: 'soy', estou: 'estoy', gosto: 'me gusta',
  'também': 'también', tambem: 'también', agora: 'ahora', 'então': 'entonces',
  com: 'con', uma: 'una', um: 'un', coisa: 'cosa', conta: 'cuenta',
  'garçom': 'garzón', garcom: 'garzón', 'cardápio': 'carta', cardapio: 'carta',
  'cadê': 'dónde está', onde: 'dónde', aqui: 'aquí', mais: 'más',
  hoje: 'hoy', amanha: 'mañana', 'amanhã': 'mañana', ontem: 'ayer',
  podo: 'puedo', bem: 'bien', 'está bem': 'está bien', legal: 'genial',
};

// Sustantivos cuyo género cambia entre portugués y español.
const GENERO = {
  sal: 'la', leche: 'la', nariz: 'la', sangre: 'la', sonrisa: 'la', costumbre: 'la',
  viaje: 'el', dolor: 'el', mensaje: 'el', puente: 'el', color: 'el', equipo: 'el',
  garaje: 'el', paisaje: 'el', origen: 'el', 'árbol': 'el', arbol: 'el',
};

const PROFESIONES = [
  'profesora', 'profesor', 'médica', 'medica', 'doctora', 'enfermera', 'abogada',
  'ingeniera', 'estudiante', 'brasileña', 'brasilena', 'brasileño', 'chilena',
  'chileno', 'dentista', 'secretaria', 'vendedora', 'cocinera', 'arquitecta',
];

const POSESIVOS_PRONOMBRE = { tengo: 'he', tienes: 'has', tiene: 'ha', tenemos: 'hemos', tienen: 'han' };

/** Reglas, de más importante (1) a menos importante. */
export const REGLAS = [
  {
    id: 'tener-por-haber',
    prioridad: 1,
    titulo: '"Hay" para decir que algo existe',
    // "Tiene un banco aquí", "¿Dónde tiene una farmacia?"
    patron: /(^|[¿¡,.]\s*|\b(?:d[oó]nde|aqu[ií]|ac[aá]|all[ií]|cerca)\s+)tienen?\s+(un|una|unos|unas|mucho|mucha|muchos|muchas|dos|tres|varios|varias)\b/i,
    corregir: (t) => t.replace(/\btienen?\s+(?=(un|una|unos|unas|mucho|mucha|muchos|muchas|dos|tres|varios|varias)\b)/i, 'hay '),
    explicacion: 'Para decir que algo existe usamos "hay" (en portugués, "tem").',
  },
  {
    id: 'tener-auxiliar',
    prioridad: 1,
    titulo: '"He" + participio para el pasado reciente',
    patron: /\b(tengo|tienes|tiene|tenemos|tienen)\s+([a-záéíóúñ]+(?:ado|ido))\b/i,
    filtro: (m) => !PARTICIPIOS_FALSOS.has(m[2].toLowerCase()),
    corregir: (t, m) => t.replace(m[0], `${POSESIVOS_PRONOMBRE[m[1].toLowerCase()]} ${m[2]}`),
    explicacion: 'En español el pasado compuesto se hace con "haber": he comido, has visto.',
  },
  {
    id: 'gustar',
    prioridad: 2,
    titulo: '"Me gusta" en vez de "gusto de"',
    patron: /\b(?:yo\s+)?gusto\s+(?:mucho\s+)?d(?:e|el|a|o)\b\s*/i,
    corregir: (t, m) => {
      const resto = t.slice(m.index + m[0].length);
      const art = /^(el|la|los|las)\b/i.test(resto) || /^[a-záéíóúñ]+r\b/i.test(resto) ? '' : 'el ';
      const del = /d(el|o)\b/i.test(m[0]) ? 'el ' : art;
      return (t.slice(0, m.index) + 'me gusta ' + del + resto).replace(/\s+/g, ' ').trim();
    },
    explicacion: 'Decimos "me gusta" + la cosa, sin "de": me gusta el café.',
  },
  {
    id: 'ir-a',
    prioridad: 2,
    titulo: '"Ir a" + verbo',
    patron: /\b(voy|vas|va|vamos|van)\s+(?!a\b)([a-záéíóúñ]+(?:ar|er|ir))\b/i,
    corregir: (t, m) => t.replace(m[0], `${m[1]} a ${m[2]}`),
    explicacion: 'Para planes usamos "ir a" + verbo: voy a comer.',
  },
  {
    id: 'ser-profesion',
    prioridad: 2,
    titulo: '"Soy" para la profesión y el origen',
    patron: new RegExp(`\\b(estoy|est[aá]s|est[aá])\\s+(${PROFESIONES.join('|')})\\b`, 'i'),
    corregir: (t, m) => {
      const ser = { estoy: 'soy', 'estás': 'eres', estas: 'eres', 'está': 'es', esta: 'es' };
      return t.replace(m[1], ser[m[1].toLowerCase()] || 'soy');
    },
    explicacion: 'Para la profesión o el origen usamos "ser": soy profesora, soy brasileña.',
  },
  {
    id: 'articulo-posesivo',
    prioridad: 3,
    titulo: 'Sin artículo antes de "mi", "tu", "su"',
    patron: /\b(la|el|las|los)\s+(mi|mis|tu|tus|su|sus)\s+(?=[a-záéíóúñ])/i,
    corregir: (t, m) => t.replace(m[0], `${m[2]} `),
    explicacion: 'En español no se pone "la" antes de "mi": mi casa (no "la mi casa").',
  },
  {
    id: 'contraccion',
    prioridad: 3,
    titulo: 'En español no se contrae "en + la"',
    patron: /\b(na|nas|no|nos|numa|num|do|dos|da|das)\s+(casa|ciudad|playa|calle|escuela|oficina|cocina|trabajo|banco|parque|centro|mercado|restaurante|supermercado|barrio)\b/i,
    // "dos" es un número válido; "no" al inicio suele ser una negación ("No, casa no").
    filtro: (m) => m[1].toLowerCase() !== 'dos' && !(m.index === 0 && /^nos?$/i.test(m[1])),
    corregir: (t, m) => {
      const mapa = { na: 'en la', nas: 'en las', no: 'en el', nos: 'en los', numa: 'en una', num: 'en un', do: 'del', dos: 'de los', da: 'de la', das: 'de las' };
      return t.replace(m[0], `${mapa[m[1].toLowerCase()]} ${m[2]}`);
    },
    explicacion: 'En español decimos "en la casa", "en el banco", "de la playa".',
  },
  {
    id: 'genero',
    prioridad: 4,
    titulo: 'Género distinto al portugués',
    patron: new RegExp(`(?<!\\p{L})(el|la|un|una)\\s+(${Object.keys(GENERO).join('|')})(?!\\p{L})`, 'iu'),
    filtro: (m) => {
      const correcto = GENERO[m[2].toLowerCase()];
      const art = m[1].toLowerCase();
      const fem = art === 'la' || art === 'una';
      return (correcto === 'la') !== fem;
    },
    corregir: (t, m) => {
      const correcto = GENERO[m[2].toLowerCase()];
      const indef = /^un/i.test(m[1]);
      const art = correcto === 'la' ? (indef ? 'una' : 'la') : (indef ? 'un' : 'el');
      return t.replace(m[0], `${art} ${m[2]}`);
    },
    explicacion: null, // se arma con la palabra concreta
  },
  {
    id: 'falso-amigo-pulpo',
    prioridad: 4,
    titulo: 'Falso amigo: "polvo"',
    patron: /\b(com[ií]|como|comer|quiero|pido|me gusta)\s+(el\s+|un\s+)?polvo\b/i,
    corregir: (t) => t.replace(/\bpolvo\b/i, 'pulpo'),
    explicacion: 'El animal del mar es "pulpo". "Polvo" en español es "pó".',
  },
  {
    id: 'falso-amigo-embarazada',
    prioridad: 5,
    tipo: 'consejo',
    titulo: 'Falso amigo: "embarazada"',
    patron: /\bestoy\s+(muy\s+)?embarazada\b/i,
    corregir: (t) => t.replace(/embarazada/i, 'avergonzada'),
    explicacion: 'Ojo: "embarazada" significa "grávida". Si querías decir que sentías vergüenza, es "avergonzada".',
  },
  {
    id: 'portugues',
    prioridad: 5,
    titulo: 'Palabra en portugués',
    patron: new RegExp(`(?<![a-záéíóúñãõâêôç])(${Object.keys(PORTUGUES).sort((a, b) => b.length - a.length).join('|')})(?![a-záéíóúñãõâêôç])`, 'i'),
    corregir: (t, m) => t.replace(m[0], PORTUGUES[m[1].toLowerCase()]),
    explicacion: null,
  },
];

function capitalizar(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Busca el error más importante en una frase.
 * @param {string} texto lo que dijo o escribió María
 * @returns {null | {id, titulo, original, corregido, explicacion, tipo}}
 */
export function detectarError(texto) {
  if (!texto || !texto.trim()) return null;
  const t = texto.trim();
  const encontrados = [];
  for (const regla of REGLAS) {
    const m = t.match(regla.patron);
    if (!m) continue;
    if (regla.filtro && !regla.filtro(m, t)) continue;
    let corregido = regla.corregir(t, m);
    let explicacion = regla.explicacion;
    if (regla.id === 'genero') {
      const palabra = m[2].toLowerCase();
      explicacion = `En español "${palabra}" es ${GENERO[palabra] === 'la' ? 'femenino: la' : 'masculino: el'} ${palabra}.`;
    }
    if (regla.id === 'portugues') {
      explicacion = `"${m[1]}" es portugués. En español decimos "${PORTUGUES[m[1].toLowerCase()]}".`;
    }
    encontrados.push({
      id: regla.id,
      prioridad: regla.prioridad,
      titulo: regla.titulo,
      tipo: regla.tipo || 'correccion',
      original: t,
      corregido: capitalizar(corregido),
      explicacion,
    });
  }
  if (!encontrados.length) return null;
  encontrados.sort((a, b) => a.prioridad - b.prioridad);
  return encontrados[0];
}

/** Frases de ánimo para acompañar una corrección (nunca decimos "error"). */
export const ANIMOS = ['¡Casi!', '¡Muy bien!', '¡Se entiende perfecto!', '¡Bien!', '¡Vas muy bien!'];

export function correccionAmable(c, azar = Math.random) {
  if (!c) return '';
  if (c.tipo === 'consejo') return `${c.explicacion}`;
  const animo = ANIMOS[Math.floor(azar() * ANIMOS.length)];
  return `${animo} Se dice: «${c.corregido}». ${c.explicacion}`;
}
