// Elysium · la página: el friso que se mueve, la canción que suena en la portada, las tres teclas que se pueden
// pulsar, la isla que cambia y lo que se lee en vivo de la Tienda (versión, tamaño, descarga y programas).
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

/* ---------- lo que suena: la letra avanza cada 4 s, como en la demostración de la app ---------- */
const letra = document.getElementById('suena-letra');
if (letra) {
  const versos = [...letra.children].map((li) => li.textContent);
  // la canción entera: 52 líneas, una cada 4 s desde el segundo 4
  letra.replaceChildren(...Array.from({ length: 52 }, (_, i) => Object.assign(document.createElement('li'), { textContent: versos[i % versos.length] })));
  const lineas = [...letra.children];
  const avance = document.getElementById('suena-avance');
  const tiempo = document.getElementById('suena-tiempo');
  const pausa = document.getElementById('suena-pausa');
  const TOTAL = 214;
  let seg = 42;
  let sonando = !quieto;
  const linea = () => Math.max(0, Math.min(lineas.length - 1, Math.floor((seg - 4) / 4)));
  const pinta = () => {
    const n = linea();
    letra.style.setProperty('--linea', n);
    lineas.forEach((li, i) => li.classList.toggle('ahora', i === n));
    tiempo.textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
    avance.style.transform = `scaleX(${(seg / TOTAL).toFixed(4)})`;
  };
  const marca = () => {
    pausa.setAttribute('aria-pressed', String(!sonando));
    pausa.setAttribute('aria-label', sonando ? 'Pausa' : 'Seguir');
  };
  setInterval(() => {
    if (!sonando || document.hidden) return;
    seg = seg + 1 >= TOTAL ? 0 : seg + 1;
    pinta();
  }, 1000);
  pausa.addEventListener('click', () => { sonando = !sonando; marca(); });
  document.getElementById('suena-atras').addEventListener('click', () => { seg = 4 + Math.max(0, linea() - 1) * 4; pinta(); });
  document.getElementById('suena-alante').addEventListener('click', () => { seg = Math.min(TOTAL - 1, 4 + (linea() + 1) * 4); pinta(); });
  pinta();
  marca();
}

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

// las teclas de verdad: Ctrl y Shift se hunden en la página mientras las pulsas, y con F12, F7 o F8 cambia la pantalla
const fijas = Object.fromEntries([...document.querySelectorAll('[data-fija]')].map((k) => [k.dataset.fija, k]));
const suelta = () => Object.values(fijas).forEach((k) => k.classList.remove('pulsada'));
addEventListener('keydown', (e) => {
  fijas[e.key]?.classList.add('pulsada');
  if (!e.ctrlKey || !e.shiftKey || e.altKey) return;
  if (!['F12', 'F7', 'F8'].includes(e.key)) return;
  e.preventDefault();
  elegir(e.key, true);
  const tab = tabs.find((t) => t.dataset.tecla === e.key);
  tab.classList.add('pulsada');
  setTimeout(() => tab.classList.remove('pulsada'), 180);
});
addEventListener('keyup', (e) => fijas[e.key]?.classList.remove('pulsada'));
addEventListener('blur', suelta);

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
    ['.teclas', '.teclas-cabeza h2, .teclado, .teclas-placa, .explica.activa, .pista, .enlace'],
    ['.hace', '.hace > h2'],
    ['.modulo', '.modulo-texto h3, .modulo-texto p, .prueba'],
    ['.estilos', '.estilos-titulo, .estilos-frase, .copia-a, .copia-b, .copia-c'],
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
// un programa y su app del móvil son una sola fila: «Apolus · PC · Android»
const DONDE = { android: 'Android', extension: 'Extensión' };
const ORDEN = ['PC', 'Android', 'Extensión'];
const ICONOS = new Set(['apolus', 'conversor', 'creador-de-stickers', 'enfoque', 'filee', 'generador-de-contrasenas', 'lucero', 'roomy', 'screenforge']);
function agrupar(programas) {
  const grupos = new Map();
  for (const p of programas) {
    if (p.id === 'cristal') continue;
    const clave = p.id.replace(/-(para-android|app-del-movil)$/, '');
    const donde = DONDE[p.tipo] || 'PC';
    const g = grupos.get(clave) || { clave, nombre: p.nombre.replace(/( para Android|: app del móvil)$/, ''), resumen: p.resumen, icono: p.icono, donde: new Set() };
    if (donde !== 'Android') { g.resumen = p.resumen; g.icono = p.icono; }
    g.donde.add(donde);
    grupos.set(clave, g);
  }
  return [...grupos.values()];
}
function fila(g) {
  const li = document.createElement('li');
  const img = Object.assign(document.createElement('img'), { src: ICONOS.has(g.clave) ? `media/tienda/${g.clave}.png` : g.icono, width: 48, height: 48, alt: '', loading: 'lazy' });
  const texto = document.createElement('div');
  const nombre = Object.assign(document.createElement('p'), { className: 'tienda-nombre', textContent: `${g.nombre} ` });
  nombre.append(Object.assign(document.createElement('span'), { textContent: ORDEN.filter((d) => g.donde.has(d)).join(' · ') }));
  texto.append(nombre, Object.assign(document.createElement('p'), { className: 'tienda-resumen', textContent: g.resumen }));
  li.append(img, texto);
  return li;
}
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
    const grupos = agrupar(programas);
    if (grupos.length) document.getElementById('tienda-lista').replaceChildren(...grupos.map(fila));
  } catch {
    // sin internet: se queda lo escrito en la página
  }
}
tienda();
