(() => {
  'use strict';
  // CRM: botones del asesor dentro de la sala (éxito / consultar coordinador / sin éxito), cotizador de envío y pestaña «Negocios del día».
  const C = window.__crm;
  if (!C) return;
  const { api, node, button, message, $, has } = C;
  const cop = v => '$' + Math.round(Number(v || 0)).toLocaleString('es-CO');

  function campo(etiqueta, input) { const l = node('label', etiqueta); l.append(input); return l; }
  function entrada(tipo, valor, extra = {}) { const i = node('input'); i.type = tipo; if (valor !== undefined && valor !== null) i.value = valor; Object.assign(i, extra); return i; }

  // ---------------------------------------------------------------- panel dentro de la sala
  document.addEventListener('circula:sala-abierta', ev => {
    const { sala: s, box, cols } = ev.detail;
    if (!s || s.estado === 'Cerrada' || !s.broker_id || !has('cerrar_casos')) return;
    const panel = node('div', undefined, 'panel');
    panel.append(node('h3', 'Cierre del negocio'));
    const area = node('div');
    const fila = node('div', undefined, 'inline');
    fila.append(
      button('✅ Negocio finalizado con éxito', () => formExito(s, area), 'button primary'),
      button('🙋 Consultar con coordinador', () => consultar(s)),
      button('❌ Finalizar sin éxito', () => sinExito(s)));
    panel.append(fila, area);
    box.insertBefore(panel, cols);
  });

  async function consultar(s) {
    const nota = prompt('¿Qué duda o autorización especial necesitas? (le llega a los coordinadores)');
    if (!nota || !nota.trim()) return;
    try { const r = await api(`/crm/salas/${s.id}/consultar`, { method: 'POST', body: { nota } }); message(`Consulta enviada (${r.avisados} coordinador(es) avisados).`); }
    catch (e) { message(e.message); }
  }

  async function sinExito(s) {
    const motivo = prompt('Motivo breve del cierre sin éxito (opcional):') || '';
    if (!confirm('Se cerrará la sala #' + s.id + ' SIN éxito. Al vendedor le llega «seguiremos buscando el cliente para ti» y al comprador «seguiremos buscando lo que necesitas» con su enlace para reconsiderar. ¿Continuar?')) return;
    try { await api(`/crm/salas/${s.id}/sin-exito`, { method: 'POST', body: { motivo } }); message('Sala cerrada sin éxito y partes avisadas.'); document.dispatchEvent(new CustomEvent('circula:sala-cambio', { detail: { id: s.id } })); (C.tab && C.tab('salas')); }
    catch (e) { message(e.message); }
  }

  async function formExito(s, area) {
    let d = { ciudad_destino: '', ciudad_origen: '', direccion: '', precio: null, tiene_direccion: false };
    try { d = await api(`/crm/salas/${s.id}/entrega`); } catch (e) { /* sin datos: se escriben a mano */ }
    const valor = entrada('number', d.precio || '', { min: 1000, step: 1000 });
    const con = entrada('checkbox'); con.checked = true;
    const f = { peso_kg: entrada('number', '', { min: 0.1, step: 0.1 }), largo_cm: entrada('number', '', { min: 1 }), ancho_cm: entrada('number', '', { min: 1 }), alto_cm: entrada('number', '', { min: 1 }),
      ciudad_origen: entrada('text', d.ciudad_origen), ciudad_destino: entrada('text', d.ciudad_destino), piso_origen: entrada('number', 1, { min: 1 }), piso_destino: entrada('number', 1, { min: 1 }) };
    const asOrigen = entrada('checkbox'); asOrigen.checked = true; const asDestino = entrada('checkbox'); asDestino.checked = true;
    const pct = entrada('number', 25, { min: 20, max: 25, step: 1 });
    const direccion = entrada('text', d.direccion);
    const envioBox = node('div', undefined, 'form-grid');
    envioBox.append(campo('Peso (kg)', f.peso_kg), campo('Largo (cm)', f.largo_cm), campo('Ancho (cm)', f.ancho_cm), campo('Alto (cm)', f.alto_cm),
      campo('Ciudad de origen', f.ciudad_origen), campo('Ciudad de entrega', f.ciudad_destino), campo('Dirección de entrega', direccion),
      campo('Piso de origen', f.piso_origen), campo('¿Ascensor de carga en origen?', asOrigen), campo('Piso de entrega', f.piso_destino), campo('¿Ascensor de carga en destino?', asDestino),
      campo('% del envío económico (20 a 25)', pct));
    const resultado = node('div'); let cot = null; const eleccion = { m: '' };
    const confirmar = button('Confirmar y enviar enlace de pago al comprador', async () => {
      if (!valor.value) { message('Escribe el valor acordado del producto.'); return; }
      if (con.checked && !eleccion.m) { message('Cotiza y elige el envío (full o económico).'); return; }
      if (!confirm('Se cierra la sala con acuerdo y el comprador recibe el enlace de pago con las reglas (24 horas). ¿Confirmas?')) return;
      const body = { valor: Number(valor.value) };
      if (con.checked) Object.assign(body, { modalidad_envio: eleccion.m, ciudad: f.ciudad_destino.value, direccion: direccion.value, envio: datosEnvio() });
      try { const r = await api(`/crm/salas/${s.id}/exito`, { method: 'POST', body }); message('Negocio cerrado. Total a pagar por el comprador: ' + cop(r.total_a_pagar)); (C.tab && C.tab('salas')); }
      catch (e) { message(e.message); }
    }, 'button primary');
    confirmar.hidden = true;
    function datosEnvio() {
      return { peso_kg: f.peso_kg.value, largo_cm: f.largo_cm.value, ancho_cm: f.ancho_cm.value, alto_cm: f.alto_cm.value, ciudad_origen: f.ciudad_origen.value, ciudad_destino: f.ciudad_destino.value,
        piso_origen: f.piso_origen.value, ascensor_origen: asOrigen.checked, piso_destino: f.piso_destino.value, ascensor_destino: asDestino.checked, economico_pct: pct.value, valor_declarado: valor.value };
    }
    const cotizar = button('Cotizar envío', async () => {
      try {
        cot = await api('/crm/envios/cotizar', { method: 'POST', body: { ...datosEnvio(), valor_producto: valor.value } });
        resultado.replaceChildren();
        resultado.append(node('p', `${cot.categoria_nombre} · ${cot.alcance_nombre} · peso efectivo ${cot.peso_efectivo_kg} kg`, 'muted'));
        [['full', 'Envío FULL'], ['economico', 'Envío ECONÓMICO']].forEach(([k, nombre]) => {
          const o = cot[k]; const l = node('label', undefined, 'check'); const r = entrada('radio'); r.name = 'neg-envio'; r.addEventListener('change', () => { eleccion.m = k; confirmar.hidden = false; });
          l.append(r, document.createTextNode(` ${nombre} (${o.dias}): ${cop(o.total_envio)} → el comprador paga ${cop(o.total_comprador)}` + (k === 'economico' ? ` · ahorra ${cop(o.ahorro)}` : '')));
          resultado.append(l);
        });
        const txt = node('textarea'); txt.value = cot.texto; txt.rows = 5; resultado.append(node('small', 'Texto listo para pegar en el chat del comprador:'), txt,
          button('Copiar texto', () => { navigator.clipboard && navigator.clipboard.writeText(txt.value); message('Copiado.'); }));
      } catch (e) { message(e.message); }
    });
    area.replaceChildren(node('h4', 'Cerrar con éxito'),
      ...(d.nota ? [node('p', '🛒 ' + d.nota, 'muted')] : []),
      node('p', d.tiene_direccion ? 'Confirma con el comprador que la ciudad y dirección registradas en su cuenta son las de entrega.' : 'El comprador no tiene dirección registrada: pídesela y escríbela aquí.', 'muted'),
      campo('Valor acordado del producto (COP)', valor), (() => { const l = node('label', undefined, 'check'); l.append(con, document.createTextNode(' Incluir envío')); return l; })(),
      envioBox, cotizar, resultado, confirmar);
    con.addEventListener('change', () => { envioBox.hidden = !con.checked; cotizar.hidden = !con.checked; resultado.hidden = !con.checked; confirmar.hidden = con.checked ? !eleccion.m : false; });
  }

  // ---------------------------------------------------------------- pestaña «Negocios del día»
  const hoy = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const ESTADO = { Acordado: '🟡 Falta valor', Esperando_pago: '⏳ Esperando pago', Pagado: '💰 Pagado', En_logistica: '🚚 En entrega', Entregado: '📦 Entregado', Cerrado: '🟢 Cerrado', Vencido: '⚫ Vencido', Cancelado: '⚫ Cancelado' };

  async function cargarReporte() {
    try {
      const d = await api(`/crm/negocios/reporte?desde=${$('#neg-desde').value}&hasta=${$('#neg-hasta').value}`);
      const total = d.dias.reduce((a, x) => a + x.cantidad, 0), valor = d.dias.reduce((a, x) => a + x.valor, 0), com = d.dias.reduce((a, x) => a + x.comision, 0);
      $('#neg-resumen').replaceChildren(node('strong', `${total} negocio(s) · ${cop(valor)} · comisión ${cop(com)}` + (d.ver_todos ? '' : ' (solo los tuyos)')));
      $('#neg-lista').replaceChildren(...(d.dias.length ? d.dias.map(bloqueDia) : [node('p', 'No hay negocios en ese rango.', 'empty')]));
    } catch (e) { message(e.message); }
  }

  function bloqueDia(x) {
    const b = node('div', undefined, 'panel');
    b.append(node('h3', `${x.dia} · ${x.cantidad} negocio(s) · ${cop(x.valor)} · ${x.pagados} pagado(s)`));
    x.negocios.forEach(n => {
      const f = node('div', undefined, 'case-row');
      const a = node('a', `#${n.id} · ${n.titulo}`); a.href = n.producto.enlace; a.target = '_blank'; a.rel = 'noopener'; a.title = 'Abrir la publicación';
      f.append(node('strong'), node('small', `${cop(n.valor)} · comprador ${n.comprador} · vendedor ${n.vendedor}`));
      f.firstChild.append(a);
      f.append(node('small', `Cerró: ${n.cerro || '—'} · Aprobó: ${n.aprobo || 'pendiente'}` + (n.envio ? ` · Envío ${n.envio.modalidad} ${cop(n.envio.total)}` : '')
        + (n.pedido ? ` · Pedido ${n.pedido.codigo} (${n.pedido.estado})` : '') + (n.logistica && n.logistica !== 'Pendiente' ? ` · Entrega: ${n.logistica}` : '')), node('span', ESTADO[n.estado] || n.estado, 'badge'));
      b.append(f);
    });
    return b;
  }

  async function cargarConsultas() {
    const box = $('#neg-consultas');
    try {
      const d = await api('/crm/consultas');
      box.hidden = false;
      box.replaceChildren(node('h3', 'Consultas de asesores a coordinación'));
      if (!d.items.length) box.append(node('p', 'No hay consultas pendientes.', 'empty'));
      d.items.forEach(c => {
        const f = node('div', undefined, 'case-row'); f.append(node('strong', `Sala #${c.sala_id} · ${c.titulo}`), node('small', `${c.broker} · ${c.creado}`), node('p', c.nota));
        if (d.puede_responder) { const t = node('textarea'); t.rows = 2; t.placeholder = 'Tu respuesta o autorización…'; f.append(t, button('Responder', async () => { try { await api(`/crm/consultas/${c.id}/responder`, { method: 'POST', body: { texto: t.value } }); message('Respuesta enviada al asesor.'); cargarConsultas(); } catch (e) { message(e.message); } }, 'button primary')); }
        box.append(f);
      });
    } catch (e) { box.hidden = true; }
  }

  const ETQ = { aumento_pct: 'Aumento anual (%)', economico_pct: 'Envío económico (% del full)', economico_min_pct: 'Mínimo del económico (%)', seguro_pct: 'Seguro (% del valor)', escalera: 'Recargo escaleras (COP)', punto_rango: 'Punto del rango (0=mín, 1=máx)', factor_cundinamarca: 'Factor Cundinamarca' };
  async function cargarTarifas() {
    const box = $('#neg-tarifas');
    if (!has('logistica.cotizar')) { box.hidden = true; return; }
    try {
      const d = await api('/crm/envios/config'); box.hidden = false;
      box.replaceChildren(node('h3', 'Tarifas de envío (para el cotizador del asesor)'), node('p', `Full: ${d.dias_full} · Económico: ${d.dias_economico}. Cobertura inicial: Bogotá y Cundinamarca.`, 'muted'));
      const g = node('div', undefined, 'form-grid'); const cfg = {};
      Object.keys(ETQ).forEach(k => { cfg[k] = entrada('number', d.config[k], { step: 'any', disabled: !d.puede_editar }); g.append(campo(ETQ[k], cfg[k])); });
      const tabla = node('table'); tabla.append(node('tr')); ['Tamaño', 'Alcance', 'Mínimo', 'Máximo'].forEach(h => tabla.firstChild.append(node('th', h)));
      const filas = d.tarifas.filter(t => t.alcance !== 'cundinamarca').map(t => { const tr = node('tr'); const mn = entrada('number', t.minimo, { disabled: !d.puede_editar }), mx = entrada('number', t.maximo, { disabled: !d.puede_editar }); [node('td', t.nombre), node('td', t.alcance_nombre)].forEach(x => tr.append(x)); const a = node('td'), b = node('td'); a.append(mn); b.append(mx); tr.append(a, b); tabla.append(tr); return { t, mn, mx }; });
      box.append(g, tabla);
      if (d.puede_editar) box.append(button('Guardar tarifas', async () => {
        try { await api('/crm/envios/config', { method: 'PUT', body: { config: Object.fromEntries(Object.entries(cfg).map(([k, i]) => [k, i.value])), tarifas: filas.map(f => ({ categoria: f.t.categoria, alcance: f.t.alcance, minimo: f.mn.value, maximo: f.mx.value })) } }); message('Tarifas guardadas.'); cargarTarifas(); }
        catch (e) { message(e.message); }
      }, 'button primary'));
    } catch (e) { box.hidden = true; }
  }

  window.negAbrir = () => {
    if (!$('#neg-desde').value) { $('#neg-desde').value = hoy(); $('#neg-hasta').value = hoy(); }
    cargarReporte(); cargarConsultas(); cargarTarifas();
  };
  const ver = $('#neg-ver'); if (ver) ver.addEventListener('click', cargarReporte);
})();
