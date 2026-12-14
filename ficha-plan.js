/* CIRCULA · Ficha "Mi plan" en Mi cuenta: beneficios del plan, qué puedes hacer en cada servicio y qué ganas al subir.
   Se carga DESPUÉS de app.js. Solo usa textContent (nada de innerHTML con datos del servidor). */
(function () {
  'use strict';
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const token = () => { try { return sessionStorage.getItem('circula_access_token'); } catch (_) { return null; } };
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); Object.assign(e, props || {}); hijos.forEach(h => e.append(h)); return e; };

  const estilo = el('style', { textContent: `
    #ficha-plan{margin:18px 0;text-align:left}
    #ficha-plan .fp-card{background:#fff;border:1px solid #d8ebe4;border-radius:18px;padding:18px;margin:0 0 12px;box-shadow:0 10px 30px #17483b10}
    #ficha-plan h3{margin:0 0 6px}
    #ficha-plan .fp-barra{height:10px;border-radius:99px;background:#e4f5ef;overflow:hidden;margin:10px 0 6px}
    #ficha-plan .fp-barra>span{display:block;height:100%;background:linear-gradient(120deg,#12b493,#067c70)}
    #ficha-plan ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:7px}
    #ficha-plan details summary{cursor:pointer;font-weight:800}
    #ficha-plan .fp-mejora{border-left:4px solid #12b493;padding-left:12px;margin:12px 0}
    #ficha-plan small{color:#657c77}` });
  document.head.append(estilo);

  async function pedir() {
    const r = await fetch(base + '/app/plan', { headers: { Authorization: 'Bearer ' + token() } });
    if (!r.ok) throw new Error('No pudimos cargar los beneficios de tu plan.');
    return r.json();
  }

  function filas(lista, conTitulo) {
    const ul = el('ul');
    lista.forEach(b => {
      const li = el('li');
      li.append(el('strong', { textContent: `${b.icono || ''} ${conTitulo ? b.titulo : b.nombre}: ` }), document.createTextNode(conTitulo ? b.valor : b.detalle));
      ul.append(li);
    });
    return ul;
  }

  function dibujar(f) {
    const caja = el('section', { id: 'ficha-plan' });
    const actual = el('div', { className: 'fp-card' });
    actual.append(el('h3', { textContent: `Tu plan: ${f.plan} · ${f.precio_texto}` }));
    if (f.es_pago && f.dias_restantes != null) {
      const barra = el('div', { className: 'fp-barra' }, el('span'));
      barra.firstChild.style.width = Math.max(0, Math.min(100, Math.round(100 * f.dias_restantes / 30))) + '%';
      actual.append(barra, el('small', { textContent: f.dias_restantes > 0 ? `Te quedan ${f.dias_restantes} ${f.dias_restantes === 1 ? 'día' : 'días'} · vence el ${f.vence_texto}` : 'Tu suscripción ya venció.' }));
    }
    actual.append(el('h4', { textContent: 'Lo que incluye tu plan' }), filas(f.beneficios, true));
    if (f.aviso) actual.append(el('p', {}, el('small', { textContent: 'ℹ️ ' + f.aviso })));
    caja.append(actual);

    const det = el('details', { className: 'fp-card' }, el('summary', { textContent: 'Qué puedes hacer en cada servicio' }), filas(f.servicios, false));
    caja.append(det);

    const subir = el('div', { className: 'fp-card' });
    if ((f.mejoras || []).length) {
      subir.append(el('h3', { textContent: f.es_pago ? 'Si subes de plan' : 'Si subes a un plan de pago' }));
      f.mejoras.forEach(m => {
        const bloque = el('div', { className: 'fp-mejora' }, el('strong', { textContent: `${m.plan} · ${m.precio_texto}` }));
        const ul = el('ul'); m.ventajas.forEach(v => ul.append(el('li', { textContent: v }))); bloque.append(ul); subir.append(bloque);
      });
      subir.append(el('p', {}, el('button', { type: 'button', className: 'button primary', textContent: 'Ver planes y pagar →' })));
      subir.querySelector('button').addEventListener('click', () => {
        const dest = document.querySelector('[data-page="planes"]');
        if (dest) dest.click(); else location.hash = '#planes';
      });
    } else subir.append(el('p', { textContent: '🌟 Ya tienes el plan más completo.' }));
    caja.append(subir);
    return caja;
  }

  async function montar(vista) {
    if (!token() || vista.querySelector('#ficha-plan') || !vista.querySelector('#logout') || vista.dataset.fichaPlan === '1') return;
    vista.dataset.fichaPlan = '1';
    try {
      const f = await pedir();
      if (vista.querySelector('#ficha-plan')) return;
      const caja = dibujar(f);
      const intro = vista.querySelector('.section-intro');
      if (intro) intro.after(caja); else vista.prepend(caja);
    } catch (e) {
      /* se reintenta en el próximo redibujado */
    } finally {
      vista.dataset.fichaPlan = '';
    }
  }

  function iniciar() {
    const vista = document.getElementById('profile-view');
    if (!vista) return;
    new MutationObserver(() => { if (vista.hidden) { vista.dataset.fichaPlan = ''; return; } montar(vista); }).observe(vista, { childList: true });
    window.addEventListener('circula:logout', () => { vista.dataset.fichaPlan = ''; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  // «Ya tengo código»: en las tarjetas que invitan a crear cuenta o iniciar sesión (al tocar un servicio) también se ofrece vincular el código que ya tienes.
  function agregarYaTengoCodigo() {
    document.querySelectorAll('.invite-actions').forEach(caja => {
      if (caja.querySelector('[data-ya-codigo]')) return;
      const b = el('button', { type: 'button', className: 'button invite-login', textContent: 'Ya tengo código' });
      b.dataset.yaCodigo = '1';
      b.addEventListener('click', () => {
        const ir = document.querySelector('[data-view="cuenta"]'); if (ir) ir.click();
        const pestana = document.querySelector('[data-auth-tab="link"]'); if (pestana) pestana.click();
      });
      caja.append(b);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', agregarYaTengoCodigo); else agregarYaTengoCodigo();
  // Carga el bloque del Programa de Embajadores (solo se muestra a quien el equipo habilitó como Embajador).
  try {
    ['embajador.js?v=20261217', 'mi-sesion.js?v=20261217', 'autocodigo.js?v=20261209', 'carrito.js?v=20261211', 'panel-negocio.js?v=20261216', 'negocios.js?v=20261216'].forEach(src => { const e = document.createElement('script'); e.src = src; e.defer = true; document.head.append(e); });
  } catch (_) { /* no es crítico */ }
})();
