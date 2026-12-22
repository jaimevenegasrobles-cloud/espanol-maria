// La app: pantallas y flujo de cada clase.
// Pantallas: inicio (lista de unidades) -> clase (palabras, trampa,
// conversación, cierre) -> avance (estadísticas).

import { UNIDADES, buscarUnidad } from './content/units.js';
import { crearMotor } from './engine/index.js';
import { REGLAS } from './engine/corrections.js';
import {
  hablar, callar, escuchar, dejarDeEscuchar, puedeEscuchar, puedeHablar,
  desbloquearAudio, audioListo, siNoSuena, mensajeErrorMicrofono, listarVoces, usarVoz, vozActual,
  cargaAudio, cantidadFrasesGrabadas, hablarConVozDelIphone,
} from './speech.js';
import * as progreso from './progress.js';

const app = document.getElementById('app');

// Configuración del motor. Para activar Claude en el futuro:
//   { tipo: 'claude', endpoint: 'https://tu-servidor.example/conversar' }
const CONFIG_MOTOR = { tipo: 'guion' };

const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content;
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function pintar(contenido) {
  app.replaceChildren(contenido);
  window.scrollTo(0, 0);
}

// ---------- Inicio ----------
function pantallaInicio() {
  const r = progreso.resumen();
  const siguiente = UNIDADES.find((u) => !r.unidades[u.id]) || UNIDADES[0];
  const tarjetas = UNIDADES.map((u) => {
    const hecha = r.unidades[u.id];
    return `<button class="unidad ${hecha ? 'hecha' : ''}" data-unidad="${u.id}">
      <span class="icono">${u.icono}</span>
      <span class="unidad-texto"><strong>Unidad ${u.numero}: ${esc(u.titulo)}</strong><small>${esc(u.objetivo)}</small></span>
      <span class="estado">${hecha ? '✓' : '›'}</span>
    </button>`;
  }).join('');

  pintar(h(`
    <header class="cabecera">
      <h1>¡Hola, María!</h1>
      <p>${r.racha > 0 ? `🔥 ${r.racha} ${r.racha === 1 ? 'día' : 'días'} seguidos` : 'Hoy es un buen día para empezar.'}</p>
    </header>
    <button class="boton principal" id="seguir">Seguir: Unidad ${siguiente.numero} ${siguiente.icono}</button>
    <h2>Unidades</h2>
    <div class="lista">${tarjetas}</div>
    <div class="fila-botones">
      <button class="boton secundario" id="avance">📈 Mi avance</button>
      <button class="boton secundario" id="voz">🗣️ Voz</button>
    </div>
  `));
  app.querySelector('#voz').onclick = () => irA('#/voz');
  app.querySelector('#seguir').onclick = () => irA(`#/clase/${siguiente.id}`);
  app.querySelector('#avance').onclick = () => irA('#/avance');
  app.querySelectorAll('[data-unidad]').forEach((b) => (b.onclick = () => irA(`#/clase/${b.dataset.unidad}`)));
}

// ---------- Clase ----------
function barra(fase) {
  const fases = ['Palabras', 'Trampa', 'Conversación', 'Cierre'];
  return `<ol class="fases">${fases.map((f, i) => `<li class="${i < fase ? 'ok' : i === fase ? 'actual' : ''}">${f}</li>`).join('')}</ol>`;
}

function cabeceraClase(u, fase) {
  return `<header class="cabecera-clase">
      <button class="boton-chico" id="volver" aria-label="Salir al inicio">‹ Inicio</button>
      <span class="titulo-clase">${u.icono} Unidad ${u.numero}</span>
      <button class="boton-chico" id="pausa" aria-label="Pausar la clase">⏸ Pausa</button>
    </header>${barra(fase)}`;
}

// Detiene voz y micrófono (al pausar, salir o cambiar de pantalla).
function detenerTodo() {
  callar();
  dejarDeEscuchar();
}

function mostrarPausa() {
  detenerTodo();
  const capa = h(`
    <div class="capa" id="capa-pausa" role="dialog" aria-modal="true" aria-label="Clase en pausa">
      <div class="dialogo">
        <p class="grande">⏸</p>
        <h2>Clase en pausa</h2>
        <p class="ayuda">La voz y el micrófono quedan detenidos. Sigue cuando quieras.</p>
        <button class="boton principal" id="reanudar">▶ Seguir</button>
        <button class="boton secundario" id="salir">Salir al inicio</button>
      </div>
    </div>`);
  document.body.append(capa);
  const quitar = () => document.getElementById('capa-pausa')?.remove();
  document.getElementById('reanudar').onclick = quitar;
  document.getElementById('salir').onclick = () => {
    quitar();
    irA('#/');
  };
}

