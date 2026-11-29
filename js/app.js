// La app: pantallas y flujo de cada clase.
// Pantallas: inicio (lista de unidades) -> clase (palabras, trampa,
// conversación, cierre) -> avance (estadísticas).

import { UNIDADES, buscarUnidad } from './content/units.js';
import { crearMotor } from './engine/index.js';
import { REGLAS } from './engine/corrections.js';
import { hablar, escuchar, puedeEscuchar, puedeHablar } from './speech.js';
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
    <button class="boton secundario" id="avance">📈 Mi avance</button>
  `));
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
      <button class="volver" id="volver" aria-label="Volver al inicio">‹</button>
      <span>${u.icono} Unidad ${u.numero}: ${esc(u.titulo)}</span>
    </header>${barra(fase)}`;
}

function conectarVolver() {
  app.querySelector('#volver').onclick = () => irA('#/');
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
          <button class="boton redondo" id="oir" aria-label="Escuchar">🔊</button>
          <button class="boton redondo" id="lento" aria-label="Escuchar lento">🐢</button>
        </div>
        <p class="ayuda">Escucha y repite en voz alta.</p>
      </section>
      <button class="boton principal" id="sig">${i < u.palabras.length - 1 ? 'Siguiente' : 'Terminé las palabras'}</button>
    `));
    conectarVolver();
    const decir = (lento) => hablar(`${p.es}. ${p.ejemplo}`, { lento });
    app.querySelector('#oir').onclick = () => decir(false);
    app.querySelector('#lento').onclick = () => decir(true);
    app.querySelector('#sig').onclick = () => {
      progreso.registrarPalabra(p.es);
      i += 1;
      if (i < u.palabras.length) mostrar();
      else faseTrampa(u);
    };
    decir(false);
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
      if (mic.classList.contains('escuchando')) return escuchar.detener?.();
      mic.classList.add('escuchando');
      try {
        const dicho = await escuchar({ alParcial: (t) => (input.value = t) });
        mic.classList.remove('escuchando');
        if (dicho) enviar(dicho);
      } catch (e) {
        mic.classList.remove('escuchando');
        const msg = e.message === 'not-allowed'
          ? 'Necesito permiso para usar el micrófono. Mientras tanto, puedes escribir.'
          : 'No pude escucharte. Prueba de nuevo o escribe tu respuesta.';
        burbuja('nota', msg);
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
    <header class="cabecera-clase"><button class="volver" id="volver" aria-label="Volver">‹</button><span>📈 Mi avance</span></header>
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
  else pantallaInicio();
}

window.addEventListener('hashchange', router);
router();

if (!puedeHablar()) console.warn('Este navegador no tiene voz (speechSynthesis).');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Sin modo offline:', e));
}
