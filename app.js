// Elysium · la página: el friso que se mueve, las tres teclas que se pueden pulsar, la isla que cambia y lo
// que se lee en vivo de la Tienda (versión, tamaño y el enlace de descarga).
'use strict';

const TIENDA = 'https://raw.githubusercontent.com/FutureKiddo/elysium-tienda/main/tienda.json';
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- el friso: a 40 px por segundo, las dos copias a la vez ---------- */
function friso() {
  const pistas = document.querySelectorAll('.friso-pista');
  if (!pistas.length) return;
  const ancho = pistas[0].getBoundingClientRect().width;
  const segundos = Math.max(20, ancho / 40);
  pistas.forEach((p) => p.style.setProperty('--dur', `${segundos.toFixed(1)}s`));
}
document.fonts?.ready.then(friso);
addEventListener('resize', friso);

/* ---------- las tres teclas ---------- */
const tabs = [...document.querySelectorAll('.pestanas [role="tab"]')];
const pantallas = [...document.querySelectorAll('.pantalla')];
const explicas = [...document.querySelectorAll('.explica')];
const video = document.querySelector('#p-suena video');
let teclasVisibles = false;

function elegir(tecla, desdeTeclado = false) {
  tabs.forEach((t) => {
    const si = t.dataset.tecla === tecla;
    t.setAttribute('aria-selected', String(si));
    t.tabIndex = si ? 0 : -1;
    // la tecla elegida se lee completa; las demás, solo la F
    t.textContent = si ? `Ctrl + Shift + ${t.dataset.tecla}` : t.dataset.tecla;
  });
  pantallas.forEach((p) => p.classList.toggle('activa', p.dataset.tecla === tecla));
  explicas.forEach((e) => e.classList.toggle('activa', e.dataset.tecla === tecla));
  if (video) {
    if (tecla === 'F8' && teclasVisibles && !quieto) video.play().catch(() => {});
    else video.pause();
  }
  if (desdeTeclado) document.getElementById('teclas').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
}

tabs.forEach((t, i) => {
  t.addEventListener('click', () => elegir(t.dataset.tecla));
  t.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const otro = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    elegir(otro.dataset.tecla);
    otro.focus();
  });
});

// las teclas de verdad: Ctrl + Shift + F12, F7 o F8 en cualquier parte de la página
addEventListener('keydown', (e) => {
  if (!e.ctrlKey || !e.shiftKey || e.altKey) return;
  if (!['F12', 'F7', 'F8'].includes(e.key)) return;
  e.preventDefault();
  elegir(e.key, true);
});

if (video && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entrada]) => {
    teclasVisibles = entrada.isIntersecting;
    const activa = tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.dataset.tecla;
    if (teclasVisibles && activa === 'F8' && !quieto) video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.3 }).observe(video);
}
if (video) video.preload = 'metadata';
elegir('F12');

/* ---------- la isla: cambia de estado sola, como en la pantalla de verdad ---------- */
const estados = [...document.querySelectorAll('.isla-estado')];
if (estados.length > 1 && !quieto) {
  let i = 0;
  setInterval(() => {
    if (document.hidden) return;
    estados[i].classList.remove('activo');
    i = (i + 1) % estados.length;
    estados[i].classList.add('activo');
  }, 2600);
}

/* ---------- entradas: el título, luego el texto, luego la imagen ---------- */
if (!quieto && 'IntersectionObserver' in window) {
  const grupos = [
    ['.teclas', '.teclas-placa, .pestanas, .teclas-cuerpo h2, .explica.activa, .acciones'],
    ['.hace', '.hace > h2'],
    ['.modulo', '.modulo-texto h3, .modulo-texto p, .prueba'],
    ['.estilos', '.estilos-titulo, .copia-a, .copia-b, .copia-c, .estilos-frase'],
    ['.atajos', '.atajos-palabra, .atajos details, .atajos-pie'],
    ['.preguntas', '.preguntas h2, .preguntas details'],
    ['.pie', '.pie-columnas > *, .pie-marca'],
  ];
  const vigia = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('visto');
      vigia.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const [seccion, partes] of grupos)
    document.querySelectorAll(seccion).forEach((s) => {
      [...s.querySelectorAll(partes)].forEach((el, n) => {
        el.dataset.entra = '';
        el.style.setProperty('--retraso', `${Math.min(n, 8) * 75}ms`);
        vigia.observe(el);
      });
    });
  document.documentElement.classList.add('animar');
}

/* ---------- la Tienda, en vivo ---------- */
const fmtVersion = (v) => v.split('.').slice(0, 3).join('.');
const fmtMB = (b) => `${Math.round(b / 1048576)} MB`;
async function tienda() {
  try {
    const r = await fetch(`${TIENDA}?r=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
    if (!r.ok) return;
    const datos = await r.json();
    const programas = datos.programas || [];
    const elysium = programas.find((p) => p.id === 'cristal');
    if (elysium) {
      const version = fmtVersion(elysium.version);
      document.getElementById('dato').textContent = `Versión ${version} · ${fmtMB(elysium.tamano)}`;
      document.getElementById('pie-version').textContent = `Versión ${version}`;
      document.getElementById('cierre-frase').textContent = `Se descarga el instalador (${fmtMB(elysium.tamano)}). Ábrelo y pulsa Ctrl + Shift + F12.`;
      for (const id of ['descargar', 'descargar-final']) document.getElementById(id).href = elysium.archivo;
    }
    const otros = programas.filter((p) => p.id !== 'cristal').map((p) => p.nombre);
    if (otros.length) {
      const lista = document.getElementById('tienda-lista');
      lista.replaceChildren(...otros.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
    }
  } catch {
    // sin internet: se queda lo escrito en la página
  }
}
tienda();
