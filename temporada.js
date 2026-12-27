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
  const TEMAS = ['navidad', 'vacaciones', 'san_valentin', 'mujer', 'nino', 'madre', 'padre', 'cometas', 'amor_amistad', 'halloween'];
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
  function crearAdorno(nombre, colores) {
    if (adorno) adorno.remove();
    adorno = document.createElement('div');
    adorno.id = 'circula-adorno'; adorno.setAttribute('aria-hidden', 'true'); adorno.style.pointerEvents = 'none';
    adorno.style.backgroundImage = svgAdorno(ADORNOS.includes(nombre) ? nombre : 'luces', colores);
    document.body.append(adorno);
  }

  // ------------------------------------------------------------ partículas (formas dibujadas en canvas)
  const FORMAS = {
    nieve(ctx, c) { ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 6.2832); ctx.fillStyle = `rgba(255,255,255,${c.a})`; ctx.fill(); ctx.lineWidth = 0.6; ctx.strokeStyle = `rgba(120,170,190,${c.a * 0.8})`; ctx.stroke(); },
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
    return { x: Math.random() * canvas.width, y: borde ? (sube() ? canvas.height + 8 : -8) : Math.random() * canvas.height,
             r: 1.1 + Math.random() * 1.6, v: 0.25 + Math.random() * 0.45, f: Math.random() * 6.28, g: Math.random() * 6.28, w: (Math.random() - 0.5) * 0.03,
             a: 0.3 + Math.random() * 0.3, col };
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
    const n = Math.max(12, Math.min(nombre === 'nieve' ? 38 : 26, Math.round(canvas.width / 42)));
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
    if (adorno) adorno.remove(); adorno = null; detenerParticulas();
  }
  function valido(e) {                                           // el servidor manda datos de una lista cerrada; lo demás se ignora
    return !!(e && e.activo === true && TEMAS.includes(e.tema) && ADORNOS.includes(e.adorno) && PARTICULAS.includes(e.particula) &&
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
    crearAdorno(e.adorno, pal);
    iniciarParticulas(e.particula);
  }

  function leerCache() { try { const c = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); if (c && Date.now() - c.t < 3600e3) return c.estado; } catch (_) {} return null; }
  function guardarCache(e) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), estado: e })); } catch (_) {} }

  async function iniciar() {
    const guardado = leerCache();
    if (guardado) aplicar(guardado);                                // sin parpadeo: se aplica ya y luego se confirma con el servidor
    if (!base) return;
    try {
      const r = await fetch(base + '/skin', { cache: 'no-store' });
      if (!r.ok) throw new Error('skin');
      const e = await r.json();
      if (typeof e.activo === 'boolean') { guardarCache(e); aplicar(e); }
    } catch (_) { /* sin red: queda lo que había (o nada) */ }
  }
  window.CIRCULA_SKIN = { aplicar, quitar, _formas: FORMAS, _svg: svgAdorno };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
