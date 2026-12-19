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


  // ---- Cambio de correo verificado (documento + pregunta + código por chat, o vía notarial) ----
  async function correoPanel(codigo) {
    const cont = node('div'); cont.append(node('h3', 'Cambiar correo (cliente sin acceso a su correo)'));
    const cuerpo = node('div'); cont.append(cuerpo); cont.style.marginTop = '14px';
    const ir = async (ruta, body, ok) => {
      try { await api(ruta, { method: 'POST', body: body || {} }); if (ok) message(ok); await pintar(); if (ok && /aplicar/.test(ruta)) ficha(codigo); }
      catch (e) { message(e.message); }
    };
    const fila = (...x) => { const d = node('div', undefined, 'inline'); d.append(...x); return d; };
    const campo = (ph, tipo) => { const i = node('input'); i.placeholder = ph; if (tipo) i.type = tipo; i.style.flex = '1'; return i; };
    async function pintar() {
      let d;
      try { d = await api(`/crm/clientes/${codigo}/correo`); } catch (e) { cuerpo.replaceChildren(node('p', e.message, 'muted')); return; }
      const s = d.solicitud;
      if (!s) {
        const nuevo = campo('Correo nuevo', 'email'), motivo = campo('Motivo (queda en el historial)'); motivo.maxLength = 300;
        cuerpo.replaceChildren(
          node('p', `Correo actual: ${d.correo_actual || '—'} · Chats vinculados: ${d.canales_vinculados}`, 'muted'),
          fila(nuevo, motivo, button('Iniciar cambio', () => ir(`/crm/clientes/${codigo}/correo`, { correo_nuevo: nuevo.value, motivo: motivo.value }, 'Solicitud abierta.'), 'button subtle')));
        return;
      }
      const p = s.pasos, base = `/crm/cambios-correo/${s.id}`;
      const marca = (ok) => ok ? '✅' : '⬜';
      const partes = [node('p', `Cambio de ${s.correo_anterior || '—'} → ${s.correo_nuevo} · abierto por ${s.creado_por} · ${s.creado}`)];
      if (s.via === 'notarial') {
        partes.push(node('p', `📄 Vía notarial · ${s.notaria_numero} · fecha ${s.notaria_fecha} · PDF guardado. Revisa y aplica.`, 'notice'));
      } else {
        const ck = node('input'); ck.type = 'checkbox';
        const lbl = node('label', undefined, 'inline'); lbl.append(ck, node('span', ' Comparé el documento que envió el cliente con el que está registrado y COINCIDEN'));
        partes.push(node('h4', `${marca(p.documento)} 1. Documento`));
        if (!p.documento) partes.push(fila(lbl, button('Confirmar documento', () => ir(`${base}/documento`, { coincide: ck.checked }, 'Documento confirmado.'), 'button subtle')));
        partes.push(node('h4', `${p.pregunta === 'ok' ? '✅' : p.pregunta === 'omitida' ? '➖' : '⬜'} 2. Pregunta de seguridad${p.pregunta === 'omitida' ? ' (cuenta antigua sin pregunta)' : ''}`));
        if (p.documento && p.pregunta === 'pendiente') {
          const r = campo('Respuesta que da el cliente');
          partes.push(node('p', s.pregunta ? `Pregunta: ${s.pregunta}` : 'Esta cuenta no tiene pregunta guardada.', 'muted'),
            fila(r, button('Verificar', () => ir(`${base}/pregunta`, { respuesta: r.value }, 'Verificado.'), 'button subtle')));
        }
        const est = { pendiente: '⬜', enviado: '📨', vencido: '⌛', ok: '✅' }[p.codigo] || '⬜';
        partes.push(node('h4', `${est} 3. Código por Telegram/WhatsApp`));
        if (p.documento && p.pregunta !== 'pendiente' && p.codigo !== 'ok') {
          partes.push(node('p', p.codigo === 'enviado' ? 'Código enviado. Esperando que el cliente lo escriba en el bot (vence en 10 minutos).' : 'El cliente recibirá un código tipo A3F-9K2 y debe escribirlo en el bot.', 'muted'),
            fila(button(p.codigo === 'pendiente' ? 'Enviar código al cliente' : 'Enviar uno nuevo', () => ir(`${base}/codigo`, {}, 'Código enviado.'), 'button subtle'), button('Actualizar estado', pintar, 'button subtle')));
        }
        // vía notarial
        const det = node('details'); det.append(node('summary', 'El cliente no puede usar ningún chat → vía notarial'));
        const fecha = campo('Fecha de la notaría', 'date'), notaria = campo('Notaría (número y ciudad)');
        const pdf = node('input'); pdf.type = 'file'; pdf.accept = 'application/pdf';
        const ok2 = node('input'); ok2.type = 'checkbox';
        const l2 = node('label', undefined, 'inline'); l2.append(ok2, node('span', ' Revisé: documento por AMBAS caras (el sello va atrás), firmado, con huella autenticada y sello de notaría (máx. 30 días)'));
        det.append(node('p', 'PDF con el documento por ambas caras, firmado y con huella autenticada por notaría. Solo es válido si tiene máximo 30 días.', 'muted'), fila(fecha, notaria), fila(pdf), l2,
          button('Guardar PDF y continuar', () => {
            const f = pdf.files[0]; if (!f) { message('Elige el PDF.'); return; }
            const lector = new FileReader();
            lector.onload = () => ir(`${base}/notarial`, { fecha_notaria: fecha.value, notaria: notaria.value, pdf_base64: lector.result, confirmo: ok2.checked }, 'PDF guardado.');
            lector.readAsDataURL(f);
          }, 'button subtle'));
        partes.push(det);
      }
      const listo = s.via === 'notarial' || (p.documento && p.pregunta !== 'pendiente' && p.codigo === 'ok');
      partes.push(fila(
        button('Aplicar cambio de correo', () => { if (confirm(`¿Cambiar el correo a ${s.correo_nuevo}? Se cerrarán las sesiones del cliente.`)) ir(`${base}/aplicar`, {}, '✅ Correo cambiado.'); }, 'button' + (listo ? '' : ' subtle')),
        button('Cancelar solicitud', () => ir(`${base}/cancelar`, { motivo: 'Cancelado por el equipo' }, 'Solicitud cancelada.'), 'button subtle')));
      cuerpo.replaceChildren(...partes);
    }
    await pintar();
    return cont;
  }

  // ---- Cambio de celular y de WhatsApp/Telegram verificado ----
  async function celularPanel(codigo) {
    const cont = node('div'); cont.append(node('h3', 'Cambiar celular y WhatsApp/Telegram (cliente que perdió su número)'));
    const cuerpo = node('div'); cont.append(cuerpo); cont.style.marginTop = '14px';
    const ir = async (ruta, body, ok) => {
      try { await api(ruta, { method: 'POST', body: body || {} }); if (ok) message(ok); await pintar(); if (ok && /aplicar/.test(ruta)) ficha(codigo); }
      catch (e) { message(e.message); }
    };
    const fila = (...x) => { const d = node('div', undefined, 'inline'); d.append(...x); return d; };
    const campo = (ph, tipo) => { const i = node('input'); i.placeholder = ph; if (tipo) i.type = tipo; i.style.flex = '1'; return i; };
    async function pintar() {
      let d;
      try { d = await api(`/crm/clientes/${codigo}/celular`); } catch (e) { cuerpo.replaceChildren(node('p', e.message, 'muted')); return; }
      const s = d.solicitud;
      if (!s) {
        const nuevo = campo('Celular nuevo con indicativo (ej. 573001234567)'), motivo = campo('Motivo (queda en el historial)'); motivo.maxLength = 300;
        const canal = node('select'); [['whatsapp', 'Reemplazar WhatsApp'], ['telegram', 'Reemplazar Telegram'], ['ninguno', 'No quitar ningún chat']].forEach(([v, t]) => { const o = node('option', t); o.value = v; canal.append(o); });
        cuerpo.replaceChildren(
          node('p', `Celular actual: ${d.telefono_actual} · Chats vinculados: ${d.canales.join(', ') || 'ninguno'} · Correo: ${d.tiene_correo ? d.correo : 'no tiene'}`, 'muted'),
          fila(nuevo, canal), fila(motivo, button('Iniciar cambio', () => ir(`/crm/clientes/${codigo}/celular`, { telefono_nuevo: nuevo.value, canal_reemplazar: canal.value, motivo: motivo.value }, 'Solicitud abierta.'), 'button subtle')));
        return;
      }
      const p = s.pasos, base = `/crm/cambios-celular/${s.id}`;
      const marca = (ok) => ok ? '✅' : '⬜';
      const partes = [node('p', `Celular ${s.telefono_anterior || '—'} → ${s.telefono_nuevo} · chat a reemplazar: ${s.canal_reemplazar} · abierto por ${s.creado_por} · ${s.creado}`)];
      if (s.via === 'notarial') {
        partes.push(node('p', `📄 Vía notarial · ${s.notaria_numero} · fecha ${s.notaria_fecha} · PDF guardado. Revisa y aplica. El cliente deberá vincular su chat nuevo desde «Mi cuenta».`, 'notice'));
      } else {
        const ck = node('input'); ck.type = 'checkbox';
        const lbl = node('label', undefined, 'inline'); lbl.append(ck, node('span', ' Comparé el documento que envió el cliente con el que está registrado y COINCIDEN'));
        partes.push(node('h4', `${marca(p.documento)} 1. Documento`));
        if (!p.documento) partes.push(fila(lbl, button('Confirmar documento', () => ir(`${base}/documento`, { coincide: ck.checked }, 'Documento confirmado.'), 'button subtle')));
        partes.push(node('h4', `${p.pregunta === 'ok' ? '✅' : p.pregunta === 'omitida' ? '➖' : '⬜'} 2. Pregunta de seguridad${p.pregunta === 'omitida' ? ' (cuenta antigua sin pregunta)' : ''}`));
        if (p.documento && p.pregunta === 'pendiente') {
          const r = campo('Respuesta que da el cliente');
          partes.push(node('p', s.pregunta ? `Pregunta: ${s.pregunta}` : 'Esta cuenta no tiene pregunta guardada.', 'muted'),
            fila(r, button('Verificar', () => ir(`${base}/pregunta`, { respuesta: r.value }, 'Verificado.'), 'button subtle')));
        }
        const est = { pendiente: '⬜', enviado: '📨', vencido: '⌛', ok: '✅' }[p.codigo] || '⬜';
        partes.push(node('h4', `${est} 3. Código de seguridad${s.destino ? ' (enviado por ' + (s.destino === 'correo' ? 'correo' : 'chat') + ')' : ''}`));
        if (p.documento && p.pregunta !== 'pendiente' && p.codigo !== 'ok') {
          partes.push(node('p', p.codigo === 'enviado'
            ? 'Código enviado. El cliente debe escribirlo en el bot desde su CHAT NUEVO (así queda vinculado). Vence en 10 minutos.'
            : 'Elige a dónde llega el código: al correo registrado o al otro chat que el cliente aún conserve. Luego lo escribe en el bot, desde su chat nuevo.', 'muted'),
            fila(button('Enviar al correo', () => ir(`${base}/codigo`, { destino: 'correo' }, 'Código enviado al correo.'), 'button subtle'),
                 button('Enviar al otro chat', () => ir(`${base}/codigo`, { destino: 'canal' }, 'Código enviado al chat.'), 'button subtle'),
                 button('Actualizar estado', pintar, 'button subtle')));
        }
        if (p.codigo === 'ok') partes.push(node('p', s.chat_nuevo_verificado ? `Chat nuevo verificado (${s.chat_nuevo_verificado}): quedará vinculado al aplicar.` : 'Código verificado desde un chat ya vinculado: el cliente deberá vincular su chat nuevo desde «Mi cuenta».', 'muted'));
        const det = node('details'); det.append(node('summary', 'El cliente no conserva ni el correo ni ningún chat → vía notarial'));
        const fecha = campo('Fecha de la notaría', 'date'), notaria = campo('Notaría (número y ciudad)');
        const pdf = node('input'); pdf.type = 'file'; pdf.accept = 'application/pdf';
        const ok2 = node('input'); ok2.type = 'checkbox';
        const l2 = node('label', undefined, 'inline'); l2.append(ok2, node('span', ' Revisé: documento por AMBAS caras (el sello va atrás), firmado, con huella autenticada y sello de notaría (máx. 30 días)'));
        det.append(node('p', 'PDF con el documento por ambas caras, firmado y con huella autenticada por notaría. Solo es válido si tiene máximo 30 días.', 'muted'), fila(fecha, notaria), fila(pdf), l2,
          button('Guardar PDF y continuar', () => {
            const f = pdf.files[0]; if (!f) { message('Elige el PDF.'); return; }
            const lector = new FileReader();
            lector.onload = () => ir(`${base}/notarial`, { fecha_notaria: fecha.value, notaria: notaria.value, pdf_base64: lector.result, confirmo: ok2.checked }, 'PDF guardado.');
            lector.readAsDataURL(f);
          }, 'button subtle'));
        partes.push(det);
      }
      const listo = s.via === 'notarial' || (p.documento && p.pregunta !== 'pendiente' && p.codigo === 'ok');
      partes.push(fila(
        button('Aplicar cambio de celular', () => { if (confirm(`¿Cambiar el celular a ${s.telefono_nuevo}? Se cerrarán las sesiones del cliente.`)) ir(`${base}/aplicar`, {}, '✅ Celular cambiado.'); }, 'button' + (listo ? '' : ' subtle')),
        button('Cancelar solicitud', () => ir(`${base}/cancelar`, { motivo: 'Cancelado por el equipo' }, 'Solicitud cancelada.'), 'button subtle')));
      cuerpo.replaceChildren(...partes);
    }
    await pintar();
    return cont;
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
      if ((f.servicios || []).length) box.append(seccion('Servicios que usa', ...f.servicios.map(sv => {
        const d = node('div'); d.style.marginBottom = '8px';
        d.append(node('strong', `${sv.icono || ''} ${sv.titulo || ''}`), node('p', sv.resumen || ''));
        (sv.pasos_pendientes || []).forEach(p => d.append(node('p', `⚠️ Falta: ${p}`, 'muted')));
        return d;
      })));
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
      if (window.dirPanelDatos) { const datos = await window.dirPanelDatos(codigo); if (datos) box.append(datos); }   // DIRECTORIO: datos de la cuenta y eliminar
      if (pu.cambiar_correo) box.append(await correoPanel(codigo));
      if (pu.cambiar_celular) box.append(await celularPanel(codigo));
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
    const formulario = e.currentTarget;                    // después de un await, currentTarget ya es null
    const d = Object.fromEntries(new FormData(formulario));
    try { const r = await api('/crm/clientes/codigos', { method: 'POST', body: d }); formulario.reset(); message(`✅ ${r.codigo}: ${r.mensaje}`, $('#cl-manual-msg')); manualInfo(); ficha(r.codigo); }
    catch (err) { message(err.message, $('#cl-manual-msg')); }
  });
  document.querySelector('#tabs [data-tab="clientes"]').addEventListener('click', () => { alertas(); manualInfo(); });
  window.cliFicha = ficha;   // DIRECTORIO: para abrir una ficha desde «Equipo y clientes» o desde un enlace #clientes/CIRC-10010
})();
