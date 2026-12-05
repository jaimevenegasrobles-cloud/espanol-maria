#!/usr/bin/env node
// Genera el audio pregrabado (voz neural) de todas las frases fijas de la app.
//
// Uso:
//   node tools/generar-audio.mjs --contar            # solo cuenta frases y caracteres (sin costo)
//   AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=brazilsouth node tools/generar-audio.mjs --azure
//   ELEVENLABS_API_KEY=... ELEVENLABS_VOICE_ID=... node tools/generar-audio.mjs --elevenlabs
//
// Las claves se leen de variables de entorno y NUNCA se guardan en el repositorio.
// Crea audio/<hash>.mp3 y audio/indice.json. Las frases ya grabadas no se vuelven a pedir.

import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { UNIDADES } from '../js/content/units.js';
import { FRASES_FIJAS } from '../js/engine/scripted.js';
import { ANIMOS } from '../js/engine/corrections.js';
import { partirFrases, archivoFrase, claveFrase } from '../js/frases.js';

const CARPETA = new URL('../audio/', import.meta.url);

/** Todo lo que la app dice con texto fijo. */
export function textosFijos() {
  const t = [];
  for (const u of UNIDADES) {
    for (const p of u.palabras) t.push(`${p.es}. ${p.ejemplo}`);
    t.push(u.trampa.explicacion, `¡Exacto! ${u.trampa.opciones[u.trampa.correcta]}`);
    for (const paso of u.conversacion.pasos) {
      t.push(paso.bot, `Se puede decir: «${paso.pista}».`, `Puedes decir, por ejemplo: «${paso.pista}».`);
    }
    t.push(u.conversacion.cierre, u.fraseDelDia);
  }
  t.push(...FRASES_FIJAS, ...ANIMOS);
  t.push('Hola, María. ¿Cómo estás? Hoy vamos a practicar español juntos.', '¡Perfecto! Usaré esta voz.');
  const frases = new Set();
  for (const texto of t) for (const f of partirFrases(texto)) frases.add(claveFrase(f));
  return [...frases];
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// El plan gratis de Azure (F0) acepta unas 20 peticiones por minuto.
// Por eso esperamos un poco entre frases y, si Azure pide calma (429), reintentamos.
const PAUSA_AZURE_MS = Number(process.env.AZURE_PAUSA_MS ?? 3200);
const REINTENTOS = 6;

async function conReintentos(pedir) {
  for (let intento = 1; ; intento += 1) {
    const res = await pedir();
    if (res.ok || intento >= REINTENTOS || !(res.status === 429 || res.status >= 500)) return res;
    const segundos = Number(res.headers.get('retry-after')) || 10 * intento;
    console.log(`  Azure pidió esperar (${res.status}). Reintento ${intento} en ${segundos} s…`);
    await res.arrayBuffer().catch(() => {});
    await esperar(segundos * 1000);
  }
}

async function azure(frase) {
  const { AZURE_SPEECH_KEY: clave, AZURE_SPEECH_REGION: region } = process.env;
  const voz = process.env.AZURE_VOICE || 'es-CL-CatalinaNeural';
  if (!clave || !region) throw new Error('Faltan AZURE_SPEECH_KEY y AZURE_SPEECH_REGION');
  const ssml = frase === null
    ? `<speak version="1.0" xml:lang="es-CL"><voice name="${voz}"><break time="200ms"/></voice></speak>`
    : `<speak version="1.0" xml:lang="es-CL"><voice name="${voz}"><prosody rate="-8%">${esc(frase)}</prosody></voice></speak>`;
  await esperar(PAUSA_AZURE_MS);
  const res = await conReintentos(() => fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': clave,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'espanol-maria',
    },
    body: ssml,
  }));
  if (!res.ok) throw new Error(`Azure respondió ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

async function elevenlabs(frase) {
  const { ELEVENLABS_API_KEY: clave, ELEVENLABS_VOICE_ID: voz } = process.env;
  if (!clave || !voz) throw new Error('Faltan ELEVENLABS_API_KEY y ELEVENLABS_VOICE_ID');
  if (frase === null) frase = '...';
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': clave, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: frase, model_id: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2', language_code: 'es' }),
  });
  if (!res.ok) throw new Error(`ElevenLabs respondió ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

async function existe(url) {
  try {
    await access(url);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const frases = textosFijos();
  const caracteres = frases.reduce((n, f) => n + f.length, 0);
  console.log(`${frases.length} frases, ${caracteres} caracteres en total.`);
  if (process.argv.includes('--contar')) return;

  const proveedor = process.argv.includes('--elevenlabs') ? elevenlabs : process.argv.includes('--azure') ? azure : null;
  if (!proveedor) throw new Error('Indica --azure, --elevenlabs o --contar');

  await mkdir(CARPETA, { recursive: true });
  let anterior = { frases: {} };
  try {
    anterior = JSON.parse(await readFile(new URL('indice.json', CARPETA), 'utf8'));
  } catch {
    /* primera vez */
  }

  if (!(await existe(new URL('silencio.mp3', CARPETA)))) {
    await writeFile(new URL('silencio.mp3', CARPETA), await proveedor(null));
  }

  const indice = { voz: process.argv.includes('--elevenlabs') ? 'elevenlabs' : (process.env.AZURE_VOICE || 'es-CL-CatalinaNeural'), frases: {} };
  let nuevas = 0;
  for (const frase of frases) {
    const archivo = archivoFrase(frase);
    indice.frases[frase] = archivo;
    if (anterior.frases?.[frase] === archivo && (await existe(new URL(archivo, CARPETA)))) continue;
    process.stdout.write(`Grabando: ${frase}\n`);
    await writeFile(new URL(archivo, CARPETA), await proveedor(frase));
    nuevas += 1;
  }
  await writeFile(new URL('indice.json', CARPETA), `${JSON.stringify(indice, null, 2)}\n`);
  console.log(`Listo: ${nuevas} frases nuevas grabadas, ${frases.length} en el índice.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
