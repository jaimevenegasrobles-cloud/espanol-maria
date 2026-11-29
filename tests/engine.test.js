// Pruebas del motor de conversación por guiones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MotorGuion } from '../js/engine/scripted.js';
import { UNIDADES } from '../js/content/units.js';

const u4 = UNIDADES.find((u) => u.id === 'u4');

test('avanza cuando la respuesta tiene sentido', async () => {
  const m = new MotorGuion({ azar: () => 0 });
  const r0 = await m.iniciar(u4);
  assert.match(r0.texto, /supermercado/);
  const r1 = await m.responder('Sí, hay un supermercado en la esquina');
  assert.equal(r1.avanzo, true);
  assert.equal(r1.correccion, null);
  assert.match(r1.texto, /farmacia/);
});

test('corrige "tiene" por "hay" con amabilidad y sigue', async () => {
  const m = new MotorGuion({ azar: () => 0 });
  await m.iniciar(u4);
  const r = await m.responder('Sí, tiene un supermercado cerca');
  assert.equal(r.avanzo, true);
  assert.equal(r.correccion.id, 'tener-por-haber');
  assert.match(r.texto, /Sí, hay un supermercado cerca/);
});

test('tras 2 intentos sin entender, da la respuesta y avanza', async () => {
  const m = new MotorGuion({ azar: () => 0 });
  await m.iniciar(u4);
  const a = await m.responder('banana');
  assert.equal(a.avanzo, false);
  assert.match(a.texto, /Puedes decir/);
  const b = await m.responder('banana');
  assert.equal(b.avanzo, true);
  assert.match(b.texto, /Se puede decir/);
});

test('todas las unidades se pueden completar con sus propias pistas', async () => {
  for (const u of UNIDADES) {
    const m = new MotorGuion({ azar: () => 0 });
    await m.iniciar(u);
    let r;
    for (const paso of u.conversacion.pasos) {
      r = await m.responder(paso.pista);
      assert.equal(r.avanzo, true, `${u.id}: la pista "${paso.pista}" debería aceptarse`);
      assert.equal(r.correccion, null, `${u.id}: la pista "${paso.pista}" no debería tener errores`);
    }
    assert.equal(r.terminado, true);
  }
});

test('la respuesta correcta de cada trampa existe', () => {
  for (const u of UNIDADES) assert.ok(u.trampa.opciones[u.trampa.correcta]);
});
