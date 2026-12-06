(() => {
  'use strict';
  // Panel de clientes del CRM. Usa las herramientas de crm.js (window.__crm). El servidor decide qué puede hacer cada rol.
  const C = window.__crm;
  if (!C) return;
  const { api, node, button, message, $, has } = C;
  const mapa = (m) => { const e = Object.entries(m || {}); return e.length ? e.map(([k, v]) => `${k}: ${v}`).join(' · ') : '—'; };

  async function alertas() {
    if (!has('clientes.ver')) return;
    try {
      const d = await api('/crm/alertas?estado=abierta&limite=30');
      const box = $('#cl-alertas');
      if (!d.items.length) { box.replaceChildren(node('p', 'Sin alertas abiertas.', 'empty')); return; }
      box.replaceChildren(...d.items.map(a => {
        const b = node('button', undefined, 'case-row'); b.type = 'button';
        b.append(node('strong', (a.severidad === 'alta' ? '🔴 ' : '🟡 ') + a.titulo), node('small', a.detalle || ''), node('span', a.ref, 'badge'));
        b.addEventListener('click', () => ficha(a.ref));
        return b;
      }));
    } catch (e) { message(e.message); }
  }

  async function buscar(texto) {
    try {
      const d = await api('/crm/clientes?q=' + encodeURIComponent(texto));
      const list = $('#cl-list');
      if (!d.items.length) { list.replaceChildren(node('p', 'No se encontró ningún cliente.', 'empty')); return; }
      list.replaceChildren(...d.items.map(c => {
        const b = node('button', undefined, 'case-row'); b.type = 'button';
        b.append(node('strong', `${c.codigo} · ${c.nombre || ''}`), node('small', `${c.municipio || '—'} · ${c.estado_cuenta || ''}`), node('span', `Plan ${c.plan || 'Gratis'}`, 'badge'));
        b.addEventListener('click', () => ficha(c.codigo));
        return b;
      }));
    } catch (e) { message(e.message); }
  }

  function seccion(titulo, ...hijos) { const s = node('div'); s.append(node('h3', titulo), ...hijos); s.style.marginTop = '14px'; return s; }
  function linea(t) { return node('p', t, 'muted'); }

  async function accion(codigo, ruta, cuerpo, ok) {
    try { await api(`/crm/clientes/${codigo}/${ruta}`, { method: 'POST', body: cuerpo }); message(ok); await ficha(codigo); alertas(); }
    catch (e) { message(e.message); }
  }

  function formAccion(codigo, titulo, ruta, ok, { planes, dias, soloTexto } = {}) {
    const f = node('div', undefined, 'inline');
    let sel = null, d = null;
    if (planes) { sel = node('select'); planes.forEach(p => { const o = node('option', p); o.value = p; sel.append(o); }); f.append(sel); }
    if (dias) { d = node('input'); d.type = 'number'; d.min = 1; d.value = 7; d.style.width = '80px'; d.placeholder = 'días'; f.append(d); }
    const m = node('input'); m.placeholder = soloTexto ? 'Escribe la nota' : 'Motivo (queda en el historial)'; m.maxLength = 300; m.style.flex = '1'; f.append(m);
    f.append(button(titulo, () => {
      const body = soloTexto ? { texto: m.value } : { motivo: m.value };
      if (sel) body.plan = sel.value; if (d) body.dias = Number(d.value);
      accion(codigo, ruta, body, ok);
    }, 'button subtle'));
    return f;
  }

  async function ficha(codigo) {
    try {
      const f = await api('/crm/clientes/' + encodeURIComponent(codigo));
      const box = $('#cl-detail'); const c = f.cuenta, p = f.plan;
      box.replaceChildren(node('h2', `${c.codigo} · ${c.nombre || ''}`),
        node('p', `${c.correo || '—'} · ${c.telefono || '—'} · ${c.municipio || '—'} · Cuenta ${c.estado_cuenta || '—'}${c.codigo_manual ? ' · código manual' : ''}`, 'detail-meta'));
      box.append(seccion('Plan',
        node('p', `${p.plan} · inicio ${p.inicio || '—'} · vence ${p.vence || '—'}${p.dias_restantes != null ? ` (${p.dias_restantes} días)` : ''}`),
        ...(p.pago_pendiente ? [node('p', '⏳ Tiene un comprobante pendiente de revisión.', 'notice')] : []),
        ...(p.pagos_recientes || []).slice(0, 5).map(x => linea(`${x.plan} · ${x.estado} · ${x.fecha}`))));
      box.append(seccion('Calificación', node('p', f.calificacion.promedio ? `⭐ ${f.calificacion.promedio} (${f.calificacion.total} calificaciones)` : 'Sin calificaciones')));
      box.append(seccion('Actividad',
        linea('Publicaciones: ' + ((f.publicaciones.por_tipo || []).map(x => `${x.tipo} ${x.estado} ×${x.cantidad}`).join(' · ') || '—')),
        linea('Alquileres (objetos): ' + mapa(f.alquileres.objetos)),
        linea('Alquileres como dueño: ' + mapa(f.alquileres.reservas_como_dueno) + ' · como inquilino: ' + mapa(f.alquileres.reservas_como_inquilino)),
        linea('Regalos donados: ' + mapa(f.regalos.donados) + ' · solicitados: ' + mapa(f.regalos.solicitados)),
        linea('Negocios: ' + mapa(f.negocios)),
        linea('Embajador: ' + (f.embajador.es_embajador ? 'es embajador' : (f.embajador.invitado_por ? 'invitado por ' + f.embajador.invitado_por : '—')))));
      if ((f.alertas || []).length) box.append(seccion('Alertas', ...f.alertas.map(a => node('p', `⚠️ ${a.titulo} — ${a.detalle || ''}`))));
      if ((f.casos || []).length) box.append(seccion('Casos recientes', ...f.casos.map(x => linea(`#${x.id} · ${x.estado} · ${x.motivo || ''} · ${x.fecha}`))));
      const pu = f.puede || {}; const acc = seccion('Acciones');
      if (pu.cambiar_plan) acc.append(formAccion(codigo, 'Cambiar plan', 'plan', 'Plan cambiado.', { planes: ['Gratis', 'Inicial', 'Medio', 'Premium'] }), formAccion(codigo, 'Dar cortesía (1–30 días)', 'cortesia', 'Cortesía aplicada.', { dias: true }));
      if (pu.promociones) acc.append(formAccion(codigo, 'Aplicar promoción (1–90 días)', 'promocion', 'Promoción aplicada.', { planes: ['Inicial', 'Medio', 'Premium'], dias: true }));
      if (pu.suspender) acc.append(formAccion(codigo, 'Suspender cuenta', 'suspender', 'Cuenta suspendida.'), formAccion(codigo, 'Reactivar cuenta', 'reactivar', 'Cuenta reactivada.'));
      if (pu.notas) acc.append(formAccion(codigo, 'Guardar nota', 'nota', 'Nota guardada.', { soloTexto: true }));
      if (acc.childElementCount > 1) box.append(acc); else box.append(seccion('Acciones', linea('Tu rol solo puede consultar esta ficha.')));
      box.append(seccion('Notas internas', ...((f.notas || []).length ? f.notas.map(n => linea(`${n.fecha} · ${n.actor}: ${n.detalle}`)) : [linea('—')])));
      box.append(seccion('Historial de cambios', ...((f.movimientos || []).length ? f.movimientos.map(n => linea(`${n.fecha} · ${n.actor} · ${n.tipo} · ${n.detalle}`)) : [linea('—')])));
    } catch (e) { message(e.message); }
  }

  async function manualInfo() {
    const panel = $('#cl-manual-panel');
    try {
      const d = await api('/crm/clientes/codigos');
      panel.hidden = false;
      $('#cl-manual-info').textContent = `Manuales: ${d.desde} a ${d.hasta}. Los automáticos empiezan en ${d.primer_automatico} (siguiente: ${d.siguiente_automatico}). Libres: ${(d.libres || []).slice(0, 8).join(', ')}`;
    } catch (_) { panel.hidden = true; }
  }

  $('#cl-form').addEventListener('submit', e => { e.preventDefault(); const v = $('#cl-q').value.trim(); const m = v.match(/^CIRC-\d{1,10}$/i); if (m) ficha(v.toUpperCase()); buscar(v); });
  $('#cl-refresh').addEventListener('click', alertas);
  $('#cl-manual-form').addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    try { const r = await api('/crm/clientes/codigos', { method: 'POST', body: d }); e.currentTarget.reset(); message(`✅ ${r.codigo}: ${r.mensaje}`, $('#cl-manual-msg')); manualInfo(); ficha(r.codigo); }
    catch (err) { message(err.message, $('#cl-manual-msg')); }
  });
  document.querySelector('#tabs [data-tab="clientes"]').addEventListener('click', () => { alertas(); manualInfo(); });
})();
