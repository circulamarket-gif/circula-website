(() => {
  'use strict';
  // Campana de notificaciones de CIRCULA (web). Solo existe con la sesión iniciada. Al tocar un aviso lo marca como leído y te lleva
  // directo a donde se necesita tu participación: la sala o el negocio en el asistente, tu cuenta, tu plan o una ventana para responder.
  const cfg = window.CIRCULA_CONFIG || {};
  const base = String(cfg.apiBaseUrl || '').replace(/\/$/, '');
  const $ = (s, r = document) => r.querySelector(s);
  const token = () => sessionStorage.getItem('circula_access_token');
  const ICONO = { coincidencia: '🤝', sala: '💬', negocio: '🧾', motivo: '📝', plan: '📅', buzon: '📬', publicacion: '📄', cuenta: '🔔', asistente: '💬', caso: '💬' };
  const CAMPANA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>';
  let raiz = null, boton = null, insignia = null, panel = null, lista = null, dialogo = null, temporizador = null, ultimoConteo = 0, abierto = false;
  let conteoInicial = false, audio = null;
  // Sonido CIRCULA (teletransportación). Suena solo cuando llega un aviso NUEVO con la página abierta (no al entrar).
  // Para silenciarlo en este navegador: localStorage.setItem('circula_sonido', 'off').
  function sonar() {
    try {
      if (localStorage.getItem('circula_sonido') === 'off') return;
      if (!audio) { audio = new Audio(new URL('assets/sonido/circula_teletransporte.mp3', document.baseURI).href); audio.volume = 0.7; }
      audio.currentTime = 0;
      const p = audio.play(); if (p && p.catch) p.catch(() => {});      // si el navegador aún no permite sonido, no pasa nada
    } catch (_) {}
  }

  async function pedir(ruta, opciones = {}) {
    const t = token();
    if (!base || !t) throw Object.assign(new Error('Sin sesión.'), { status: 401 });
    let r;
    try { r = await fetch(base + ruta, { ...opciones, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t, ...(opciones.headers || {}) } }); }
    catch (_) { throw Object.assign(new Error('No pudimos conectarnos al servidor.'), { status: 0 }); }
    const cuerpo = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(cuerpo.error || cuerpo.message || 'No se pudo completar la acción.'), { status: r.status });
    return cuerpo;
  }

  function hace(creado) {
    const t = Date.parse(String(creado || '').replace(' ', 'T') + '-05:00');      // el servidor guarda la hora de Colombia
    if (!Number.isFinite(t)) return '';
    const m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return 'ahora'; if (m < 60) return 'hace ' + m + ' min';
    const h = Math.round(m / 60); if (h < 24) return 'hace ' + h + ' h';
    const d = Math.round(h / 24); return 'hace ' + d + (d === 1 ? ' día' : ' días');
  }
  function iconoDe(item) {
    const e = String(item.evento || '');
    if (e.includes('rechazada') || e.includes('no_aprobada')) return '❌';
    if (e.includes('aprobada') || e.includes('confirmado')) return '✅';
    return ICONO[(item.destino || {}).tipo] || '🔔';
  }

  // ------------------------------------------------------------ interfaz
  function montar() {
    if (raiz) return;
    raiz = document.createElement('div'); raiz.id = 'circula-campana';
    boton = document.createElement('button'); boton.type = 'button'; boton.className = 'cb-boton';
    boton.setAttribute('aria-label', 'Notificaciones'); boton.setAttribute('aria-haspopup', 'true'); boton.setAttribute('aria-expanded', 'false');
    boton.innerHTML = CAMPANA;
    insignia = document.createElement('span'); insignia.className = 'cb-insignia'; insignia.hidden = true; boton.append(insignia);
    panel = document.createElement('div'); panel.className = 'cb-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Notificaciones');
    const cabeza = document.createElement('div'); cabeza.className = 'cb-cabeza';
    const titulo = document.createElement('strong'); titulo.textContent = 'Notificaciones';
    const todas = document.createElement('button'); todas.type = 'button'; todas.textContent = 'Marcar todas como leídas';
    todas.addEventListener('click', async () => { try { await pedir('/notificaciones/leer-todas', { method: 'POST' }); } catch (_) {} await cargar(); await contador(); });
    cabeza.append(titulo, todas);
    lista = document.createElement('ul'); lista.className = 'cb-lista';
    panel.append(cabeza, lista); raiz.append(boton);
    const barra = $('.topbar'), nav = $('#main-nav');
    if (barra) barra.insertBefore(raiz, nav && nav.nextSibling); else { raiz.style.cssText = 'position:fixed;top:12px;right:12px;z-index:1200'; document.body.append(raiz); }
    document.body.append(panel);
    boton.addEventListener('click', (e) => { e.stopPropagation(); alternar(); });
    document.addEventListener('click', cerrarFuera);
    document.addEventListener('keydown', teclas);
  }
  function destruir() {
    clearInterval(temporizador); temporizador = null; ultimoConteo = 0; abierto = false; conteoInicial = false;
    document.removeEventListener('click', cerrarFuera); document.removeEventListener('keydown', teclas);
    if (raiz) raiz.remove(); if (panel) panel.remove(); if (dialogo) dialogo.remove();
    raiz = boton = insignia = panel = lista = dialogo = null;
  }
  function cerrarFuera(e) { if (abierto && panel && !panel.contains(e.target) && !raiz.contains(e.target)) cerrar(); }
  function teclas(e) { if (e.key === 'Escape' && abierto) { cerrar(); boton && boton.focus(); } }
  function cerrar() { abierto = false; if (panel) panel.hidden = true; if (boton) boton.setAttribute('aria-expanded', 'false'); }
  async function alternar() {
    if (abierto) { cerrar(); return; }
    abierto = true; panel.hidden = false; boton.setAttribute('aria-expanded', 'true');
    await cargar(); await contador();
  }
  function poner(n) {
    if (!insignia) return;
    insignia.hidden = n < 1; insignia.textContent = n > 9 ? '9+' : String(n);
    boton.setAttribute('aria-label', n ? 'Notificaciones: ' + n + ' sin leer' : 'Notificaciones');
    if (n > ultimoConteo && ultimoConteo !== null) { boton.classList.remove('cb-suena'); void boton.offsetWidth; boton.classList.add('cb-suena'); if (conteoInicial) sonar(); }
    conteoInicial = true;
    ultimoConteo = n;
  }

  async function contador() {
    try { poner((await pedir('/notificaciones/contador')).no_leidos || 0); }
    catch (e) { if (e.status === 401 || e.status === 404) destruir(); }
  }
  let verLeidas = false;
  async function cargar() {
    if (!lista) return;
    try {
      const d = await pedir('/notificaciones?limite=30');
      lista.replaceChildren();
      if (!d.items.length) { const v = document.createElement('li'); v.className = 'cb-vacio'; v.textContent = 'No tienes notificaciones por ahora.'; lista.append(v); return; }
      const leidas = d.items.filter(i => i.leido).length;
      lista.classList.toggle('cb-ocultar-leidas', !verLeidas);
      if (leidas) {
        const t = document.createElement('li'); t.className = 'cb-alterna';
        const tb = document.createElement('button'); tb.type = 'button';
        tb.textContent = verLeidas ? 'Ocultar las ya leídas' : 'Ver las ya leídas (' + leidas + ')';
        tb.addEventListener('click', () => { verLeidas = !verLeidas; cargar(); });
        t.append(tb); lista.append(t);
      }
      if (!verLeidas && leidas === d.items.length) { const v = document.createElement('li'); v.className = 'cb-vacio'; v.textContent = 'No tienes avisos nuevos. ✅'; lista.append(v); }
      for (const item of d.items) {
        const li = document.createElement('li'); li.className = item.leido ? 'cb-leida' : ''; const b = document.createElement('button'); b.type = 'button';
        b.className = 'cb-item' + (item.leido ? '' : ' cb-nuevo');
        const ic = document.createElement('span'); ic.className = 'cb-icono'; ic.textContent = iconoDe(item);
        const tx = document.createElement('span'); tx.className = 'cb-texto';
        const t1 = document.createElement('span'); t1.className = 'cb-titulo'; t1.textContent = item.titulo || '';
        const t2 = document.createElement('span'); t2.className = 'cb-cuerpo'; t2.textContent = item.cuerpo || '';
        const t3 = document.createElement('span'); t3.className = 'cb-hora'; t3.textContent = hace(item.creado);
        tx.append(t1, t2, t3); b.append(ic, tx);
        if (!item.leido) { const p = document.createElement('span'); p.className = 'cb-punto'; b.append(p); }
        b.addEventListener('click', () => abrir(item));
        li.append(b); lista.append(li);
      }
    } catch (e) {
      if (e.status === 401 || e.status === 404) { destruir(); return; }
      lista.replaceChildren(); const v = document.createElement('li'); v.className = 'cb-vacio'; v.textContent = e.message; lista.append(v);
    }
  }

  // ------------------------------------------------------------ a dónde lleva cada aviso
  const alChat = (texto, etiqueta) => window.dispatchEvent(new CustomEvent('circula:chat-send', { detail: { texto, etiqueta } }));
  const tocar = (selector) => { const el = $(selector); if (el) el.click(); };
  // Te lleva a «Mi sesión» y abre el editor de ESA publicación (aprobada: para revisarla; rechazada: para corregirla).
  function abrirPublicacion(id) {
    tocar('.nav-account');
    let intentos = 0;
    const t = setInterval(() => {
      const P = window.CirculaPanel; intentos++;
      if (P && typeof P.editarPublicacion === 'function') { clearInterval(t); P.editarPublicacion(id); }
      else if (intentos > 20) clearInterval(t);
    }, 250);
  }
  async function abrir(item) {
    cerrar();
    if (!item.leido) { try { await pedir('/notificaciones/' + encodeURIComponent(item.id) + '/leida', { method: 'POST' }); item.leido = true; } catch (_) {} contador(); }
    const d = item.destino || {};
    switch (d.tipo) {
      case 'coincidencia': dialogoCoincidencia(item, d.id); break;
      case 'sala': alChat('/sala ' + d.id, 'Sala #' + d.id); break;
      case 'negocio': alChat('/negocio ' + d.id, 'Negocio #' + d.id); break;
      case 'motivo': alChat('/motivo ' + d.id, 'Motivo #' + d.id); break;
      case 'publicacion': abrirPublicacion(d.id); break;
      case 'plan': tocar('#mi-suscripcion-nav') || tocar('.nav-account'); break;
      case 'asistente': case 'caso': tocar('button[data-view="asistente"]:not([data-auth-mode])'); break;
      default: tocar('.nav-account');                                  // cuenta, buzón y cualquier aviso nuevo: tu espacio en CIRCULA
    }
  }

  function dialogoCoincidencia(item, id) {
    if (dialogo) dialogo.remove();
    dialogo = document.createElement('dialog'); dialogo.className = 'cb-dialogo';
    const f = document.createElement('form'); f.method = 'dialog';
    const h = document.createElement('h3'); h.textContent = item.titulo || 'Coincidencia';
    const p = document.createElement('p'); p.textContent = item.cuerpo || '';
    const area = document.createElement('textarea'); area.placeholder = 'Cuéntanos por qué (opcional)'; area.maxLength = 300; area.hidden = true;
    const est = document.createElement('div'); est.className = 'cb-estado'; est.setAttribute('role', 'status');
    const fila = document.createElement('div'); fila.className = 'cb-botones';
    const cerrarB = document.createElement('button'); cerrarB.type = 'button'; cerrarB.textContent = 'Ahora no';
    const no = document.createElement('button'); no.type = 'button'; no.textContent = 'No me interesa';
    const si = document.createElement('button'); si.type = 'button'; si.className = 'cb-si'; si.textContent = 'Me interesa';
    fila.append(cerrarB, no, si); f.append(h, p, area, est, fila); dialogo.append(f); document.body.append(dialogo);
    let confirmando = false;
    async function responder(acepta) {
      si.disabled = no.disabled = true; est.textContent = 'Enviando…';
      try {
        const r = await pedir('/coincidencias/' + encodeURIComponent(id) + '/responder', { method: 'POST', body: JSON.stringify({ acepta, motivo: area.value.trim() }) });
        est.textContent = r.mensaje || (acepta ? '¡Listo! Te avisaremos cuando haya novedades.' : 'Gracias, tomamos nota.');
        setTimeout(() => { if (dialogo && dialogo.open) dialogo.close(); }, 1600);
      } catch (e) { est.textContent = e.message; si.disabled = no.disabled = false; }
    }
    si.addEventListener('click', () => responder(true));
    no.addEventListener('click', () => { if (!confirmando) { confirmando = true; area.hidden = false; no.textContent = 'Confirmar'; area.focus(); } else responder(false); });
    cerrarB.addEventListener('click', () => dialogo.close());
    if (typeof dialogo.showModal === 'function') dialogo.showModal(); else dialogo.setAttribute('open', '');
  }

  // ------------------------------------------------------------ ciclo de vida
  function iniciar() {
    if (!token() || !base) return;
    montar(); contador();
    if (!temporizador) temporizador = setInterval(() => { if (!document.hidden) contador(); }, 30000);
  }
  window.addEventListener('circula:profile-ready', iniciar);
  window.addEventListener('circula:logout', destruir);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && raiz) contador(); });
  window.CIRCULA_CAMPANA = { iniciar, contador, cargar, abrir, destruir, sonar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
