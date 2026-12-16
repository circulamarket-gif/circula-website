/* CIRCULA · Panel de menú (restaurantes) y de productos (tiendas) + editor de publicaciones. Se carga desde ficha-plan.js.
   Solo usa textContent (nunca innerHTML con datos). Uso: CirculaPanel.abrir('restaurante'|'tienda', id)  ·  CirculaPanel.editarPublicacion(solicitudId) */
(function () {
  'use strict';
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const token = () => { try { return sessionStorage.getItem('circula_access_token'); } catch (_) { return null; } };
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); Object.assign(e, props || {}); hijos.forEach(h => { if (h != null) e.append(h); }); return e; };
  const cop = n => '$' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  document.head.append(el('style', { textContent: `
    .pn-fondo{position:fixed;inset:0;background:#0007;z-index:9200;display:flex;justify-content:center;align-items:flex-start;overflow:auto}
    .pn-caja{background:#f6fbf8;width:min(980px,100%);min-height:100vh;padding:16px 16px 90px;box-sizing:border-box}
    .pn-cab{display:flex;justify-content:space-between;align-items:center;gap:8px;position:sticky;top:0;background:#f6fbf8;padding:8px 0;z-index:2}
    .pn-cab h2{margin:0;font-size:1.25rem;color:#173e3d}
    .pn-caja button{cursor:pointer;border-radius:10px;border:1px solid #2fbf8f;padding:8px 12px;font-weight:700;background:#fff;color:#173e3d;font:inherit;font-weight:700}
    .pn-caja button.pn-pri{background:#2fbf8f;color:#fff}.pn-caja button.pn-rojo{border-color:#b3261e;color:#b3261e}
    .pn-caja button[disabled]{opacity:.5;cursor:wait}
    .pn-mio{position:sticky;top:0;z-index:40}.pn-borrador{background:#fff;border:1px solid #cfe6dc;border-radius:14px;padding:10px 14px;margin:8px 0}
    .pn-borrador summary{cursor:pointer;font-weight:800;color:#173e3d}
    .pn-aviso{color:#8a5a00;font-size:.92em;margin:2px 0}.pn-ok{color:#1d7a55;font-weight:700}
    .pn-cat{margin:18px 0 6px;display:flex;align-items:center;gap:8px}.pn-cat h3{margin:0;color:#173e3d}
    .pn-rejilla{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
    .pn-tarjeta{background:#fff;border:1px solid #d5e8df;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;position:relative}
    .pn-tarjeta.pn-arrastre{outline:3px dashed #2fbf8f}.pn-tarjeta.pn-off{opacity:.6}
    .pn-foto{height:130px;background:#e6f3ec center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#51706a;font-size:.85em}
    .pn-cuerpo{padding:10px;display:grid;gap:4px;flex:1}.pn-cuerpo b{color:#173e3d}.pn-precio{color:#1d7a55;font-weight:800}
    .pn-desc{color:#51706a;font-size:.88em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .pn-etq{display:inline-block;font-size:.75em;border-radius:99px;padding:2px 8px;background:#e6f3ec;color:#173e3d;margin-right:4px}
    .pn-pie{display:flex;gap:6px;padding:0 10px 10px;flex-wrap:wrap}.pn-pie button{padding:5px 9px;font-size:.85em}
    .pn-nuevo{border:2px dashed #2fbf8f;background:transparent;display:flex;align-items:center;justify-content:center;min-height:210px;color:#1d7a55;font-weight:800;cursor:pointer}
    .pn-form{background:#fff;width:min(620px,100%);max-height:92vh;overflow:auto;border-radius:18px;padding:16px;display:grid;gap:8px;margin:auto}
    .pn-form label{display:grid;gap:2px;font-weight:700;color:#173e3d;font-size:.92em}
    .pn-form input,.pn-form textarea,.pn-form select{border:1px solid #bcd8cc;border-radius:8px;padding:8px;font:inherit}
    .pn-zona{border:2px dashed #2fbf8f;border-radius:14px;min-height:150px;display:flex;align-items:center;justify-content:center;text-align:center;color:#51706a;cursor:pointer;background:#f0faf5 center/cover no-repeat;padding:8px}
    .pn-zona.pn-sobre{background-color:#d9f3e7}
    .pn-grupo{border:1px solid #cfe6dc;border-radius:12px;padding:10px;display:grid;gap:6px;background:#fbfffd}
    .pn-op{display:grid;grid-template-columns:1fr 110px 34px;gap:6px}.pn-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .pn-err{color:#b3261e;font-weight:700}.pn-flota{position:fixed;left:0;right:0;bottom:0;background:#fffe;padding:10px;display:flex;justify-content:center;gap:8px;z-index:3}
    @media(max-width:520px){.pn-dos{grid-template-columns:1fr}.pn-op{grid-template-columns:1fr 90px 34px}}` }));

  async function llamar(metodo, ruta, cuerpo) {
    const t = token();
    if (!t) throw new Error('Inicia sesión en tu cuenta CIRCULA para usar el panel.');
    const r = await fetch(base + ruta, { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || j.message || 'No se pudo completar la acción.');
    return j;
  }

  /* Redimensiona la foto en el navegador (máx. 1280 px, JPEG) para que suba rápido y siempre pese menos de 5 MB. */
  function prepararFoto(archivo) {
    return new Promise((ok, mal) => {
      if (!archivo || !/^image\//.test(archivo.type)) return mal(new Error('Elige un archivo de imagen (JPG, PNG o WEBP).'));
      const url = URL.createObjectURL(archivo);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No pudimos leer esa imagen.')); };
      img.src = url;
    });
  }

  const urlsFoto = [];
  async function ponerFoto(div, tipo, nid, pid) {
    try {
      const r = await fetch(base + `/app/panel/${tipo}/${nid}/foto/${pid}`, { headers: { Authorization: 'Bearer ' + token() } });
      if (!r.ok) throw new Error();
      const u = URL.createObjectURL(await r.blob()); urlsFoto.push(u);
      div.style.backgroundImage = `url("${u}")`; div.textContent = '';
    } catch (_) { div.textContent = 'Sin foto'; }
  }

  function ventana(clase, hijo) {
    const f = el('div', { className: 'pn-fondo ' + (clase || '') });
    f.append(hijo); document.body.append(f);
    return f;
  }

  /* ---------------- Panel principal ---------------- */
  async function abrir(tipo, id) {
    let datos;
    try { datos = await llamar('GET', `/app/panel/${tipo}/${id}`); }
    catch (e) { window.alert(e.message + '\n\nSi tu negocio aún está en revisión, podrás usar el panel cuando sea aprobado.'); return; }
    const caja = el('div', { className: 'pn-caja' });
    const fondo = ventana('', caja);
    const cerrar = () => { urlsFoto.splice(0).forEach(u => URL.revokeObjectURL(u)); fondo.remove(); };
    let abierto = false;      // el desplegable del borrador recuerda si lo dejaste abierto

    async function pintar(d) {
      caja.replaceChildren();
      const esRest = tipo === 'restaurante';
      const cerrarB = el('button', { type: 'button', textContent: '✕ Cerrar' }); cerrarB.addEventListener('click', cerrar);
      const datosB = el('button', { type: 'button', textContent: '⚙️ Datos del negocio' }); datosB.addEventListener('click', () => datosNegocio(tipo, id));
      caja.append(el('div', { className: 'pn-cab' }, el('h2', { textContent: (esRest ? '🍽️ Menú de ' : '🛍️ Productos de ') + d.negocio.nombre }), el('span', {}, datosB, ' ', cerrarB)));
      caja.append(borrador(d));
      d.categorias.forEach(cat => {
        const cab = el('div', { className: 'pn-cat' }, el('h3', { textContent: cat.nombre }));
        caja.append(cab);
        const rej = el('div', { className: 'pn-rejilla' });
        cat.productos.forEach(p => rej.append(tarjeta(p, cat)));
        const nuevo = el('button', { type: 'button', className: 'pn-nuevo', textContent: esRest ? '＋ Agregar plato' : '＋ Agregar producto' });
        nuevo.addEventListener('click', () => formulario(null, cat));
        rej.append(nuevo);
        caja.append(rej);
      });
      if (esRest) {
        const nc = el('button', { type: 'button', textContent: '＋ Nueva categoría (ej. Bebidas, Postres)' });
        nc.addEventListener('click', async () => {
          const nombre = window.prompt('Nombre de la categoría:'); if (!nombre) return;
          try { await llamar('POST', `/app/panel/restaurante/${id}/categoria`, { nombre }); await recargar(); } catch (e) { window.alert(e.message); }
        });
        caja.append(el('div', { style: 'margin-top:16px' }, nc));
      }
    }

    function borrador(d) {
      const b = d.borrador, det = el('details', { className: 'pn-borrador' }); det.open = abierto;
      det.addEventListener('toggle', () => { abierto = det.open; });
      det.append(el('summary', { textContent: `📝 Borrador: así va quedando (${b.publicados} de ${b.total} visibles${b.publicados ? ' · ' + cop(b.precio_min) + ' a ' + cop(b.precio_max) : ''})` }));
      if (!b.avisos.length) det.append(el('div', { className: 'pn-ok', textContent: '✅ Todo listo: nada pendiente.' }));
      b.avisos.forEach(a => det.append(el('div', { className: 'pn-aviso', textContent: '• ' + a })));
      d.categorias.forEach(c => {
        const vis = c.productos.filter(p => p.disponible);
        if (!vis.length) return;
        det.append(el('div', { style: 'margin-top:8px;font-weight:800', textContent: c.nombre }));
        vis.forEach(p => {
          const ops = (p.grupos || []).map(g => g.nombre + (g.clase === 'obligatoria' ? ' (obligatorio)' : '')).join(' · ');
          det.append(el('div', { className: 'pn-desc', textContent: `${p.nombre} — ${cop(p.precio_cop)}${ops ? '  [' + ops + ']' : ''}` }));
        });
      });
      return det;
    }

    function tarjeta(p, cat) {
      const t = el('div', { className: 'pn-tarjeta' + (p.disponible ? '' : ' pn-off') });
      const foto = el('div', { className: 'pn-foto', textContent: 'Cargando…' });
      if (p.tiene_foto) ponerFoto(foto, tipo, id, p.id); else foto.textContent = '📷 Sin foto — arrastra una aquí';
      const cuerpo = el('div', { className: 'pn-cuerpo' }, el('b', { textContent: p.nombre }), el('span', { className: 'pn-precio', textContent: cop(p.precio_cop) }),
        el('span', { className: 'pn-desc', textContent: p.descripcion || '(sin descripción)' }));
      const etq = el('div'); etq.append(el('span', { className: 'pn-etq', textContent: p.estado }));
      if (p.stock != null) etq.append(el('span', { className: 'pn-etq', textContent: p.stock + ' uds' }));
      (p.grupos || []).forEach(g => etq.append(el('span', { className: 'pn-etq', textContent: g.nombre })));
      cuerpo.append(etq);
      const ed = el('button', { type: 'button', textContent: '✏️ Editar' }); ed.addEventListener('click', () => formulario(p, cat));
      const on = el('button', { type: 'button', textContent: p.disponible ? '⏸ Apagar hoy' : '▶ Prender' });
      on.addEventListener('click', async () => {
        let uds; if (tipo === 'tienda' && !p.disponible && p.stock === 0) { uds = window.prompt('¿Cuántas unidades tienes?'); if (!uds) return; }
        try {
          if (uds) await llamar('POST', `/app/panel/tienda/${id}/producto`, productoComo(p, { stock: Number(uds) }));
          await llamar('POST', `/app/panel/${tipo}/${id}/disponible`, { id: p.id, activo: !p.disponible }); await recargar();
        } catch (e) { window.alert(e.message); }
      });
      const bo = el('button', { type: 'button', className: 'pn-rojo', textContent: '🗑' }); bo.title = 'Eliminar';
      bo.addEventListener('click', async () => {
        if (!window.confirm('¿Eliminar «' + p.nombre + '»?')) return;
        try { await llamar('POST', `/app/panel/${tipo}/${id}/producto_eliminar`, { id: p.id }); await recargar(); } catch (e) { window.alert(e.message); }
      });
      t.append(foto, cuerpo, el('div', { className: 'pn-pie' }, ed, on, bo));
      // soltar una imagen sobre la tarjeta = cambiar solo la foto
      t.addEventListener('dragover', e => { e.preventDefault(); t.classList.add('pn-arrastre'); });
      t.addEventListener('dragleave', () => t.classList.remove('pn-arrastre'));
      t.addEventListener('drop', async e => {
        e.preventDefault(); t.classList.remove('pn-arrastre');
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return;
        try { const b64 = await prepararFoto(f); await llamar('POST', `/app/panel/${tipo}/${id}/producto`, productoComo(p, { foto_b64: b64 })); await recargar(); }
        catch (er) { window.alert(er.message); }
      });
      return t;
    }

    const productoComo = (p, extra) => Object.assign({ id: p.id, categoria_id: p.categoria_id, nombre: p.nombre, descripcion: p.descripcion, precio_cop: p.precio_cop,
      gramaje: p.gramaje, stock: p.stock, extras: p.extras }, extra);

    async function recargar(reabrirId) {
      const d = await llamar('GET', `/app/panel/${tipo}/${id}`); datos = d; await pintar(d);
      if (reabrirId) { for (const c of d.categorias) { const p = c.productos.find(x => x.id === reabrirId); if (p) return formulario(p, c); } }
    }

    /* ---- editor de un plato/producto ---- */
    function formulario(p, cat) {
      const nuevo = !p; let foto64 = '';
      const esRest = tipo === 'restaurante';
      const form = el('div', { className: 'pn-form' });
      const f = ventana('', form);
      const cerrarF = () => f.remove();
      form.append(el('h3', { textContent: (nuevo ? 'Nuevo ' : 'Editar ') + (esRest ? 'plato' : 'producto'), style: 'margin:0' }));
      const zona = el('div', { className: 'pn-zona', textContent: '📷 Arrastra una foto aquí o toca para elegirla (JPG, PNG o WEBP)' });
      const arch = el('input', { type: 'file', accept: 'image/*', hidden: true });
      if (!nuevo && p.tiene_foto) ponerFoto(zona, tipo, id, p.id);
      const tomar = async file => { try { foto64 = await prepararFoto(file); zona.style.backgroundImage = `url("${foto64}")`; zona.textContent = ''; } catch (e) { err.textContent = e.message; } };
      zona.addEventListener('click', () => arch.click());
      arch.addEventListener('change', () => arch.files[0] && tomar(arch.files[0]));
      zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('pn-sobre'); });
      zona.addEventListener('dragleave', () => zona.classList.remove('pn-sobre'));
      zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('pn-sobre'); const x = e.dataTransfer.files && e.dataTransfer.files[0]; if (x) tomar(x); });
      const campo = (rot, ctl) => el('label', { textContent: rot }, ctl);
      const nombre = el('input', { value: p ? p.nombre : '', maxLength: 80 });
      const desc = el('textarea', { value: p ? p.descripcion : '', rows: 3, maxLength: 400 });
      const precio = el('input', { type: 'number', min: 1, step: 100, value: p ? p.precio_cop : '' });
      const gram = el('input', { value: p ? (p.gramaje || '') : '', maxLength: 60, placeholder: 'ej. 500 g, 1 L' });
      const stock = el('input', { type: 'number', min: 0, value: p && p.stock != null ? p.stock : '', placeholder: 'vacío = sin control' });
      form.append(zona, arch, campo('Nombre', nombre), campo('Descripción', desc), el('div', { className: 'pn-dos' }, campo('Precio (COP)', precio), esRest ? el('span') : campo('Peso / presentación', gram)));
      if (!esRest) form.append(campo('Unidades disponibles', stock));
      const extras = {}; const defs = datos.extras_campos || {};
      const caja = el('div', { className: 'pn-dos' });
      Object.keys(defs).forEach(k => {
        const r = defs[k], val = (p && p.extras && p.extras[k]) ?? '';
        let ctl;
        if (r.tipo === 'bool') { ctl = el('input', { type: 'checkbox', checked: !!val }); extras[k] = () => ctl.checked; }
        else if (r.tipo === 'lista') { ctl = el('select'); r.valores.forEach(v => ctl.append(el('option', { value: v, textContent: v || '—', selected: v === val }))); extras[k] = () => ctl.value; }
        else { ctl = el('input', { type: r.tipo === 'entero' ? 'number' : 'text', value: val, maxLength: r.max || 40, placeholder: r.tipo === 'fecha' ? 'AAAA-MM-DD' : '' }); extras[k] = () => ctl.value; }
        caja.append(campo(r.rotulo, ctl));
      });
      if (Object.keys(defs).length) form.append(el('b', { textContent: esRest ? 'Datos del plato' : 'Datos del producto' }), caja);
      const err = el('div', { className: 'pn-err' });
      const guardar = el('button', { type: 'button', className: 'pn-pri', textContent: '💾 Guardar' });
      const cancelar = el('button', { type: 'button', textContent: 'Cancelar' }); cancelar.addEventListener('click', cerrarF);
      guardar.addEventListener('click', async () => {
        guardar.disabled = true; err.textContent = '';
        const ex = {}; Object.keys(extras).forEach(k => { ex[k] = extras[k](); });
        try {
          const r = await llamar('POST', `/app/panel/${tipo}/${id}/producto`, { id: p ? p.id : undefined, categoria_id: cat.id, nombre: nombre.value, descripcion: desc.value, precio_cop: precio.value,
            gramaje: gram.value, stock: stock.value, foto_b64: foto64 || undefined, extras: ex });
          cerrarF(); await recargar(nuevo ? r.id : 0);
          if (r.estado && r.estado !== 'publicado') window.alert('Guardado. Estado: ' + r.estado + '. Los productos nuevos o con cambios de nombre/foto se revisan antes de mostrarse.');
        } catch (e) { err.textContent = e.message; guardar.disabled = false; }
      });
      form.append(err, el('div', { className: 'pn-pie' }, guardar, cancelar));
      if (nuevo) { form.append(el('div', { className: 'pn-aviso', textContent: 'Después de guardar podrás agregar toppings, tamaños, bebidas y combos.' })); return; }
      // grupos de opciones
      form.append(el('hr'), el('b', { textContent: '🧩 Opciones: toppings, tamaños, bebidas y combos' }));
      (p.grupos || []).forEach(g => form.append(tarjetaGrupo(g, p, cerrarF)));
      const ng = el('button', { type: 'button', textContent: '＋ Agregar grupo de opciones' });
      ng.addEventListener('click', () => { const nuevoG = grupoForm(null, p, cerrarF); ng.before(nuevoG); ng.hidden = true; });
      form.append(ng);
    }

    function tarjetaGrupo(g, p, cerrarF) {
      const c = el('div', { className: 'pn-grupo' });
      c.append(el('b', { textContent: g.nombre + ' · ' + (datos.clases_grupo[g.clase] || g.clase) }),
        el('div', { className: 'pn-desc', textContent: `Elige de ${g.min} a ${g.max}: ` + g.opciones.map(o => o.nombre + (o.precio_extra_cop ? ' (+' + cop(o.precio_extra_cop) + ')' : '')).join(', ') }));
      const ed = el('button', { type: 'button', textContent: 'Editar' }); ed.addEventListener('click', () => c.replaceWith(grupoForm(g, p, cerrarF)));
      const cp = el('button', { type: 'button', textContent: 'Copiar a otros' });
      cp.addEventListener('click', async () => {
        const todos = datos.categorias.flatMap(x => x.productos).filter(x => x.id !== p.id);
        const lista = todos.map((x, i) => (i + 1) + '. ' + x.nombre).join('\n');
        const resp = window.prompt('¿A cuáles? Escribe los números separados por coma:\n' + lista); if (!resp) return;
        const ids = resp.split(',').map(n => todos[Number(n.trim()) - 1]).filter(Boolean).map(x => x.id);
        try { await llamar('POST', `/app/panel/${tipo}/${id}/grupo_copiar`, { id: g.id, producto_ids: ids }); cerrarF(); await recargar(p.id); } catch (e) { window.alert(e.message); }
      });
      const bo = el('button', { type: 'button', className: 'pn-rojo', textContent: 'Quitar' });
      bo.addEventListener('click', async () => { try { await llamar('POST', `/app/panel/${tipo}/${id}/grupo_eliminar`, { id: g.id }); cerrarF(); await recargar(p.id); } catch (e) { window.alert(e.message); } });
      c.append(el('div', { className: 'pn-pie', style: 'padding:0' }, ed, cp, bo));
      return c;
    }

    function grupoForm(g, p, cerrarF) {
      const c = el('div', { className: 'pn-grupo' });
      const nombre = el('input', { value: g ? g.nombre : '', placeholder: 'ej. Toppings, Tamaño, Bebida', maxLength: 60 });
      const clase = el('select'); Object.keys(datos.clases_grupo).forEach(k => clase.append(el('option', { value: k, textContent: datos.clases_grupo[k], selected: g && g.clase === k })));
      const mn = el('input', { type: 'number', min: 0, max: 20, value: g ? g.min : 0 }), mx = el('input', { type: 'number', min: 1, max: 20, value: g ? g.max : 3 });
      clase.addEventListener('change', () => { if (clase.value === 'obligatoria') { mn.value = 1; mx.value = 1; } });
      const lista = el('div', { className: 'pn-grupo', style: 'border:0;padding:0' });
      const fila = (o) => {
        const n = el('input', { value: o ? o.nombre : '', placeholder: 'Opción', maxLength: 60 }), pr = el('input', { type: 'number', min: 0, step: 500, value: o ? o.precio_extra_cop : 0, title: 'Precio extra' });
        const q = el('button', { type: 'button', textContent: '✕' }); const r = el('div', { className: 'pn-op' }, n, pr, q);
        q.addEventListener('click', () => r.remove()); r._v = () => ({ nombre: n.value, precio_extra_cop: pr.value }); return r;
      };
      (g ? g.opciones : [null, null]).forEach(o => lista.append(fila(o)));
      const mas = el('button', { type: 'button', textContent: '＋ Opción' }); mas.addEventListener('click', () => lista.append(fila(null)));
      const err = el('div', { className: 'pn-err' });
      const ok = el('button', { type: 'button', className: 'pn-pri', textContent: 'Guardar grupo' });
      ok.addEventListener('click', async () => {
        try {
          await llamar('POST', `/app/panel/${tipo}/${id}/grupo`, { id: g ? g.id : undefined, producto_id: p.id, nombre: nombre.value, clase: clase.value, min: mn.value, max: mx.value,
            opciones: [...lista.children].map(r => r._v()).filter(o => o.nombre.trim()) });
          cerrarF(); await recargar(p.id);
        } catch (e) { err.textContent = e.message; }
      });
      c.append(el('label', { textContent: 'Nombre del grupo' }, nombre), el('label', { textContent: 'Tipo' }, clase), el('div', { className: 'pn-dos' }, el('label', { textContent: 'Mínimo a elegir' }, mn), el('label', { textContent: 'Máximo a elegir' }, mx)),
        el('b', { textContent: 'Opciones y precio extra (COP)' }), lista, mas, err, ok);
      return c;
    }

    await pintar(datos);
  }

  /* ---------------- Galería de fotos reutilizable (publicaciones y objetos de alquiler) ---------------- */
  function galeria(tipo, id, n0, max) {
    const caja = el('div', { className: 'pn-galeria', style: 'display:grid;gap:8px' });
    const fila = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' });
    const err = el('div', { className: 'pn-err' });
    const arch = el('input', { type: 'file', accept: 'image/*', hidden: true });
    const zona = el('div', { className: 'pn-zona', textContent: '📷 Arrastra fotos aquí o toca para elegirlas (máx. ' + max + ')' });
    let n = n0;
    async function pintar() {
      fila.replaceChildren();
      for (let k = 1; k <= n; k++) {
        const mini = el('div', { className: 'pn-foto', style: 'width:96px;height:96px;border-radius:10px;position:relative' , textContent: '…' });
        const x = el('button', { type: 'button', textContent: '✕', title: 'Quitar', style: 'position:absolute;top:2px;right:2px;padding:0 6px;border-radius:50%' });
        x.addEventListener('click', async () => { try { const r = await llamar('POST', `/app/fotos/${tipo}/${id}/quitar`, { n: k }); n = r.n; await pintar(); } catch (e) { err.textContent = e.message; } });
        mini.append(x); fila.append(mini);
        fetch(base + `/app/fotos/${tipo}/${id}/${k}`, { headers: { Authorization: 'Bearer ' + token() } }).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const u = URL.createObjectURL(b); urlsFoto.push(u); mini.style.backgroundImage = `url("${u}")`; mini.style.backgroundSize = 'cover'; mini.childNodes[0].textContent = ''; }).catch(() => { mini.childNodes[0].textContent = '🖼'; });
      }
    }
    async function subir(archivos) {
      err.textContent = '';
      for (const f of archivos) {
        if (n >= max) { err.textContent = 'Máximo ' + max + ' fotos. Quita una para subir otra.'; break; }
        try { const b64 = await prepararFoto(f); const r = await llamar('POST', `/app/fotos/${tipo}/${id}/agregar`, { foto_b64: b64 }); n = r.n; await pintar(); }
        catch (e) { err.textContent = e.message; break; }
      }
    }
    zona.addEventListener('click', () => arch.click());
    arch.addEventListener('change', () => { subir([...arch.files]); arch.value = ''; });
    zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('pn-sobre'); });
    zona.addEventListener('dragleave', () => zona.classList.remove('pn-sobre'));
    zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('pn-sobre'); subir([...(e.dataTransfer.files || [])]); });
    caja.append(el('b', { textContent: '📷 Fotos' }), fila, zona, arch, err);
    pintar();
    return caja;
  }

  /* ---------------- Editor de publicaciones (venta, compra, trueque, servicios, inmuebles…) ---------------- */
  async function editarPublicacion(sid) {
    let d;
    try { d = await llamar('GET', `/app/publicaciones/${sid}`); } catch (e) { window.alert(e.message); return; }
    const form = el('div', { className: 'pn-form' }); const f = ventana('', form);
    form.append(el('h3', { textContent: '✏️ Modificar mi publicación', style: 'margin:0' }));
    const t = el('input', { value: d.campos.titulo, maxLength: 120 }), de = el('textarea', { value: d.campos.descripcion, rows: 5, maxLength: 600 }), pr = el('input', { value: d.campos.precio, maxLength: 40 });
    const err = el('div', { className: 'pn-err' });
    const ok = el('button', { type: 'button', className: 'pn-pri', textContent: '💾 Guardar cambios' }), no = el('button', { type: 'button', textContent: 'Cerrar' });
    no.addEventListener('click', () => f.remove());
    ok.addEventListener('click', async () => {
      ok.disabled = true; err.textContent = '';
      try { const r = await llamar('PUT', `/app/publicaciones/${sid}`, { titulo: t.value, descripcion: de.value, precio: pr.value }); f.remove(); window.alert(r.mensaje); }
      catch (e) { err.textContent = e.message; ok.disabled = false; }
    });
    const campo = (r, c) => el('label', { textContent: r }, c);
    form.append(campo('Título', t), campo('Descripción', de), campo('Precio', pr), galeria('publicacion', sid, d.fotos || 0, d.max_fotos || 5),
      el('div', { className: 'pn-aviso', textContent: 'Al guardar o cambiar las fotos, nuestro equipo revisa la publicación otra vez antes de mostrarla.' }), err, el('div', { className: 'pn-pie' }, ok, no));
  }

  /* ---------------- Editor de objetos de alquiler ---------------- */
  async function editarAlquiler(oid) {
    let d;
    try { d = await llamar('GET', `/app/alquileres/${oid}`); } catch (e) { window.alert(e.message); return; }
    const form = el('div', { className: 'pn-form' }); const f = ventana('', form);
    form.append(el('h3', { textContent: '🔧 Modificar mi objeto en alquiler', style: 'margin:0' }));
    const c = d.campos, campos = {};
    const mk = (k, rot, tipo, extra) => { const i = el(extra === 'area' ? 'textarea' : 'input', Object.assign({ value: c[k] ?? '' }, extra === 'area' ? { rows: 3 } : { type: tipo || 'text' })); campos[k] = i; return el('label', { textContent: rot }, i); };
    form.append(mk('nombre', 'Nombre'), mk('descripcion', 'Descripción', 'text', 'area'), el('div', { className: 'pn-dos' }, mk('precio_dia', 'Precio por día (COP)', 'number'), mk('garantia', 'Garantía / depósito (COP)', 'number')),
      el('div', { className: 'pn-dos' }, mk('dias_minimos', 'Días mínimos', 'number'), mk('ciudad', 'Ciudad')), mk('condiciones_limpieza', 'Cómo debe devolverse (limpieza)', 'text', 'area'),
      galeria('alquiler', oid, d.fotos || 0, d.max_fotos || 5));
    const err = el('div', { className: 'pn-err' });
    const ok = el('button', { type: 'button', className: 'pn-pri', textContent: '💾 Guardar cambios' }), no = el('button', { type: 'button', textContent: 'Cerrar' });
    no.addEventListener('click', () => f.remove());
    ok.addEventListener('click', async () => {
      ok.disabled = true; err.textContent = '';
      const cuerpo = {}; Object.keys(campos).forEach(k => { cuerpo[k] = campos[k].value; });
      try { const r = await llamar('POST', `/app/alquileres/${oid}/editar`, cuerpo); f.remove(); window.alert(r.mensaje); } catch (e) { err.textContent = e.message; ok.disabled = false; }
    });
    form.append(err, el('div', { className: 'pn-pie' }, ok, no));
  }

  /* ---------------- Datos del negocio (descripción, horario, zona, logo) ---------------- */
  async function datosNegocio(tipo, nid) {
    let d;
    try { d = await llamar('GET', `/app/panel/${tipo}/${nid}/negocio`); } catch (e) { window.alert(e.message); return; }
    const form = el('div', { className: 'pn-form' }); const f = ventana('', form);
    form.append(el('h3', { textContent: '⚙️ Datos de ' + d.nombre, style: 'margin:0' }));
    const rot = { descripcion: 'Descripción', horario: 'Horario (ej. Lunes a sábado 5 pm a 11 pm)', zona: 'Zona / barrio', cobertura: 'Cobertura de entrega' };
    const campos = {};
    Object.keys(d.campos_def).forEach(k => { const i = el(k === 'descripcion' ? 'textarea' : 'input', k === 'descripcion' ? { value: d.campos[k], rows: 4, maxLength: d.campos_def[k] } : { value: d.campos[k], maxLength: d.campos_def[k] }); campos[k] = i; form.append(el('label', { textContent: rot[k] || k }, i)); });
    let logo64 = '';
    const zona = el('div', { className: 'pn-zona', textContent: '🖼 Logo: arrastra una imagen o toca para elegirla' });
    const arch = el('input', { type: 'file', accept: 'image/*', hidden: true });
    if (d.tiene_logo) ponerLogo(zona, tipo, nid);
    const tomar = async file => { try { logo64 = await prepararFoto(file); zona.style.backgroundImage = `url("${logo64}")`; zona.textContent = ''; } catch (e) { err.textContent = e.message; } };
    zona.addEventListener('click', () => arch.click()); arch.addEventListener('change', () => arch.files[0] && tomar(arch.files[0]));
    zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('pn-sobre'); }); zona.addEventListener('dragleave', () => zona.classList.remove('pn-sobre'));
    zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('pn-sobre'); const x = e.dataTransfer.files && e.dataTransfer.files[0]; if (x) tomar(x); });
    const err = el('div', { className: 'pn-err' });
    const ok = el('button', { type: 'button', className: 'pn-pri', textContent: '💾 Guardar' }), no = el('button', { type: 'button', textContent: 'Cerrar' });
    no.addEventListener('click', () => f.remove());
    ok.addEventListener('click', async () => {
      ok.disabled = true; err.textContent = '';
      const cuerpo = {}; Object.keys(campos).forEach(k => { cuerpo[k] = campos[k].value; });
      try { const r = await llamar('POST', `/app/panel/${tipo}/${nid}/negocio`, { campos: cuerpo, logo_b64: logo64 || undefined }); f.remove(); window.alert(r.mensaje); } catch (e) { err.textContent = e.message; ok.disabled = false; }
    });
    form.append(zona, arch, err, el('div', { className: 'pn-pie' }, ok, no));
  }
  async function ponerLogo(div, tipo, nid) {
    try { const r = await fetch(base + `/app/panel/${tipo}/${nid}/logo`, { headers: { Authorization: 'Bearer ' + token() } }); if (!r.ok) return; const u = URL.createObjectURL(await r.blob()); urlsFoto.push(u); div.style.backgroundImage = `url("${u}")`; div.textContent = ''; } catch (_) { /* sin logo */ }
  }

  /* ---------------- Acceso rápido desde las pestañas Restaurantes, Tiendas y Servicios ---------------- */
  /* /app/servicios devuelve TARJETAS y cada una trae sus publicaciones en «items»; aquí se juntan todas en una sola lista. */
  const aplanar = j => ((j && j.items) || []).flatMap(c => Array.isArray(c.items) ? c.items : (c.tipo ? [c] : []));
  const DONDE = { restaurante: '#restaurantes', tienda: '#tiendas', solicitud: '#explorar', alquiler: '#explorar' };
  async function accesos() {
    document.querySelectorAll('.pn-acceso').forEach(n => n.remove());
    if (!token()) return;
    let items = [];
    try { const r = await fetch(base + '/app/servicios', { headers: { Authorization: 'Bearer ' + token() } }); if (!r.ok) return; items = aplanar(await r.json()); } catch (_) { return; }
    document.querySelectorAll('.pn-acceso').forEach(n => n.remove());
    Object.keys(DONDE).forEach(tipo => {
      const seccion = document.querySelector(DONDE[tipo]); const propios = items.filter(i => i.tipo === tipo && !/elimin/i.test(i.estado || '')); if (!seccion || !propios.length) return;
      const caja = el('div', { className: 'pn-acceso pn-borrador' }, el('b', { textContent: tipo === 'restaurante' ? '🍽️ Administra tu restaurante' : tipo === 'tienda' ? '🛍️ Administra tu tienda' : tipo === 'alquiler' ? '🔧 Tus objetos en alquiler' : '📋 Tus publicaciones' }));
      propios.forEach(i => {
        const b = el('button', { type: 'button', className: 'pn-pri', textContent: tipo === 'solicitud' || tipo === 'alquiler' ? '✏️ Modificar' : 'Abrir mi panel', style: 'margin:6px 8px 0 0;cursor:pointer;border-radius:10px;border:1px solid #2fbf8f;background:#2fbf8f;color:#fff;padding:8px 12px;font-weight:700' });
        b.addEventListener('click', () => tipo === 'solicitud' ? editarPublicacion(i.id) : tipo === 'alquiler' ? editarAlquiler(i.id) : abrir(tipo, i.id));
        caja.append(el('div', {}, el('span', { textContent: i.titulo + ' · ' + (i.estado || '') + '  ' }), b));
      });
      seccion.prepend(caja);
    });
  }
  window.addEventListener('circula:profile-ready', accesos);
  window.addEventListener('circula:logout', () => document.querySelectorAll('.pn-acceso').forEach(n => n.remove()));
  if (token()) setTimeout(accesos, 600);

  /* En la ficha pública de un restaurante: si es TU restaurante, aparece «Modificar mi restaurante». */
  let misItems = null;
  async function cargarMisItems() {
    if (!token()) { misItems = null; return []; }
    try { const r = await fetch(base + '/app/servicios', { headers: { Authorization: 'Bearer ' + token() } }); misItems = r.ok ? aplanar(await r.json()) : []; } catch (_) { misItems = []; }
    return misItems;
  }
  async function marcarFicha(vista) {
    const det = vista.querySelector('.restaurant-detail'); if (!det || det.querySelector('.pn-mio') || !token()) return;
    const items = (misItems && misItems.length) ? misItems : await cargarMisItems();
    const rid = det.dataset.restId, nombre = (det.querySelector('h2') || {}).textContent || '';
    const propios = items.filter(i => i.tipo === 'restaurante');
    const mio = propios.find(i => rid && String(i.id) === rid) || (!rid ? propios.find(i => (i.titulo || '').trim().toLowerCase() === nombre.trim().toLowerCase()) : null);
    if (!mio || det.querySelector('.pn-mio')) return;
    const b = el('button', { type: 'button', textContent: '✏️ Modificar mi restaurante', style: 'cursor:pointer;border-radius:10px;border:1px solid #2fbf8f;background:#2fbf8f;color:#fff;padding:8px 14px;font-weight:700;margin-left:8px' });
    b.addEventListener('click', () => abrir('restaurante', mio.id));
    det.prepend(el('div', { className: 'pn-mio pn-borrador' }, el('b', { textContent: '👋 Este es tu restaurante.' }), b));
  }
  function vigilarFicha() {
    const vista = document.getElementById('menu-view'); if (!vista) return;
    new MutationObserver(() => marcarFicha(vista)).observe(vista, { childList: true });
    marcarFicha(vista);
  }
  window.addEventListener('circula:logout', () => { misItems = null; });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigilarFicha); else vigilarFicha();

  window.CirculaPanel = { abrir, editarPublicacion, editarAlquiler, datosNegocio, accesos };
})();
