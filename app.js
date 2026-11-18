// Cristal's page: the screen beside the text follows the section you read, the page can wear any of the
// styles of the gallery (like Cristal), and the download and the shop come live from the shop's own list.
'use strict';
document.documentElement.classList.add('js');

// the styles, as Cristal defines them (UI/Looks.cs): background, panel, text, accent and fonts
const ESTILOS = {"cristal": {"nombre": "Cristal", "fuente": "", "titulos": "", "oscuro": true, "fondo": "#121216", "panel": "#121216", "texto": "#FFFFFF", "texto2": "#FFFFFF", "acento": "#FFFFFF", "sobreacento": "#1E1E1E", "detalle": "#0A84FF"}, "minimo": {"nombre": "Mínimo", "fuente": "Space Grotesk", "titulos": "", "oscuro": true, "fondo": "#0C0C0C", "panel": "#161616", "texto": "#F4F4F4", "texto2": "#A0A0A0", "acento": "#FFFFFF", "sobreacento": "#0C0C0C", "detalle": "#FFFFFF"}, "terminal": {"nombre": "Terminal", "fuente": "IBM Plex Mono", "titulos": "VT323", "oscuro": true, "fondo": "#050A06", "panel": "#050A06", "texto": "#4DFF7A", "texto2": "#249C46", "acento": "#4DFF7A", "sobreacento": "#041007", "detalle": "#FFCF4D"}, "revista": {"nombre": "Revista", "fuente": "Libre Franklin", "titulos": "Playfair Display", "oscuro": false, "fondo": "#F7F3EA", "panel": "#F7F3EA", "texto": "#151515", "texto2": "#555555", "acento": "#C8102E", "sobreacento": "#FFFFFF", "detalle": "#C8102E"}, "retro90": {"nombre": "Retro 90", "fuente": "IBM Plex Sans", "titulos": "Silkscreen", "oscuro": false, "fondo": "#3A8F8F", "panel": "#C3C3C3", "texto": "#000000", "texto2": "#404040", "acento": "#5B2A86", "sobreacento": "#FFFFFF", "detalle": "#00007A"}, "kawaii": {"nombre": "Kawaii", "fuente": "Baloo 2", "titulos": "", "oscuro": false, "fondo": "#FFE6F0", "panel": "#FFFFFF", "texto": "#5B2F52", "texto2": "#B0679B", "acento": "#FFB3D1", "sobreacento": "#FFFFFF", "detalle": "#C4B5FF"}, "neobrutal": {"nombre": "Neobrutal", "fuente": "Bricolage Grotesque", "titulos": "", "oscuro": false, "fondo": "#C9B8FF", "panel": "#FFFFFF", "texto": "#111111", "texto2": "#333333", "acento": "#FF9BD2", "sobreacento": "#111111", "detalle": "#FFE14F"}, "riso": {"nombre": "Riso", "fuente": "Space Mono", "titulos": "Anybody", "oscuro": true, "fondo": "#1F1B1E", "panel": "#1F1B1E", "texto": "#FF5FA2", "texto2": "#D98AAE", "acento": "#FF5FA2", "sobreacento": "#1F1B1E", "detalle": "#3D5AFE"}}; // taste-skill-ignore: los estilos reales de Cristal (Riso y Terminal usan letra monoespaciada)

const TIENDA = 'https://raw.githubusercontent.com/FutureKiddo/cristal-tienda/main/tienda.json';
const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---- the visualizer stripe of the first card
(function franja() {
  const franja = document.querySelector('.franja');
  if (!franja) return;
  const cuantas = Math.ceil(franja.clientWidth / 20) + 2; // 12 px bars, 8 px apart
  for (let i = 0; i < cuantas; i++) {
    const barra = document.createElement('span');
    const base = 0.25 + 0.55 * Math.abs(Math.sin(i * 0.55 + 0.4)) * (1 - i / (cuantas * 1.6));
    barra.style.setProperty('--a', base.toFixed(2));
    barra.style.setProperty('--b', Math.min(1, base + 0.25 + 0.2 * Math.abs(Math.sin(i * 1.7))).toFixed(2));
    barra.style.setProperty('--d', (1.1 + (i % 5) * 0.17).toFixed(2) + 's');
    barra.style.setProperty('--t', (-((i * 0.13) % 1.6)).toFixed(2) + 's');
    barra.style.transform = `scaleY(${base.toFixed(2)})`;
    franja.appendChild(barra);
  }
})();

