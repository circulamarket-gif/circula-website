(() => {
  'use strict';
  // Pestaña «Pedidos» del CRM: logística marca las fases (recogida, bodega, preparado, despachado). El servidor exige los permisos.
  const C = window.__crm;
  if (!C) return;
  const { api, node, button, message, $, has } = C;
  const ESTADO = { abierto: '🟡 En trámite', en_revision: '⚠️ En revisión', rechazado: '🔴 Rechazado', cancelado: '⚫ Cancelado', completado: '🟢 Completado' };
  const MARCA = { pendiente: '⚪ Por iniciar', en_proceso: '🟡 En proceso', realizado: '🟢 Realizado', rechazado: '🔴 Rechazado' };
  const VEHICULOS = ['Moto', 'Camioneta', 'Camión pequeño', 'Camión grande'];
  let datos = { motivos: {}, fases: [] };
  let actual = null;

  function selectDe(opciones, vacio) {
    const s = node('select'); if (vacio) s.append(new Option(vacio, ''));
    opciones.forEach(o => s.append(Array.isArray(o) ? new Option(o[1], o[0]) : new Option(o, o)));
    return s;
  }

  async function cargar() {
    try {
      const d = await api('/crm/pedidos' + ($('#ped-estado').value ? '?estado=' + $('#ped-estado').value : ''));
      datos = d;
      $('#ped-list').replaceChildren(...(d.items.length ? d.items.map(fila) : [node('p', 'No hay pedidos con ese filtro.', 'empty')]));
    } catch (e) { message(e.message); }
  }

  function fila(p) {
    const b = node('button', undefined, 'case-row'); b.type = 'button';
    b.append(node('strong', `${p.codigo} · ${p.descripcion || 'Pedido'}`), node('small', `${p.vendedor} → ${p.comprador} · ${p.fecha}`), node('span', ESTADO[p.estado] || p.estado, 'badge'));
    b.addEventListener('click', () => abrir(p.id));
    return b;
  }

  async function abrir(id) {
    try { actual = await api('/crm/pedidos/' + id); dibujar(); } catch (e) { message(e.message); }
  }

  async function enviar(ruta, cuerpo) {
    try { actual = await api(`/crm/pedidos/${actual.id}/${ruta}`, { method: 'POST', body: cuerpo }); dibujar(); cargar(); message('Listo.'); }
    catch (e) { message(e.message); }
  }

  function controlesFase(p, fase) {
    if (!has('logistica.pedidos_marcar') || p.estado !== 'abierto' || p.fases[fase] === 'realizado') return null;
    const caja = node('div'); caja.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px';
    const idx = ['recogida', 'bodega', 'preparado', 'despachado'].indexOf(fase);
    if (idx && p.fases[['recogida', 'bodega', 'preparado', 'despachado'][idx - 1]] !== 'realizado') return null;
    if (fase === 'recogida') {
      if (p.fases.recogida === 'en_proceso' && p.vehiculo) caja.append(node('small', `Vehículo solicitado: ${p.vehiculo}`, 'muted'));
      const veh = selectDe(VEHICULOS, 'Vehículo adecuado…');
      caja.append(veh, button('SÍ se recoge (solicitar vehículo)', () => veh.value ? enviar('fase', { fase, estado: 'en_proceso', vehiculo: veh.value }) : message('Elige el vehículo.'), 'button subtle'),
        button('✅ Producto recogido', () => enviar('fase', { fase, estado: 'realizado' }), 'button primary'));
      const mot = selectDe(Object.entries(datos.motivos), 'Motivo si NO se recoge…');
      caja.append(mot, button('NO se recoge', () => mot.value ? enviar('fase', { fase, estado: 'rechazado', motivo: mot.value }) : message('Elige el motivo.'), 'button danger'));
    } else {
      caja.append(button('🟡 En proceso', () => enviar('fase', { fase, estado: 'en_proceso' }), 'button subtle'), button('✅ Realizado', () => enviar('fase', { fase, estado: 'realizado' }), 'button primary'));
    }
    return caja;
  }

  function dibujar() {
    const p = actual; if (!p) return;
    const partes = [node('p', 'PEDIDO', 'eyebrow'), node('h2', p.codigo), node('p', `${p.descripcion || ''}`),
      node('p', `Vendedor: ${p.vendedor} · Comprador: ${p.comprador} · Iniciado por: ${p.creado_por}`, 'muted'),
      node('p', `Comprobante de pago: ${p.comprobante_recibido ? 'recibido ✅' : 'NO recibido ⚠️'}${p.caso_ref ? ' · Caso: ' + p.caso_ref : ''}`, 'muted'),
      node('p', ESTADO[p.estado] || p.estado, 'badge')];
    if (p.estado === 'en_revision') {
      partes.push(node('p', 'Se inició el trámite sin comprobante de pago. Hasta que un coordinador lo revise, logística no puede avanzar.'));
      if (has('logistica.pedidos_revision')) {
        const motivo = node('input'); motivo.placeholder = 'Motivo (obligatorio para cancelar)';
        partes.push(motivo, button('Pago verificado: liberar', () => enviar('revision', { decision: 'liberar', motivo: motivo.value }), 'button primary'),
          button('Cancelar pedido', () => enviar('revision', { decision: 'cancelar', motivo: motivo.value }), 'button danger'));
      }
    }
    ['recogida', 'bodega', 'preparado', 'despachado'].forEach((f, i) => {
      const nombre = (datos.fases.find(x => x.clave === f) || {}).nombre || f;
      partes.push(node('h3', `${i + 1}. ${nombre}: ${MARCA[p.fases[f]] || p.fases[f]}`));
      if (f === 'recogida' && p.motivo_rechazo) partes.push(node('p', 'Motivo: ' + p.motivo_rechazo, 'muted'));
      const c = controlesFase(p, f); if (c) partes.push(c);
    });
    partes.push(node('h3', 'Historia'), ...(p.eventos || []).map(e => node('p', `${e.fecha} · ${e.fase || 'Pedido'} ${e.estado} · ${e.actor}${e.nota ? ' — ' + e.nota : ''}`, 'muted')));
    $('#ped-detail').replaceChildren(...partes);
  }

  window.pedAbrir = () => { if (!has('logistica.pedidos_ver')) return; $('#ped-nuevo-box').hidden = !has('logistica.pedidos_crear'); cargar(); };
  $('#ped-estado')?.addEventListener('change', cargar);
  $('#ped-nuevo-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (!f.get('comprobante') && !confirm('Sin comprobante de pago el pedido queda EN REVISIÓN y se avisa al administrador. ¿Continuar?')) return;
    try {
      actual = await api('/crm/pedidos', { method: 'POST', body: { vendedor: f.get('vendedor'), comprador: f.get('comprador'), descripcion: f.get('descripcion'), caso_ref: f.get('caso_ref'), comprobante_recibido: !!f.get('comprobante') } });
      e.target.reset(); dibujar(); cargar(); message('Pedido creado.');
    } catch (er) { message(er.message); }
  });
})();
