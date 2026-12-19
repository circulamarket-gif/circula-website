(() => {
  'use strict';
  // Equipo y clientes (CRM): lista de clientes registrados debajo del equipo + atajos a las fichas.
  //  · Equipo: el nombre abre la ficha de la persona (solo superadministrador y manager general, como ya era).
  //  · Clientes: el código abre la ficha del panel «Clientes» (donde están plan, notas, suspender, cambio verificado de correo y celular).
  //  · En esa ficha aparece «Datos de la cuenta» (editar) y «Eliminar cuenta» según los permisos de cada rol; el servidor decide.
  //  · Enlace directo: https://circulamarket.com/crm#clientes/CIRC-10010
  const C = window.__crm;
  if (!C) return;
  const { api, node, button, message, $, has } = C;
  const COD = /^CIRC-\d{1,10}$/i;
  const est = { pagina: 1, q: '', elim: false, perm: null };
  const nombreEstado = (e) => ({ Activo: 'Activa', suspendido_por_garantia: 'Suspendida', eliminada: 'Eliminada' }[e] || e || '—');
  const ETIQUETAS = { nombre: 'Nombre', codigo_municipio: 'Código de municipio (DIVIPOLA)', barrio: 'Barrio', direccion: 'Dirección', tienda_fisica: '¿Tiene tienda física?', ciudad_tienda: 'Ciudad de la tienda', direccion_tienda: 'Dirección de la tienda' };
  const LARGOS = { nombre: 120, codigo_municipio: 10, barrio: 120, direccion: 200, ciudad_tienda: 80, direccion_tienda: 200 };

  async function permisos() {
    if (est.perm) return est.perm;
    try { est.perm = await api('/crm/directorio/permisos'); } catch (_) { est.perm = { equipo: has('supervisar_brokers'), clientes: has('clientes.ver'), editar: false, eliminar: false, consultas: false, direccion: false }; }
    return est.perm;
  }

  // ---------------------------------------------------------------- pestaña
  async function abrirTab() {
    const p = await permisos();
    const equipo = $('#team-panel'), clientes = $('#dir-clientes');
    if (equipo) equipo.hidden = !p.equipo;
    if (clientes) clientes.hidden = !p.clientes;
    const eb = $('#dir-elim-box'); if (eb) eb.hidden = !p.eliminar;
    if (p.clientes) listar();
  }

  async function listar() {
    const filas = $('#dir-rows');
    if (!filas) return;
    try {
      const d = await api(`/crm/directorio/clientes?q=${encodeURIComponent(est.q)}&pagina=${est.pagina}&por_pagina=25${est.elim ? '&eliminadas=1' : ''}`);
      if (!d.items.length) {
        const tr = node('tr'), td = node('td', est.q ? 'No se encontró ningún cliente con esa búsqueda.' : 'Todavía no hay clientes registrados.', 'empty'); td.colSpan = 6; tr.append(td);
        filas.replaceChildren(tr);
      } else {
        filas.replaceChildren(...d.items.map((c) => {
          const tr = node('tr'), td = node('td');
          td.append(button(c.codigo, () => abrirCliente(c.codigo), 'link-button'));
          tr.append(td, node('td', c.nombre || '—'), node('td', c.municipio || '—'), node('td', c.plan || 'Gratis'), node('td', nombreEstado(c.estado_cuenta)), node('td', (c.registrado || '—').slice(0, 16)));
          return tr;
        }));
      }
      est.pagina = d.pagina;
      $('#dir-info').textContent = `Página ${d.pagina} de ${d.paginas} · ${d.total} cliente${d.total === 1 ? '' : 's'}`;
      $('#dir-prev').disabled = d.pagina <= 1;
      $('#dir-next').disabled = d.pagina >= d.paginas;
    } catch (e) { message(e.message); }
  }

  function abrirCliente(codigo) {
    if (!COD.test(codigo || '') || !window.cliFicha) return;
    codigo = codigo.toUpperCase();
    C.tab('clientes');
    window.cliFicha(codigo);
    try { history.replaceState(null, '', '#clientes/' + codigo); } catch (_) { /* sin historial */ }
    const caja = $('#cl-detail'); if (caja && caja.scrollIntoView) caja.scrollIntoView({ block: 'start' });
  }

  // ---------------------------------------------------------------- «Datos de la cuenta» dentro de la ficha del cliente
  function seccion(titulo, ...hijos) { const s = node('div'); s.append(node('h3', titulo), ...hijos); s.style.marginTop = '14px'; return s; }

  async function panelDatos(codigo) {
    let d;
    try { d = await api(`/crm/directorio/clientes/${encodeURIComponent(codigo)}/datos`); } catch (_) { return null; }     // sin permiso (403): no se muestra nada
    const p = await permisos();
    const cont = node('div');
    const ro = d.solo_lectura || {};
    const info = node('p', `Correo: ${ro.correo || '—'} · Teléfono: ${ro.telefono || '—'} · Plan: ${ro.plan || 'Gratis'} · Registrado: ${ro.fecha_registro || '—'} · Municipio: ${d.municipio || '—'}`, 'muted');
    const nota = node('p', d.nota || '', 'muted');
    const campos = {};
    const form = node('div', undefined, 'form-grid');
    Object.keys(ETIQUETAS).forEach((k) => {
      const l = node('label', undefined, 'field'); l.append(node('span', ETIQUETAS[k]));
      let i;
      if (k === 'tienda_fisica') { i = node('select'); ['No', 'Si'].forEach((v) => { const o = node('option', v === 'Si' ? 'Sí' : 'No'); o.value = v; i.append(o); }); i.value = /^s[ií]$/i.test(d.campos[k] || '') ? 'Si' : 'No'; }
      else { i = node('input'); i.value = d.campos[k] || ''; i.maxLength = LARGOS[k] || 120; }
      if (d.eliminada) i.disabled = true;
      campos[k] = i; l.append(i); form.append(l);
    });
    const cuerpo = [info, nota];
    if (d.eliminada) {
      cuerpo.push(node('p', '🗑️ Esta cuenta está eliminada (archivada): no puede iniciar sesión ni aparece en la vitrina. No se borró ningún dato.', 'notice'));
    } else {
      cuerpo.push(form, button('Guardar datos', async () => {
        const campos2 = {}; Object.keys(campos).forEach((k) => { campos2[k] = campos[k].value; });
        try { await api(`/crm/directorio/clientes/${encodeURIComponent(codigo)}/datos`, { method: 'PUT', body: { huella: d.huella, campos: campos2 } }); message('Datos guardados. Quedó en el historial del cliente.'); window.cliFicha(codigo); }
        catch (e) { message(e.message); }
      }, 'button primary'));
    }
    if (p.eliminar) {
      const det = node('details'); det.append(node('summary', d.eliminada ? 'Restaurar cuenta' : 'Eliminar cuenta (se puede restaurar)'));
      const motivo = node('input'); motivo.placeholder = d.eliminada ? 'Motivo de la restauración' : 'Motivo (mínimo 10 letras, queda en el historial)'; motivo.maxLength = 300; motivo.style.flex = '1';
      const fila = node('div', undefined, 'inline'); fila.append(motivo);
      if (d.eliminada) {
        fila.append(button('Restaurar', async () => {
          try { await api(`/crm/directorio/clientes/${encodeURIComponent(codigo)}/restaurar`, { method: 'POST', body: { motivo: motivo.value } }); message('Cuenta restaurada.'); window.cliFicha(codigo); listar(); }
          catch (e) { message(e.message); }
        }, 'button subtle'));
        det.append(fila);
      } else {
        const conf = node('input'); conf.placeholder = `Escribe ${codigo} para confirmar`; conf.maxLength = 20;
        fila.append(conf, button('Eliminar cuenta', async () => {
          if (!confirm(`¿Eliminar la cuenta ${codigo}? Deja de poder entrar y sale de la vitrina. No se borra nada y puedes restaurarla.`)) return;
          try { await api(`/crm/directorio/clientes/${encodeURIComponent(codigo)}/eliminar`, { method: 'POST', body: { motivo: motivo.value, confirmar: conf.value } }); message('Cuenta eliminada (archivada).'); window.cliFicha(codigo); listar(); }
          catch (e) { message(e.message); }
        }, 'button subtle'));
        det.append(node('p', 'Se cierran sus sesiones. Sus publicaciones dejan de verse. El historial, los pedidos y los pagos se conservan.', 'muted'), fila);
      }
      cuerpo.push(det);
    }
    if (p.consultas) {
      const det = node('details'); det.append(node('summary', 'Quién abrió esta ficha'));
      const lista = node('div'); det.append(lista);
      let cargada = false;
      det.addEventListener('toggle', async () => {
        if (!det.open || cargada) return; cargada = true;
        try { const r = await api(`/crm/directorio/clientes/${encodeURIComponent(codigo)}/consultas`); lista.replaceChildren(...(r.items.length ? r.items.map((x) => node('p', `${x.fecha} · ${x.persona}`, 'muted')) : [node('p', '—', 'muted')])); }
        catch (e) { lista.replaceChildren(node('p', e.message, 'muted')); }
      });
      cuerpo.push(det);
    }
    cont.append(seccion('Datos de la cuenta', ...cuerpo));
    return cont;
  }
  window.dirPanelDatos = panelDatos;
  window.dirAbrirTab = abrirTab;
  window.dirAbrirCliente = abrirCliente;

  // ---------------------------------------------------------------- eventos
  const form = $('#dir-form');
  if (form) form.addEventListener('submit', (e) => { e.preventDefault(); est.q = $('#dir-q').value.trim(); est.pagina = 1; listar(); });
  const limpiar = $('#dir-limpiar');
  if (limpiar) limpiar.addEventListener('click', () => { $('#dir-q').value = ''; est.q = ''; est.pagina = 1; listar(); });
  const elim = $('#dir-elim');
  if (elim) elim.addEventListener('change', () => { est.elim = elim.checked; est.pagina = 1; listar(); });
  const prev = $('#dir-prev'), next = $('#dir-next');
  if (prev) prev.addEventListener('click', () => { if (est.pagina > 1) { est.pagina -= 1; listar(); } });
  if (next) next.addEventListener('click', () => { est.pagina += 1; listar(); });

  // ---------------------------------------------------------------- enlaces directos (#clientes/CIRC-10010)
  function desdeHash() {
    const m = (location.hash || '').match(/^#clientes\/(CIRC-\d{1,10})$/i);
    if (m && has('clientes.ver')) abrirCliente(m[1]);
  }
  window.addEventListener('hashchange', desdeHash);
  let intentos = 0;
  const espera = setInterval(() => {                                 // espera a que la sesión del CRM esté lista (el login es asíncrono)
    intentos += 1;
    if (C.state.user) { clearInterval(espera); desdeHash(); }
    else if (intentos > 40) clearInterval(espera);
  }, 500);
})();
