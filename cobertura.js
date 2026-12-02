/* Panel «Cobertura» del CRM web. Se carga DESPUÉS de crm.js y usa su ayudante window.__crm.
   Solo se muestra a superadministrador, manager general o quien tenga el permiso gestionar_cobertura. */
(() => {
  'use strict';
  let started = false;
  const R = () => window.__crm;

  function build() {
    const { api, node, button, message, $, $$ } = R();
    const tabs = $('#tabs');
    const lastPanel = $$('.tab-panel').pop();
    if (!tabs || !lastPanel || $('#tab-cobertura')) return;

    const first = $('#tabs [data-tab]');
    const tabBtn = node('button', 'Cobertura', first ? first.className : 'tab');
    tabBtn.type = 'button'; tabBtn.dataset.tab = 'cobertura';
    tabs.append(tabBtn);

    const panel = node('section', undefined, 'tab-panel');
    panel.id = 'tab-cobertura'; panel.hidden = true;
    lastPanel.after(panel);

    const st = { cat: null, busy: false };
    const msg = node('p', '', 'muted');

    tabBtn.addEventListener('click', () => {
      $$('.tab-panel').forEach(p => { p.hidden = p.id !== 'tab-cobertura'; });
      $$('#tabs [data-tab]').forEach(b => b.classList.toggle('selected', b === tabBtn));
      showSummary();
    });

    async function showSummary() {
      st.cat = null;
      try {
        const d = await api('/crm/cobertura');
        const head = node('div');
        head.append(node('h2', 'Cobertura por categoría'),
          node('p', 'Elige una categoría para encender o apagar ciudades, departamentos o regiones.', 'muted'), msg);
        const list = node('div', undefined, 'case-list');
        d.categorias.forEach(c => {
          const b = node('button', undefined, 'case-row'); b.type = 'button';
          b.append(node('strong', c.nombre),
            node('small', c.activos === c.total ? `Activa en todo el país (${c.total} municipios)` : `Activa en ${c.activos} de ${c.total} municipios`));
          b.addEventListener('click', () => showCategory(c.id));
          list.append(b);
        });
        panel.replaceChildren(head, list);
      } catch (e) { message(e.message); panel.replaceChildren(node('p', e.message, 'notice')); }
    }

    async function showCategory(id) {
      try { render(await api('/crm/cobertura/' + id)); st.cat = id; }
      catch (e) { message(e.message); }
    }

    async function apply(nivel, codigos, activo, solo = false) {
      if (st.busy) return;
      st.busy = true; panel.style.opacity = '.6';
      try {
        render(await api('/crm/cobertura/' + st.cat, { method: 'POST', body: { nivel, codigos, activo, solo } }));
        msg.textContent = 'Guardado.';
      } catch (e) { message(e.message); }
      finally { st.busy = false; panel.style.opacity = ''; }
    }

    function check(activos, total, onChange) {
      const c = node('input'); c.type = 'checkbox';
      c.checked = total > 0 && activos === total;
      c.indeterminate = activos > 0 && activos < total;
      c.addEventListener('change', () => onChange(c.checked));
      c.addEventListener('click', ev => ev.stopPropagation());
      return c;
    }

    function render(d) {
      const open = new Set($$('#tab-cobertura details[open]').map(x => x.dataset.k));
      const head = node('div', undefined, 'inline');
      head.append(button('← Volver', showSummary),
        button('Todo el país', () => { if (confirm('Esta categoría quedará activa en TODOS los municipios. ¿Continuar?')) apply('todo', [], true); }),
        button('Apagar todo', () => { if (confirm('Esta categoría quedará apagada en TODOS los municipios. ¿Continuar?')) apply('todo', [], false); }),
        button('Solo Bogotá y Cundinamarca', () => apply('departamento', ['11', '25'], true, true)));
      const box = node('div');
      d.regiones.forEach(r => {
        const rd = node('details'); rd.dataset.k = 'r' + r.id; rd.open = open.has(rd.dataset.k);
        const rs = node('summary'); rs.append(check(r.activos, r.total, v => apply('region', [r.id], v)), node('strong', ' ' + r.nombre), node('small', `  ${r.activos} de ${r.total}`));
        rd.append(rs);
        r.departamentos.forEach(dep => {
          const dd = node('details'); dd.dataset.k = 'd' + dep.codigo; dd.open = open.has(dd.dataset.k); dd.style.marginLeft = '18px';
          const ds = node('summary'); ds.append(check(dep.activos, dep.total, v => apply('departamento', [dep.codigo], v)), node('span', ' ' + dep.nombre), node('small', `  ${dep.activos} de ${dep.total}`));
          dd.append(ds);
          const grid = node('div'); grid.style.cssText = 'margin-left:18px;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:2px 12px';
          dep.municipios.forEach(m => {
            const l = node('label'); const c = node('input'); c.type = 'checkbox'; c.checked = !!m.activo;
            c.addEventListener('change', () => apply('municipio', [m.codigo], c.checked));
            l.append(c, document.createTextNode(' ' + m.nombre)); grid.append(l);
          });
          dd.append(grid); rd.append(dd);
        });
        box.append(rd);
      });
      panel.replaceChildren(node('h2', d.nombre), head, msg, box);
    }
  }

  async function start() {
    if (started || !R()) return;
    const { api, has, $ } = R();
    if (!$('#crm-app') || $('#crm-app').hidden) return;
    started = true;
    try {
      const me = await api('/crm/me');
      const rol = me.usuario && me.usuario.rol;
      if (has('gestionar_cobertura') || rol === 'manager_general' || rol === 'superadministrador') build();
    } catch (_) { started = false; }
  }
  setInterval(start, 1500);                       // se intenta mientras no haya sesión; se arma una sola vez al entrar
  document.addEventListener('click', e => { if (e.target && e.target.id === 'logout') { started = false; const p = document.getElementById('tab-cobertura'); if (p) p.remove(); const b = document.querySelector('#tabs [data-tab="cobertura"]'); if (b) b.remove(); } });
})();
