/* CIRCULA · Fase 6 (web): vitrina propia de restaurantes/tiendas + carrito y pedido del restaurante. Se carga desde ficha-plan.js.
   Solo usa textContent (nada de innerHTML con datos del servidor). Necesita en app.js: data-prod-id en cada plato y window.CirculaAbrirRestaurante. */
(function () {
  'use strict';
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const token = () => { try { return sessionStorage.getItem('circula_access_token'); } catch (_) { return null; } };
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); Object.assign(e, props || {}); hijos.forEach(h => e.append(h)); return e; };
  const cop = n => '$' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  document.head.append(el('style', { textContent: `
    .nv-vitrina{margin:16px 0;text-align:left}.nv-vitrina h3{margin:0 0 8px}
    .nv-filtros{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px}
    .nv-filtros input,.nv-filtros select{padding:9px;border:1px solid #cfe3db;border-radius:10px;font:inherit;width:100%;box-sizing:border-box}
    .nv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
    .nv-card{background:#fff;border:1px solid #d8ebe4;border-radius:16px;padding:12px;display:grid;gap:6px;box-shadow:0 8px 24px #17483b10}
    .nv-card.vip{border-color:#f2b705;box-shadow:0 8px 24px #f2b70530}
    .nv-card img{width:56px;height:56px;border-radius:12px;object-fit:cover;background:#eef9f4}
    .nv-cab{display:flex;gap:10px;align-items:center}.nv-cab b{display:block}
    .nv-badge{font-size:.78em;font-weight:800;background:#fff3c4;border-radius:99px;padding:2px 8px;display:inline-block}
    .nv-muted{color:#51706a;font-size:.9em}.nv-sub{margin:14px 0 6px;font-weight:800}
    .nv-btn{cursor:pointer;border-radius:10px;border:1px solid #2fbf8f;padding:8px 12px;font-weight:700;background:#fff;color:#173e3d}
    .nv-btn.pri{background:#2fbf8f;color:#fff}.nv-btn:disabled{opacity:.5;cursor:default}
    .nv-prods{display:grid;gap:6px;margin-top:6px}.nv-prod{border-top:1px solid #e3efe9;padding:8px 0}
    .nv-mas{margin-left:auto;white-space:nowrap}
    #nv-barra{position:sticky;bottom:10px;z-index:50;margin-top:14px}
    #nv-barra button{width:100%;padding:13px;font-size:1em;box-shadow:0 8px 24px #0003}
    .nv-fondo{position:fixed;inset:0;background:#0006;z-index:9200;display:flex;align-items:flex-end;justify-content:center}
    .nv-panel{background:#fff;width:min(560px,100%);max-height:90vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px;display:grid;gap:8px}
    .nv-panel label{display:grid;gap:3px;font-weight:700}.nv-panel input,.nv-panel textarea,.nv-panel select{padding:9px;border:1px solid #cfe3db;border-radius:10px;font:inherit}
    .nv-fila{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #e3efe9;padding:6px 0}
    .nv-qty{display:flex;gap:6px;align-items:center}.nv-qty button{width:30px;height:30px;border-radius:8px;border:1px solid #2fbf8f;background:#fff;cursor:pointer;font-weight:900}
    .nv-error{color:#b3261e;font-weight:700}.nv-ok{color:#0b6b4b;font-weight:700}` }));

  async function ir(ruta, cuerpo, auth) {
    const h = { 'Content-Type': 'application/json' };
    if (auth) { const t = token(); if (!t) throw new Error('Inicia sesión en tu cuenta CIRCULA para hacer tu pedido.'); h.Authorization = 'Bearer ' + t; }
    const r = await fetch(base + ruta, { method: cuerpo ? 'POST' : 'GET', headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || j.message || 'No se pudo completar la acción.');
    return j;
  }
  function modal(...hijos) {
    const fondo = el('div', { className: 'nv-fondo' }); const panel = el('div', { className: 'nv-panel' }); panel.append(...hijos); fondo.append(panel);
    fondo.addEventListener('click', e => { if (e.target === fondo) fondo.remove(); });
    document.body.append(fondo); return { fondo, panel, cerrar: () => fondo.remove() };
  }

  /* ---------------------------------------------------------------- vitrina de restaurantes y tiendas */
  function tarjeta(n) {
    const c = el('div', { className: 'nv-card' + (n.destacado ? ' vip' : '') });
    const img = el('img', { alt: '', loading: 'lazy', src: base.replace(/\/api\/v1$/, '') + n.logo_url }); img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
    const cab = el('div', { className: 'nv-cab' }, img, el('div', {}, el('b', { textContent: n.nombre }),
      el('span', { className: 'nv-muted', textContent: [n.emoji, n.categoria].filter(Boolean).join(' ') })));
    c.append(cab);
    if (n.destacado) c.append(el('span', { className: 'nv-badge', textContent: '⭐ Destacado' }));
    c.append(el('span', { className: 'nv-muted', textContent: [n.ciudad, n.zona].filter(Boolean).join(' · ') }),
      el('span', { textContent: (n.abierto ? '🟢 Abierto' : '🔴 Cerrado') + (n.horario ? ' · ' + n.horario : '') }));
    if (n.descripcion) c.append(el('span', { className: 'nv-muted', textContent: n.descripcion.slice(0, 110) }));
    const b = el('button', { className: 'nv-btn pri', textContent: n.tipo === 'restaurante' ? 'Ver menú y pedir →' : 'Ver productos →' });
    b.addEventListener('click', () => abrir(n, c));
    c.append(b); return c;
  }

  async function abrir(n, card) {
    if (n.tipo === 'restaurante') {
      if (window.CirculaAbrirRestaurante) window.CirculaAbrirRestaurante({ id: n.id, nombre: n.nombre, ciudad: n.ciudad });
      return;
    }
    let caja = card.querySelector('.nv-prods');
    if (caja) { caja.remove(); return; }
    caja = el('div', { className: 'nv-prods' }, el('span', { className: 'nv-muted', textContent: 'Cargando…' })); card.append(caja);
    try {
      const j = await ir('/tiendas?ciudad=' + encodeURIComponent(String(n.ciudad).split(' - ')[0]));
      const lista = (j.items || []).filter(i => i.tienda_id === n.id);
      caja.replaceChildren();
      if (!lista.length) caja.append(el('span', { className: 'nv-muted', textContent: 'Esta tienda no tiene productos disponibles ahora.' }));
      lista.forEach(i => {
        const f = el('div', { className: 'nv-prod' }, el('b', { textContent: i.producto + (i.gramaje ? ' · ' + i.gramaje : '') }), el('div', { textContent: cop(i.precio_cop) }));
        if (Number(i.precio_cop) > 0 && n.abierto) f.dataset.ofertaId = String(1000000000 + Number(i.producto_id));   // carrito.js pone «Comprar ahora» / «Negociar»
        caja.append(f);
      });
    } catch (e) { caja.replaceChildren(el('span', { className: 'nv-error', textContent: e.message })); }
  }

  function montarVitrina(seccion, tipo) {
    if (!seccion || seccion.querySelector('.nv-vitrina')) return;
    const caja = el('section', { className: 'nv-vitrina' });
    const ciudad = el('input', { type: 'search', placeholder: 'Ciudad o municipio' });
    const barrio = el('input', { type: 'search', placeholder: 'Barrio o zona' });
    const cat = el('input', { type: 'search', placeholder: tipo === 'restaurante' ? 'Tipo de comida (ej. brasas)' : 'Tipo de negocio (ej. panadería)' });
    const buscar = el('button', { className: 'nv-btn pri', textContent: 'Buscar', type: 'button' });
    const lista = el('div', {}); let codigo = '';
    caja.append(el('h3', { textContent: tipo === 'restaurante' ? '🍽️ Vitrina de restaurantes' : '🏪 Vitrina de tiendas' }),
      el('p', { className: 'nv-muted', textContent: 'Los de plan más alto salen primero. Mostramos lo que está cerca de ti; cambia los filtros para buscar en otro lugar.' }),
      el('div', { className: 'nv-filtros' }, ciudad, barrio, cat, buscar), lista);
    const anchor = seccion.querySelector('.restaurant-owner-banner');
    if (anchor) anchor.after(caja); else seccion.prepend(caja);

    async function cargar() {
      lista.replaceChildren(el('span', { className: 'nv-muted', textContent: 'Cargando…' }));
      const q = new URLSearchParams({ tipo, ciudad: ciudad.value.trim(), barrio: barrio.value.trim(), categoria: cat.value.trim() });
      if (codigo && ciudad.value.trim()) q.set('codigo_municipio', codigo);
      try {
        const j = await ir('/app/negocios?' + q);
        lista.replaceChildren();
        if (!j.items.length) { lista.append(el('p', { className: 'nv-muted', textContent: 'No encontramos resultados con esos filtros. Prueba quitando el barrio o cambiando la ciudad.' })); return; }
        if (j.destacados.length) { lista.append(el('div', { className: 'nv-sub', textContent: '⭐ Destacados' }), el('div', { className: 'nv-grid' }, ...j.destacados.map(tarjeta))); }
        if (j.normales.length) { lista.append(el('div', { className: 'nv-sub', textContent: j.destacados.length ? 'Más opciones' : 'Opciones' }), el('div', { className: 'nv-grid' }, ...j.normales.map(tarjeta))); }
      } catch (e) { lista.replaceChildren(el('p', { className: 'nv-error', textContent: e.message })); }
    }
    buscar.addEventListener('click', () => { codigo = ''; cargar(); });
    [ciudad, barrio, cat].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { codigo = ''; cargar(); } }));
    (async () => {                       // por defecto: donde el comprador está registrado
      if (token()) { try { const u = await ir('/app/mi-ubicacion', null, true); ciudad.value = u.ciudad || ''; barrio.value = ''; codigo = u.codigo_municipio || ''; } catch (_) { /* sin ubicación */ } }
      cargar();
    })();
  }

  /* ---------------------------------------------------------------- carrito y pedido del restaurante */
  const carros = {};   // { restId: { pid: {nombre, precio, cant, opciones:[ids], texto} } }
  const cacheOpc = {};
  const carroDe = rid => (carros[rid] = carros[rid] || {});
  const totalLocal = rid => Object.values(carroDe(rid)).reduce((s, l) => s + l.precio * l.cant, 0);
  const cuenta = rid => Object.values(carroDe(rid)).reduce((s, l) => s + l.cant, 0);

  function pedirOpciones(nombre, precioBase, grupos) {
    return new Promise(res => {
      const sel = {}; const err = el('p', { className: 'nv-error' });
      const hijos = [el('h3', { textContent: nombre }), el('p', { className: 'nv-muted', textContent: 'Elige tus opciones' })];
      grupos.forEach(g => {
        sel[g.id] = new Set();
        const unico = g.max === 1;
        hijos.push(el('strong', { textContent: g.nombre + (g.min ? ' (obligatorio)' : ' (opcional)') + (g.max > 1 ? ' · máx. ' + g.max : '') }));
        g.opciones.forEach(o => {
          const inp = el('input', { type: unico ? 'radio' : 'checkbox', name: 'g' + g.id });
          inp.addEventListener('change', () => { if (unico) sel[g.id] = new Set([o.id]); else if (inp.checked) sel[g.id].add(o.id); else sel[g.id].delete(o.id); });
          hijos.push(el('label', { style: 'display:flex;gap:8px;font-weight:400' }, inp, document.createTextNode(o.nombre + (o.precio_extra_cop ? ' (+' + cop(o.precio_extra_cop) + ')' : ''))));
        });
      });
      const ok = el('button', { className: 'nv-btn pri', textContent: 'Agregar al pedido' });
      const m = modal(...hijos, err, ok, el('button', { className: 'nv-btn', textContent: 'Cancelar', onclick: () => { m.cerrar(); res(null); } }));
      ok.addEventListener('click', () => {
        for (const g of grupos) { const n = sel[g.id].size; if (n < g.min) { err.textContent = 'Elige «' + g.nombre + '» (mínimo ' + g.min + ').'; return; } if (n > g.max) { err.textContent = '«' + g.nombre + '»: máximo ' + g.max + '.'; return; } }
        const ids = []; let extra = 0; const textos = [];
        grupos.forEach(g => g.opciones.forEach(o => { if (sel[g.id].has(o.id)) { ids.push(o.id); extra += o.precio_extra_cop; textos.push(o.nombre); } }));
        m.cerrar(); res({ ids, extra, texto: textos.join(', ') });
      });
    });
  }

  async function agregar(rid, fila, pid, nombre, precio, refrescar) {
    const grupos = (cacheOpc[rid] || {})[String(pid)] || [];
    let o = { ids: [], extra: 0, texto: '' };
    if (grupos.length) { o = await pedirOpciones(nombre, precio, grupos); if (!o) return; }
    const c = carroDe(rid); const ya = c[pid];
    c[pid] = { nombre, precio: precio + o.extra, cant: (ya ? ya.cant : 0) + 1, opciones: o.ids, texto: o.texto };
    refrescar();
  }

  async function abrirResumen(rid, nombreRest, refrescar) {
    const m = modal(el('h3', { textContent: '🛒 Tu pedido en ' + nombreRest }), el('p', { textContent: 'Cargando…' }));
    let info;
    try { info = await ir('/app/rest/' + rid + '/checkout', null, true); }
    catch (e) { m.panel.replaceChildren(el('p', { className: 'nv-error', textContent: e.message }), el('button', { className: 'nv-btn', textContent: 'Cerrar', onclick: m.cerrar })); return; }
    const dibujar = () => {
      const c = carroDe(rid); const hijos = [el('h3', { textContent: '🛒 Tu pedido en ' + nombreRest })];
      const ids = Object.keys(c);
      if (!ids.length) { hijos.push(el('p', { textContent: 'Tu pedido está vacío.' }), el('button', { className: 'nv-btn', textContent: 'Cerrar', onclick: m.cerrar })); m.panel.replaceChildren(...hijos); refrescar(); return; }
      ids.forEach(pid => {
        const l = c[pid];
        const mas = el('button', { textContent: '+', onclick: () => { l.cant = Math.min(l.cant + 1, 20); dibujar(); } });
        const menos = el('button', { textContent: '−', onclick: () => { l.cant -= 1; if (l.cant <= 0) delete c[pid]; dibujar(); } });
        hijos.push(el('div', { className: 'nv-fila' }, el('span', {}, el('b', { textContent: l.nombre }), el('div', { className: 'nv-muted', textContent: (l.texto ? l.texto + ' · ' : '') + cop(l.precio) + ' c/u' })),
          el('div', { className: 'nv-qty' }, menos, el('b', { textContent: String(l.cant) }), mas)));
      });
      hijos.push(el('strong', { textContent: 'Total: ' + cop(totalLocal(rid)) }));
      if (!info.abierto) hijos.push(el('p', { className: 'nv-error', textContent: '🔴 El restaurante está cerrado en este momento.' }));
      if (!info.acepta_pedidos) hijos.push(el('p', { className: 'nv-error', textContent: 'Este restaurante aún no puede recibir pedidos por CIRCULA.' }));
      if (info.es_mio) hijos.push(el('p', { className: 'nv-error', textContent: 'No puedes hacer pedidos a tu propio restaurante. 🙂' }));
      const entrega = el('select'); info.entregas.forEach(e => entrega.append(el('option', { value: e.clave, textContent: e.texto })));
      const dir = el('input', { value: info.tus_datos.direccion, placeholder: 'Calle, número, apto…' });
      const barrio = el('input', { value: info.tus_datos.barrio, placeholder: 'Barrio o sector' });
      const tel = el('input', { value: info.tus_datos.telefono, placeholder: 'Teléfono de contacto', inputMode: 'tel' });
      const notas = el('textarea', { rows: 2, maxLength: 300, placeholder: 'Notas para el restaurante (opcional)' });
      const cajaDom = el('div', { style: 'display:grid;gap:8px' }, el('label', { textContent: 'Dirección' }, dir), el('label', { textContent: 'Barrio' }, barrio));
      const alternar = () => { cajaDom.style.display = entrega.value === 'domicilio' ? 'grid' : 'none'; };
      entrega.addEventListener('change', alternar); alternar();
      if (info.cobertura_zonas || info.cobertura_texto) hijos.push(el('p', { className: 'nv-muted', textContent: 'Zona de entrega: ' + (info.cobertura_texto || info.cobertura_zonas) }));
      const msg = el('p', {});
      const enviar = el('button', { className: 'nv-btn pri', textContent: 'Enviar pedido al restaurante' });
      enviar.disabled = !info.abierto || !info.acepta_pedidos || info.es_mio;
      enviar.addEventListener('click', async () => {
        enviar.disabled = true; msg.className = ''; msg.textContent = 'Enviando…';
        const items = {}, opciones = {}; Object.keys(c).forEach(pid => { items[pid] = c[pid].cant; opciones[pid] = c[pid].opciones; });
        try {
          const r = await ir('/app/rest/' + rid + '/pedido', { items, opciones, entrega: entrega.value, direccion: dir.value, barrio: barrio.value, telefono: tel.value, notas: notas.value }, true);
          delete carros[rid]; refrescar();
          m.panel.replaceChildren(el('h3', { textContent: '✅ Pedido #' + r.pedido.id + ' enviado' }), el('p', { textContent: r.mensaje }),
            el('p', { className: 'nv-muted', textContent: 'Total: ' + cop(r.pedido.total_cop) }),
            el('button', { className: 'nv-btn pri', textContent: 'Ver mis pedidos y pagar', onclick: () => { m.cerrar(); window.dispatchEvent(new CustomEvent('circula:chat-action', { detail: { action: 'rped_mis', label: 'Mis pedidos' } })); } }),
            el('button', { className: 'nv-btn', textContent: 'Cerrar', onclick: m.cerrar }));
        } catch (e) { msg.className = 'nv-error'; msg.textContent = e.message; enviar.disabled = false; }
      });
      hijos.push(el('label', { textContent: 'Entrega' }, entrega), cajaDom, el('label', { textContent: 'Teléfono' }, tel), el('label', { textContent: 'Notas' }, notas), msg, enviar,
        el('button', { className: 'nv-btn', textContent: 'Seguir pidiendo', onclick: m.cerrar }));
      m.panel.replaceChildren(...hijos);
    };
    dibujar();
  }

  async function decorarFicha(det) {
    const rid = det.dataset.restId; if (!rid || det.dataset.nvListo === rid || det.dataset.nvCargando) return;
    det.dataset.nvCargando = '1';
    try {
      try { cacheOpc[rid] = (await ir('/app/rest/' + rid + '/opciones')).opciones || {}; } catch (_) { cacheOpc[rid] = {}; }
      const abierto = !/Cerrado/.test((det.querySelector('p') || {}).textContent || '') ;
      const nombreRest = (det.querySelector('h2') || {}).textContent || 'el restaurante';
      const barra = el('div', { id: 'nv-barra' }); const bBarra = el('button', { className: 'nv-btn pri' }); barra.append(bBarra); barra.hidden = true;
      const refrescar = () => { const n = cuenta(rid); barra.hidden = n === 0; bBarra.textContent = '🛒 Ver mi pedido (' + n + ') · ' + cop(totalLocal(rid)); };
      bBarra.addEventListener('click', () => abrirResumen(rid, nombreRest, refrescar));
      det.querySelectorAll('.menu-item[data-prod-id]').forEach(fila => {
        if (fila.querySelector('.nv-mas')) return;
        const pid = Number(fila.dataset.prodId); const nombre = (fila.querySelector('strong') || {}).textContent || 'Plato';
        const precio = Number(String((fila.querySelectorAll('strong')[1] || {}).textContent || '').replace(/[^0-9]/g, '')) || 0;
        const b = el('button', { className: 'nv-btn pri nv-mas', type: 'button', textContent: '＋ Agregar' });
        if (!abierto || !precio) b.disabled = true;
        b.addEventListener('click', () => agregar(rid, fila, pid, nombre, precio, refrescar));
        fila.append(b);
      });
      det.append(barra); refrescar();
      det.dataset.nvListo = rid;
    } finally { delete det.dataset.nvCargando; }
  }

  function vigilar() {
    const v = document.getElementById('menu-view'); if (!v) return;
    const ver = () => { const d = v.querySelector('.restaurant-detail'); if (d) decorarFicha(d); };
    ver(); try { new MutationObserver(ver).observe(v, { childList: true, subtree: true }); } catch (_) { /* sin observador */ }
  }

  function iniciar() {
    montarVitrina(document.getElementById('restaurantes'), 'restaurante');
    montarVitrina(document.getElementById('tiendas'), 'tienda');
    vigilar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window.CirculaNegocios = { montarVitrina };
})();
