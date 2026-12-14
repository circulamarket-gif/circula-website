(() => {
  'use strict';
  // Skin navideño de CIRCULA. Pregunta GET {apiBaseUrl}/skin (la misma fuente que usan la app y el bot);
  // si el servidor no responde, usa la fecha (1 dic – 10 ene). Nunca interviene en botones, formularios ni enlaces.
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const CLAVE = 'circula_skin_v1';
  const html = document.documentElement;
  let canvas = null, guirnalda = null, raf = 0, ultimo = 0, copos = [];

  function leerCache() { try { const c = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); if (c && Date.now() - c.t < 3600e3) return !!c.activo; } catch (_) {} return null; }
  function guardarCache(activo) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ activo, t: Date.now() })); } catch (_) {} }
  function porFecha() { const d = new Date(), m = d.getMonth() + 1; return m === 12 || (m === 1 && d.getDate() <= 10); }
  const sinMovimiento = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ahorroDeDatos = () => !!(navigator.connection && navigator.connection.saveData);

  function crearGuirnalda() {
    if (guirnalda) return;
    guirnalda = document.createElement('div');
    guirnalda.id = 'circula-guirnalda'; guirnalda.setAttribute('aria-hidden', 'true');
    guirnalda.style.pointerEvents = 'none';
    document.body.append(guirnalda);
  }

  function medir() { if (!canvas) return; canvas.width = Math.ceil(window.innerWidth); canvas.height = Math.ceil(window.innerHeight); }
  function nuevoCopo(arriba) {
    return { x: Math.random() * canvas.width, y: arriba ? -6 : Math.random() * canvas.height, r: 1 + Math.random() * 1.7,
             v: 0.25 + Math.random() * 0.45, f: Math.random() * Math.PI * 2, a: 0.28 + Math.random() * 0.3 };
  }
  function pintar(t) {
    raf = window.requestAnimationFrame(pintar);
    if (document.hidden || t - ultimo < 33) return;                 // ~30 fotogramas por segundo y quieta si la pestaña está oculta
    ultimo = t;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const c of copos) {
      c.y += c.v; c.f += 0.012; c.x += Math.sin(c.f) * 0.25;
      if (c.y > canvas.height + 6) Object.assign(c, nuevoCopo(true), { x: Math.random() * canvas.width });
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,255,255,' + c.a + ')'; ctx.fill();
      ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(120,170,190,' + c.a * 0.8 + ')'; ctx.stroke();
    }
  }
  function iniciarNieve() {
    if (canvas || sinMovimiento() || ahorroDeDatos()) return;
    const probe = document.createElement('canvas');
    if (!probe.getContext || !probe.getContext('2d')) return;      // sin soporte: sin nieve y sin errores
    canvas = probe;
    canvas.id = 'circula-nieve'; canvas.setAttribute('aria-hidden', 'true'); canvas.style.pointerEvents = 'none';
    document.body.append(canvas); medir();
    const cantidad = Math.max(14, Math.min(38, Math.round(canvas.width / 38)));
    copos = Array.from({ length: cantidad }, () => nuevoCopo(false));
    window.addEventListener('resize', medir);
    raf = window.requestAnimationFrame(pintar);
  }
  function pararNieve() {
    if (raf) window.cancelAnimationFrame(raf); raf = 0;
    window.removeEventListener('resize', medir);
    if (canvas) canvas.remove(); canvas = null; copos = [];
  }
  function aplicar(activo) {
    html.classList.toggle('skin-navidad', !!activo);
    if (activo) { crearGuirnalda(); iniciarNieve(); }
    else { if (guirnalda) guirnalda.remove(); guirnalda = null; pararNieve(); }
  }

  async function iniciar() {
    const guardado = leerCache();
    aplicar(guardado === null ? porFecha() : guardado);             // sin parpadeo: se aplica ya y luego se confirma con el servidor
    if (!base) return;
    try {
      const r = await fetch(base + '/skin', { cache: 'no-store' });
      if (!r.ok) throw new Error('skin');
      const d = await r.json();
      if (typeof d.activo === 'boolean') { guardarCache(d.activo); aplicar(d.activo); }
    } catch (_) { guardarCache(porFecha()); }
  }
  window.CIRCULA_SKIN = { aplicar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
