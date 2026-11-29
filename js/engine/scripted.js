// Motor de conversación con guiones y reglas locales.
// Sigue los pasos del diálogo de la unidad, corrige con amabilidad
// y nunca deja a María "atascada": tras 2 intentos le da la respuesta y sigue.

import { detectarError, correccionAmable } from './corrections.js';
import { contieneAlguna } from './text.js';

const ELOGIOS = ['¡Muy bien!', '¡Perfecto!', '¡Excelente!', '¡Qué bien lo dijiste!', '¡Eso es!'];

/** Frases fijas del motor (para grabarlas con voz neural: tools/generar-audio.mjs). */
export const FRASES_FIJAS = [...ELOGIOS, 'Mmm, no te entendí bien.', 'No te preocupes.', '¡Sigamos!'];
const MAX_INTENTOS = 2;

export class MotorGuion {
  constructor({ azar = Math.random } = {}) {
    this.azar = azar;
  }

  async iniciar(unidad) {
    this.unidad = unidad;
    this.paso = 0;
    this.intentos = 0;
    return { texto: this.pasoActual().bot, terminado: false };
  }

  pasoActual() {
    return this.unidad.conversacion.pasos[this.paso];
  }

  elogio() {
    return ELOGIOS[Math.floor(this.azar() * ELOGIOS.length)];
  }

  // Pasa al siguiente paso y devuelve lo que dice la app a continuación.
  avanzar() {
    this.paso += 1;
    this.intentos = 0;
    const siguiente = this.pasoActual();
    return siguiente ? { texto: siguiente.bot, terminado: false } : { texto: this.unidad.conversacion.cierre, terminado: true };
  }

  async responder(textoMaria) {
    const paso = this.pasoActual();
    if (!paso) return { texto: this.unidad.conversacion.cierre, terminado: true, correccion: null, avanzo: false };

    const correccion = detectarError(textoMaria);
    // Evaluamos la frase ya corregida: si la idea es correcta, avanzamos igual.
    const evaluar = correccion ? correccion.corregido : textoMaria;
    const entendio = contieneAlguna(evaluar, paso.claves);

    if (entendio) {
      const previo = correccion ? correccionAmable(correccion, this.azar) : this.elogio();
      const sig = this.avanzar();
      return { texto: `${previo} ${sig.texto}`, terminado: sig.terminado, correccion, avanzo: true };
    }

    this.intentos += 1;
    if (this.intentos < MAX_INTENTOS) {
      const nota = correccion ? `${correccionAmable(correccion, this.azar)} ` : '';
      return {
        texto: `${nota}Mmm, no te entendí bien. Puedes decir, por ejemplo: «${paso.pista}». ${paso.bot}`,
        terminado: false,
        correccion,
        avanzo: false,
      };
    }

    const sig = this.avanzar();
    return {
      texto: `No te preocupes. Se puede decir: «${paso.pista}». ¡Sigamos! ${sig.texto}`,
      terminado: sig.terminado,
      correccion,
      avanzo: true,
    };
  }
}
