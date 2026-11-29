// Pruebas del detector de errores. Se corren con: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectarError, correccionAmable } from '../js/engine/corrections.js';

const casos = [
  // [lo que dice María, id esperado, corrección esperada]
  ['Tiene un parque aquí', 'tener-por-haber', 'Hay un parque aquí'],
  ['¿Dónde tiene una farmacia?', 'tener-por-haber', '¿Dónde hay una farmacia?'],
  ['Tengo comido pollo', 'tener-auxiliar', 'He comido pollo'],
  ['Yo gusto de café', 'gustar', 'Me gusta el café'],
  ['Gusto de bailar', 'gustar', 'Me gusta bailar'],
  ['Voy comer ahora', 'ir-a', 'Voy a comer ahora'],
  ['Estoy profesora', 'ser-profesion', 'Soy profesora'],
  ['La mi casa es grande', 'articulo-posesivo', 'Mi casa es grande'],
  ['Estoy na casa', 'contraccion', 'Estoy en la casa'],
  ['Pásame el sal', 'genero', 'Pásame la sal'],
  ['Fue la viaje más lindo', 'genero', 'Fue el viaje más lindo'],
  ['Comí polvo', 'falso-amigo-pulpo', 'Comí pulpo'],
  ['Obrigada', 'portugues', 'Gracias'],
  ['Eu me llamo María', 'portugues', 'Yo me llamo María'],
  ['Quero un café', 'portugues', 'Quiero un café'],
];

for (const [frase, id, esperado] of casos) {
  test(`detecta "${frase}"`, () => {
    const c = detectarError(frase);
    assert.ok(c, 'debería encontrar un error');
    assert.equal(c.id, id);
    assert.equal(c.corregido, esperado);
  });
}

// Frases correctas: no deben recibir ninguna corrección (evitar corregir de más).
const correctas = [
  'Me llamo María',
  'Hay un parque aquí',
  'Mi casa tiene un jardín',
  'He comido pollo',
  'Tengo helado en la casa',
  'Me gusta el café',
  'Voy a comer',
  'Soy profesora',
  'Estoy cansada',
  'Estoy casada con Jaime',
  'Vamos a mi casa',
  'No, gracias',
  'Tengo dos hijos',
  'Quiero la cuenta, por favor',
  'La sal y el viaje',
  'Mi marido se llama Jaime',
  'Tengo un marido chileno',
];

for (const frase of correctas) {
  test(`no corrige "${frase}"`, () => {
    assert.equal(detectarError(frase), null);
  });
}

test('se elige la corrección más importante', () => {
  const c = detectarError('Obrigada, tiene un banco aquí');
  assert.equal(c.id, 'tener-por-haber');
});

test('la corrección amable nunca dice "error"', () => {
  const c = detectarError('Tiene un parque aquí');
  const msg = correccionAmable(c, () => 0);
  assert.match(msg, /Hay un parque aquí/);
  assert.doesNotMatch(msg, /error|incorrect|mal/i);
});
