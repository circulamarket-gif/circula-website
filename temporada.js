(() => {
  'use strict';
  // Temporadas de CIRCULA. Pregunta GET {apiBaseUrl}/skin (la misma fuente que usan la app y el bot) y se viste con la
  // decoración que toque: una franja fina arriba y muy pocas partículas tenues. Nunca interviene en botones, formularios ni enlaces.
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const CLAVE = 'circula_skin_v2';
  const html = document.documentElement;
  const ADORNOS = ['luces', 'banderines', 'corazones', 'flores', 'calabazas'];
  const PARTICULAS = ['nieve', 'corazones', 'petalos', 'burbujas', 'confeti', 'cometas', 'hojas'];
  // los nombres de skin los define el CRM (Temas y skins); aquí solo se valida su forma
  const TEMA_CLAVE = 'circula_tema_web';
  let canvas = null, adorno = null, raf = 0, ultimo = 0, copos = [], pal = ['#c4545d', '#e2b65a', '#22c6a3', '#ffffff'], tipo = '';

  const sinMovimiento = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ahorroDeDatos = () => !!(navigator.connection && navigator.connection.saveData);
  const color = (c) => (/^#[0-9a-fA-F]{6}$/.test(String(c)) ? String(c) : '#22c6a3');
  const enc = (c) => c.replace('#', '%23');

  // ------------------------------------------------------------ franja superior (SVG de 132×14 que se repite)
  function svgAdorno(nombre, colores) {
    const [a, b, c, d] = colores.map(color);
    const xs = [16.5, 49.5, 82.5, 115.5], cols = [a, b, c, d];
    const cable = (col) => `<path d='M0 1 Q16.5 11 33 1 T66 1 T99 1 T132 1' fill='none' stroke='${enc(col)}' stroke-opacity='.55' stroke-width='1'/>`;
    let dentro = '';
    if (nombre === 'banderines') {
      dentro = `<path d='M0 1 Q33 5 66 1 T132 1' fill='none' stroke='${enc(b)}' stroke-opacity='.5' stroke-width='1'/>` +
        xs.map((x, i) => `<polygon points='${x - 7},2.5 ${x + 7},2.5 ${x},13' fill='${enc(cols[i])}' fill-opacity='.85'/>`).join('');
    } else if (nombre === 'corazones') {
      dentro = cable(c) + xs.map((x, i) => `<g transform='translate(${x},6.2) scale(.78)'><path d='M0 5 C-7 -.5 -3.5 -5.5 0 -2 C3.5 -5.5 7 -.5 0 5Z' fill='${enc(cols[i])}' fill-opacity='.9'/></g>`).join('');
    } else if (nombre === 'flores') {
      const flor = (x, col, centro) => {
        let p = '';
        for (let k = 0; k < 5; k++) { const ang = (k * 72 - 90) * Math.PI / 180; p += `<circle cx='${(x + Math.cos(ang) * 2.7).toFixed(2)}' cy='${(7 + Math.sin(ang) * 2.7).toFixed(2)}' r='1.9' fill='${enc(col)}' fill-opacity='.9'/>`; }
        return p + `<circle cx='${x}' cy='7' r='1.3' fill='${enc(centro)}'/>`;
      };
      dentro = cable(c) + xs.map((x, i) => flor(x, i % 2 ? b : a, d)).join('');
    } else if (nombre === 'calabazas') {
      dentro = cable(d) + xs.map((x, i) => `<ellipse cx='${x}' cy='7.5' rx='3.9' ry='3.2' fill='${enc(i % 2 ? b : a)}' fill-opacity='.9'/><rect x='${x - .6}' y='3.2' width='1.2' height='2' fill='${enc(d)}'/>`).join('');
    } else {                                                  // 'luces'
      dentro = cable('#2f7d5b') + xs.map((x, i) => `<circle cx='${x}' cy='7' r='2.3' fill='${enc(cols[i])}' stroke='%23ffffff' stroke-opacity='.25'/>`).join('');
    }
    return `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='132' height='14' viewBox='0 0 132 14'>${dentro}</svg>")`;
  }
  // Navidad: guirnalda de pino con luces que titilan, bolas, campanas y acebo con moño. Todo vector propio, sin imágenes externas.
  // Solo se dibuja con números y colores validados (no entra texto del servidor).
  function ricoNavidad(w, colores) {
    const [a, b, c, d] = colores.map(color), mov = w < 640, paso = mov ? 84 : 124, f = (n) => Math.round(n * 10) / 10;
    const tonos = [a, b, c, '#d94f4f', '#e2b65a', '#3a8fd1'];
    const grad = (id, col) => `<radialGradient id='skg-${id}' cx='35%' cy='30%' r='75%'><stop offset='0' stop-color='#ffffff' stop-opacity='.85'/><stop offset='.35' stop-color='${col}'/><stop offset='1' stop-color='${col}' stop-opacity='.78'/></radialGradient>`;
    let defs = '', cuerpo = '', luces = '', n = 0;
    const bola = (x, largo, r, col, i) => {
      defs += grad('b' + i, col);
      return `<g class='sk-bal' style='transform-origin:${x}px 0;animation-delay:${f((i % 5) * -.7)}s'><line x1='${x}' y1='3' x2='${x}' y2='${largo}' stroke='#8a8f98' stroke-opacity='.7' stroke-width='.8'/>` +
        `<rect x='${f(x - 3)}' y='${largo - 1}' width='6' height='4.5' rx='1' fill='#d9b04a'/>` +
        `<circle cx='${x}' cy='${f(largo + 3.5 + r)}' r='${r}' fill='url(#skg-b${i})' stroke='#000' stroke-opacity='.12' stroke-width='.6'/>` +
        `<path d='M${f(x - r * .75)} ${f(largo + 3.5 + r)} Q${x} ${f(largo + 3.5 + r + r * .35)} ${f(x + r * .75)} ${f(largo + 3.5 + r)}' fill='none' stroke='#ffffff' stroke-opacity='.55' stroke-width='1.2'/>` +
        `<ellipse cx='${f(x - r * .35)}' cy='${f(largo + 3.5 + r * .55)}' rx='${f(r * .22)}' ry='${f(r * .13)}' fill='#fff' fill-opacity='.8'/></g>`;
    };
    const campana = (x, largo, s, i) => {
      defs += `<linearGradient id='skg-c${i}' x1='0' x2='1'><stop offset='0' stop-color='#f3d77b'/><stop offset='.5' stop-color='#d9a92f'/><stop offset='1' stop-color='#b98515'/></linearGradient>`;
      const y = largo + 2;
      return `<g class='sk-bal' style='transform-origin:${x}px 0;animation-delay:${f((i % 4) * -.9)}s'><line x1='${x}' y1='3' x2='${x}' y2='${y}' stroke='#8a8f98' stroke-opacity='.7' stroke-width='.8'/>` +
        `<path d='M${f(x - s)} ${f(y + s * 1.9)} Q${f(x - s * 1.05)} ${f(y + s * .3)} ${x} ${y} Q${f(x + s * 1.05)} ${f(y + s * .3)} ${f(x + s)} ${f(y + s * 1.9)} Z' fill='url(#skg-c${i})' stroke='#8a5f0e' stroke-opacity='.45' stroke-width='.6'/>` +
        `<rect x='${f(x - s * 1.15)}' y='${f(y + s * 1.8)}' width='${f(s * 2.3)}' height='2.2' rx='1.1' fill='#c99a25'/>` +
        `<circle cx='${x}' cy='${f(y + s * 2.35)}' r='${f(s * .32)}' fill='#a87810'/>` +
        `<path d='M${x} ${y} l${f(-s * .9)} ${f(-s * .6)} l${f(s * .45)} ${f(s * .05)} z M${x} ${y} l${f(s * .9)} ${f(-s * .6)} l${f(-s * .45)} ${f(s * .05)} z' fill='#c93b3b'/></g>`;
    };
    const acebo = (x, y, e, esp) => {                         // hojas de acebo, moño y tres bayas; esp = -1 espeja
      const t = `translate(${x} ${y}) scale(${esp * e} ${e})`;
      return `<g transform='${t}'><path d='M0 0 C6 -10 16 -12 24 -6 C19 -4 20 0 22 3 C16 1 12 5 8 6 C6 4 2 3 0 0Z' fill='#2f7d4b'/>` +
        `<path d='M4 4 C10 -3 20 -2 26 6 C22 7 21 11 22 14 C16 10 12 13 7 12 C7 9 4 7 4 4Z' fill='#3f9a5e' transform='rotate(25 4 4)'/>` +
        `<path d='M2 2 C-2 -6 -10 -8 -14 -4 C-11 -2 -12 2 -10 4 C-6 3 -3 5 0 6Z' fill='#2f7d4b'/>` +
        `<path d='M10 6 C2 4 -4 8 -2 16 L4 11 L10 18 C12 12 12 9 10 6Z' fill='#d23a3a'/><path d='M10 6 C18 4 24 8 22 16 L16 11 L10 18Z' fill='#e24d4d'/><circle cx='10' cy='8' r='2.6' fill='#b72b2b'/>` +
        `<circle cx='5' cy='1' r='2.4' fill='#d2342f'/><circle cx='9' cy='-1' r='2.4' fill='#e0413a'/><circle cx='8' cy='3' r='2.4' fill='#c92c2c'/><circle cx='4.4' cy='.3' r='.7' fill='#fff' fill-opacity='.8'/><circle cx='8.4' cy='-1.7' r='.7' fill='#fff' fill-opacity='.8'/></g>`;
    };
    // guirnalda de pino (arcos de 60 px) con luces
    let ruta = 'M-4 3';
    for (let x = -4; x < w + 60; x += 60) ruta += ` Q${x + 30} 15 ${x + 60} 3`;
    cuerpo += `<path d='${ruta}' fill='none' stroke='#2b6e4d' stroke-width='4' stroke-linecap='round' stroke-opacity='.95'/>` +
              `<path d='${ruta}' fill='none' stroke='#4faa78' stroke-width='1.4' stroke-dasharray='2 3.2' stroke-opacity='.9'/>`;
    for (let x = 26; x < w; x += 30) {
      const col = tonos[n % tonos.length], cls = 'tw' + (n % 3);
      const cy = f(3 + 8.6 * Math.sin(Math.PI * (((x + 4) % 60) / 60)));
      luces += `<g class='sk-tw ${cls}'><circle cx='${x}' cy='${cy}' r='7' fill='${col}' fill-opacity='.22'/><circle cx='${x}' cy='${cy}' r='3.1' fill='${col}' stroke='#fff' stroke-opacity='.55' stroke-width='.7'/><circle cx='${f(x - 1)}' cy='${f(cy - 1)}' r='.9' fill='#fff' fill-opacity='.9'/></g>`;
      n++;
    }
    // adornos colgantes (se saltan las esquinas, que llevan acebo)
    const largos = [9, 17, 12, 20, 14], radios = [7, 8.5, 7.5, 9, 7.8];
    let i = 0;
    for (let x = 70; x < w - 56; x += paso, i++) {
      if (i % 3 === 2) cuerpo += campana(Math.round(x), largos[i % 5] - 2, mov ? 4.6 : 5.4, i);
      else cuerpo += bola(Math.round(x), largos[i % 5], radios[i % 5] * (mov ? .85 : 1), tonos[(i * 2) % 6], i);
    }
    cuerpo += acebo(2, 4, mov ? .9 : 1.15, 1) + acebo(w - 2, 4, mov ? .9 : 1.15, -1);
    return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='50' viewBox='0 0 ${w} 50' preserveAspectRatio='xMinYMin slice'><defs>${defs}</defs>${cuerpo}${luces}</svg>`;
  }
  let rico = null, redim = 0;
  function pintarRico() { if (adorno && rico) adorno.innerHTML = ricoNavidad(Math.max(320, Math.round(window.innerWidth)), rico); }
  function alRedimensionar() { window.clearTimeout(redim); redim = window.setTimeout(pintarRico, 150); }
  function crearAdorno(nombre, colores, tema) {
    if (adorno) adorno.remove();
    adorno = document.createElement('div');
    adorno.id = 'circula-adorno'; adorno.setAttribute('aria-hidden', 'true'); adorno.style.pointerEvents = 'none';
    if (tema === 'navidad' && nombre === 'luces') {
      adorno.className = 'rico'; rico = colores; pintarRico(); window.addEventListener('resize', alRedimensionar);
    } else {
      adorno.style.backgroundImage = svgAdorno(ADORNOS.includes(nombre) ? nombre : 'luces', colores);
    }
    document.body.append(adorno);
  }

  // ------------------------------------------------------------ partículas (formas dibujadas en canvas)
  const FORMAS = {
    nieve(ctx, c) {                                           // contorno azul grisáceo: se ve también sobre fondo blanco
      if (c.r > 3.6) {                                         // copos grandes: estrella de 6 brazos
        ctx.lineCap = 'round';
        for (const [ancho, col] of [[2.6, `rgba(110,160,205,${c.a * 0.6})`], [1.2, `rgba(255,255,255,${c.a})`]]) {
          ctx.lineWidth = ancho; ctx.strokeStyle = col; ctx.beginPath();
          for (let k = 0; k < 3; k++) { const an = k * 1.0472; ctx.moveTo(-Math.cos(an) * c.r * 1.5, -Math.sin(an) * c.r * 1.5); ctx.lineTo(Math.cos(an) * c.r * 1.5, Math.sin(an) * c.r * 1.5); }
          ctx.stroke();
        }
      } else {
        ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 6.2832); ctx.fillStyle = `rgba(255,255,255,${c.a})`; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = `rgba(110,160,205,${Math.min(1, c.a)})`; ctx.stroke();
      }
    },
    burbujas(ctx, c) { ctx.beginPath(); ctx.arc(0, 0, c.r + 1.2, 0, 6.2832); ctx.lineWidth = 0.9; ctx.strokeStyle = rgba(c.col, c.a); ctx.stroke(); },
    corazones(ctx, c) { const s = c.r * 0.9; ctx.beginPath(); ctx.moveTo(0, s * 1.6); ctx.bezierCurveTo(-s * 2.4, -s * 0.2, -s * 1.2, -s * 2, 0, -s * 0.7); ctx.bezierCurveTo(s * 1.2, -s * 2, s * 2.4, -s * 0.2, 0, s * 1.6); ctx.fillStyle = rgba(c.col, c.a); ctx.fill(); },
    petalos(ctx, c) { ctx.beginPath(); ctx.ellipse(0, 0, c.r * 1.9, c.r * 1.05, 0, 0, 6.2832); ctx.fillStyle = rgba(c.col, c.a); ctx.fill(); },
    confeti(ctx, c) { ctx.fillStyle = rgba(c.col, c.a); ctx.fillRect(-c.r, -c.r * 0.5, c.r * 2, c.r); },
    hojas(ctx, c) { ctx.beginPath(); ctx.ellipse(0, 0, c.r * 2.4, c.r * 1.2, 0, 0, 6.2832); ctx.fillStyle = rgba(c.col, c.a); ctx.fill(); ctx.beginPath(); ctx.moveTo(-c.r * 2.4, 0); ctx.lineTo(c.r * 2.4, 0); ctx.lineWidth = 0.5; ctx.strokeStyle = rgba('#6b4c2a', c.a * 0.7); ctx.stroke(); },
    cometas(ctx, c) { const s = c.r * 2.6; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, 0); ctx.lineTo(0, s * 1.2); ctx.lineTo(-s * 0.7, 0); ctx.closePath(); ctx.fillStyle = rgba(c.col, c.a); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, s * 1.2); ctx.quadraticCurveTo(s * 0.6, s * 2.2, 0, s * 3.2); ctx.lineWidth = 0.7; ctx.strokeStyle = rgba(c.col, c.a * 0.8); ctx.stroke(); },
  };
  function rgba(hex, a) { const h = color(hex).slice(1); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; }
  const sube = () => tipo === 'burbujas' || tipo === 'cometas';

  function medir() { if (!canvas) return; canvas.width = Math.ceil(window.innerWidth); canvas.height = Math.ceil(window.innerHeight); }
  function nuevo(borde) {
    const col = tipo === 'nieve' ? '#ffffff' : pal[Math.floor(Math.random() * 3)];
    const nv = tipo === 'nieve';                                   // la nieve es más grande y visible que el resto de partículas
    return { x: Math.random() * canvas.width, y: borde ? (sube() ? canvas.height + 8 : -8) : Math.random() * canvas.height,
             r: nv ? 2 + Math.random() * 3.4 : 1.1 + Math.random() * 1.6, v: nv ? 0.4 + Math.random() * 0.7 : 0.25 + Math.random() * 0.45, f: Math.random() * 6.28, g: Math.random() * 6.28,
             w: (Math.random() - 0.5) * (nv ? 0.012 : 0.03), a: nv ? 0.65 + Math.random() * 0.3 : 0.3 + Math.random() * 0.3, col };
  }
  function pintar(t) {
    raf = window.requestAnimationFrame(pintar);
    if (document.hidden || t - ultimo < 33) return;                 // ~30 fotogramas por segundo; quieta con la pestaña oculta
    ultimo = t;
    const ctx = canvas.getContext('2d'), forma = FORMAS[tipo];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const c of copos) {
      c.y += sube() ? -c.v : c.v; c.f += 0.012; c.g += c.w; c.x += Math.sin(c.f) * 0.3 + (tipo === 'cometas' ? 0.12 : 0);
      if (c.y > canvas.height + 10 || c.y < -12 || c.x > canvas.width + 12) Object.assign(c, nuevo(true), { x: Math.random() * canvas.width });
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(tipo === 'cometas' ? 0.35 : c.g); forma(ctx, c); ctx.restore();
    }
  }
  function iniciarParticulas(nombre) {
    detenerParticulas();
    if (!PARTICULAS.includes(nombre) || sinMovimiento() || ahorroDeDatos()) return;
    const probe = document.createElement('canvas');
    if (!probe.getContext || !probe.getContext('2d')) return;      // sin soporte: sin partículas y sin errores
    canvas = probe; tipo = nombre;
    canvas.id = 'circula-particulas'; canvas.setAttribute('aria-hidden', 'true'); canvas.style.pointerEvents = 'none';
    document.body.append(canvas); medir();
    const n = Math.max(nombre === 'nieve' ? 22 : 12, Math.min(nombre === 'nieve' ? 60 : 26, Math.round(canvas.width / (nombre === 'nieve' ? 24 : 42))));
    copos = Array.from({ length: n }, () => nuevo(false));
    window.addEventListener('resize', medir);
    raf = window.requestAnimationFrame(pintar);
  }
  function detenerParticulas() {
    if (raf) window.cancelAnimationFrame(raf); raf = 0;
    window.removeEventListener('resize', medir);
    if (canvas) canvas.remove(); canvas = null; copos = [];
  }

  // ------------------------------------------------------------ aplicar / quitar
  function quitar() {
    [...html.classList].filter((c) => c === 'skin-activo' || c.startsWith('skin-')).forEach((c) => html.classList.remove(c));
    html.removeAttribute('data-temporada');
    for (const k of ['a', 'b', 'c', 'd']) html.style.removeProperty('--sk-' + k);
    html.style.removeProperty('--sk-emoji');
    if (adorno) adorno.remove(); adorno = null; rico = null; window.removeEventListener('resize', alRedimensionar); detenerParticulas();
  }
  function valido(e) {                                           // el servidor manda datos de una lista cerrada; lo demás se ignora
    return !!(e && e.activo === true && /^[a-z0-9_]{2,24}$/.test(String(e.tema)) && ADORNOS.includes(e.adorno) && PARTICULAS.includes(e.particula) &&
              typeof e.emoji === 'string' && e.emoji.length > 0 && e.emoji.length <= 6);
  }
  function aplicar(e) {
    quitar();
    if (!valido(e)) return;
    const p = e.paleta || {};
    pal = [p.a, p.b, p.c, p.d].map(color);
    html.classList.add('skin-activo', 'skin-' + e.tema); html.setAttribute('data-temporada', e.tema);
    ['a', 'b', 'c', 'd'].forEach((k, i) => html.style.setProperty('--sk-' + k, pal[i]));
    html.style.setProperty('--sk-emoji', JSON.stringify(e.emoji));
    crearAdorno(e.adorno, pal, e.tema);
    iniciarParticulas(e.particula);
  }

  function leerCache() { try { const c = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); if (c && Date.now() - c.t < 3600e3) return c.estado; } catch (_) {} return null; }
  function guardarCache(e) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), estado: e })); } catch (_) {} }

  // Tema de colores «Bosque vivo»: lo enciende o apaga el CRM (Temas y skins → casilla Web). La hoja se carga desde <head> según lo último que se supo.
  function temaDeColores(activo) {
    try { localStorage.setItem(TEMA_CLAVE, activo ? '1' : '0'); } catch (_) {}
    const hoja = document.getElementById('circula-tema-css');
    if (!activo && hoja) hoja.remove();
    if (activo && !hoja) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'circula-tema-css'; l.href = 'circula-tema.css?v=20261228'; document.head.appendChild(l); }
  }

  async function iniciar() {
    const guardado = leerCache();
    if (guardado) aplicar(guardado);                                // sin parpadeo: se aplica ya y luego se confirma con el servidor
    if (!base) return;
    try {
      const r = await fetch(base + '/skin?canal=web', { cache: 'no-store' });
      if (!r.ok) throw new Error('skin');
      const e = await r.json();
      if (typeof e.activo === 'boolean') { guardarCache(e); aplicar(e); }
      if (typeof e.tema_colores === 'boolean') temaDeColores(e.tema_colores);
    } catch (_) { /* sin red: queda lo que había (o nada) */ }
  }
  window.CIRCULA_SKIN = { aplicar, quitar, _formas: FORMAS, _svg: svgAdorno };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
