(() => {
  'use strict';
  // Promoción visual de CIRCULA: sello «50% OFF» sobre la estrella de «Elige cómo quieres circular» y, en cada plan de pago
  // y en las suscripciones de Tiendas, el precio de lista tachado encima del precio vigente. El CRM (Temas y skins) la
  // enciende, la apaga o le pone fecha de fin por separado para web y app. Es solo visual: no cambia lo que se cobra.
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const CLASE = 'promo-';

  function limpiar() {
    document.querySelectorAll('[data-promo]').forEach((n) => n.remove());
    document.querySelectorAll('.promo-con-sello').forEach((n) => n.classList.remove('promo-con-sello'));
  }

  const aPesos = (n) => '$' + Math.round(n).toLocaleString('es-CO');
  const redondear = (n) => Math.round(n / 1000) * 1000;
  const marca = (el) => { el.dataset.promo = '1'; return el; };
  function tachado(valor, factor, enLinea) {
    const s = marca(document.createElement('s'));
    s.className = CLASE + 'antes' + (enLinea ? ' ' + CLASE + 'linea' : '');
    s.textContent = aPesos(redondear(valor * factor));
    s.setAttribute('aria-label', 'Precio de lista ' + s.textContent);
    return s;
  }

  function aplicar(p) {
    limpiar();
    if (!p || !p.activo) return;
    const factor = Number(p.factor) > 1 ? Number(p.factor) : 2;
    // 1) sello y texto en el recuadro «Elige cómo quieres circular»
    const banner = document.querySelector('.plans-banner');
    if (banner) {
      banner.classList.add('promo-con-sello');
      const sello = marca(document.createElement('div'));
      sello.className = CLASE + 'sello'; sello.setAttribute('role', 'img'); sello.setAttribute('aria-label', 'Descuento ' + p.sello);
      sello.textContent = String(p.sello || '50% OFF');
      banner.append(sello);
      const texto = banner.querySelector('p');
      if (texto && p.texto) { const t = marca(document.createElement('span')); t.className = CLASE + 'texto'; t.textContent = p.texto; texto.after(t); }
    }
    // 2) planes de pago: el precio vigente se queda y encima va el de lista tachado (Gratis no lleva)
    document.querySelectorAll('.plans-grid .plan-price').forEach((pr) => {
      const m = (pr.firstChild && pr.firstChild.nodeType === 3 ? pr.firstChild.textContent : pr.textContent).match(/\$\s*([\d.]+)/);
      const v = m ? Number(m[1].replace(/\./g, '')) : 0;
      if (v > 0) pr.prepend(tachado(v, factor, false));
    });
    // 3) suscripciones de Tiendas: cada importe lleva su precio de lista tachado delante
    document.querySelectorAll('.store-plans strong').forEach((st) => {
      const m = st.textContent.match(/\$\s*([\d.]+)/);
      const v = m ? Number(m[1].replace(/\./g, '')) : 0;
      if (v > 0) st.before(tachado(v, factor, true), ' ');
    });
    const caja = document.querySelector('.store-plans');
    if (caja && p.texto) { const t = marca(document.createElement('p')); t.className = CLASE + 'texto ' + CLASE + 'texto-caja'; t.textContent = '🏷️ ' + p.sello + ' · ' + p.texto; caja.querySelector('h3')?.after(t); }
  }

  async function cargar() {
    if (!base) return;
    try {
      const r = await fetch(base + '/promo?canal=web', { cache: 'no-store' });
      if (!r.ok) throw new Error('promo ' + r.status);
      aplicar(await r.json());
    } catch (e) { /* sin red o servidor viejo: la página queda con los precios normales, sin sello */ }
  }

  window.circulaPromoAplicar = aplicar;       // para pruebas
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cargar); else cargar();
})();
