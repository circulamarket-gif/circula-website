(() => {
  const $ = s => document.querySelector(s);
  const apiBase = String(window.CIRCULA_CONFIG?.apiBaseUrl || '').replace(/\/$/, '');
  const params = new URLSearchParams(location.search);
  const token = params.get('t') || '';
  const crm = params.get('c') === 'crm';
  const msg = (t, ok) => { const m = $('#msg'); m.textContent = t || ''; m.className = t ? (ok ? 'ok' : 'err') : ''; };
  const show = id => ['paso-correo', 'paso-nueva', 'paso-fin'].forEach(x => { $('#' + x).hidden = x !== id; });
  const volver = crm ? 'crm.html' : 'index.html';
  $('#volver').href = volver; $('#ir-login').href = volver;
  async function post(path, body) {
    if (!apiBase) throw new Error('No está configurada la dirección del servidor de CIRCULA.');
    const r = await fetch(apiBase + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo completar la solicitud.');
    return d;
  }
  document.querySelectorAll('[data-ojo]').forEach(b => b.addEventListener('click', () => { const i = $('#' + b.dataset.ojo); i.type = i.type === 'password' ? 'text' : 'password'; }));
  $('#f-correo').addEventListener('submit', async e => {
    e.preventDefault(); const btn = e.submitter || e.target.querySelector('button'); btn.disabled = true; msg('');
    try { const d = await post('/recuperar/solicitar', { correo: new FormData(e.target).get('correo') }); msg(d.mensaje, true); }
    catch (er) { msg(er.message); } finally { btn.disabled = false; }
  });
  $('#f-nueva').addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target); msg('');
    if (f.get('nueva') !== f.get('confirmacion')) { msg('Las dos contraseñas no coinciden.'); return; }
    const btn = e.target.querySelector('.p'); btn.disabled = true;
    try { await post('/recuperar/restablecer', { token, respuesta: f.get('respuesta') || '', pregunta_id: f.get('pregunta_id') || null, respuesta_nueva: f.get('respuesta_nueva') || '', nueva: f.get('nueva'), confirmacion: f.get('confirmacion') }); show('paso-fin'); msg(''); history.replaceState(null, '', location.pathname + (crm ? '?c=crm' : '')); }
    catch (er) { msg(er.message); } finally { btn.disabled = false; }
  });
  (async () => {
    if (!token) { show('paso-correo'); return; }
    try {
      const v = await post('/recuperar/verificar', { token });
      if (v.pregunta) { $('#pregunta').textContent = v.pregunta; $('#bloque-pregunta').hidden = false; $('#bloque-pregunta input').required = true; }
      if (v.pedir_pregunta && (v.preguntas || []).length) { const sel = $('#pregunta-id'); v.preguntas.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.texto; sel.append(o); }); $('#bloque-nueva-pregunta').hidden = false; $('#bloque-nueva-pregunta input').required = true; }
      show('paso-nueva');
    } catch (er) { show('paso-correo'); msg(er.message + ' Puedes pedir un enlace nuevo aquí abajo.'); }
  })();
})();
