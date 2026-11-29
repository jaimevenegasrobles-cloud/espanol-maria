// Contenido de las clases. Cada unidad sigue el mismo molde:
//   palabras     -> tarjetas con audio (es = español, pt = portugués)
//   trampa       -> un error típico de lusohablantes, con mini ejercicio
//   conversacion -> diálogo guiado; "claves" son palabras que esperamos oír
//   fraseDelDia  -> algo para usar hoy en la vida real con Jaime
//
// Para agregar una unidad nueva, copia una existente y cambia el texto.
// El plan completo de 12 unidades está en el documento del plan de clases.

export const UNIDADES = [
  {
    id: 'u1',
    numero: 1,
    titulo: 'Saludos y presentación',
    icono: '👋',
    objetivo: 'Saludar, decir tu nombre y de dónde eres.',
    palabras: [
      { es: 'Hola', pt: 'Oi / Olá', ejemplo: '¡Hola! ¿Cómo estás?' },
      { es: 'Buenos días', pt: 'Bom dia', ejemplo: 'Buenos días, Jaime.' },
      { es: 'Me llamo…', pt: 'Eu me chamo…', ejemplo: 'Me llamo María.' },
      { es: 'Soy de…', pt: 'Sou de…', ejemplo: 'Soy de Brasil.' },
      { es: 'Mucho gusto', pt: 'Muito prazer', ejemplo: 'Mucho gusto, soy María.' },
      { es: '¿Cómo estás?', pt: 'Como você está?', ejemplo: '¿Cómo estás hoy?' },
      { es: 'Bien, gracias', pt: 'Bem, obrigada', ejemplo: 'Bien, gracias. ¿Y tú?' },
      { es: 'Chao', pt: 'Tchau', ejemplo: '¡Chao, nos vemos!' },
    ],
    trampa: {
      titulo: 'Las vocales: cortas y claras',
      explicacion:
        'El español tiene solo 5 vocales y nunca son nasales. "Bien" no suena "bein", y "mucho" termina en una "o" clara, no en "u".',
      pregunta: '¿Cómo se dice "obrigada" en español?',
      opciones: ['Obrigada', 'Gracias', 'Agradecida'],
      correcta: 1,
    },
    conversacion: {
      contexto: 'Conoces a Pablo, un amigo de Jaime, en un cumpleaños.',
      pasos: [
        { bot: '¡Hola! Soy Pablo, amigo de Jaime. ¿Cómo te llamas?', claves: ['me llamo', 'soy', 'mi nombre', 'maria'], pista: 'Me llamo María.' },
        { bot: '¡Mucho gusto! ¿De dónde eres?', claves: ['soy de', 'brasil', 'vengo de', 'de sao', 'de rio'], pista: 'Soy de Brasil.' },
        { bot: '¡Qué bacán! ¿Y cómo estás hoy?', claves: ['bien', 'mal', 'cansada', 'feliz', 'contenta', 'mas o menos'], pista: 'Bien, gracias. ¿Y tú?' },
        { bot: 'Yo también estoy bien, gracias. Bueno, voy a buscar algo para tomar. ¡Nos vemos!', claves: ['chao', 'adios', 'nos vemos', 'hasta luego', 'gracias'], pista: '¡Chao, nos vemos!' },
      ],
      cierre: '¡Excelente, María! Tuviste tu primera conversación completa en español.',
    },
    fraseDelDia: 'Hoy, cuando veas a Jaime, salúdalo con: "¡Hola! ¿Cómo estás?"',
  },
  {
    id: 'u4',
    numero: 4,
    titulo: 'La ciudad',
    icono: '🏙️',
    objetivo: 'Preguntar y decir qué hay en tu barrio y dónde está.',
    palabras: [
      { es: 'Hay', pt: 'Tem / Há', ejemplo: 'Hay un parque cerca.' },
      { es: 'El supermercado', pt: 'O supermercado', ejemplo: 'Hay un supermercado en la esquina.' },
      { es: 'La farmacia', pt: 'A farmácia', ejemplo: '¿Dónde hay una farmacia?' },
      { es: 'La esquina', pt: 'A esquina', ejemplo: 'Está en la esquina.' },
      { es: 'Cerca / Lejos', pt: 'Perto / Longe', ejemplo: 'El banco está cerca.' },
      { es: 'A la derecha', pt: 'À direita', ejemplo: 'Dobla a la derecha.' },
      { es: 'A la izquierda', pt: 'À esquerda', ejemplo: 'Está a la izquierda.' },
      { es: 'La cuadra', pt: 'O quarteirão', ejemplo: 'Camina dos cuadras.' },
    ],
    trampa: {
      titulo: '"Hay", no "tiene"',
      explicacion:
        'En portugués dices "tem um parque aqui". En español, para decir que algo existe, usamos "hay": "Hay un parque aquí". "Tiene" es solo para posesión: "Mi casa tiene un jardín".',
      pregunta: '¿Cuál es correcta?',
      opciones: ['Tiene un banco en mi calle.', 'Hay un banco en mi calle.', 'Tem un banco en mi calle.'],
      correcta: 1,
    },
    conversacion: {
      contexto: 'Una vecina nueva te pregunta por el barrio.',
      pasos: [
        { bot: 'Hola, soy Carmen, la vecina nueva. Disculpa, ¿hay un supermercado cerca?', claves: ['hay', 'si', 'no', 'supermercado', 'cerca', 'esquina'], pista: 'Sí, hay un supermercado en la esquina.' },
        { bot: '¡Qué bueno! ¿Y hay una farmacia?', claves: ['hay', 'farmacia', 'si', 'no', 'cuadra', 'cerca', 'lejos'], pista: 'Sí, hay una farmacia a dos cuadras.' },
        { bot: '¿Y dónde está la farmacia, exactamente?', claves: ['derecha', 'izquierda', 'esquina', 'cuadra', 'al lado', 'frente', 'cerca'], pista: 'Está a la derecha, al lado del banco.' },
        { bot: '¿Qué más hay en el barrio?', claves: ['hay', 'parque', 'banco', 'restaurante', 'panaderia', 'feria', 'escuela'], pista: 'Hay un parque y una panadería muy rica.' },
      ],
      cierre: '¡Muy bien! Ya puedes explicar tu barrio en español.',
    },
    fraseDelDia: 'Pregúntale a Jaime: "¿Hay pan en la casa?"',
  },
  {
    id: 'u6',
    numero: 6,
    titulo: 'Comida y restaurante',
    icono: '🍽️',
    objetivo: 'Pedir en un restaurante y hablar de comida.',
    palabras: [
      { es: 'La carta', pt: 'O cardápio', ejemplo: '¿Me trae la carta, por favor?' },
      { es: 'Quiero…', pt: 'Eu quero…', ejemplo: 'Quiero una empanada.' },
      { es: 'Para tomar', pt: 'Para beber', ejemplo: 'Para tomar, un jugo.' },
      { es: 'La cuenta', pt: 'A conta', ejemplo: 'La cuenta, por favor.' },
      { es: 'Rico / Exquisito', pt: 'Gostoso / Delicioso', ejemplo: '¡Está exquisito!' },
      { es: 'El pulpo', pt: 'O polvo', ejemplo: 'Me gusta el pulpo.' },
      { es: 'El garzón / La garzona', pt: 'O garçom', ejemplo: 'El garzón es muy amable.' },
      { es: 'La propina', pt: 'A gorjeta', ejemplo: 'Dejamos un 10 % de propina.' },
    ],
    trampa: {
      titulo: 'Falsos amigos en la mesa',
      explicacion:
        '"Exquisito" en español es algo delicioso, no algo raro (eso es "extraño"). "Polvo" es "pó"; el animal es "pulpo". Y en portugués "salsa" es perejil; en español "salsa" es "molho".',
      pregunta: 'Si la comida está muy rica, dices:',
      opciones: ['¡Está esquisita!', '¡Está exquisita!', '¡Está gostosa!'],
      correcta: 1,
    },
    conversacion: {
      contexto: 'Estás en un restaurante en Santiago con Jaime. El garzón llega a la mesa.',
      pasos: [
        { bot: 'Buenas noches. ¿Qué van a querer?', claves: ['quiero', 'quisiera', 'me trae', 'para mi', 'un', 'una'], pista: 'Quiero una cazuela, por favor.' },
        { bot: 'Muy bien. ¿Y para tomar?', claves: ['agua', 'jugo', 'vino', 'bebida', 'cerveza', 'cafe', 'te', 'quiero'], pista: 'Para tomar, un jugo de frambuesa.' },
        { bot: '¿Qué tal la comida?', claves: ['rica', 'rico', 'exquisit', 'delicios', 'buena', 'bien', 'me gusta'], pista: '¡Está exquisita, gracias!' },
        { bot: '¿Algo más? ¿Un postre?', claves: ['cuenta', 'no', 'si', 'postre', 'gracias', 'helado'], pista: 'No, gracias. La cuenta, por favor.' },
      ],
      cierre: '¡Perfecto! Pediste toda una comida en español.',
    },
    fraseDelDia: 'En la próxima comida dile a Jaime: "¡Está exquisito!"',
  },
];

export function buscarUnidad(id) {
  return UNIDADES.find((u) => u.id === id);
}
