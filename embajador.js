/* CIRCULA · Programa de Embajadores en "Mi cuenta": datos de pago → RUT → contrato PDF → firma en línea.
   Solo aparece si el equipo habilitó tu cuenta como Embajador. Se carga solo desde ficha-plan.js. Solo usa textContent. */
(function () {
  'use strict';
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const token = () => { try { return sessionStorage.getItem('circula_access_token'); } catch (_) { return null; } };
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); Object.assign(e, props || {}); hijos.forEach(h => e.append(h)); return e; };

  document.head.append(el('style', { textContent: `
    #emb-card{margin:18px 0;text-align:left;background:#fff;border:1px solid #d8ebe4;border-radius:18px;padding:18px;box-shadow:0 10px 30px #17483b10}
    #emb-card h3{margin:0 0 6px} #emb-card label{display:block;margin:10px 0 0;font-weight:700} #emb-card input,#emb-card select{width:100%;padding:10px;border:1px solid #cfe3dc;border-radius:10px;margin-top:4px;font:inherit}
    #emb-card .emb-fila{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px} #emb-card .emb-ok{color:#067c70;font-weight:800}
    #emb-card .emb-err{color:#b3261e;font-weight:700;margin-top:8px} #emb-card .emb-paso{border-left:4px solid #12b493;padding-left:12px;margin:14px 0}
    #emb-card .emb-resumen{white-space:pre-wrap;background:#f3fbf8;border-radius:12px;padding:12px;font-size:.92em}` }));

  async function llamar(ruta, metodo, cuerpo) {
    const r = await fetch(base + '/app/embajador' + ruta, { method: metodo || 'GET', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'No pudimos completar la acción. Inténtalo de nuevo.');
    return j;
  }
  function descargar(archivo) {
    const bin = atob(archivo.base64); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: archivo.nombre.endsWith('.pdf') ? 'application/pdf' : 'text/plain' }));
    const a = el('a', { href: url, download: archivo.nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function leerBase64(archivo) {
    return new Promise((ok, mal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1] || ''); fr.onerror = mal; fr.readAsDataURL(archivo); });
  }
  const campo = (texto, nombre, valor, tipo) => { const l = el('label', { textContent: texto }); const i = el('input', { name: nombre, value: valor || '', type: tipo || 'text', autocomplete: 'off' }); l.append(i); return l; };

  function dibujar(caja, e) {
    caja.replaceChildren();
    caja.append(el('h3', { textContent: '🤝 Programa de Embajadores' }));
    const aviso = el('p', { className: 'emb-err', role: 'status' });
    const refrescar = async () => { try { dibujar(caja, await llamar('')); } catch (x) { aviso.textContent = x.message; } };
    const accion = (boton, fn) => boton.addEventListener('click', async () => { aviso.textContent = ''; boton.disabled = true; try { await fn(); } catch (x) { aviso.textContent = x.message; } finally { boton.disabled = false; } });

    if (e.estado === 'activo') { caja.append(el('p', { className: 'emb-ok', textContent: '✅ Ya eres Embajador activo.' }), el('p', { textContent: 'Tu código de invitación: ' + e.ref }));
      const b = el('button', { type: 'button', className: 'button subtle', textContent: 'Descargar mi contrato firmado' }); accion(b, async () => descargar(await llamar('/contrato'))); caja.append(b, aviso); return; }
    if (e.estado === 'suspendido') { caja.append(el('p', { textContent: 'Tu cuenta de Embajador está suspendida. Escribe al equipo de CIRCULA.' })); return; }
    if (e.estado === 'revision') {
      caja.append(el('p', { className: 'emb-ok', textContent: '⏳ Recibimos tus datos, tu RUT y tu contrato firmado. El equipo de CIRCULA los está revisando y te avisará por el chat.' }));
      const b = el('button', { type: 'button', className: 'button subtle', textContent: 'Descargar mi copia firmada' }); accion(b, async () => descargar(await llamar('/contrato'))); caja.append(b, aviso); return; }

    caja.append(el('p', { textContent: 'Para activarte como Embajador completa estos 3 pasos. Sin RUT y sin contrato firmado no hay ganancias.' }));
    if (e.motivo_rechazo) caja.append(el('p', { className: 'emb-err', textContent: 'Tu solicitud anterior no fue aprobada: ' + e.motivo_rechazo + '. Corrige y vuelve a enviarla.' }));
    // Paso 1
    const p1 = el('div', { className: 'emb-paso' }, el('strong', { textContent: '1. Tus datos y dónde recibirás los pagos' }));
    const f = e.perfil || {};
    const form = el('div');
    const medio = el('label', { textContent: 'Medio de pago' }); const sel = el('select', { name: 'medio_pago' });
    ['', 'Nequi', 'Daviplata', 'Cuenta bancaria'].forEach(m => sel.append(el('option', { value: m, textContent: m || 'Elige…', selected: m === f.medio_pago }))); medio.append(sel);
    form.append(campo('Nombre completo (como en tu cédula)', 'nombre_completo', f.nombre_completo), campo('Cédula (solo números)', 'cedula', f.cedula), campo('Ciudad', 'ciudad', f.ciudad), medio,
      campo('Número de celular (Nequi/Daviplata) o de cuenta', 'cuenta', f.cuenta));
    const g = el('button', { type: 'button', className: 'button primary', textContent: 'Guardar datos' });
    accion(g, async () => { const d = {}; form.querySelectorAll('input,select').forEach(i => { d[i.name] = i.value; }); dibujar(caja, await llamar('/datos', 'POST', d)); });
    p1.append(form, el('div', { className: 'emb-fila' }, g)); caja.append(p1);
    // Paso 2
    const p2 = el('div', { className: 'emb-paso' }, el('strong', { textContent: '2. Tu RUT (PDF o foto, máx. 5 MB)' }), el('p', { textContent: e.rut_cargado ? '✅ RUT recibido. Puedes enviar otro si quieres reemplazarlo.' : 'Aún no has enviado tu RUT.' }));
    const arch = el('input', { type: 'file', accept: '.pdf,.jpg,.jpeg,.png,application/pdf,image/*' });
    const sub = el('button', { type: 'button', className: 'button subtle', textContent: 'Enviar RUT' });
    accion(sub, async () => { const a = arch.files && arch.files[0]; if (!a) throw new Error('Elige primero el archivo de tu RUT.'); if (a.size > 5 * 1024 * 1024) throw new Error('El archivo pesa más de 5 MB.'); dibujar(caja, await llamar('/rut', 'POST', { nombre: a.name, base64: await leerBase64(a) })); });
    p2.append(arch, el('div', { className: 'emb-fila' }, sub)); caja.append(p2);
    // Paso 3
    const p3 = el('div', { className: 'emb-paso' }, el('strong', { textContent: '3. Lee y firma el contrato (corretaje comercial, sin relación laboral)' }), el('div', { className: 'emb-resumen', textContent: e.resumen_contrato }));
    const leer = el('button', { type: 'button', className: 'button subtle', textContent: '📄 Descargar contrato completo (PDF)' }); accion(leer, async () => descargar(await llamar('/borrador')));
    p3.append(el('div', { className: 'emb-fila' }, leer));
    if ((e.faltan || []).length) p3.append(el('p', { textContent: 'Para firmar te falta: ' + e.faltan.join(', ') + '.' }));
    else {
      const acepto = el('input', { type: 'checkbox' }); const lab = el('label'); lab.append(acepto, document.createTextNode(' Leí el contrato completo y lo acepto.'));
      const nombre = campo('Escribe tu nombre completo, igual que arriba', 'firma_nombre', ''); const conf = campo('Escribe la palabra FIRMO', 'firma_confirma', '');
      const firmar = el('button', { type: 'button', className: 'button primary', textContent: '✍️ Firmar y enviar a revisión' });
      accion(firmar, async () => { dibujar(caja, await llamar('/firmar', 'POST', { acepto: acepto.checked, nombre: nombre.querySelector('input').value, confirmacion: conf.querySelector('input').value, canal: 'web' })); });
      p3.append(lab, nombre, conf, el('div', { className: 'emb-fila' }, firmar));
    }
    caja.append(p3, aviso);
  }

  async function montar(vista) {
    if (!token() || vista.querySelector('#emb-card') || !vista.querySelector('#logout') || vista.dataset.embajador === '1') return;
    vista.dataset.embajador = '1';
    try {
      const e = await llamar('');
      if (!e.es_embajador || vista.querySelector('#emb-card')) return;
      const caja = el('section', { id: 'emb-card' }); dibujar(caja, e);
      const ficha = vista.querySelector('#ficha-plan'); const intro = vista.querySelector('.section-intro');
      if (ficha) ficha.after(caja); else if (intro) intro.after(caja); else vista.prepend(caja);
    } catch (_) { /* se reintenta en el próximo redibujado */ } finally { vista.dataset.embajador = ''; }
  }
  function iniciar() {
    const vista = document.getElementById('profile-view'); if (!vista) return;
    new MutationObserver(() => { if (vista.hidden) { vista.dataset.embajador = ''; return; } montar(vista); }).observe(vista, { childList: true });
    window.addEventListener('circula:logout', () => { vista.dataset.embajador = ''; });
    if (!vista.hidden) montar(vista);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