// ---- each split's screen shows the scene of the section in the middle of the window
function escenarios() {
  for (const split of document.querySelectorAll('.split')) {
    const escenas = new Map([...split.querySelectorAll('.escena')].map((e) => [e.dataset.escena, e]));
    const secciones = [...split.querySelectorAll('.lectura [data-escena]')];
    const atajo = split.querySelector('.atajo');
    const pie = split.querySelector('.pie-escena');
    let actual = null;
    const poner = (nombre) => {
      if (nombre === actual || !escenas.has(nombre)) return;
      actual = nombre;
      const elegida = escenas.get(nombre);
      // the keys that open what's on the screen, and what it is ("=" marks plain words, not a key)
      if (atajo && elegida.dataset.atajo) {
        atajo.replaceChildren(...elegida.dataset.atajo.split('|').map((parte) => {
          const el = document.createElement(parte.startsWith('=') ? 'span' : 'kbd');
          el.textContent = parte.replace(/^=/, '');
          return el;
        }));
      }
      if (pie && elegida.dataset.pie) pie.textContent = elegida.dataset.pie;
      for (const [clave, escena] of escenas) {
        const activa = clave === nombre;
        escena.classList.toggle('activa', activa);
        const video = escena.querySelector('video');
        if (!video) continue;
        if (activa && !reducir.matches && !document.hidden) {
          if (video.preload === 'none') video.preload = 'auto';
          video.play().catch(() => {});
        } else video.pause();
      }
    };
    const mirar = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) poner(e.target.dataset.escena);
    }, { rootMargin: '-45% 0px -45% 0px' });
    secciones.forEach((s) => mirar.observe(s));
    poner(secciones[0] && secciones[0].dataset.escena);
  }
  // a hidden tab plays nothing
  document.addEventListener('visibilitychange', () => {
    for (const v of document.querySelectorAll('.escena.activa video')) {
      if (document.hidden || reducir.matches) v.pause();
      else v.play().catch(() => {});
    }
  });
}
escenarios();

// ---- the parts of every section rise in once, a little after one another
(function entradas() {
  const grupos = document.querySelectorAll('.bloque, .estilos, .cierre, .pie-menu');
  for (const grupo of grupos) {
    const partes = grupo.querySelectorAll(':scope > h2, :scope > p, :scope > figure, :scope > .modulo, :scope > .mesa, :scope > table, :scope > details, :scope > .respuestas, :scope > .estilos-cabeza, :scope > .rejilla > .ficha, :scope > nav a, :scope > .pie-bloques');
    partes.forEach((parte, i) => {
      parte.setAttribute('data-entra', '');
      parte.style.setProperty('--retraso', Math.min(i, 8) * 75 + 'ms');
    });
  }
  const ver = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-entra]').forEach((el) => ver.observe(el));
})();

