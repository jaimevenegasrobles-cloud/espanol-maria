// Voz: hablar (texto a voz) y escuchar (voz a texto) con la Web Speech API
// que trae Safari en el iPhone. No necesita internet ni claves.

let vozEspanol = null;

function elegirVoz() {
  if (!('speechSynthesis' in window)) return null;
  const voces = window.speechSynthesis.getVoices();
  // Preferimos español latinoamericano; si no, cualquier español.
  const orden = ['es-CL', 'es-MX', 'es-US', 'es-419', 'es-AR', 'es-CO', 'es-ES'];
  for (const lang of orden) {
    const v = voces.find((x) => x.lang.replace('_', '-') === lang);
    if (v) return v;
  }
  return voces.find((x) => x.lang.startsWith('es')) || null;
}

if ('speechSynthesis' in window) {
  vozEspanol = elegirVoz();
  window.speechSynthesis.onvoiceschanged = () => {
    vozEspanol = elegirVoz();
  };
}

export const puedeHablar = () => 'speechSynthesis' in window;

/** Lee un texto en voz alta. Devuelve una promesa que termina al acabar. */
export function hablar(texto, { lento = false } = {}) {
  return new Promise((resolve) => {
    if (!puedeHablar() || !texto) return resolve();
    window.speechSynthesis.cancel();
    // Quitamos emojis y comillas para que la voz no los lea.
    const limpio = texto.replace(/[«»"]/g, '').replace(/\p{Extended_Pictographic}/gu, '');
    const u = new SpeechSynthesisUtterance(limpio);
    u.lang = vozEspanol ? vozEspanol.lang : 'es-CL';
    if (vozEspanol) u.voice = vozEspanol;
    u.rate = lento ? 0.7 : 0.9; // un poco más lento que lo normal, para aprender
    u.onend = resolve;
    u.onerror = resolve;
    window.speechSynthesis.speak(u);
  });
}

const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;

export const puedeEscuchar = () => !!Reconocimiento;

/**
 * Escucha una frase y devuelve el texto. Rechaza la promesa si hay error
 * (por ejemplo, si María no dio permiso al micrófono).
 */
export function escuchar({ alParcial } = {}) {
  return new Promise((resolve, reject) => {
    if (!Reconocimiento) return reject(new Error('sin-reconocimiento'));
    window.speechSynthesis?.cancel();
    const r = new Reconocimiento();
    r.lang = 'es-CL';
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.continuous = false;
    let final = '';
    r.onresult = (e) => {
      let texto = '';
      for (const res of e.results) texto += res[0].transcript;
      final = texto;
      if (alParcial) alParcial(texto);
    };
    r.onerror = (e) => reject(new Error(e.error || 'error-voz'));
    r.onend = () => resolve(final.trim());
    r.start();
    escuchar.detener = () => r.stop();
  });
}
