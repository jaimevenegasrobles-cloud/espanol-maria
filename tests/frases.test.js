import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partirFrases, archivoFrase, claveFrase } from '../js/frases.js';

test('parte un mensaje del motor en frases', () => {
  assert.deepEqual(
    partirFrases('¡Casi! Se dice: «Hay un parque aquí». Para decir que algo existe usamos "hay". ¿Y hay una farmacia?'),
    ['¡Casi!', 'Se dice: Hay un parque aquí.', 'Para decir que algo existe usamos hay.', '¿Y hay una farmacia?'],
  );
});

test('no parte dentro de una palabra con punto como "Sí, gracias."', () => {
  assert.deepEqual(partirFrases('Bien, gracias. ¿Y tú?'), ['Bien, gracias.', '¿Y tú?']);
});

test('el nombre del archivo es estable e ignora comillas y espacios', () => {
  assert.equal(archivoFrase('Hola,  María'), archivoFrase('«Hola, María»'));
  assert.match(archivoFrase('Hola'), /^[0-9a-f]{8}\.mp3$/);
  assert.equal(claveFrase(' «Hola» 👋 '), 'Hola');
});
