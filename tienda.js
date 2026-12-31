// La tienda de Elysium: las apps de la familia leídas en vivo de la Tienda (tienda.json), el catálogo, la cinta de la
// portada, el buscador por lo que quieres hacer y la ficha de cada app (#app/<id>), con sus dos botones: bajar solo
// la app o instalarla con Elysium (elysium://tienda/<id del programa>).
'use strict';

(() => {
  const TIENDA_VIVA = 'https://raw.githubusercontent.com/FutureKiddo/elysium-tienda/main/tienda.json';
  const TIENDA_COPIA = 'datos/tienda.json'; // por si no se llega a la de verdad (sin internet, GitHub caído)

  // Las apps de la familia, en este orden. Una app nueva de la Tienda sale aquí con solo añadir su id
  // (el de la Tienda, sin «-para-android»): por ejemplo, 'talia' cuando vuelva el creador de stickers.
  const FAMILIA = ['elysium', 'apolus', 'glaux', 'ethia', 'argeus', 'graphis', 'nemeus'];
  // las que tienen su icono y su captura copiados en media/apps (las demás los toman de la Tienda)
  const LOCALES = new Set(['elysium', 'apolus', 'glaux', 'ethia', 'argeus', 'graphis', 'nemeus']);

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ua = navigator.userAgent;
  const APARATO = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : 'windows';
  const demo = new URLSearchParams(location.search).get('demo'); // ?demo=aviso: el aviso abierto, para las fotos

  /* ---------- los datos ---------- */

  const base = (id) => id.replace(/-(para-android|app-del-movil)$/, '');
  const plataformaDe = (p) => (p.tipo === 'android' ? 'android' : p.tipo === 'instalador' || p.tipo === 'programa' ? 'windows' : null);

  function familia(programas) {
    const apps = new Map();
    for (const p of programas) {
      const id = base(p.id);
      const donde = plataformaDe(p);
      if (!FAMILIA.includes(id) || !donde || !p.archivo) continue;
      const app = apps.get(id) || { id, windows: null, android: null };
      app[donde] = p;
      apps.set(id, app);
    }
    return FAMILIA.filter((id) => apps.has(id)).map((id) => {
      const app = apps.get(id);
      const p = app.windows || app.android;
      app.nombre = p.nombre.replace(/ para Android$/, '');
      app.lema = p.lema || app.android?.lema || p.resumen;
      app.color = p.color || app.android?.color || '#E6E6EA';
      app.icono = LOCALES.has(id) ? `media/apps/${id}.png` : p.icono;
      app.foto = LOCALES.has(id) ? `media/apps/${id}-movil.jpg` : (app.android || p).capturas?.[0] || '';
      app.texto = normal([app.windows, app.android].filter(Boolean).map((q) => `${q.nombre} ${q.lema || ''} ${q.resumen} ${q.descripcion}`).join(' '));
      return app;
    });
  }

  async function leer(url, ms) {
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), ms);
    try {
      const r = await fetch(url, { cache: 'no-store', signal: corte.signal });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } finally {
      clearTimeout(reloj);
    }
  }

  let APPS = [];
  // primero la copia que va con la web (llega enseguida y la página se pinta ya); luego la Tienda en vivo,
  // que manda: si su revisión es otra, se vuelve a pintar con ella
  let revision = null;
  async function cargarCopia() {
    try {
      const datos = await leer(TIENDA_COPIA, 3000);
      APPS = familia(datos.programas || []);
      revision = datos.revision ?? null;
    } catch { /* se queda lo escrito en la página hasta que llegue la de verdad */ }
  }
  async function cargarViva() {
    try {
      const datos = await leer(`${TIENDA_VIVA}?r=${Math.floor(Date.now() / 60000)}`, 6000);
      if (APPS.length && revision != null && datos.revision === revision) return false;
      APPS = familia(datos.programas || []);
      revision = datos.revision ?? null;
      return APPS.length > 0;
    } catch { return false; }
  }

  /* ---------- formatos ---------- */

  const mb = (b) => {
    const m = b / 1048576;
    return `${m < 10 ? m.toFixed(1).replace('.', ',').replace(',0', '') : Math.round(m)} MB`;
  };
  const fecha = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  };
  const version = (p) => (/^\d{4}\./.test(p.version) ? p.version.split('.').slice(0, 3).join('.') : p.version);
  const NOMBRE_PLATAFORMA = { windows: 'Windows', android: 'Android' };
  const PARA = { windows: 'Instalador para Windows 10 u 11', android: 'APK para Android 8 o más nuevo' };
  const lineas = (t) => (t || '').split('\n').map((l) => l.trim()).filter(Boolean);

  /* ---------- un poco de DOM ---------- */

  function h(etiqueta, attrs = {}, ...hijos) {
    const el = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.setAttribute('style', v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of hijos.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function icono(id) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  }

  /* ---------- la portada: la cinta pasa entre «La tienda» y «de Elysium» ---------- */

  // Elysium es del PC: en su tarjeta va el vídeo de verdad de la letra al segundo
  const VIDEOS = {
    elysium: { webm: 'media/letra.webm', mp4: 'media/letra.mp4', poster: 'media/letra.jpg', nombre: 'Elysium en el PC: la canción que suena, con su letra al segundo' },
  };
  function videoDe(v) {
    const video = h('video', { class: 'cinta-video', width: 1200, height: 900, muted: '', loop: '', playsinline: '', preload: 'metadata', poster: v.poster, 'aria-label': v.nombre },
      h('source', { src: v.webm, type: 'video/webm' }),
      h('source', { src: v.mp4, type: 'video/mp4' }));
    video.muted = true;
    if (!quieto) { video.autoplay = true; video.play().catch(() => {}); }
    return video;
  }
  function cintaApp(app) {
    const v = VIDEOS[app.id];
    return h('li', {},
      h('a', { class: 'cinta-app', href: `#app/${app.id}`, style: `--c:${app.color}` },
        h('span', { class: 'cinta-texto' },
          h('img', { src: app.icono, width: 64, height: 64, alt: '' }),
          h('b', {}, app.nombre),
          h('span', {}, app.lema)),
        v ? videoDe(v)
          : app.foto ? h('img', { class: 'cinta-foto', src: app.foto, width: 462, height: 1000, alt: `Captura de ${app.nombre}` }) : null));
  }
  // con menos movimiento, el vídeo que viene escrito en la página se queda en su primer fotograma
  if (quieto) document.querySelectorAll('.cinta-video').forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });

  const escena = document.querySelector('.escena');
  const pista = document.getElementById('cinta');
  let pasoCinta = 0;
  function medirEscena() {
    if (!escena || !pista) return;
    const n = pista.children.length;
    // la escena se queda quieta mientras pasan las apps: un cuarto de pantalla de scroll por app
    escena.style.setProperty('--alto', quieto || n < 2 ? '100svh' : `calc(100svh + ${(n - 1) * 24}svh)`);
    moverCinta();
  }
  function moverCinta() {
    if (!escena || !pista || !pista.children.length) return;
    const n = pista.children.length;
    const primero = pista.children[0];
    const recorrido = escena.offsetHeight - innerHeight;
    const avance = recorrido > 0 ? Math.min(1, Math.max(0, -escena.getBoundingClientRect().top / recorrido)) : 0;
    const pos = avance * (n - 1);
    const estilo = getComputedStyle(pista);
    // en el PC la cinta baja por en medio de la frase; en el móvil pasa de lado entre las dos mitades
    if (estilo.flexDirection === 'row') {
      // de lado no se ve bien una tarjeta a medias: avanza de una en una y la transición la lleva
      const paso = primero.offsetWidth + (parseFloat(estilo.columnGap) || 0);
      pista.style.transform = `translate3d(${-Math.round(pos) * paso}px, 0, 0)`;
    } else {
      const paso = primero.offsetHeight + (parseFloat(estilo.rowGap) || 0);
      const caja = pista.parentElement.getBoundingClientRect().height;
      pista.style.transform = `translate3d(0, ${(caja - primero.offsetHeight) / 2 - pos * paso}px, 0)`;
    }
    const actual = Math.round(pos);
    if (actual !== pasoCinta || !pista.querySelector('.actual')) {
      pasoCinta = actual;
      [...pista.children].forEach((li, i) => li.classList.toggle('actual', i === actual));
    }
  }
  let pidiendo = false;
  addEventListener('scroll', () => {
    if (pidiendo) return;
    pidiendo = true;
    requestAnimationFrame(() => { pidiendo = false; moverCinta(); });
  }, { passive: true });
  addEventListener('resize', medirEscena);

  // La banda del título va por encima de la cinta (así nada tapa el título). Lo que se pulse o se señale en la banda
  // encima de una tarjeta es para la tarjeta: se le pasa el clic y se le pone el mismo aspecto que al pasar el ratón.
  const frase = document.querySelector('.frase');
  let tarjetaEncima = null;
  const tarjetaBajo = (e) => document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.classList?.contains('cinta-app')) || null;
  function marcarEncima(t) {
    if (t === tarjetaEncima) return;
    tarjetaEncima?.classList.remove('encima');
    tarjetaEncima = t;
    tarjetaEncima?.classList.add('encima');
    if (frase) frase.style.cursor = t ? 'pointer' : '';
  }
  frase?.addEventListener('pointermove', (e) => marcarEncima(e.pointerType === 'mouse' ? tarjetaBajo(e) : null));
  frase?.addEventListener('pointerleave', () => marcarEncima(null));
  frase?.addEventListener('click', (e) => {
    const t = tarjetaBajo(e);
    if (!t) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey) open(t.href, '_blank', 'noopener');
    else t.click();
  });
  frase?.addEventListener('auxclick', (e) => {
    const t = e.button === 1 ? tarjetaBajo(e) : null;
    if (t) open(t.href, '_blank', 'noopener');
  });

  /* ---------- el catálogo ---------- */

  function plataformas(app) {
    const donde = ['windows', 'android'].filter((d) => app[d]);
    return h('span', { class: 'fila-donde' },
      donde.map((d) => icono(d === 'windows' ? 'i-pc' : 'i-movil')),
      h('span', {}, donde.map((d) => NOMBRE_PLATAFORMA[d]).join(' y ')));
  }
  function fila(app) {
    return h('a', { class: 'fila', href: `#app/${app.id}`, 'data-id': app.id, style: `--c:${app.color}` },
      h('img', { class: 'fila-icono', src: app.icono, width: 56, height: 56, alt: '' }),
      h('span', { class: 'fila-nombre' }, app.nombre),
      h('span', { class: 'fila-lema' }, app.lema),
      plataformas(app),
      h('span', { class: 'fila-ir' }, icono('i-flecha')));
  }
  function pintarCatalogo() {
    const sitio = document.getElementById('catalogo');
    if (!sitio || !APPS.length) return;
    const dos = APPS.filter((a) => a.windows && a.android);
    const una = APPS.filter((a) => !(a.windows && a.android));
    const grupos = [];
    if (dos.length) grupos.push(h('h3', { class: 'grupo' }, 'En el PC y en el móvil'), ...dos.map(fila));
    if (una.length) grupos.push(h('h3', { class: 'grupo' }, una.every((a) => a.android) ? 'En el móvil' : 'En un solo aparato'), ...una.map(fila));
    sitio.replaceChildren(...grupos);
    const titulo = document.querySelector('#t-apps span');
    if (titulo) titulo.textContent = `${capital(numero(APPS.length))} apps,`;
    const frase = document.querySelector('.escena-frase');
    if (frase) frase.textContent = `${capital(numero(APPS.length))} apps gratis para Windows y Android, hechas para ir juntas. Bájate solo la que quieras o instálalas con Elysium.`;
  }
  const NUMEROS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
  const numero = (n) => (n < NUMEROS.length ? NUMEROS[n] : String(n));
  const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  // al pasar por una fila (o llegar con el teclado), su captura sale al lado, en su color
  const previa = document.getElementById('vista-previa');
  function verPrevia(id) {
    const app = APPS.find((a) => a.id === id);
    if (!previa || !app || !app.foto) return;
    const img = previa.querySelector('img');
    if (img.getAttribute('src') === app.foto) return;
    previa.style.setProperty('--c', app.color);
    previa.classList.remove('entra');
    void previa.offsetWidth;
    img.src = app.foto;
    img.alt = '';
    previa.classList.add('entra');
  }
  document.addEventListener('pointerover', (e) => { const f = e.target.closest?.('.fila'); if (f) verPrevia(f.dataset.id); });
  document.addEventListener('focusin', (e) => { const f = e.target.closest?.('.fila'); if (f) verPrevia(f.dataset.id); });

  /* ---------- buscar por lo que quieres hacer ---------- */

  function normal(t) {
    return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  const VACIAS = new Set(['para', 'con', 'que', 'una', 'uno', 'unos', 'unas', 'los', 'las', 'del', 'mis', 'tus', 'sus', 'por', 'sin', 'como', 'algo', 'quiero', 'hacer', 'app', 'apps', 'mas', 'muy', 'todo', 'toda', 'cada', 'cosas', 'mejor']);
  const PARECIDAS = {
    gym: ['gimnasio', 'entreno', 'entrenar', 'serie', 'rutina'], gimnasio: ['gym', 'entreno'], entrenar: ['entreno', 'gym'],
    foto: ['camara', 'fotos', 'pelicula'], fotos: ['camara', 'foto', 'pelicula'], camara: ['foto', 'fotos'],
    cancion: ['musica', 'letra', 'canciones'], canciones: ['musica', 'letra', 'cancion'], musica: ['cancion', 'letra'],
    estudiar: ['estudio', 'estudios', 'examen', 'apuntes', 'insti'], examen: ['examenes', 'estudio', 'estudiar'], deberes: ['tareas', 'estudios'],
    dibujar: ['dibujo', 'dibujos', 'mano', 'apuntes'], dibujo: ['dibujar', 'mano'],
    habito: ['habitos', 'costumbres', 'racha'], habitos: ['costumbres', 'habito', 'racha'], costumbres: ['habitos'],
    avisos: ['notificaciones', 'movil', 'llamadas'], ordenador: ['pc'], pc: ['ordenador'],
  };
  function buscar(q) {
    const palabras = normal(q).split(/[^a-z0-9ñ]+/).filter((p) => p.length >= 3 && !VACIAS.has(p));
    const todas = new Set(palabras.flatMap((p) => [p, ...(PARECIDAS[p] || [])]));
    const raiz = (p) => (p.length > 5 ? p.slice(0, p.length - 2) : p);
    return APPS.map((app) => {
      let puntos = 0;
      for (const p of todas) {
        const r = raiz(p);
        const veces = app.texto.split(r).length - 1;
        if (veces) puntos += (palabras.includes(p) ? 3 : 1) + Math.min(veces, 3) * 0.2;
        if (normal(app.lema).includes(r)) puntos += 2;
      }
      return { app, puntos };
    }).filter((r) => r.puntos > 0).sort((a, b) => b.puntos - a.puntos).slice(0, 3);
  }
  const campo = document.getElementById('q');
  const respuesta = document.getElementById('respuesta');
  function responder() {
    if (!campo || !respuesta || !APPS.length) return;
    const q = campo.value.trim();
    if (!q) {
      respuesta.replaceChildren(h('li', { class: 'respuesta-nada' }, 'Escribe algo: «aprender inglés», «mi rutina del gym», «la letra de esta canción»…'));
      return;
    }
    const hallado = buscar(q);
    if (!hallado.length) {
      respuesta.replaceChildren(h('li', { class: 'respuesta-nada' }, 'Ninguna app de la familia hace eso todavía. Prueba con otras palabras.'));
      return;
    }
    respuesta.replaceChildren(...hallado.map(({ app }) => h('li', {},
      h('a', { href: `#app/${app.id}`, style: `--c:${app.color}` },
        h('img', { src: app.icono, width: 44, height: 44, alt: '' }),
        h('span', {}, h('b', {}, app.nombre), h('span', {}, app.lema)),
        app.foto ? h('img', { class: 'respuesta-foto', src: app.foto, width: 462, height: 1000, alt: '' }) : null))));
  }
  campo?.addEventListener('input', responder);
  document.querySelectorAll('.ejemplos button').forEach((b) => b.addEventListener('click', () => {
    campo.value = b.dataset.q;
    responder();
    campo.focus();
  }));

  /* ---------- la ficha de una app ---------- */

  const vistaInicio = document.getElementById('vista-inicio');
  const vistaApp = document.getElementById('vista-app');
  const ficha = document.getElementById('ficha');
  const elysiumMas = document.getElementById('elysium-mas');
  const TITULO = document.title;

  function elegirPlataforma(app, pedida) {
    if (pedida && app[pedida]) return pedida;
    if (APARATO === 'android' && app.android) return 'android';
    return app.windows ? 'windows' : 'android';
  }

  // Elysium para el aparato de quien mira: el instalador en el PC, Elysium para Android en el móvil
  function elysiumParaEste() {
    const e = APPS.find((a) => a.id === 'elysium');
    if (!e) return null;
    if (APARATO === 'android') return e.android ? { p: e.android, texto: 'Descargar Elysium para Android' } : null;
    if (APARATO === 'ios') return null;
    return e.windows ? { p: e.windows, texto: 'Descargar Elysium para Windows' } : null;
  }

  function pintarFicha(app, donde) {
    const p = app[donde];
    const otra = donde === 'windows' ? 'android' : 'windows';
    const esElysiumPC = app.id === 'elysium' && donde === 'windows';
    const capturas = p.capturas || [];
    const deMovil = donde === 'android';
    const descripcion = lineas(p.descripcion);
    const novedades = lineas(p.novedades);
    const aviso = h('div', { class: 'aviso', id: 'aviso', role: 'status', hidden: true });

    const botones = h('div', { class: 'ficha-botones' });
    if (esElysiumPC) {
      botones.append(h('a', { class: 'boton-app', href: p.archivo }, icono('i-bajar'), 'Descargar Elysium'));
    } else {
      botones.append(
        h('a', { class: 'boton-app', href: `elysium://tienda/${p.id}`, id: 'con-elysium', onclick: (e) => instalarConElysium(e, app, aviso) }, icono('i-elysium'), 'Instalar con Elysium'),
        h('a', { class: 'boton-solo', href: p.archivo }, icono('i-bajar'), `Descargar solo ${app.nombre}`));
    }

    const cabeza = h('div', { class: 'ficha-cabeza', style: `--c:${app.color}` },
      h('div', { class: 'ficha-texto' },
        h('img', { class: 'ficha-icono', src: app.icono, width: 88, height: 88, alt: '' }),
        h('h1', { class: 'ficha-nombre', id: 't-ficha' }, app.nombre),
        h('p', { class: 'ficha-lema' }, app.lema),
        app.windows && app.android
          ? h('div', { class: 'plataformas', role: 'radiogroup', 'aria-label': 'Para qué aparato la quieres' },
            ['windows', 'android'].map((d) => h('button', {
              type: 'button', role: 'radio', 'aria-checked': String(d === donde), tabindex: d === donde ? '0' : '-1', 'data-p': d,
              onclick: () => irA(app.id, d, true),
              onkeydown: (e) => {
                if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
                e.preventDefault();
                irA(app.id, otra, true);
              },
            }, icono(d === 'windows' ? 'i-pc' : 'i-movil'), NOMBRE_PLATAFORMA[d])))
          : h('p', { class: 'ficha-para' }, icono(deMovil ? 'i-movil' : 'i-pc'), `Para ${NOMBRE_PLATAFORMA[donde]}`),
        botones,
        esElysiumPC
          ? h('p', { class: 'ficha-gana' }, 'Ábrelo y pulsa Ctrl + Shift + F12. Desde él, las demás apps se instalan de un clic.')
          : h('p', { class: 'ficha-gana' }, 'Con Elysium se pone al día sola y tienes todas tus apps juntas.'),
        aviso,
        h('p', { class: 'ficha-dato' }, [`Versión ${version(p)}`, mb(p.tamano), PARA[donde]].join(' · '))),
      h('figure', { class: `ficha-foto ${deMovil ? 'es-movil' : 'es-pc'}` },
        capturas[0] ? h('img', { src: capturas[0], width: deMovil ? 462 : 1600, height: 1000, alt: `${app.nombre} en ${deMovil ? 'el móvil' : 'el PC'}` }) : null));

    const partes = [cabeza];
    // el resto de capturas (la primera ya está arriba), en una rejilla que cabe entera: nada se corta por el borde
    // en Elysium para Windows, lo de siempre de su página (las teclas, lo que hace, los estilos, los atajos) va justo
    // debajo y ya enseña las pantallas y lo que hace: no se repite
    const resto = esElysiumPC ? [] : capturas.slice(1);
    if (esElysiumPC) partes.push(elysiumMas);
    if (resto.length)
      partes.push(h('section', { class: 'ficha-seccion ficha-capturas', 'aria-labelledby': 't-capturas' },
        h('h2', { id: 't-capturas' }, deMovil ? 'Así se ve en el móvil' : 'Así se ve en el PC'),
        h('ul', { class: `galeria ${deMovil ? 'es-movil' : 'es-pc'}${resto.length % 2 ? ' impar' : ''}`, style: `--n:${Math.min(resto.length, 5)}` },
          resto.map((src, i) => h('li', {}, h('img', { src, width: deMovil ? 462 : 1600, height: 1000, loading: i < 2 ? 'eager' : 'lazy', alt: `${app.nombre}, captura ${i + 2} de ${capturas.length}` }))))));
    // qué hace, sobre el color de la app
    if (descripcion.length && !esElysiumPC)
      partes.push(h('section', { class: 'ficha-seccion ficha-hace', 'aria-labelledby': 't-hace-app' },
        h('div', { class: 'ficha-hace-cuerpo' },
          h('div', { class: 'ficha-hace-texto' },
            h('h2', { id: 't-hace-app' }, 'Qué hace'),
            h('p', { class: 'ficha-intro' }, descripcion[0])),
          h('ul', {}, descripcion.slice(1).map((l) => h('li', {}, l))))));
    // lo nuevo: el título a la izquierda y la lista grande a la derecha
    if (novedades.length)
      partes.push(h('section', { class: 'ficha-seccion ficha-nuevo', 'aria-labelledby': 't-nuevo' },
        h('h2', { id: 't-nuevo' }, `Lo nuevo de la ${version(p)}`),
        h('ul', {}, novedades.map((l) => h('li', {}, l)))));
    partes.push(h('section', { class: 'ficha-seccion ficha-datos', 'aria-labelledby': 't-datos' },
      h('h2', { id: 't-datos' }, 'Los datos'),
      h('div', { class: 'ficha-datos-cuerpo' },
        h('dl', {},
          h('div', {}, h('dt', {}, 'Versión'), h('dd', {}, version(p))),
          h('div', {}, h('dt', {}, 'Publicada'), h('dd', {}, fecha(p.publicado))),
          h('div', {}, h('dt', {}, 'Tamaño'), h('dd', {}, mb(p.tamano))),
          h('div', {}, h('dt', {}, 'Para'), h('dd', {}, PARA[donde])),
          h('div', {}, h('dt', {}, 'Archivo'), h('dd', {}, decodeURIComponent(p.archivo.split('/').pop())))),
        h('details', { class: 'huella' },
          h('summary', {}, 'Comprobar el archivo', icono('i-abajo')),
          h('p', {}, 'Su huella SHA-256. Elysium la comprueba sola; si lo bajas tú, tiene que salirte la misma:'),
          h('code', {}, p.sha256),
          h('p', {}, deMovil ? 'En el PC, con PowerShell: Get-FileHash y el nombre del archivo.' : 'En PowerShell: Get-FileHash y el nombre del archivo.')))));
    const demas = APPS.filter((a) => a.id !== app.id);
    if (demas.length)
      partes.push(h('nav', { class: 'ficha-seccion ficha-familia', 'aria-labelledby': 't-familia' },
        h('h2', { id: 't-familia' }, 'Más de la familia'),
        h('ul', {}, demas.map((a) => h('li', {}, h('a', { href: `#app/${a.id}`, style: `--c:${a.color}` },
          h('img', { src: a.icono, width: 48, height: 48, alt: '' }), h('span', {}, h('b', {}, a.nombre), h('span', {}, a.lema))))))));
    if (!esElysiumPC) vistaApp.append(elysiumMas); // fuera de la ficha, escondido, pero en la página (sus anclas)
    elysiumMas.hidden = !esElysiumPC;
    ficha.replaceChildren(...partes);
    ficha.style.setProperty('--c', app.color);
    document.title = `${app.nombre} · La tienda de Elysium`;
    if (demo === 'aviso' && !esElysiumPC) mostrarAviso(app, aviso);
    entradas(ficha, ['.ficha-texto > *', '.ficha-foto', '.ficha-seccion h2', '.galeria li', '.ficha-intro', '.ficha-hace li', '.ficha-nuevo li', '.ficha-datos dl', '.huella', '.ficha-familia li']);
  }

  // «Instalar con Elysium»: el enlace abre Elysium. Si en 1,5 s la página no ha perdido el foco ni se ha ido a segundo
  // plano, es que no hay Elysium que lo abra: sale el aviso para descargarlo.
  function instalarConElysium(e, app, aviso) {
    let abierto = false;
    const marca = () => { abierto = true; };
    const oculta = () => { if (document.hidden) abierto = true; };
    addEventListener('blur', marca);
    document.addEventListener('visibilitychange', oculta);
    aviso.hidden = true;
    setTimeout(() => {
      removeEventListener('blur', marca);
      document.removeEventListener('visibilitychange', oculta);
      if (!abierto) mostrarAviso(app, aviso);
    }, 1500);
  }
  function mostrarAviso(app, aviso) {
    const elysium = elysiumParaEste();
    aviso.replaceChildren(
      h('p', { class: 'aviso-titulo' }, '¿No tienes Elysium? Descárgalo'),
      h('p', {}, elysium
        ? `Instálalo y vuelve a pulsar «Instalar con Elysium»: así ${app.nombre} se pone al día sola y tus apps salen todas juntas.`
        : 'Elysium es para Windows y Android. Desde este aparato, baja solo la app.'),
      h('div', { class: 'aviso-botones' },
        elysium ? h('a', { class: 'boton-blanco', href: elysium.p.archivo }, icono('i-bajar'), elysium.texto) : null,
        h('button', { type: 'button', class: 'boton-texto', onclick: () => { aviso.hidden = true; document.getElementById('con-elysium')?.focus(); } }, 'Ya lo tengo')));
    aviso.hidden = false;
  }

  function irA(id, donde, reemplazar) {
    const hash = `#app/${id}${donde ? `/${donde}` : ''}`;
    if (reemplazar) {
      history.replaceState(null, '', hash + '');
      ruta(true);
    } else location.hash = hash;
  }

  let enFicha = false;
  function ruta(mismoSitio = false) {
    const hash = decodeURIComponent(location.hash.slice(1));
    const m = hash.match(/^app\/([a-z0-9-]+)(?:\/(windows|android))?$/);
    const ancla = !m && hash ? document.getElementById(hash) : null;
    if (m || ancla?.closest('#elysium-mas')) {
      const id = m ? m[1] : 'elysium';
      const app = APPS.find((a) => a.id === id);
      if (!app) {
        if (APPS.length) history.replaceState(null, '', '#apps');
        return mostrarInicio('apps');
      }
      // un ancla de la página de Elysium (#teclas, #atajos…) es de Elysium para Windows
      const donde = ancla ? 'windows' : elegirPlataforma(app, m?.[2]);
      const y = scrollY;
      pintarFicha(app, donde);
      vistaInicio.hidden = true;
      vistaApp.hidden = false;
      document.documentElement.classList.remove('a-ficha');
      if (mismoSitio) scrollTo(0, y);
      else if (ancla) ancla.scrollIntoView();
      else scrollTo(0, 0);
      if (mismoSitio === true) vistaApp.querySelector(`.plataformas [data-p="${donde}"]`)?.focus();
      enFicha = true;
      return;
    }
    mostrarInicio(hash);
  }
  function mostrarInicio(hash) {
    const venia = enFicha;
    enFicha = false;
    document.documentElement.classList.remove('a-ficha');
    vistaApp.append(elysiumMas);
    elysiumMas.hidden = true;
    ficha.replaceChildren();
    vistaApp.hidden = true;
    vistaInicio.hidden = false;
    document.title = TITULO;
    medirEscena();
    const destino = hash && hash !== 'inicio' ? document.getElementById(hash) : null;
    if (destino) destino.scrollIntoView();
    else if (venia || hash === 'inicio') scrollTo(0, 0);
  }
  addEventListener('hashchange', () => ruta());

  /* ---------- la Tienda de dentro de la ficha de Elysium: la familia, con su sitio ---------- */

  function pintarTiendaDeElysium() {
    const lista = document.getElementById('tienda-lista');
    if (!lista) return;
    lista.replaceChildren(...APPS.filter((a) => a.id !== 'elysium').map((a) => h('li', {},
      h('img', { src: a.icono, width: 48, height: 48, loading: 'lazy', alt: '' }),
      h('div', {},
        h('p', { class: 'tienda-nombre' }, `${a.nombre} `, h('span', {}, ['windows', 'android'].filter((d) => a[d]).map((d) => (d === 'windows' ? 'PC' : 'Android')).join(' · '))),
        h('p', { class: 'tienda-resumen' }, a.lema)))));
  }

  /* ---------- entradas: cada parte sube a su turno ---------- */

  const vigia = !quieto && 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { e.target.classList.add('visto'); vigia.unobserve(e.target); }
    }, { rootMargin: '0px 0px -6% 0px' })
    : null;
  function entradas(raiz, partes) {
    if (!vigia) return;
    document.documentElement.classList.add('animar');
    partes.forEach((sel) => raiz.querySelectorAll(sel).forEach((el, n) => {
      if ('entra' in el.dataset) return;
      el.dataset.entra = '';
      el.style.setProperty('--retraso', `${Math.min(n, 8) * 70}ms`);
      vigia.observe(el);
    }));
  }

  /* ---------- arranque ---------- */

  function pintarTodo() {
    if (APPS.length) {
      if (pista) pista.replaceChildren(...APPS.map(cintaApp));
      pintarCatalogo();
      pintarTiendaDeElysium();
      const e = elysiumParaEste();
      const fin = document.getElementById('fin-boton');
      if (e && fin) { fin.href = e.p.archivo; fin.textContent = e.texto; }
    }
    responder();
    medirEscena();
    entradas(document, ['.catalogo-titulo span', '.grupo', '.fila', '.vista-previa', '.buscar-linea', '.buscar-ayuda', '.ejemplos', '.instalar h2', '.paso', '.pasos-texto p', '.instalar-otra', '.dudas h2', '.dudas details', '.fin-invita > *', '.fin-enlaces a']);
  }
  async function empezar() {
    await cargarCopia();
    pintarTodo();
    ruta();
    // la de verdad: si trae otra revisión, se repinta sin mover al que está leyendo
    if (await cargarViva()) {
      pintarTodo();
      if (enFicha && document.getElementById('aviso')?.hidden !== false) ruta('repintar');
    }
  }
  medirEscena();
  empezar();
})();
