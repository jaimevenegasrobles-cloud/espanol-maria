// Pruebas de la elección automática de voz (simulando las voces del iPhone).
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('prefiere Francisca (Chile, Mejorada) sobre Paulina (México, Mejorada) y voces básicas', async () => {
  const voces = [
    { name: 'Paulina', lang: 'es-MX', voiceURI: 'com.apple.voice.compact.es-MX.Paulina', localService: true },
    { name: 'Paulina (Mejorada)', lang: 'es-MX', voiceURI: 'com.apple.voice.enhanced.es-MX.Paulina', localService: true },
    { name: 'Francisca', lang: 'es-CL', voiceURI: 'com.apple.voice.enhanced.es-CL.Francisca', localService: true },
    { name: 'Eddy (Español (México))', lang: 'es-MX', voiceURI: 'com.apple.eloquence.es-MX.Eddy', localService: true },
    { name: 'Samantha', lang: 'en-US', voiceURI: 'com.apple.voice.compact.en-US.Samantha', localService: true },
  ];
  globalThis.window = { speechSynthesis: { getVoices: () => voces, addEventListener() {} }, navigator: {} };
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  const { listarVoces, vozActual, esAltaCalidad } = await import('../js/speech.js');
  const orden = listarVoces().map((v) => v.voiceURI);
  assert.equal(orden[0], 'com.apple.voice.enhanced.es-CL.Francisca');
  assert.equal(orden[1], 'com.apple.voice.enhanced.es-MX.Paulina');
  assert.equal(orden.at(-1), 'com.apple.eloquence.es-MX.Eddy');
  assert.ok(!orden.some((u) => u.includes('en-US')));
  assert.equal(vozActual().name, 'Francisca');
  assert.ok(esAltaCalidad(vozActual()));
});
