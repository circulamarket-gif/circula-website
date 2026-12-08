/* CIRCULA CRM · Resumen con tarjetas que llevan a cada lista de pendientes. Solo muestra lo que el rol puede ver
   (el servidor únicamente envía los conteos permitidos). Se carga DESPUÉS de crm.js. */
(function () {
  'use strict';
  const C = window.__crm;
  if (!C) return;
  const { api, node, has } = C;
  const estilo = node('style');
  estilo.textContent = '#pendientes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:14px 0}' +
    '#pendientes button{all:unset;box-sizing:border-box;cursor:pointer;background:#fff;border:1px solid #d8ebe4;border-radius:16px;padding:14px;display:grid;gap:4px;box-shadow:0 8px 24px #17483b10}' +
    '#pendientes button:hover,#pendientes button:focus-visible{border-color:#12b493;transform:translateY(-1px)}' +
    '#pendientes small{color:#657c77}#pendientes strong{font-size:1.8rem;line-height:1}#pendientes em{font-style:normal;font-size:.8rem;color:#067c70;font-weight:700}' +
    '#pendientes .alerta strong{color:#b4501a}';
  document.head.append(estilo);

  // [clave del servidor, título, pestaña, filtro de casos, nota, ¿alerta si > 0?]
  const TARJETAS = [
    ['casos_activos', 'Casos activos', 'casos', 'activos', 'Ver conversaciones →', false],
    ['casos_sin_asignar', 'Casos sin asignar', 'casos', 'Abierto', 'Atender ahora →', true],
    ['buzon_abiertos', 'Mensajes del buzón', 'buzon', null, 'Abrir buzón →', true],
    ['publicaciones_pendientes', 'Publicaciones por aprobar', 'moderacion', null, 'Revisar →', true],
    ['pagos_pendientes', 'Comprobantes por revisar', 'contabilidad', null, 'Ir a contabilidad →', true],
    ['embajadores_por_revisar', 'Embajadores por aprobar', 'embajadores', null, 'Revisar documentos →', true],
    ['embajadores_pendientes', 'Embajadores en proceso', 'embajadores', null, 'Ver embajadores →', false],
    ['alertas', 'Alertas de clientes', 'clientes', null, 'Ver alertas →', true],
    ['brokers', 'Personas del equipo', 'equipo', null, 'Ver equipo →', false],
  ];

  function conteo(d, clave) {
    const v = d[clave];
    if (v === undefined || v === null) return null;
    return Array.isArray(v) ? v.length : Number(v);
  }

  function ir(pestana, filtro) {
    const boton = document.querySelector(`#tabs [data-tab="${pestana}"]`);
    if (!boton || boton.hidden) return;                       // el rol no tiene esa pestaña
    if (filtro) {
      const sel = document.getElementById('case-filter');
      if (sel) { sel.value = filtro; sel.dispatchEvent(new Event('change')); }
    }
    C.tab(pestana);
    if (pestana === 'casos' && C.refreshCases) C.refreshCases();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  let caja = null;
  async function pintar() {
    const inicio = document.getElementById('tab-inicio');
    const app = document.getElementById('crm-app');
    if (!inicio || inicio.hidden || !app || app.hidden || !has('ver_dashboard')) return;
    let d;
    try { d = await api('/crm/dashboard'); } catch (_) { return; }
    if (!caja) {
      caja = node('div'); caja.id = 'pendientes';
      const viejo = inicio.querySelector('.stats');
      if (viejo) { viejo.hidden = true; viejo.after(caja); } else inicio.prepend(caja);
    }
    const hijos = [];
    TARJETAS.forEach(([clave, titulo, pestana, filtro, nota, alerta]) => {
      const n = conteo(d, clave);
      const destino = document.querySelector(`#tabs [data-tab="${pestana}"]`);
      if (n === null || !destino || destino.hidden) return;   // sin permiso: la tarjeta no aparece
      const b = node('button'); b.type = 'button';
      if (alerta && n > 0) b.className = 'alerta';
      b.append(node('small', titulo), node('strong', String(n)), node('em', nota));
      b.addEventListener('click', () => ir(pestana, filtro));
      hijos.push(b);
    });
    caja.replaceChildren(...hijos);
  }

  setInterval(pintar, 8000);
  document.addEventListener('click', e => { if (e.target.closest('#tabs [data-tab="inicio"]')) setTimeout(pintar, 50); });
  const espera = setInterval(() => { if (!document.getElementById('crm-app')?.hidden) { clearInterval(espera); pintar(); } }, 600);
})();
