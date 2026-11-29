// "Motor de conversación" intercambiable.
//
// La app solo conoce esta interfaz:
//   const motor = crearMotor(config);
//   const r1 = await motor.iniciar(unidad);       // -> { texto }
//   const r2 = await motor.responder(textoMaria); // -> { texto, correccion, terminado, avanzo }
//
// Hoy usamos el motor "guion" (reglas locales, gratis y sin internet).
// Más adelante se puede usar el motor "claude" sin tocar el resto de la app.

import { MotorGuion } from './scripted.js';
import { MotorClaude } from './claude.js';

export function crearMotor(config = {}) {
  if (config.tipo === 'claude' && config.endpoint) {
    return new MotorClaude({ endpoint: config.endpoint, respaldo: new MotorGuion() });
  }
  return new MotorGuion();
}