function conectarVolver() {
  app.querySelector('#volver').onclick = () => {
    detenerTodo();
    irA('#/');
  };
  const pausa = app.querySelector('#pausa');
  if (pausa) pausa.onclick = mostrarPausa;
}

// Aviso visible cuando la voz no logra sonar (lo más común: modo silencio).
function avisoSinSonido() {
  if (document.getElementById('aviso-sonido')) return;
  const aviso = h(`
    <div class="aviso" id="aviso-sonido" role="status">
      <span>🔇 ¿No escuchas la voz? Saca el iPhone del <b>modo silencio</b> (interruptor del costado) y sube el volumen.</span>
      <button class="boton-chico" id="cerrar-aviso" aria-label="Cerrar aviso">✕</button>
    </div>`);
  document.body.append(aviso);
  document.getElementById('cerrar-aviso').onclick = () => document.getElementById('aviso-sonido')?.remove();
  setTimeout(() => document.getElementById('aviso-sonido')?.remove(), 12000);
}

function fasePalabras(u) {
  let i = 0;
  const mostrar = () => {
    const p = u.palabras[i];
    pintar(h(`
      ${cabeceraClase(u, 0)}
      <section class="tarjeta-palabra">
        <p class="contador">${i + 1} de ${u.palabras.length}</p>
        <p class="es">${esc(p.es)}</p>
        <p class="pt">🇧🇷 ${esc(p.pt)}</p>
        <p class="ejemplo">«${esc(p.ejemplo)}»</p>
        <div class="fila">
          <button class="boton-audio" id="oir"><span class="boton redondo">🔊</span><small>Escuchar</small></button>
          <button class="boton-audio" id="lento"><span class="boton redondo">🐢</span><small>Lento</small></button>
        </div>
        <p class="ayuda">Escucha y repite en voz alta.</p>
      </section>
      <button class="boton principal" id="sig">${i < u.palabras.length - 1 ? 'Siguiente' : 'Terminé las palabras'}</button>
    `));
    conectarVolver();
    // El botón se ilumina mientras la voz habla, para que se note que funciona.
    const decir = async (lento, boton) => {
      app.querySelectorAll('.boton-audio').forEach((b) => b.classList.remove('hablando'));
      boton?.classList.add('hablando');
      await hablar(`${p.es}. ${p.ejemplo}`, { lento });
      boton?.classList.remove('hablando');
    };
    const oir = app.querySelector('#oir');
    const lento = app.querySelector('#lento');
    oir.onclick = () => decir(false, oir);
    lento.onclick = () => decir(true, lento);
    app.querySelector('#sig').onclick = () => {
      progreso.registrarPalabra(p.es);
      i += 1;
      if (i < u.palabras.length) mostrar();
      else faseTrampa(u);
    };
    decir(false, oir);
  };
  mostrar();
}

