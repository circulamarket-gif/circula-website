/* CIRCULA · «Mi sesión» (web): título con logo, «Mis servicios» debajo de «Mis solicitudes», Enter para enviar en el chat
   y la pregunta de trueque con el texto «Hola, quiero cambiar un/a:». Se carga solo desde ficha-plan.js. Solo usa textContent. */
(function () {
  'use strict';
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const token = () => { try { return sessionStorage.getItem('circula_access_token'); } catch (_) { return null; } };
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); Object.assign(e, props || {}); hijos.forEach(h => e.append(h)); return e; };

  document.head.append(el('style', { textContent: `
    #ms-titulo{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 0 14px}
    #ms-titulo strong{font-size:1.5rem;letter-spacing:.08em;font-weight:900;color:#173e3d}
    #ms-titulo img{width:46px;height:46px;border-radius:12px;object-fit:cover}
    #ms-servicios{margin:18px 0;text-align:left}
    #ms-servicios .ms-item{background:#fff;border:1px solid #d8ebe4;border-radius:16px;padding:14px;margin-top:10px;box-shadow:0 8px 24px #17483b10}
    #ms-servicios .ms-item.pendiente{background:#fff8e6;border-color:#f0dca4}
    #ms-servicios h4{margin:0 0 4px} #ms-servicios .ms-falta{margin:8px 0 0;font-weight:700}
    #ms-estado,#ms-pedidos{margin:18px 0;text-align:left}
    .ms-barra{display:grid;grid-template-columns:150px 1fr 36px;gap:8px;align-items:center;margin:6px 0;font-size:.92em}
    .ms-barra i{display:block;height:14px;border-radius:8px;background:#2fbf8f;min-width:3px}
    .ms-barra i.amarillo{background:#f2b705}.ms-barra i.rojo{background:#e5484d}.ms-barra i.azul{background:#3b82f6}
    .ms-alerta{background:#eef9f4;border:1px solid #bfe5d6;border-radius:14px;padding:12px;margin-top:10px}
    .ms-fase{display:flex;align-items:center;gap:8px;margin:6px 0}
    .ms-punto{width:14px;height:14px;border-radius:50%;background:#c9d3d0;flex:none}
    .ms-punto.verde{background:#2fbf8f}.ms-punto.amarillo{background:#f2b705}.ms-punto.rojo{background:#e5484d}
    .ms-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.ms-cab h4{margin:0 0 4px}
    .ms-fila{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #e3efe9;padding:6px 0;margin-top:6px}
    .ms-3p{position:relative;flex:none}.ms-3p>button{border:1px solid #cfe3db;background:#fff;border-radius:10px;width:36px;height:36px;font-size:20px;line-height:1;cursor:pointer;color:#173e3d}
    .ms-menu{position:absolute;right:0;top:40px;z-index:30;background:#fff;border:1px solid #cfe3db;border-radius:12px;box-shadow:0 10px 28px #0003;min-width:200px;padding:4px;display:grid}
    .ms-menu[hidden]{display:none}.ms-menu button{border:0;background:none;text-align:left;padding:10px 12px;border-radius:8px;cursor:pointer;font:inherit;color:#173e3d}
    .ms-menu button:hover{background:#eef9f4}.ms-menu .ms-del{color:#b3261e}
    .ms-pago{background:#f4f9ff;border:1px solid #bcd7f5;border-radius:16px;padding:14px;margin-top:10px}.ms-pago .ms-met{display:flex;gap:12px;align-items:center;margin:8px 0;flex-wrap:wrap}.ms-pago img.ms-qr{width:150px;height:150px;object-fit:contain;background:#fff;border:1px solid #cfe3db;border-radius:10px}
    .ms-logi{margin-top:10px;border-top:1px solid #e3efe9;padding-top:8px}.ms-logi img{width:100%;max-width:640px;border-radius:12px;border:1px solid #cfe3db;margin-top:6px;display:block}
    .ms-estrellas{display:flex;gap:4px;margin:6px 0}.ms-estrellas button{border:0;background:none;font-size:26px;cursor:pointer;color:#c9d3d0;padding:0}.ms-estrellas button.on{color:#f2b705}
    #ms-servicios ul{margin:4px 0 0 18px;padding:0} #ms-servicios .ms-ben{font-size:.9em;color:#33524c}` }));

  async function pedir() {
    const r = await fetch(base + '/app/servicios', { headers: { Authorization: 'Bearer ' + token() } });
    if (!r.ok) throw new Error('no');
    return r.json();
  }
  function irAlAsistente(mensaje) { window.dispatchEvent(new CustomEvent('circula:chat-prompt', { detail: { prompt: mensaje } })); }

  /* Salta directo a un espacio del asistente (envía el botón exacto del flujo, p. ej. el panel de ese restaurante). */
  function irAccion(accion, etiqueta) { window.dispatchEvent(new CustomEvent('circula:chat-action', { detail: { action: accion, label: etiqueta } })); }

  document.addEventListener('click', () => document.querySelectorAll('.ms-menu').forEach(m => { m.hidden = true; }));

  async function eliminarServicio(it) {
    const r = await fetch(base + '/app/servicios/eliminar', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify({ tipo: it.tipo, id: it.id, confirmo: true }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'No se pudo eliminar.');
    return j;
  }

  /* Botón de 3 puntos de una publicación/servicio: revisar, modificar, pedir ayuda y eliminar. `alEliminar` quita lo eliminado de la pantalla. */
  function menu3(it, alEliminar) {
    const caja = el('div', { className: 'ms-3p' });
    const abre = el('button', { type: 'button', textContent: '⋮', title: 'Opciones' });
    abre.setAttribute('aria-label', 'Opciones de ' + (it.titulo || 'esta publicación'));
    const m = el('div', { className: 'ms-menu' }); m.hidden = true;
    const op = (texto, fn, clase) => { const b = el('button', { type: 'button', textContent: texto, className: clase || '' }); b.addEventListener('click', e => { e.stopPropagation(); m.hidden = true; fn(); }); m.append(b); };
    const msg = it.mensajes || {};
    const ac = it.acciones || {};
    const ir = (clave, texto) => (ac[clave] ? irAccion(ac[clave], texto) : irAlAsistente(msg[clave] || texto));
    /* Restaurantes y tiendas abren su panel visual (tarjetas + borrador); ventas, compras, trueques, servicios e inmuebles abren el editor de publicaciones. */
    /* Se consulta window.CirculaPanel al TOCAR (no al dibujar): si panel-negocio.js cargó después, igual funciona. */
    const abrirPanel = () => {
      const P = window.CirculaPanel;
      if (!P) return false;
      if (it.tipo === 'restaurante' || it.tipo === 'tienda') { P.abrir(it.tipo, it.id); return true; }
      if (it.tipo === 'solicitud') { P.editarPublicacion(it.id); return true; }
      if (it.tipo === 'alquiler') { P.editarAlquiler(it.id); return true; }
      return false;
    };
    op('👁 Revisar', () => { const P = window.CirculaPanel; if (P && (it.tipo === 'restaurante' || it.tipo === 'tienda')) P.abrir(it.tipo, it.id); else ir('revisar', 'Quiero revisar mi publicación'); });
    op('✏️ Modificar', () => { if (!abrirPanel()) ir('modificar', 'Quiero modificar mi publicación'); });
    op('💬 Pedir ayuda', () => irAlAsistente(msg.ayuda || 'Necesito ayuda con mi publicación'));
    if (it.eliminable) op('🗑 Eliminar', async () => {
      if (!window.confirm('¿Eliminar «' + (it.titulo || 'esta publicación') + '»?\nDejará de aparecer en CIRCULA y no podrás recuperarla desde aquí.')) return;
      try { const j = await eliminarServicio(it); alEliminar(); window.alert(j.mensaje || 'Listo, la eliminamos.'); }
      catch (e) { window.alert(e.message); }
    }, 'ms-del');
    abre.addEventListener('click', e => { e.stopPropagation(); const ya = !m.hidden; document.querySelectorAll('.ms-menu').forEach(x => { x.hidden = true; }); m.hidden = ya; });
    caja.append(abre, m);
    return caja;
  }

  function tarjeta(s) {
    const caja = el('div', { className: 'ms-item ' + (s.estado === 'pendiente' ? 'pendiente' : 'ok') });
    const titulo = el('h4', { textContent: (s.icono || '') + ' ' + (s.titulo || '') });
    const items = s.items || [];
    if (s.menu_en_tarjeta && items.length === 1) caja.append(el('div', { className: 'ms-cab' }, titulo, menu3(items[0], () => caja.remove())));
    else caja.append(titulo);
    caja.append(el('div', { textContent: s.resumen || '' }));
    if (!s.menu_en_tarjeta && items.length) {
      const lista = el('div', { className: 'ms-filas' });
      items.forEach(it => {
        const fila = el('div', { className: 'ms-fila' }, el('span', { textContent: ((it.tipo === 'solicitud' || it.tipo === 'alquiler') ? 'N.º ' + it.id + ' · ' : '') + (it.titulo || ('#' + it.id)) }), menu3(it, () => { fila.remove(); if (!lista.children.length) caja.remove(); }));
        lista.append(fila);
      });
      caja.append(lista);
    }
    if ((s.pasos_pendientes || []).length) {
      caja.append(el('div', { className: 'ms-falta', textContent: 'Te hace falta:' }));
      const ul = el('ul'); s.pasos_pendientes.forEach(p => ul.append(el('li', { textContent: p }))); caja.append(ul);
    }
    if ((s.beneficios || []).length) {
      caja.append(el('div', { className: 'ms-falta', textContent: 'Beneficios de tu plan:' }));
      const ul = el('ul', { className: 'ms-ben' }); s.beneficios.forEach(b => ul.append(el('li', { textContent: b }))); caja.append(ul);
    }
    const a = s.accion || {};
    const b = el('button', { type: 'button', className: 'button soft', textContent: a.texto || 'Gestionar con el asistente' });
    b.style.marginTop = '10px';
    b.addEventListener('click', () => irAlAsistente(a.mensaje || 'Quiero gestionar mis servicios'));
    caja.append(b);
    return caja;
  }

  async function pedirJson(ruta) {
    const r = await fetch(base + ruta, { headers: { Authorization: 'Bearer ' + token() } });
    if (!r.ok) throw new Error('no');
    return r.json();
  }

  function dibujarEstado(e) {
    const sec = el('section', { id: 'ms-estado' }, el('h3', { textContent: 'Estado de tus publicaciones' }));
    const maximo = Math.max(1, ...e.barras.map(b => b.valor));
    e.barras.forEach(b => {
      const barra = el('i', { className: b.color }); barra.style.width = Math.max(3, Math.round(b.valor / maximo * 100)) + '%';
      sec.append(el('div', { className: 'ms-barra' }, el('span', { textContent: b.etiqueta }), el('div', {}, barra), el('strong', { textContent: String(b.valor) })));
    });
    (e.alertas || []).forEach(a => {
      const caja = el('div', { className: 'ms-alerta' }, el('strong', { textContent: '🔔 ' + a.titulo }), el('p', { textContent: a.texto }));
      const b = el('button', { type: 'button', className: 'button soft', textContent: a.accion.texto }); b.addEventListener('click', () => { const ed = a.accion.editar, P = window.CirculaPanel; if (ed && P && typeof P.editarPublicacion === 'function') P.editarPublicacion(ed.id); else irAlAsistente(a.accion.mensaje); });
      caja.append(b); sec.append(caja);
    });
    return sec;
  }

  const cop = v => '$' + Number(v || 0).toLocaleString('es-CO');
  function leerArchivo(f) { return new Promise((ok, mal) => { const l = new FileReader(); l.onload = () => ok(String(l.result)); l.onerror = () => mal(new Error('No pude leer el archivo.')); l.readAsDataURL(f); }); }
  async function qrBlob(clave) {
    const r = await fetch(base + '/app/pagos/qr/' + encodeURIComponent(clave), { headers: { Authorization: 'Bearer ' + token() } });
    if (!r.ok) throw new Error('sin qr');
    return URL.createObjectURL(await r.blob());
  }

  /* «Paga tu pedido»: aparece cuando el cliente ya aceptó valor y envío. Datos de Nequi / Daviplata, QR y subida del comprobante. */
  function dibujarPagos(items, recargar) {
    const sec = el('section', { id: 'ms-pagos' }, el('h3', { textContent: 'Paga tu pedido' }),
      el('p', { className: 'section-intro', textContent: 'Paga por Nequi o Daviplata y sube tu comprobante. Si no pagas dentro del plazo, el negocio se cancela y tu calificación baja.' }));
    items.forEach(n => {
      const caja = el('div', { className: 'ms-pago' }, el('h4', { textContent: `🧾 #${n.negocio_id} · ${n.titulo || 'Negocio'}` }),
        el('div', { textContent: `Producto ${cop(n.valor)}` + (n.envio ? ` + envío ${cop(n.envio)}` : '') }),
        el('strong', { textContent: `TOTAL A PAGAR: ${cop(n.total)}` }),
        el('div', { textContent: `Paga antes de: ${(n.limite_pago || '').slice(0, 16)} (hora Colombia) · Referencia: ${n.referencia || '—'}` }));
      (n.metodos || []).forEach(m => {
        const fila = el('div', { className: 'ms-met' }, el('div', {}, el('strong', { textContent: m.nombre }), el('div', { textContent: `${m.numero} · ${m.titular}` })));
        if (m.qr) { const b = el('button', { type: 'button', className: 'button soft', textContent: 'Ver QR' }); b.addEventListener('click', async () => { try { const i = el('img', { className: 'ms-qr', alt: 'QR de ' + m.nombre }); i.src = await qrBlob(m.clave); b.replaceWith(i); } catch (_) { window.alert('No pude cargar el QR.'); } }); fila.append(b); }
        caja.append(fila);
      });
      if (!(n.metodos || []).length) caja.append(el('p', { textContent: 'El asesor te enviará los datos de pago por el chat.' }));
      const c = n.comprobante;
      if (c) caja.append(el('p', { textContent: { enviado: '🟡 Comprobante recibido: lo estamos revisando.', aprobado: '🟠 Comprobante aprobado: falta confirmar el ingreso del dinero.', verificado: '🔵 Dinero verificado: ya casi confirmamos tu pago.', rechazado: '🔴 No pudimos validar tu comprobante: ' + (c.motivo || 'súbelo de nuevo.') }[c.estado] || '' }));
      if (n.puede_enviar) {
        const archivo = el('input', { type: 'file', accept: 'image/*,application/pdf' });
        const monto = el('input', { type: 'number', placeholder: 'Monto pagado (opcional)', min: '0' });
        const b = el('button', { type: 'button', className: 'button primary', textContent: 'Enviar comprobante' });
        b.addEventListener('click', async () => {
          if (!archivo.files[0]) { window.alert('Elige la foto o el PDF del comprobante.'); return; }
          b.disabled = true;
          try { await llamar('/app/pagos/comprobante', { negocio_id: n.negocio_id, archivo_b64: await leerArchivo(archivo.files[0]), monto: monto.value || null }); window.alert('Comprobante enviado. Te avisamos cuando se confirme tu pago.'); recargar(); }
          catch (e) { window.alert(e.message); b.disabled = false; }
        });
        caja.append(el('div', { className: 'ms-met' }, archivo, monto, b));
      }
      sec.append(caja);
    });
    return sec;
  }

  /* «Información logística»: de dónde a dónde va el pedido y el mapa del punto del propio cliente. */
  function bloqueLogistica(l) {
    if (!l || !l.punto_propio) return null;
    const caja = el('div', { className: 'ms-logi' }, el('strong', { textContent: '📍 Información logística' }));
    const pp = l.punto_propio, oe = l.otro_extremo || {};
    caja.append(el('div', { textContent: `${pp.titulo}: ${[pp.direccion, pp.ciudad].filter(Boolean).join(', ') || 'dirección pendiente'}` }));
    if (oe.ciudad) caja.append(el('div', { textContent: `${oe.titulo}: ${oe.ciudad}` }));
    if (l.envio) caja.append(el('div', { textContent: `Envío ${l.envio.modalidad === 'full' ? 'full' : 'económico'}${l.envio.dias ? ' · ' + l.envio.dias : ''}` }));
    if (l.vehiculo) caja.append(el('div', { textContent: `Vehículo solicitado: ${l.vehiculo}` }));
    if (l.guia) caja.append(el('div', { textContent: `Guía: ${l.guia}` }));
    if (l.mapa_url) { const i = el('img', { alt: 'Mapa del punto', loading: 'lazy' }); i.referrerPolicy = 'no-referrer'; i.addEventListener('error', () => i.remove()); i.src = l.mapa_url; caja.append(i); }
    if (l.mapa_enlace) { const a = el('a', { textContent: 'Ver en el mapa', href: l.mapa_enlace, target: '_blank', rel: 'noopener noreferrer' }); a.style.display = 'inline-block'; a.style.marginTop = '6px'; caja.append(a); }
    return caja;
  }

  function dibujarPedidos(items) {
    const sec = el('section', { id: 'ms-pedidos' }, el('h3', { textContent: 'Estado de tu pedido' }));
    items.forEach(p => {
      const caja = el('div', { className: 'ms-item ok' }, el('h4', { textContent: `📦 ${p.codigo} · ${p.descripcion || 'Pedido'} (${p.rol === 'vendedor' ? 'vendes' : 'compras'})` }));
      if (p.aviso) caja.append(el('p', { textContent: '🟡 ' + p.aviso }));
      p.fases.forEach(f => caja.append(el('div', { className: 'ms-fase' }, el('span', { className: 'ms-punto ' + f.color }),
        el('span', { textContent: `${f.nombre}: ${f.texto}${f.motivo ? ' — ' + f.motivo : ''}` }))));
      const logi = bloqueLogistica(p.logistica); if (logi) caja.append(logi);
      sec.append(caja);
    });
    return sec;
  }

  function dibujarCalificaciones(items) {
    const sec = el('section', { id: 'ms-calificaciones' }, el('h3', { textContent: 'Califica tu negocio' }),
      el('p', { className: 'section-intro', textContent: 'Puedes calificar a la otra parte en cualquier momento y cambiar tu calificación hasta 24 horas después de recibido el objeto. Si no calificas, se aplican 4 estrellas.' }));
    items.forEach(n => {
      const caja = el('div', { className: 'ms-item ' + (n.falta_calificar ? 'pendiente' : 'ok') }, el('h4', { textContent: `🧾 #${n.negocio_id} · ${n.titulo || 'Negocio'}` }));
      const estado = el('p', { className: 'ms-ben' });
      const barra = el('div', { className: 'ms-estrellas' });
      const pintar = v => { [...barra.children].forEach((b, i) => b.classList.toggle('on', i < v)); };
      const texto = x => { estado.textContent = x.estrellas ? `Tu calificación a ${x.calificas_a}: ${x.estrellas}★${x.automatica ? ' (automática)' : ''}` + (x.editable ? (x.editable_hasta ? ` · puedes cambiarla hasta ${x.editable_hasta.slice(0, 16)}` : ' · puedes cambiarla hasta 24 h después de recibir el objeto') : ' · ya no se puede cambiar') : (x.editable ? `Califica al ${x.calificas_a}.` : 'El plazo terminó.'); };
      for (let i = 1; i <= 5; i++) {
        const b = el('button', { type: 'button', textContent: '★', title: i + ' estrella' + (i > 1 ? 's' : '') });
        b.disabled = !n.editable;
        b.addEventListener('click', async () => {
          try { const r = await llamar('/app/calificaciones/calificar', { negocio_id: n.negocio_id, estrellas: i }); n.estrellas = r.estrellas; n.automatica = false; n.editable_hasta = r.editable_hasta && r.editable_hasta.startsWith('hasta') ? '' : r.editable_hasta; caja.className = 'ms-item ok'; pintar(i); texto(n); }
          catch (e) { window.alert(e.message); }
        });
        barra.append(b);
      }
      pintar(n.estrellas || 0); texto(n); caja.append(barra, estado); sec.append(caja);
    });
    return sec;
  }

  function asegurarTitulo(vista) {
    if (vista.querySelector('#ms-titulo')) return;
    vista.prepend(el('div', { id: 'ms-titulo' }, el('strong', { textContent: 'MI SESIÓN CIRCULA' }), el('img', { src: 'assets/circula_logo.jpg', alt: 'Logo de CIRCULA' })));
  }

  // La marca «ya monté» se guarda solo mientras se piden los datos. Cada vez que la pantalla se vuelve a dibujar
  // (al cambiar de pestaña y volver) se comprueba si ya están el título y «Mis servicios» y, si no, se ponen de nuevo.
  async function montar(vista) {
    if (!token() || !vista.querySelector('#logout') || vista.dataset.misesion === '1') return;
    if (vista.querySelector('#ms-titulo') && vista.querySelector('#ms-servicios')) return;
    vista.dataset.misesion = '1';
    try {
      asegurarTitulo(vista);
      const r = await pedir();
      asegurarTitulo(vista);              // por si la pantalla se redibujó mientras llegaban los datos
      if (vista.querySelector('#ms-servicios')) return;
      const sec = el('section', { id: 'ms-servicios' }, el('h3', { textContent: 'Mis servicios' }),
        el('p', { className: 'section-intro', textContent: 'Lo que usas con CIRCULA y lo que te falta para que funcione al 100%. Usa los 3 puntos ⋮ de cada publicación para revisarla, modificarla, pedir ayuda o eliminarla.' }));
      (r.items || []).forEach(s => sec.append(tarjeta(s)));
      const solicitudes = vista.querySelector('.account-requests');
      if (solicitudes) solicitudes.after(sec); else vista.append(sec);
      let ultimo = sec;
      const pintarPagos = async () => { try { const q = await pedirJson('/app/pagos'); const viejo = vista.querySelector('#ms-pagos'); if (viejo) viejo.remove(); if ((q.items || []).length) { const n = dibujarPagos(q.items, pintarPagos); sec.after(n); if (ultimo === sec) ultimo = n; } } catch (_) { /* sin pagos pendientes */ } };
      await pintarPagos();
      try { const e = await pedirJson('/app/publicaciones/estado'); if (e.hay_publicaciones && !vista.querySelector('#ms-estado')) { const n = dibujarEstado(e); ultimo.after(n); ultimo = n; } } catch (_) { /* sin gráfica */ }
      try { const q = await pedirJson('/app/pedidos'); if ((q.items || []).length && !vista.querySelector('#ms-pedidos')) { const n = dibujarPedidos(q.items); ultimo.after(n); ultimo = n; } } catch (_) { /* sin pedidos */ }
      try { const q = await pedirJson('/app/calificaciones'); const l = (q.items || []).filter(x => x.estrellas || x.editable); if (l.length && !vista.querySelector('#ms-calificaciones')) ultimo.after(dibujarCalificaciones(l)); } catch (_) { /* sin calificaciones */ }
    } catch (_) { /* se reintenta en el próximo redibujado */ }
    finally { vista.dataset.misesion = ''; }
  }

  // El botón de arriba dice «Entrar / Registrarme» solo si NO hay sesión; con sesión dice «Mi sesión».
  function botonCuenta() {
    const b = document.querySelector('.nav-account'); if (!b) return;
    b.textContent = token() ? '👤 Mi sesión' : 'Entrar / Registrarme';
  }
  window.addEventListener('circula:profile-ready', botonCuenta);
  window.addEventListener('circula:logout', () => setTimeout(botonCuenta, 0));
  window.addEventListener('storage', botonCuenta);

  // ---- chat: Enter envía (Shift+Enter hace salto de línea); el botón Enviar sigue funcionando
  function chat() {
    const texto = document.getElementById('chat-text'); const form = document.getElementById('chat-form');
    if (!texto || !form || texto.dataset.enterEnvia === '1') return;
    texto.dataset.enterEnvia = '1';
    texto.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      if (texto.value.trim()) { if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
    });
    // Trueque: cuando el asistente pregunta qué artículo se ofrece, la sugerencia queda «Hola, quiero cambiar un/a: »
    const caja = document.getElementById('chat-messages');
    if (caja) new MutationObserver(() => {
      const ultimo = caja.lastElementChild;
      if (!ultimo || !/qué artículo pones a disposición para cambio/i.test(ultimo.textContent || '')) return;
      const poner = () => { if (!texto.value || /^hola, quiero consultar por/i.test(texto.value)) { texto.value = 'Hola, quiero cambiar un/a: '; } texto.focus(); try { texto.setSelectionRange(texto.value.length, texto.value.length); } catch (_) { /* sin cursor */ } };
      [0, 250, 700].forEach(ms => setTimeout(poner, ms));
    }).observe(caja, { childList: true });
  }

  // Enlace «da click aquí» de una negociación sin éxito: ?reabrir=TOKEN. Solo funciona con la sesión del comprador.
  try { const t = new URLSearchParams(location.search).get('reabrir'); if (t && /^[\w-]{6,40}$/.test(t)) sessionStorage.setItem('circula_reabrir', t); } catch (_) { /* sin almacenamiento */ }
  async function llamar(ruta, cuerpo) {
    const r = await fetch(base + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify(cuerpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo completar.');
    return d;
  }
  async function procesarReabrir(vista) {
    let t = null; try { t = sessionStorage.getItem('circula_reabrir'); } catch (_) { return; }
    if (!t || !token() || document.getElementById('ms-reabrir')) return;
    const caja = el('section', { id: 'ms-reabrir', className: 'ms-alerta' }); vista.prepend(caja);
    const fin = () => { try { sessionStorage.removeItem('circula_reabrir'); } catch (_) { /* nada */ } };
    try {
      const r = await llamar('/app/reabrir', { token: t });
      caja.append(el('p', { textContent: r.mensaje }));
      if (r.estado === 'vendido') {
        const si = el('button', { type: 'button', className: 'button primary', textContent: 'Sí, muéstrame alternativas' });
        const no = el('button', { type: 'button', className: 'button subtle', textContent: 'No, gracias' });
        const responder = async quiere => { try { const x = await llamar('/app/reabrir/alternativas', { token: t, quiere }); caja.replaceChildren(el('p', { textContent: x.mensaje })); fin(); } catch (e) { caja.append(el('p', { textContent: e.message })); } };
        si.addEventListener('click', () => responder(true)); no.addEventListener('click', () => responder(false));
        caja.append(si, no);
      } else fin();
    } catch (e) { caja.append(el('p', { textContent: e.message })); fin(); }
  }

  function iniciar() {
    const vista = document.getElementById('profile-view');
    if (vista) {
      new MutationObserver(() => { if (vista.hidden) { vista.dataset.misesion = ''; return; } montar(vista); procesarReabrir(vista); }).observe(vista, { childList: true });
      window.addEventListener('circula:logout', () => { vista.dataset.misesion = ''; });
      if (!vista.hidden) { montar(vista); procesarReabrir(vista); }
    }
    botonCuenta();
    chat();
    new MutationObserver(chat).observe(document.body, { childList: true, subtree: true });   // por si el chat se crea después
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