// ---- colours: mixing and contrast, to turn a Cristal style into this page's tokens
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''); // taste-skill-ignore: color en hexadecimal, no numeración
const mezcla = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const luz = (c) => {
  const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const mejor = (fondo, opciones) => opciones.filter(Boolean).reduce((m, o) => (contraste(fondo, o) > contraste(fondo, m) ? o : m));

const fuentesCargadas = new Set();
function cargarFuente(familia) {
  if (!familia || fuentesCargadas.has(familia)) return;
  fuentesCargadas.add(familia);
  const enlace = document.createElement('link');
  enlace.rel = 'stylesheet';
  enlace.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(familia).replace(/%20/g, '+')}:wght@400;600;700;800&display=swap`;
  document.head.appendChild(enlace);
}

const TOKENS = ['--bg', '--stage', '--paper', '--surface', '--surface-2', '--ink', '--muted', '--accent', '--on-accent', '--f-text', '--f-display'];
function vestir(id) {
  const raiz = document.documentElement.style;
  const estilo = ESTILOS[id];
  if (!estilo || id === 'cristal') {
    TOKENS.forEach((t) => raiz.removeProperty(t));
    raiz.colorScheme = '';
  } else {
    const fondo = estilo.fondo, tinta = estilo.texto;
    const papel = estilo.panel && estilo.panel !== fondo ? estilo.panel : mezcla(fondo, tinta, 0.04);
    let acento = estilo.acento;
    if (contraste(acento, papel) < 2.2) acento = estilo.detalle && contraste(estilo.detalle, papel) >= 2.2 ? estilo.detalle : tinta;
    const suave = contraste(estilo.texto2, papel) >= 3.2 ? estilo.texto2 : mezcla(tinta, papel, 0.3);
    raiz.setProperty('--bg', fondo);
    raiz.setProperty('--stage', estilo.oscuro ? mezcla(fondo, '#000000', 0.35) : mezcla(fondo, tinta, 0.07));
    raiz.setProperty('--paper', papel);
    raiz.setProperty('--surface', mezcla(papel, tinta, 0.08));
    raiz.setProperty('--surface-2', mezcla(papel, tinta, 0.16));
    raiz.setProperty('--ink', tinta);
    raiz.setProperty('--muted', suave);
    raiz.setProperty('--accent', acento);
    raiz.setProperty('--on-accent', mejor(acento, [estilo.sobreacento, '#ffffff', '#000000']));
    const sistema = '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif';
    cargarFuente(estilo.fuente);
    cargarFuente(estilo.titulos);
    raiz.setProperty('--f-text', estilo.fuente ? `"${estilo.fuente}", ${sistema}` : sistema);
    raiz.setProperty('--f-display', estilo.titulos ? `"${estilo.titulos}", ${sistema}` : estilo.fuente ? `"${estilo.fuente}", ${sistema}` : sistema);
    raiz.colorScheme = estilo.oscuro ? 'dark' : 'light';
  }
  for (const ficha of document.querySelectorAll('.ficha')) ficha.setAttribute('aria-pressed', String(ficha.dataset.estilo === id));
  // the shop's screen further down, in the same style
  const tienda = document.querySelector('.escena[data-escena="tienda"] img');
  if (tienda) {
    tienda.src = `media/estilos/${ESTILOS[id] ? id : 'cristal'}.jpg`;
    tienda.alt = `La Tienda de Cristal en el estilo ${ESTILOS[id] ? ESTILOS[id].nombre : 'Cristal'}`;
  }
}

// each tile's swing tag in its own style's colours
for (const ficha of document.querySelectorAll('.ficha')) {
  const estilo = ESTILOS[ficha.dataset.estilo];
  const etiqueta = ficha.querySelector('.etiqueta');
  if (estilo && etiqueta) {
    const fondo = estilo.panel || estilo.fondo;
    etiqueta.style.background = fondo;
    etiqueta.style.color = mejor(fondo, [estilo.texto, '#ffffff', '#111111']);
  }
  ficha.addEventListener('click', () => vestir(ficha.dataset.estilo));
}

// ---- the download and the shop, from the shop's own list (the page still works without it)
const TIPOS = { instalador: 'Programa', programa: 'Programa', zip: 'Programa', android: 'Móvil', extension: 'Extensión' };
const NUMEROS = ['ninguno', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const megas = (b) => (b >= 10 * 1048576 ? Math.round(b / 1048576) + ' MB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB');
const corta = (v) => v.split('.').slice(0, 3).join('.');

async function tienda() {
  try {
    const respuesta = await fetch(`${TIENDA}?r=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
    if (!respuesta.ok) return;
    const catalogo = await respuesta.json();
    const programas = (catalogo.programas || []).slice().sort((a, b) => String(b.publicado || '').localeCompare(String(a.publicado || '')));
    const cristal = programas.find((p) => p.id === 'cristal');
    if (cristal && cristal.archivo) {
      for (const id of ['descargar', 'descargar-2', 'descargar-3']) {
        const enlace = document.getElementById(id);
        if (enlace) enlace.href = cristal.archivo;
      }
      document.getElementById('descargar-nota').textContent = `Gratis · Windows 11 · versión ${corta(cristal.version)} · ${megas(cristal.tamano)}`;
    }
    const lista = document.getElementById('programas');
    const resto = programas.filter((p) => p.id !== 'cristal');
    if (!lista || resto.length === 0) return;
    if (cristal) resto.push(Object.assign({}, cristal, { resumen: 'Y el propio Cristal, que se actualiza desde aquí.' }));
    lista.replaceChildren(...resto.map((p) => {
      const fila = document.createElement('tr');
      const celdaIcono = document.createElement('td');
      const icono = document.createElement('img');
      icono.width = 40;
      icono.height = 40;
      icono.alt = '';
      icono.loading = 'lazy';
      icono.src = p.icono || 'media/cristal.png';
      celdaIcono.append(icono);
      const celdaTexto = document.createElement('td');
      const nombre = document.createElement('strong');
      nombre.textContent = p.nombre;
      const resumen = document.createElement('span');
      resumen.textContent = p.resumen;
      celdaTexto.append(nombre, resumen);
      const celdaTipo = document.createElement('td');
      celdaTipo.textContent = `${TIPOS[p.tipo] || 'Programa'} · ${p.id === 'cristal' ? corta(p.version) : p.version}`;
      fila.append(celdaIcono, celdaTexto, celdaTipo);
      return fila;
    }));
    const total = resto.length;
    document.getElementById('tienda-cuenta').textContent = `Ahora mismo tiene ${NUMEROS[total] || total}`;
  } catch (e) {
    // no connection: the list written in the page stays
  }
}
tienda();
