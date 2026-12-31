// Elysium · su ficha en la tienda: las tres teclas que se pueden pulsar, la isla que cambia y las entradas de cada
// parte. La tienda (los datos en vivo, las fichas y los botones) está en tienda.js.
'use strict';

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  // en la tienda, las teclas llevan a la ficha de Elysium, a sus tres pantallas
  if (document.getElementById('elysium-mas')?.hidden) location.hash = 'teclas';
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