function faseTrampa(u) {
  const t = u.trampa;
  pintar(h(`
    ${cabeceraClase(u, 1)}
    <section class="trampa">
      <h2>⚠️ Trampa del portugués</h2>
      <h3>${esc(t.titulo)}</h3>
      <p>${esc(t.explicacion)}</p>
      <p class="pregunta">${esc(t.pregunta)}</p>
      <div class="opciones">${t.opciones.map((o, i) => `<button class="opcion" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <p class="feedback" id="fb" aria-live="polite"></p>
    </section>
    <button class="boton principal" id="sig" hidden>¡A conversar!</button>
  `));
  conectarVolver();
  hablar(t.explicacion);
  app.querySelectorAll('.opcion').forEach((b) => {
    b.onclick = () => {
      const bien = Number(b.dataset.i) === t.correcta;
      const fb = app.querySelector('#fb');
      if (bien) {
        b.classList.add('bien');
        fb.textContent = '¡Exacto! 🎉';
        hablar(`¡Exacto! ${t.opciones[t.correcta]}`);
        app.querySelector('#sig').hidden = false;
      } else {
        b.classList.add('casi');
        fb.textContent = 'Casi. Intenta con otra opción. 🙂';
      }
    };
  });
  app.querySelector('#sig').onclick = () => faseConversacion(u);
}

async function faseConversacion(u) {
  const motor = crearMotor(CONFIG_MOTOR);
  const microfono = puedeEscuchar();
  pintar(h(`
    ${cabeceraClase(u, 2)}
    <p class="contexto">🎭 ${esc(u.conversacion.contexto)}</p>
    <div class="chat" id="chat" aria-live="polite"></div>
    <form class="entrada" id="form">
      ${microfono ? '<button type="button" class="boton redondo mic" id="mic" aria-label="Hablar">🎤</button>' : ''}
      <input id="texto" autocomplete="off" autocapitalize="sentences" placeholder="${microfono ? 'Habla o escribe aquí…' : 'Escribe aquí… (o usa el dictado del teclado 🎤)'}" />
      <button class="boton enviar" aria-label="Enviar">➤</button>
    </form>
    <button class="boton secundario" id="pista">💡 Pista</button>
  `));
  conectarVolver();
  const chat = app.querySelector('#chat');
  const input = app.querySelector('#texto');
  let pasoPista = 0;

  const burbuja = (quien, texto, extra = '') => {
    const div = document.createElement('div');
    div.className = `burbuja ${quien} ${extra}`;
    div.textContent = texto;
    if (quien === 'app') {
      const b = document.createElement('button');
      b.className = 'repetir';
      b.setAttribute('aria-label', 'Escuchar de nuevo');
      b.textContent = '🔊';
      b.onclick = () => hablar(texto);
      div.append(b);
    }
    chat.append(div);
    div.scrollIntoView({ behavior: 'smooth', block: 'end' });
    return div;
  };

  const inicio = await motor.iniciar(u);
  burbuja('app', inicio.texto);
  hablar(inicio.texto);

  let terminado = false;
  const enviar = async (texto) => {
    texto = texto.trim();
    if (!texto || terminado) return;
    burbuja('maria', texto);
    input.value = '';
    const r = await motor.responder(texto);
    if (r.correccion) {
      progreso.registrarError(r.correccion.id);
      burbuja('nota', `✏️ ${r.correccion.corregido}`);
    }
    if (r.avanzo) pasoPista += 1;
    burbuja('app', r.texto);
    await hablar(r.texto);
    if (r.terminado) {
      terminado = true;
      progreso.completarUnidad(u.id);
      setTimeout(() => faseCierre(u), 600);
    }
  };

  app.querySelector('#form').onsubmit = (e) => {
    e.preventDefault();
    enviar(input.value);
  };
  app.querySelector('#pista').onclick = () => {
    const p = u.conversacion.pasos[Math.min(pasoPista, u.conversacion.pasos.length - 1)];
    input.value = p.pista;
    input.focus();
  };

  const mic = app.querySelector('#mic');
  if (mic) {
    mic.onclick = async () => {
      if (mic.classList.contains('escuchando')) return dejarDeEscuchar();
      mic.classList.add('escuchando');
      try {
        const dicho = await escuchar({ alParcial: (t) => (input.value = t) });
        mic.classList.remove('escuchando');
        if (dicho) enviar(dicho);
      } catch (e) {
        mic.classList.remove('escuchando');
        burbuja('nota', mensajeErrorMicrofono(e.message));
        if (e.message !== 'no-speech') input.focus();
      }
    };
  }
}

function faseCierre(u) {
  pintar(h(`
    ${cabeceraClase(u, 3)}
    <section class="cierre">
      <p class="grande">🎉</p>
      <h2>¡Clase terminada!</h2>
      <p>${esc(u.conversacion.cierre)}</p>
      <div class="frase-dia"><strong>Para usar hoy:</strong><br>${esc(u.fraseDelDia)}</div>
    </section>
    <button class="boton principal" id="inicio">Volver al inicio</button>
  `));
  conectarVolver();
  hablar(`${u.conversacion.cierre} ${u.fraseDelDia}`);
  app.querySelector('#inicio').onclick = () => irA('#/');
}

// ---------- Avance ----------
function pantallaAvance() {
  const r = progreso.resumen();
  const titulos = Object.fromEntries(REGLAS.map((x) => [x.id, x.titulo]));
  const errores = r.erroresSemana.length
    ? `<ul class="errores">${r.erroresSemana.map(([id, n]) => `<li><span>${esc(titulos[id] || id)}</span><b>${n}</b></li>`).join('')}</ul>`
    : '<p class="ayuda">Esta semana no hay errores repetidos. ¡Muy bien!</p>';
  pintar(h(`
    <header class="cabecera-clase"><button class="boton-chico" id="volver" aria-label="Volver al inicio">‹ Inicio</button><span class="titulo-clase">📈 Mi avance</span></header>
    <div class="metricas">
      <div><b>${r.diasSemana}/7</b><small>días esta semana (meta: 5)</small></div>
      <div><b>${r.racha}</b><small>días seguidos</small></div>
      <div><b>${r.palabras}</b><small>palabras vistas</small></div>
      <div><b>${r.conversaciones}</b><small>conversaciones</small></div>
    </div>
    <h2>Lo que más repasar esta semana</h2>
    ${errores}
    <p class="ayuda">Tu progreso se guarda solo en este iPhone.</p>
  `));
  conectarVolver();
}

// ---------- Voz ----------
async function pantallaVoz() {
  await cargaAudio;
  const grabadas = cantidadFrasesGrabadas();
  const voces = listarVoces();
  const actual = vozActual();
  const fila = (v) => `
    <div class="voz ${actual && v.voiceURI === actual.voiceURI ? 'elegida' : ''}">
      <button class="voz-nombre" data-usar="${esc(v.voiceURI)}">
        <strong>${esc(v.name)}</strong><small>${esc(v.lang)}${/premium|enhanced|mejorad/i.test(v.name) ? ' · alta calidad' : ''}</small>
      </button>
      <button class="boton-chico" data-probar="${esc(v.voiceURI)}" aria-label="Probar ${esc(v.name)}">▶ Probar</button>
    </div>`;
  pintar(h(`
    <header class="cabecera-clase"><button class="boton-chico" id="volver" aria-label="Volver al inicio">‹ Inicio</button><span class="titulo-clase">🗣️ Voz</span></header>
    <div class="frase-dia">
      <strong>Voz chilena grabada (Catalina)</strong><br>
      ${grabadas
        ? `✅ Activa: ${grabadas} frases de las clases suenan con esta voz.`
        : '⚠️ No encontré el audio grabado. Revisa que haya internet y vuelve a abrir la app.'}
      ${grabadas ? '<br><button class="boton-chico" id="probar-grabada">▶ Escuchar a Catalina</button>' : ''}
    </div>
    <p>Las correcciones y respuestas que cambian cada vez se leen con una voz del iPhone. Elige cuál: toca ▶ para escucharla y luego toca su nombre.</p>
    ${voces.length ? `<div class="lista">${voces.map(fila).join('')}</div>` : '<p class="ayuda">Todavía no encuentro voces en español. Espera unos segundos y vuelve a abrir esta pantalla.</p>'}
  `));
  conectarVolver();
  const muestra = 'Hola, María. ¿Cómo estás? Hoy vamos a practicar español juntos.';
  app.querySelector('#probar-grabada')?.addEventListener('click', () => hablar(muestra));
  app.querySelectorAll('[data-probar]').forEach((b) => {
    b.onclick = () => {
      const anterior = vozActual();
      usarVoz(b.dataset.probar);
      hablarConVozDelIphone(muestra);
      if (anterior) usarVoz(anterior.voiceURI);
    };
  });
  app.querySelectorAll('[data-usar]').forEach((b) => {
    b.onclick = () => {
      usarVoz(b.dataset.usar);
      hablarConVozDelIphone('¡Perfecto! Usaré esta voz.');
      pantallaVoz();
    };
  });
}

// ---------- Navegación ----------
function irA(hash) {
  if (location.hash === hash) router();
  else location.hash = hash;
}

function router() {
  const [, ruta, id] = (location.hash || '#/').split('/');
  if (ruta === 'clase' && buscarUnidad(id)) {
    progreso.registrarDia();
    fasePalabras(buscarUnidad(id));
  } else if (ruta === 'avance') pantallaAvance();
  else if (ruta === 'voz') pantallaVoz();
  else pantallaInicio();
}

window.addEventListener('hashchange', () => {
  detenerTodo();
  document.getElementById('capa-pausa')?.remove();
  router();
});

// iOS: el sonido solo se habilita después de un toque de verdad (touchend o click;
// pointerdown no sirve en el iPhone). Lo intentamos en cada toque hasta lograrlo.
['touchend', 'click'].forEach((ev) =>
  document.addEventListener(ev, (e) => {
    if (!audioListo()) desbloquearAudio(e);
  }, { capture: true, passive: true }));
siNoSuena(avisoSinSonido);

// Si María cambia de app o bloquea el teléfono, se calla la voz y el micrófono.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) detenerTodo();
});
router();

if (!puedeHablar()) console.warn('Este navegador no tiene voz (speechSynthesis).');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Sin modo offline:', e));
}
