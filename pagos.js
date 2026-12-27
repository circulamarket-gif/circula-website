(() => {
  'use strict';
  // Pestaña «Pagos» del CRM: comprobantes de pago de los clientes.
  // Pasos: 1) coordinación APRUEBA el comprobante · 2) contabilidad VERIFICA que el dinero ingresó · 3) «Pago confirmado» emite la orden a logística.
  // El servidor decide quién puede cada paso; aquí solo se muestran los botones que corresponden.
  const C = window.__crm;
  if (!C) return;
  const { api, node, button, message, $ } = C;
  const ESTADO = { enviado: '🟡 Por aprobar', aprobado: '🟠 Aprobado · falta verificar ingreso', verificado: '🔵 Ingreso verificado · falta confirmar', confirmado: '🟢 Pago confirmado', rechazado: '🔴 Rechazado' };
  const cop = (v) => (v == null ? '—' : '$' + Number(v).toLocaleString('es-CO'));
  const raiz = () => $('#pag-root');
  let filtro = '';

  async function abrir() {
    const r = raiz(); if (!r) return;
    r.replaceChildren(node('p', 'Cargando…', 'muted'));
    try {
      const d = await api('/crm/pagos' + (filtro ? '?estado=' + filtro : ''));
      lista(d);
    } catch (e) { r.replaceChildren(node('p', e.message, 'empty')); message(e.message); }
  }

  function lista(d) {
    const r = raiz();
    const sel = node('select');
    [['', 'Todos'], ['enviado', 'Por aprobar'], ['aprobado', 'Por verificar ingreso'], ['verificado', 'Por confirmar'], ['confirmado', 'Confirmados'], ['rechazado', 'Rechazados']].forEach(([v, t]) => { const o = node('option', t); o.value = v; sel.append(o); });
    sel.value = filtro; sel.addEventListener('change', () => { filtro = sel.value; abrir(); });
    const cab = node('div', '', 'toolbar'); cab.append(node('h3', 'Comprobantes de pago'), sel, button('Actualizar', abrir));
    const cuerpo = d.items.length ? node('div') : node('p', 'No hay comprobantes con ese filtro.', 'empty');
    d.items.forEach((it) => {
      const b = node('button', undefined, 'case-row'); b.type = 'button';
      b.append(node('strong', `#${it.negocio_id} · ${it.titulo || 'Negocio'} · ${it.comprador}`), node('small', `Total ${cop(it.total_a_pagar)} · enviado ${(it.enviado_en || '').slice(0, 16)}`), node('span', ESTADO[it.estado] || it.estado, 'badge'));
      b.addEventListener('click', () => ficha(it.id));
      cuerpo.append(b);
    });
    r.replaceChildren(cab, cuerpo, node('div', '', ''), Object.assign(node('div'), { id: 'pag-ficha' }));
  }

  async function ficha(id) {
    const caja = $('#pag-ficha'); if (!caja) return;
    caja.replaceChildren(node('p', 'Cargando…', 'muted'));
    try {
      const d = await api('/crm/pagos/' + id);
      const hacer = async (ruta, cuerpo, ok) => { try { await api(`/crm/pagos/${id}/${ruta}`, { method: 'POST', body: cuerpo || {} }); message(ok); await abrir(); ficha(id); } catch (e) { message(e.message); } };
      const partes = [node('h2', `Pago del negocio #${d.negocio_id}`), node('p', `${d.titulo || ''}`),
        node('p', `Cliente: ${d.comprador} · Valor ${cop(d.valor)} · TOTAL A PAGAR ${cop(d.total_a_pagar)} · Referencia ${d.referencia || '—'}`, 'muted'),
        node('p', `Declaró: ${cop(d.monto_declarado)}${d.referencia_pago ? ' · ref. ' + d.referencia_pago : ''}${d.metodo ? ' · ' + d.metodo : ''} · Límite de pago: ${(d.limite_pago || '—').slice(0, 16)}`, 'muted'),
        node('p', ESTADO[d.estado] || d.estado, 'badge')];
      if (d.motivo) partes.push(node('p', 'Nota/motivo: ' + d.motivo, 'muted'));
      const traza = [d.aprobado_por && `Aprobó: ${d.aprobado_por}`, d.verificado_por && `Verificó ingreso: ${d.verificado_por}`, d.confirmado_por && `Confirmó: ${d.confirmado_por}`, d.rechazado_por && `Rechazó: ${d.rechazado_por}`].filter(Boolean);
      if (traza.length) partes.push(node('p', traza.join(' · '), 'muted'));
      const img = node('div'); img.append(button('Ver comprobante', async () => {
        try {
          const a = await api(`/crm/pagos/${id}/archivo`);
          if (a.tipo === 'application/pdf') { const e = node('a', 'Abrir PDF'); e.href = `data:${a.tipo};base64,${a.base64}`; e.target = '_blank'; e.rel = 'noopener'; img.append(e); return; }
          const i = document.createElement('img'); i.src = `data:${a.tipo};base64,${a.base64}`; i.alt = 'Comprobante de pago'; i.style.cssText = 'max-width:100%;max-height:480px;display:block;margin-top:8px'; img.append(i);
        } catch (e) { message(e.message); }
      }, 'button subtle'));
      partes.push(img);
      const motivo = node('input'); motivo.placeholder = 'Motivo (obligatorio para rechazar; se le muestra al cliente)'; motivo.style.cssText = 'width:100%;margin-top:8px';
      const fila = node('div', undefined, 'inline');
      if (d.estado === 'enviado' && d.puede.aprobar) fila.append(button('✅ Aprobado', () => hacer('aprobar', {}, 'Comprobante aprobado.'), 'button primary'));
      if (d.estado === 'aprobado' && d.puede.contabilidad) fila.append(button('🏦 Ingreso verificado (el dinero sí entró)', () => hacer('verificar', {}, 'Ingreso verificado.'), 'button primary'));
      if (d.estado === 'verificado' && d.puede.contabilidad) fila.append(button('💰 Pago confirmado → enviar a logística', () => { if (confirm('Se marcará PAGADO y se generará la orden de recogida y entrega. ¿Confirmas?')) hacer('confirmar', {}, 'Pago confirmado: orden enviada a logística.'); }, 'button primary'));
      if (['enviado', 'aprobado', 'verificado'].includes(d.estado) && d.puede.aprobar) fila.append(button('Rechazar comprobante', () => hacer('rechazar', { motivo: motivo.value }, 'Comprobante rechazado.'), 'button danger'));
      if (fila.childElementCount) partes.push(motivo, fila);
      caja.replaceChildren(...partes);
    } catch (e) { caja.replaceChildren(node('p', e.message, 'empty')); message(e.message); }
  }

  window.pagAbrir = abrir;
})();
