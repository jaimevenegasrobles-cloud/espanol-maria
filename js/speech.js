// Voz: hablar (texto a voz) y escuchar (voz a texto) con la Web Speech API
// que trae Safari en el iPhone. No necesita internet ni claves.
//
// Particularidades del iPhone que este archivo resuelve:
// 1. Safari solo permite sonido después de que la persona toca la pantalla.
//    Por eso "desbloqueamos" la voz en el primer toque (desbloquearAudio).
// 2. Si se llama a speak() justo después de cancel(), iOS a veces lo ignora.
//    Por eso esperamos un instante entre ambos.
// 3. iOS puede "olvidar" una frase en curso si nadie guarda una referencia
//    a ella; la guardamos en `fraseActual`.
// 4. En modo silencio (interruptor lateral) la voz de las páginas web NO
//    suena. No se puede detectar directamente, así que si la voz no empieza
//    en unos segundos avisamos con `alSinSonido`.

import { partirFrases } from './frases.js';

const sintesis = 'speechSynthesis' in window ? window.speechSynthesis : null;
let vozEspanol = null;
let fraseActual = null;
let desbloqueado = false;
let alSinSonido = null;

const CLAVE_VOZ = 'espanol-maria:voz';
const REGIONES = ['es-CL', 'es-MX', 'es-US', 'es-419', 'es-AR', 'es-CO', 'es-ES'];
// Voces "de personaje" de iOS: suenan raras para aprender, las dejamos al final.
const NOVEDAD = /\b(eddy|flo|grandma|grandpa|abuel[ao]|reed|rocko|sandy|shelley|bad news|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|bahh|fred|junior|kathy|ralph)\b/i;

/** Puntaje de calidad: Premium > Mejorada > normal; Latinoamérica antes que España. */
function puntaje(v) {
  let p = 0;
  if (/premium/i.test(v.name)) p += 100;
  else if (/enhanced|mejorad/i.test(v.name)) p += 60;
  if (NOVEDAD.test(v.name)) p -= 200;
  const i = REGIONES.indexOf(v.lang.replace('_', '-'));
  p += i === -1 ? 0 : 10 - i;
  if (v.localService) p += 1;
  return p;
}

/** Voces en español disponibles, de la mejor a la peor. */
export function listarVoces() {
  if (!sintesis) return [];
  return sintesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('es'))
    .sort((a, b) => puntaje(b) - puntaje(a));
}

function vozGuardada() {
  try {
    return localStorage.getItem(CLAVE_VOZ);
  } catch {
    return null;
  }
}

function elegirVoz() {
  const voces = listarVoces();
  const guardada = vozGuardada();
  return voces.find((v) => v.voiceURI === guardada) || voces[0] || null;
}

/** María elige una voz en la pantalla "Voz". */
export function usarVoz(voiceURI) {
  try {
    localStorage.setItem(CLAVE_VOZ, voiceURI);
  } catch {
    /* sin almacenamiento: se usa igual durante esta sesión */
  }
  vozEspanol = listarVoces().find((v) => v.voiceURI === voiceURI) || vozEspanol;
}

export const vozActual = () => vozEspanol;

if (sintesis) {
  vozEspanol = elegirVoz();
  // En iOS la lista de voces llega un poco después de abrir la app.
  sintesis.addEventListener?.('voiceschanged', () => {
    vozEspanol = elegirVoz();
  });
}

export const puedeHablar = () => !!sintesis;

/** Se llama con el primer toque en la pantalla: habilita el sonido en iOS. */
export function desbloquearAudio() {
  if (desbloqueado || !sintesis) return;
  desbloqueado = true;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  u.lang = 'es-CL';
  sintesis.speak(u);
  if (!vozEspanol) vozEspanol = elegirVoz();
  // iOS también exige un toque para el reproductor de audio: lo "despertamos" con silencio.
  if (reproductor && indice.size) {
    reproductor.src = 'audio/silencio.mp3';
    reproductor.play().catch(() => {});
  }
}

/** Registra qué hacer si la voz no logra sonar (por ejemplo, modo silencio). */
export function siNoSuena(fn) {
  alSinSonido = fn;
}

/** Detiene cualquier voz en curso. */
export function callar() {
  turno += 1;
  try {
    reproductor?.pause();
  } catch {
    /* nada sonando */
  }
  fraseActual = null;
  if (sintesis && (sintesis.speaking || sintesis.pending)) sintesis.cancel();
}

