/* CIRCULA · «Mi sesión» (web): título con logo, «Mis servicios» debajo de «Mis solicitudes», Enter para enviar en el chat
   y la pregunta de trueque con el texto «Hola, quiero cambiar un/a:». Se carga solo desde ficha-plan.js. Solo usa textContent. */
(function () {
  'use strict';
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const token = () => { try { return sessionStorage.getItem('circula_access_token'); } catch (_) { return null; } };
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); Object.assign(e, props || {}); hijos.forEach(h => e.append(h)); return e; };

  document.head.append(el('style', { textContent: `
    #ms-titulo{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 0 14px}
    #ms-titulo strong{font-size:1.5rem;letter-spacing:.08em;font-weight:900;color:#173e3d}
    #ms-titulo img{width:46px;height:46px;border-radius:12px;object-fit:cover}
    #ms-servicios{margin:18px 0;text-align:left}
    #ms-servicios .ms-item{background:#fff;border:1px solid #d8ebe4;border-radius:16px;padding:14px;margin-top:10px;box-shadow:0 8px 24px #17483b10}
    #ms-servicios .ms-item.pendiente{background:#fff8e6;border-color:#f0dca4}
    #ms-servicios h4{margin:0 0 4px} #ms-servicios .ms-falta{margin:8px 0 0;font-weight:700}
    #ms-servicios ul{margin:4px 0 0 18px;padding:0} #ms-servicios .ms-ben{font-size:.9em;color:#33524c}` }));

  async function pedir() {
    const r = await fetch(base + '/app/servicios', { headers: { Authorization: 'Bearer ' + token() } });
    if (!r.ok) throw new Error('no');
    return r.json();
  }
  function irAlAsistente(mensaje) { window.dispatchEvent(new CustomEvent('circula:chat-prompt', { detail: { prompt: mensaje } })); }

  function tarjeta(s) {
    const caja = el('div', { className: 'ms-item ' + (s.estado === 'pendiente' ? 'pendiente' : 'ok') });
    caja.append(el('h4', { textContent: (s.icono || '') + ' ' + (s.titulo || '') }), el('div', { textContent: s.resumen || '' }));
    if ((s.pasos_pendientes || []).length) {
      caja.append(el('div', { className: 'ms-falta', textContent: 'Te hace falta:' }));
      const ul = el('ul'); s.pasos_pendientes.forEach(p => ul.append(el('li', { textContent: p }))); caja.append(ul);
    }
    if ((s.beneficios || []).length) {
      caja.append(el('div', { className: 'ms-falta', textContent: 'Beneficios de tu plan:' }));
      const ul = el('ul', { className: 'ms-ben' }); s.beneficios.forEach(b => ul.append(el('li', { textContent: b }))); caja.append(ul);
    }
    const a = s.accion || {};
    const b = el('button', { type: 'button', className: 'button soft', textContent: a.texto || 'Gestionar con el asistente' });
    b.style.marginTop = '10px';
    b.addEventListener('click', () => irAlAsistente(a.mensaje || 'Quiero gestionar mis servicios'));
    caja.append(b);
    return caja;
  }

  async function montar(vista) {
    if (!token() || !vista.querySelector('#logout') || vista.dataset.misesion === '1') return;
    vista.dataset.misesion = '1';
    if (!vista.querySelector('#ms-titulo')) {
      const t = el('div', { id: 'ms-titulo' }, el('strong', { textContent: 'MI SESIÓN CIRCULA' }), el('img', { src: 'assets/circula_logo.jpg', alt: 'Logo de CIRCULA' }));
      vista.prepend(t);
    }
    try {
      const r = await pedir();
      if (vista.querySelector('#ms-servicios')) return;
      const sec = el('section', { id: 'ms-servicios' }, el('h3', { textContent: 'Mis servicios' }),
        el('p', { className: 'section-intro', textContent: 'Lo que usas con CIRCULA y lo que te falta para que funcione al 100%. Toca el botón de un servicio para gestionarlo con el asistente.' }));
      (r.items || []).forEach(s => sec.append(tarjeta(s)));
      const solicitudes = vista.querySelector('.account-requests');
      if (solicitudes) solicitudes.after(sec); else vista.append(sec);
    } catch (_) { vista.dataset.misesion = ''; }
  }

  // ---- chat: Enter envía (Shift+Enter hace salto de línea); el botón Enviar sigue funcionando
  function chat() {
    const texto = document.getElementById('chat-text'); const form = document.getElementById('chat-form');
    if (!texto || !form || texto.dataset.enterEnvia === '1') return;
    texto.dataset.enterEnvia = '1';
    texto.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      if (texto.value.trim()) { if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
    });
    // Trueque: cuando el asistente pregunta qué artículo se ofrece, la sugerencia queda «Hola, quiero cambiar un/a: »
    const caja = document.getElementById('chat-messages');
    if (caja) new MutationObserver(() => {
      const ultimo = caja.lastElementChild;
      if (!ultimo || !/qué artículo pones a disposición para cambio/i.test(ultimo.textContent || '')) return;
      const poner = () => { if (!texto.value || /^hola, quiero consultar por/i.test(texto.value)) { texto.value = 'Hola, quiero cambiar un/a: '; } texto.focus(); try { texto.setSelectionRange(texto.value.length, texto.value.length); } catch (_) { /* sin cursor */ } };
      [0, 250, 700].forEach(ms => setTimeout(poner, ms));
    }).observe(caja, { childList: true });
  }

  function iniciar() {
    const vista = document.getElementById('profile-view');
    if (vista) {
      new MutationObserver(() => { if (vista.hidden) { vista.dataset.misesion = ''; return; } montar(vista); }).observe(vista, { childList: true });
      window.addEventListener('circula:logout', () => { vista.dataset.misesion = ''; });
      if (!vista.hidden) montar(vista);
    }
    chat();
    new MutationObserver(chat).observe(document.body, { childList: true, subtree: true });   // por si el chat se crea después
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
