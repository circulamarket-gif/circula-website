(() => {
  'use strict';
  // Revisión de identidad (CRM): ver los documentos de los registros nuevos, anotar la consulta oficial (Policía / Procuraduría) y aprobar o rechazar.
  // Solo se muestra con el permiso «aprobar_registros». El servidor decide todo; esta pantalla solo lo presenta.
  // Los documentos llegan por la sesión del CRM, se pintan en la pantalla y no se guardan ni se descargan.
  const C = window.__crm;
  if (!C) return;
  const { api, node, button, message, $ } = C;
  const est = { items: [], enlaces: {}, sel: null };
  const FUENTE = { policia: 'Policía Nacional (pasado judicial)', procuraduria: 'Procuraduría (antecedentes disciplinarios)' };
  const RESULT = { sin_antecedentes: 'Sin antecedentes', con_antecedentes: 'CON antecedentes', no_verificable: 'No se pudo verificar', pendiente: 'Pendiente' };
  const ORIGEN = { app: 'App / web', bot: 'Telegram / WhatsApp' };
  const raiz = () => $('#id-root');

  async function abrir() {
    const r = raiz(); if (!r) return;
    est.sel = null;
    r.replaceChildren(node('p', 'Cargando…', 'muted'));
    try {
      const d = await api('/crm/identidad/pendientes');
      est.items = d.items; est.enlaces = d.enlaces || {};
      lista();
    } catch (e) { r.replaceChildren(node('p', e.message, 'empty')); message(e.message); }
  }

  function aviso() {
    const a = node('div', '', 'notice');
    a.append(node('strong', 'Información privada. '), document.createTextNode('Las fotos de la cédula solo las ven las personas con este permiso y cada vez que se abren queda registro. No las copies, no las descargues ni las compartas. En las notas escribe solo el resultado, nunca el número de cédula.'));
    return a;
  }

  function lista() {
    const r = raiz();
    const cab = node('div', '', 'toolbar');
    cab.append(node('h3', 'Registros por revisar'), button('Actualizar', abrir));
    const items = est.items;
    let cuerpo;
    if (!items.length) cuerpo = node('p', 'No hay registros pendientes. 🎉', 'empty');
    else {
      cuerpo = node('table', '', 'table');
      const th = node('thead'), trh = node('tr');
      ['Código', 'Nombre', 'Municipio', 'Por dónde llegó', 'Policía', 'Procuraduría', 'Fecha', ''].forEach((t) => trh.append(node('th', t)));
      th.append(trh); cuerpo.append(th);
      const tb = node('tbody');
      items.forEach((it) => {
        const tr = node('tr');
        tr.append(node('td', it.codigo), node('td', it.nombre || '—'), node('td', it.municipio || '—'), node('td', ORIGEN[it.origen] || it.origen),
          node('td', RESULT[it.policia] || it.policia), node('td', RESULT[it.procuraduria] || it.procuraduria), node('td', (it.creado || '—').slice(0, 16)));
        const td = node('td'); td.append(button('Revisar', () => ficha(it.ref))); tr.append(td);
        tb.append(tr);
      });
      cuerpo.append(tb);
    }
    r.replaceChildren(aviso(), cab, cuerpo);
  }

  async function ficha(ref) {
    const r = raiz();
    try {
      const d = await api('/crm/identidad/' + ref);
      est.sel = d; pintarFicha(ref, d);
    } catch (e) { message(e.message); if (/ya fue revisada/i.test(e.message)) abrir(); }
  }

  function enlaceOficial(d, fuente) {
    const url = (d.enlaces || est.enlaces || {})[fuente];
    const a = node('a', 'Abrir página oficial ↗'); a.href = url || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    if (!/^https:\/\//.test(url || '')) a.hidden = true;
    return a;
  }

  function bloqueConsulta(ref, d, fuente) {
    const caja = node('div', '', 'card');
    caja.append(node('h4', FUENTE[fuente] + (fuente === d.obligada ? '' : '')));
    const act = d.consultas[fuente];
    caja.append(node('p', act ? `${RESULT[act.resultado]} · ${act.por} · ${(act.fecha || '').slice(0, 16)}${act.nota ? ' · ' + act.nota : ''}` : 'Sin consultar todavía.', act && act.resultado === 'con_antecedentes' ? 'danger' : 'muted'));
    caja.append(enlaceOficial(d, fuente));
    const sel = node('select'); sel.name = 'res-' + fuente;
    [['', 'Resultado de la consulta…'], ['sin_antecedentes', 'Sin antecedentes'], ['con_antecedentes', 'CON antecedentes'], ['no_verificable', 'No se pudo verificar']].forEach(([v, t]) => { const o = node('option', t); o.value = v; sel.append(o); });
    const nota = node('input'); nota.type = 'text'; nota.maxLength = 300; nota.placeholder = 'Nota (obligatoria si hay antecedentes o no se pudo verificar). Sin número de cédula.';
    const b = button('Guardar resultado', async () => {
      if (!sel.value) { message('Elige el resultado de la consulta.'); return; }
      try {
        const n = await api(`/crm/identidad/${ref}/consulta`, { method: 'POST', body: { fuente, resultado: sel.value, nota: nota.value } });
        est.sel = n; message('Resultado guardado.'); pintarFicha(ref, n);
      } catch (e) { message(e.message); }
    });
    caja.append(sel, nota, b);
    return caja;
  }

  async function mostrarDoc(ref, lado, cont, btn) {
    btn.disabled = true;
    try {
      const d = await api(`/crm/identidad/${ref}/documento/${lado}`);
      const img = node('img'); img.alt = 'Documento ' + lado; img.style.maxWidth = '100%'; img.style.maxHeight = '420px';
      img.src = `data:${d.tipo};base64,${d.base64}`;
      img.addEventListener('contextmenu', (e) => e.preventDefault()); img.draggable = false;
      cont.replaceChildren(img);
    } catch (e) { message(e.message); btn.disabled = false; }
  }

  function pintarFicha(ref, d) {
    const r = raiz();
    const top = node('div', '', 'toolbar');
    top.append(button('← Volver a la lista', abrir), node('h3', `${d.nombre || '—'} · ${d.codigo}`));
    const datos = node('ul');
    [['Municipio', d.municipio], ['Llegó por', ORIGEN[d.origen]], ['Tipo', { signup: 'Registro nuevo', link: 'Vinculación de cuenta', bot: 'Registro por chat' }[d.tipo] || d.tipo],
      ['Fecha de nacimiento declarada', d.fecha_nacimiento], ['Lectura automática del documento', d.ocr_estado], ['Recibido', (d.creado || '').slice(0, 16)]]
      .filter(([, v]) => v).forEach(([k, v]) => datos.append(node('li', `${k}: ${v}`)));
    const docs = node('div', '', 'grid');
    ['frontal', 'posterior'].forEach((lado) => {
      const caja = node('div', '', 'card'); const cont = node('div');
      caja.append(node('h4', 'Cédula · cara ' + (lado === 'frontal' ? 'frontal' : 'posterior')), cont);
      if (d.documentos[lado]) { const b = button('Ver documento', () => mostrarDoc(ref, lado, cont, b)); caja.append(b); }
      else caja.append(node('p', 'No hay imagen guardada.', 'danger'));
      docs.append(caja);
    });
    const cons = node('div', '', 'grid');
    cons.append(bloqueConsulta(ref, d, 'policia'), bloqueConsulta(ref, d, 'procuraduria'));
    const parte = [aviso(), top, datos, docs,
      node('p', 'Para aprobar: abre la página de la Policía, consulta el pasado judicial con el número de la cédula y anota aquí solo el resultado. La Procuraduría es opcional.', 'muted'), cons];
    if (d.hay_antecedentes) {
      parte.push(node('p', d.puede_aprobar_con_antecedentes ? '⚠️ Hay antecedentes marcados. Puedes decidir, pero debes explicar el motivo.' : '⚠️ Hay antecedentes marcados. Solo manager general o superadministrador puede aprobar; tú puedes rechazar o dejarlo en espera.', 'danger'));
    }
    const motivo = node('input'); motivo.type = 'text'; motivo.maxLength = 300; motivo.placeholder = 'Motivo (obligatorio al rechazar o si hay antecedentes)';
    const conf = node('input'); conf.type = 'checkbox';
    const lab = node('label'); lab.append(conf, document.createTextNode(' Revisé las dos caras del documento y la persona es mayor de edad.'));
    const decidir = async (decision) => {
      if (decision === 'aprobar' && !conf.checked) { message('Marca la casilla de confirmación.'); return; }
      if (!confirm(decision === 'aprobar' ? '¿Aprobar este registro?' : '¿Rechazar este registro?')) return;
      try {
        const x = await api(`/crm/identidad/${ref}/decision`, { method: 'POST', body: { decision, motivo: motivo.value, confirmo_revision: conf.checked } });
        message((decision === 'aprobar' ? 'Registro aprobado.' : 'Registro rechazado.') + (d.origen === 'bot' ? (x.notificado ? ' Se avisó a la persona por el chat.' : ' No se pudo avisar por el chat.') : ''));
        abrir();
      } catch (e) { message(e.message); }
    };
    const acc = node('div', '', 'toolbar'); acc.append(button('Aprobar', () => decidir('aprobar'), 'primary'), button('Rechazar', () => decidir('rechazar'), 'danger'));
    parte.push(node('h4', 'Decisión'), lab, motivo, acc);
    r.replaceChildren(...parte);
  }

  window.idAbrir = abrir;
})();
