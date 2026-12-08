(() => {
  'use strict';
  // Historial de casos CIRC-CASOS del CRM. Solo lo ve quien tenga el permiso historial.ver (el servidor también lo exige).
  const C = window.__crm;
  if (!C) return;
  const { api, node, button, message, $, has } = C;
  const CODIGO = /^CIRC-CASOS\d{6}$/i;
  let listo = false;

  function fila(i) {
    const b = node('button', undefined, 'case-row'); b.type = 'button';
    const icono = i.accion === 'rechazado' ? '❌ ' : i.accion === 'aprobado' || i.accion === 'autorizado' ? '✅ ' : '🔁 ';
    b.append(node('strong', icono + i.titulo), node('small', `${i.fecha} · ${i.actor || '—'}${i.usuario ? ' · ' + i.usuario : ''}`), node('span', i.codigo, 'badge'));
    b.addEventListener('click', () => ficha(i.codigo));
    return b;
  }

  async function buscar() {
    try {
      const p = new URLSearchParams({ categoria: $('#hs-cat').value, q: $('#hs-q').value.trim(), desde: $('#hs-desde').value, hasta: $('#hs-hasta').value, limite: '150' });
      const d = await api('/crm/historial?' + p);
      const sel = $('#hs-cat');
      if (sel.options.length === 1) Object.entries(d.categorias).forEach(([k, v]) => sel.append(new Option(v, k)));
      $('#hs-list').replaceChildren(...(d.items.length ? d.items.map(fila) : [node('p', 'No hay casos con ese filtro.', 'empty')]));
    } catch (e) { message(e.message); }
  }

  function dato(t, v) { return v ? node('p', `${t}: ${v}`, 'muted') : null; }

  async function ficha(codigo) {
    try {
      const d = await api('/crm/historial/' + encodeURIComponent(codigo.toUpperCase()));
      history.replaceState(null, '', '#historial/' + d.codigo);
      const extra = Object.entries(d.detalle || {}).map(([k, v]) => `${k}: ${v}`).join(' · ');
      const copiar = button('Copiar enlace', async () => {
        try { await navigator.clipboard.writeText(location.href); message('Enlace copiado.'); } catch (_) { message(location.href); }
      }, 'button subtle');
      $('#hs-detail').replaceChildren(node('p', d.categoria_texto, 'eyebrow'), node('h2', `${d.codigo}`), node('h3', `${d.accion_texto}: ${d.titulo}`),
        ...[dato('Fecha y hora', d.fecha), dato('Aplicado por', `${d.actor || '—'}${d.actor_rol ? ' (' + d.actor_rol + ')' : ''}`),
          dato('Cliente / usuario', d.usuario), dato('Referencia', d.referencia), dato('Motivo', d.motivo), dato('Antes', d.antes), dato('Después', d.despues),
          dato('Más datos', extra)].filter(Boolean), copiar);
    } catch (e) { message(e.message); }
  }

  function desdeEnlace() {
    const m = /^#historial\/(CIRC-CASOS\d{6})$/i.exec(location.hash);
    if (m && has('historial.ver')) { C.tab('historial'); ficha(m[1]); }
  }

  window.hsAbrir = () => { if (!has('historial.ver')) return; buscar(); };
  $('#hs-form')?.addEventListener('submit', (e) => { e.preventDefault(); const q = $('#hs-q').value.trim(); if (CODIGO.test(q)) ficha(q); else buscar(); });
  window.addEventListener('hashchange', desdeEnlace);
  // Cuando el CRM ya inició sesión, abre el enlace directo si lo hay.
  const espera = setInterval(() => { const app = document.getElementById('crm-app'); if (app && !app.hidden) { clearInterval(espera); if (!listo) { listo = true; desdeEnlace(); } } }, 600);
})();
