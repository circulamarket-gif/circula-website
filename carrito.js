/* CIRCULA · Carrito de la vitrina (web). Se carga solo desde ficha-plan.js. Solo usa textContent.
   Pone los botones «Comprar ahora», «Hablar con un asesor (negociar)» y «🛒» en cada tarjeta que tenga el atributo data-oferta-id
   (id de la publicación; para productos de tienda: 1000000000 + id del producto) y un botón flotante «Mi carrito».
   También se puede usar a mano: window.CirculaCarrito.botones(ofertaId) devuelve el bloque de botones. */
(function () {
  'use strict';
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const token = () => { try { return sessionStorage.getItem('circula_access_token'); } catch (_) { return null; } };
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); Object.assign(e, props || {}); hijos.forEach(h => e.append(h)); return e; };
  const cop = n => '$' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  document.head.append(el('style', { textContent: `
    .cc-botones{display:grid;gap:6px;margin-top:8px}.cc-fila{display:flex;gap:6px}
    .cc-botones button,.cc-panel button{cursor:pointer;border-radius:10px;border:1px solid #2fbf8f;padding:8px 10px;font-weight:700;background:#fff;color:#173e3d}
    .cc-botones .cc-comprar,.cc-panel .cc-comprar{background:#2fbf8f;color:#fff;flex:1}.cc-botones .cc-neg{width:100%}
    #cc-flotante{position:fixed;right:16px;bottom:16px;z-index:9000;border-radius:999px;box-shadow:0 8px 24px #0003;padding:12px 16px;background:#173e3d;color:#fff;border:0;font-weight:800;cursor:pointer}
    .cc-fondo{position:fixed;inset:0;background:#0006;z-index:9100;display:flex;align-items:flex-end;justify-content:center}
    .cc-panel{background:#fff;width:min(560px,100%);max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px;display:grid;gap:8px}
    .cc-item{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #e3efe9;padding:6px 0}
    .cc-error{color:#b3261e;font-weight:700}.cc-muted{color:#51706a;font-size:.9em}` }));

  async function llamar(ruta, cuerpo) {
    const t = token();
    if (!t) throw new Error('Inicia sesión en tu cuenta CIRCULA para usar el carrito y comprar.');
    const r = await fetch(base + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || j.message || 'No se pudo completar la acción.'); e.status = r.status; e.data = j; throw e; }
    return j;
  }

  function modal(...hijos) {
    const fondo = el('div', { className: 'cc-fondo' });
    const panel = el('div', { className: 'cc-panel' });
    panel.append(...hijos);
    fondo.append(panel);
    fondo.addEventListener('click', e => { if (e.target === fondo) fondo.remove(); });
    document.body.append(fondo);
    return { fondo, panel, cerrar: () => fondo.remove() };
  }
  function aviso(texto, error) {
    const m = modal(el('p', { className: error ? 'cc-error' : '', textContent: texto }), el('button', { textContent: 'Cerrar', onclick: () => m.cerrar() }));
  }

  async function agregar(id) {
    try { const r = await llamar('/app/carrito/agregar', { oferta_id: id }); aviso('Agregado al carrito (' + r.cantidad + ' producto(s)).'); }
    catch (e) { aviso(e.message, true); }
  }

  function resultado(r, modo) {
    const salas = r.salas || [];
    const hijos = [el('h3', { textContent: modo === 'comprar' ? '¡Listo! Tu compra está en marcha' : '¡Listo! Un asesor te atenderá' }), el('p', { textContent: r.mensaje || '' })];
    salas.forEach(s => hijos.push(el('div', { className: 'cc-item', textContent: 'Sala #' + s.sala_id + ': ' + (s.productos || []).join(', ') + ' (' + cop(s.subtotal) + ')' })));
    if (salas.length) hijos.push(el('button', { className: 'cc-comprar', textContent: 'Hablar con mi asesor', onclick: () => { window.dispatchEvent(new CustomEvent('circula:chat-prompt', { detail: { prompt: '/sala ' + salas[0].sala_id + ' Hola, quiero continuar con mi compra.' } })); document.querySelectorAll('.cc-fondo').forEach(n => n.remove()); } }));
    const m = modal(...hijos, el('button', { textContent: 'Cerrar', onclick: () => m.cerrar() }));
  }

  async function comprar(modo, ids) {
    try {
      const cuerpo = { modo, confirmo_datos: false }; if (ids) cuerpo.oferta_ids = ids;
      let r = await llamar('/app/carrito/comprar', cuerpo);
      if (r.requiere_confirmacion) {
        const e = r.entrega || {};
        await new Promise(res => {
          const m = modal(el('h3', { textContent: 'Confirma tu dirección de entrega' }), el('p', { textContent: (e.ciudad || '') + ' · ' + (e.direccion || '') + ' · ' + (e.barrio || '') }),
            el('p', { className: 'cc-muted', textContent: 'Con estos datos un asesor te calculará el costo total con el envío. Si no son correctos, cámbialos en «Mi sesión».' }),
            el('button', { className: 'cc-comprar', textContent: 'Sí, son correctos', onclick: async () => { m.cerrar(); try { r = await llamar('/app/carrito/comprar', Object.assign(cuerpo, { confirmo_datos: true })); resultado(r, modo); } catch (er) { aviso(er.message, true); } res(); } }),
            el('button', { textContent: 'Cambiar datos', onclick: () => { m.cerrar(); res(); } }));
        });
        return;
      }
      resultado(r, modo);
    } catch (e) { aviso(e.message, true); }
  }

  async function comprarUno(id, modo) {
    try { await llamar('/app/carrito/agregar', { oferta_id: id }); } catch (e) { aviso(e.message, true); return; }
    await comprar(modo, [id]);
  }

  async function abrir() {
    const m = modal(el('h3', { textContent: '🛒 Mi carrito' }), el('p', { textContent: 'Cargando…' }));
    async function pintar(d) {
      const grupos = d.grupos || [];
      const hijos = [el('h3', { textContent: '🛒 Mi carrito' })];
      if (!grupos.length) hijos.push(el('p', { textContent: 'Tu carrito está vacío. Agrega productos desde la vitrina.' }));
      grupos.forEach(g => {
        hijos.push(el('strong', { textContent: g.vendedor + ' · subtotal ' + cop(g.subtotal) }));
        (g.items || []).forEach(i => hijos.push(el('div', { className: 'cc-item' }, el('span', { textContent: i.titulo + ' · ' + cop(i.precio) + ' · ' + (i.ciudad || '') }),
          el('button', { textContent: 'Quitar', onclick: async () => { try { pintar(await llamar('/app/carrito/quitar', { oferta_id: i.oferta_id })); } catch (e) { aviso(e.message, true); } } }))));
      });
      if (grupos.length) {
        const en = d.entrega || {};
        hijos.push(el('strong', { textContent: 'Total productos: ' + cop(d.total) + ' (el envío te lo informa el asesor)' }),
          el('p', { className: 'cc-muted', textContent: en.tiene ? 'Entrega: ' + en.ciudad + ' · ' + en.direccion : 'Aún no tienes dirección de entrega: regístrala en «Mi sesión».' }));
        if (grupos.length > 1) hijos.push(el('p', { className: 'cc-muted', textContent: 'Hay varios vendedores: abriremos una sala por cada uno.' }));
        hijos.push(el('button', { className: 'cc-comprar', textContent: 'Comprar ahora', onclick: () => { m.cerrar(); comprar('comprar'); } }),
          el('button', { textContent: 'Hablar con un asesor (negociar)', onclick: () => { m.cerrar(); comprar('negociar'); } }));
      }
      hijos.push(el('button', { textContent: 'Cerrar', onclick: () => m.cerrar() }));
      m.panel.replaceChildren(...hijos);
    }
    try { await pintar(await llamar('/app/carrito')); } catch (e) { m.panel.replaceChildren(el('p', { className: 'cc-error', textContent: e.message }), el('button', { textContent: 'Cerrar', onclick: () => m.cerrar() })); }
  }

  function botones(id) {
    const caja = el('div', { className: 'cc-botones' });
    caja.append(
      el('div', { className: 'cc-fila' }, el('button', { className: 'cc-comprar', textContent: 'Comprar ahora', onclick: () => comprarUno(id, 'comprar') }), el('button', { textContent: '🛒', title: 'Agregar al carrito', onclick: () => agregar(id) })),
      el('button', { className: 'cc-neg', textContent: 'Hablar con un asesor (negociar)', onclick: () => comprarUno(id, 'negociar') }));
    return caja;
  }

  function decorar() {
    document.querySelectorAll('[data-oferta-id]:not([data-cc])').forEach(n => {
      const id = parseInt(n.getAttribute('data-oferta-id'), 10);
      n.setAttribute('data-cc', '1');
      if (id > 0) n.append(botones(id));
    });
  }

  window.CirculaCarrito = { botones, agregar, abrir, comprar, decorar };
  const flot = el('button', { id: 'cc-flotante', textContent: '🛒 Mi carrito', onclick: abrir });
  document.body.append(flot);
  decorar();
  try { new MutationObserver(decorar).observe(document.body, { childList: true, subtree: true }); } catch (_) { /* sin observador */ }
})();