/** Lee un texto con la voz del iPhone (respaldo cuando no hay audio pregrabado). */
function hablarSintesis(texto, { lento = false } = {}) {
  return new Promise((resolve) => {
    if (!sintesis || !texto) return resolve();
    // Quitamos emojis y comillas para que la voz no los lea.
    const limpio = texto.replace(/[«»"]/g, '').replace(/\p{Extended_Pictographic}/gu, '').trim();
    if (!limpio) return resolve();

    const ocupado = sintesis.speaking || sintesis.pending;
    if (ocupado) sintesis.cancel();

    const u = new SpeechSynthesisUtterance(limpio);
    u.lang = vozEspanol ? vozEspanol.lang : 'es-CL';
    try {
      if (vozEspanol) u.voice = vozEspanol;
    } catch {
      /* voz no disponible: se usa la voz por defecto del idioma */
    }
    u.rate = lento ? 0.7 : 0.9; // un poco más lento que lo normal, para aprender
    fraseActual = u;

    let empezo = false;
    let terminado = false;
    const fin = () => {
      if (terminado) return;
      terminado = true;
      clearTimeout(vigilante);
      if (fraseActual === u) fraseActual = null;
      resolve();
    };
    u.onstart = () => {
      empezo = true;
    };
    u.onend = fin;
    u.onerror = fin;

    // Si en 2,5 s no empezó a sonar, avisamos y no dejamos la app esperando.
    const vigilante = setTimeout(() => {
      if (!empezo && fraseActual === u) {
        alSinSonido?.();
        fin();
      }
    }, 2500);

    const decir = () => {
      if (fraseActual !== u) return fin();
      sintesis.resume?.();
      sintesis.speak(u);
    };
    // Sin nada sonando, hablamos de inmediato (dentro del toque, como exige iOS).
    // Si había algo sonando, esperar un instante tras cancel() evita que iOS ignore la frase.
    if (ocupado) setTimeout(decir, 120);
    else decir();
  });
}

// ---------- Audio pregrabado (voz neural) ----------
// Si existe audio/indice.json (lo crea tools/generar-audio.mjs), las frases
// fijas se reproducen con la grabación de alta calidad. Lo que no esté
// grabado (por ejemplo, las correcciones) se lee con la voz del iPhone.

const reproductor = typeof Audio !== 'undefined' ? new Audio() : null;
const indice = new Map();
let turno = 0;

export const cargaAudio = (async () => {
  try {
    const res = await fetch('audio/indice.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const datos = await res.json();
    for (const [frase, archivo] of Object.entries(datos.frases || {})) indice.set(frase, archivo);
  } catch {
    /* sin audio pregrabado: se usa la voz del iPhone */
  }
})();

export const tieneAudioPregrabado = () => indice.size > 0;

function reproducir(archivo, { lento = false } = {}) {
  return new Promise((resolve) => {
    if (!reproductor) return resolve(false);
    let listo = false;
    const fin = (ok) => {
      if (listo) return;
      listo = true;
      reproductor.onended = reproductor.onerror = null;
      resolve(ok);
    };
    reproductor.onended = () => fin(true);
    reproductor.onerror = () => fin(false);
    reproductor.src = `audio/${archivo}`;
    reproductor.preservesPitch = true;
    reproductor.playbackRate = lento ? 0.75 : 1;
    reproductor.play().catch(() => fin(false));
  });
}

/** Lee un texto en voz alta. Devuelve una promesa que termina al acabar. */
export async function hablar(texto, opciones = {}) {
  callar();
  const mio = turno;
  const frases = partirFrases(texto || '');
  if (!frases.length) return;
  if (!frases.some((f) => indice.has(f))) return hablarSintesis(texto, opciones);
  for (const frase of frases) {
    if (mio !== turno) return; // alguien pidió callar o hablar otra cosa
    if (indice.has(frase) && (await reproducir(indice.get(frase), opciones))) continue;
    if (mio !== turno) return;
    await hablarSintesis(frase, opciones);
  }
}

const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
let reconocimientoActual = null;

export const puedeEscuchar = () => !!Reconocimiento;

/** ¿La app está abierta desde el ícono de la pantalla de inicio? */
export const desdeIcono = () =>
  window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;

/** Detiene el micrófono si está escuchando. */
export function dejarDeEscuchar() {
  try {
    reconocimientoActual?.stop();
  } catch {
    /* ya estaba detenido */
  }
}

/**
 * Escucha una frase y devuelve el texto. Rechaza la promesa con un código
 * de error ('not-allowed', 'service-not-allowed', 'no-speech', etc.).
 */
export function escuchar({ alParcial } = {}) {
  return new Promise((resolve, reject) => {
    if (!Reconocimiento) return reject(new Error('sin-reconocimiento'));
    callar();
    let r;
    try {
      r = new Reconocimiento();
    } catch {
      return reject(new Error('sin-reconocimiento'));
    }
    reconocimientoActual = r;
    r.lang = 'es-CL';
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.continuous = false;
    let final = '';
    let fallo = null;
    // Por si iOS nunca avisa que terminó: cortamos a los 12 segundos.
    const limite = setTimeout(() => dejarDeEscuchar(), 12000);
    r.onresult = (e) => {
      let texto = '';
      for (const res of e.results) texto += res[0].transcript;
      final = texto;
      alParcial?.(texto);
    };
    r.onerror = (e) => {
      fallo = e.error || 'error-voz';
    };
    r.onend = () => {
      clearTimeout(limite);
      reconocimientoActual = null;
      if (fallo && !final) reject(new Error(fallo));
      else resolve(final.trim());
    };
    try {
      r.start();
    } catch (e) {
      clearTimeout(limite);
      reject(new Error(e?.name === 'NotAllowedError' ? 'not-allowed' : 'error-voz'));
    }
  });
}

/** Mensaje claro, para María, según el error del micrófono. */
export function mensajeErrorMicrofono(codigo) {
  const dictado = 'Mientras tanto, toca el cuadro de texto y usa el 🎤 del teclado del iPhone para dictar.';
  switch (codigo) {
    case 'not-allowed':
    case 'service-not-allowed':
      return (
        'El iPhone no dejó usar el micrófono. Revisa en Ajustes: Safari › Micrófono › Permitir, ' +
        'y General › Teclado › Activar Dictado.' +
        (desdeIcono() ? ' Si sigue sin funcionar, abre la app desde Safari en vez del ícono.' : '') +
        ` ${dictado}`
      );
    case 'no-speech':
      return 'No escuché nada. Toca 🎤 y habla cerca del teléfono.';
    case 'audio-capture':
      return `No encontré el micrófono. ${dictado}`;
    case 'network':
      return `El reconocimiento de voz necesita internet. ${dictado}`;
    default:
      return `No pude escucharte. ${dictado}`;
  }
}
