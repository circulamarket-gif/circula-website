/* CIRCULA · pestaña Contabilidad del CRM (usa las funciones de crm.js a través de window.__crm). */
(() => {
  const { api, node, button, message, $$, has } = window.__crm;
  const ct = { sub: 'resumen' };
  const cop = n => '$' + Math.round(Number(n || 0)).toLocaleString('es-CO');
  const mes = () => new Date().toISOString().slice(0, 7);
  const post = (ruta, body) => api(ruta, { method: 'POST', body: body || {} });
  const falla = e => message(e.message);
  function tabla(cols, filas) {
    const t = node('table'), th = node('thead'), tr = node('tr'); cols.forEach(c => tr.append(node('th', c))); th.append(tr); t.append(th);
    const tb = node('tbody');
    (filas.length ? filas : [['Sin datos']]).forEach(f => { const r = node('tr'); f.forEach(v => { const td = node('td'); if (v instanceof Node) td.append(v); else td.textContent = v == null || v === '' ? '—' : String(v); r.append(td); }); tb.append(r); });
    t.append(tb); const w = node('div', undefined, 'table-wrap'); w.append(t); return w;
  }
  const vacio = () => node('span');
  const boton = (txt, fn, cls) => button(txt, async () => { try { await fn(); } catch (e) { falla(e); } }, cls || 'button subtle');
  window.ctAbrir = () => {
    $$('#ct-subtabs [data-ct]').forEach(b => {
      if (b.dataset.permission && !has(b.dataset.permission)) b.hidden = true;
      if (!b.dataset.bound) { b.dataset.bound = 1; b.addEventListener('click', () => { ct.sub = b.dataset.ct; window.ctAbrir(); }); }
      b.classList.toggle('primary', b.dataset.ct === ct.sub);
    });
    pintar();
  };
  async function pintar() {
    const box = document.getElementById('ct-body'); box.replaceChildren(node('p', 'Cargando…', 'muted'));
    try {
      if (ct.sub === 'resumen') {
        const [r, rep] = await Promise.all([api(`/crm/contabilidad/resumen?desde=${mes()}-01`), api('/crm/contabilidad/reporte')]);
        const cards = node('div', undefined, 'stats');
        Object.entries(r.por_fase).forEach(([k, v]) => { const a = node('article'); a.append(node('small', k), node('strong', String(v.cantidad)), node('small', `${cop(v.valor)} · comisión ${cop(v.comision)}`)); cards.append(a); });
        const pre = node('pre', rep.texto); pre.style.whiteSpace = 'pre-wrap';
        box.replaceChildren(node('h2', `Este mes (${mes()})`), cards, node('p', `Comisión cobrada del mes: ${cop(r.comision_total)}`), node('h3', 'Reporte de hoy'), pre,
          has('finance.daily_report') ? boton('Enviar el reporte ahora a los responsables', async () => { const x = await post('/crm/contabilidad/reporte/enviar'); message(`Enviado a ${x.enviados} chat(s).`); }) : vacio());
      } else if (ct.sub === 'transacciones') {
        const d = await api(`/crm/contabilidad/transacciones?desde=${mes()}-01`);
        box.replaceChildren(node('h2', 'Transacciones del mes'), tabla(['#', 'Negocio', 'Valor', 'Comisión', 'Fase', 'Pagado', 'Liquidado'], d.items.map(i => [i.id, i.titulo, cop(i.valor), cop(i.comision), i.fase, i.pagado_en, i.liquidado_en])));
      } else if (ct.sub === 'devoluciones') {
        const d = await api('/crm/contabilidad/devoluciones');
        const f = node('form', undefined, 'form-grid');
        f.innerHTML = '<label>Negocio #<input name="negocio_id" type="number" min="1" required></label><label>Monto<input name="monto" type="number" min="1" required></label><label style="grid-column:1/-1">Motivo<input name="motivo" minlength="5" required></label><div class="form-actions"><button class="button primary">Registrar devolución</button></div>';
        f.addEventListener('submit', async e => { e.preventDefault(); try { await post('/crm/contabilidad/devoluciones', Object.fromEntries(new FormData(f))); message('Devolución registrada.'); pintar(); } catch (er) { falla(er); } });
        const acc = (a, base) => { const w = node('span', undefined, 'inline');
          if (a.estado === 'Solicitada') w.append(boton('Aprobar', async () => { await post(`${base}/${a.id}/aprobar`); pintar(); }), ...(base.endsWith('devoluciones') ? [boton('Rechazar', async () => { await post(`${base}/${a.id}/rechazar`); pintar(); })] : []));
          if (a.estado === 'Aprobada') w.append(boton('Marcar pagada', async () => { await post(`${base}/${a.id}/pagar`); pintar(); }));
          return w; };
        box.replaceChildren(node('h2', 'Devoluciones a compradores'), has('finance.manage_refunds') ? f : vacio(), tabla(['#', 'Negocio', 'Monto', 'Motivo', 'Estado', ''], d.items.map(a => [a.id, a.negocio_id, cop(a.monto), a.motivo, a.estado, acc(a, '/crm/contabilidad/devoluciones')])));
      } else if (ct.sub === 'brokers') {
        const [r, p, cfg] = await Promise.all([api(`/crm/contabilidad/resumen?desde=${mes()}-01`), api('/crm/contabilidad/pagos-broker'), api('/crm/contabilidad/config').catch(() => ({ broker_pct_comision: 0 }))]);
        const f = node('form', undefined, 'inline');
        f.innerHTML = `<label>% de la comisión de CIRCULA que recibe el broker <input name="pct" type="number" step="0.1" min="0" max="100" value="${Number(cfg.broker_pct_comision) || 0}"></label><button class="button primary">Guardar</button>`;
        f.addEventListener('submit', async e => { e.preventDefault(); try { await post('/crm/contabilidad/config', { broker_pct_comision: f.pct.value }); message('Guardado.'); pintar(); } catch (er) { falla(er); } });
        const acc = a => { const w = node('span', undefined, 'inline');
          if (a.estado === 'Solicitada') w.append(boton('Aprobar', async () => { await post(`/crm/contabilidad/pagos-broker/${a.id}/aprobar`); pintar(); }));
          if (a.estado === 'Aprobada') w.append(boton('Marcar pagado', async () => { await post(`/crm/contabilidad/pagos-broker/${a.id}/pagar`); pintar(); }));
          return w; };
        const gen = boton('Generar pagos del mes anterior', async () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); const x = await post('/crm/contabilidad/pagos-broker/generar', { periodo: d.toISOString().slice(0, 7) }); message(`Pagos creados: ${x.creados}`); pintar(); });
        const emb = r.embajadores && r.embajadores.periodo ? node('p', `Embajadores ${r.embajadores.periodo}: bruto ${cop(r.embajadores.bruto)} · neto ${cop(r.embajadores.neto)} (${r.embajadores.personas} personas). El cierre mensual se hace en la pestaña Embajadores.`) : vacio();
        box.replaceChildren(node('h2', 'Comisiones y brokers'), r.aviso_broker ? node('p', r.aviso_broker, 'notice') : vacio(), has('finance.approve_broker_payouts') ? f : vacio(), emb,
          node('h3', 'Brokers (negocios cerrados del mes)'), tabla(['Broker', 'Negocios', 'Valor', 'Comisión CIRCULA', 'Comisión broker'], r.brokers.map(b => [b.broker_id, b.negocios, cop(b.valor), cop(b.comision_circula), cop(b.comision_broker)])),
          node('h3', 'Pagos a brokers'), has('finance.approve_broker_payouts') ? gen : vacio(), tabla(['#', 'Broker', 'Periodo', 'Monto', 'Estado', ''], p.items.map(a => [a.id, a.beneficiario, a.periodo, cop(a.monto), a.estado, acc(a)])));
      } else if (ct.sub === 'nomina') {
        const [e, par] = await Promise.all([api('/crm/contabilidad/nomina/empleados'), api('/crm/contabilidad/nomina/parametros')]);
        const manage = has('finance.manage_payroll');
        const f = node('form', undefined, 'form-grid');
        f.innerHTML = '<label>Nombre completo<input name="nombre" required></label><label>Documento<input name="documento" required inputmode="numeric"></label><label>Cargo<input name="cargo"></label><label>Salario mensual<input name="salario" type="number" required></label><label>Contrato<select name="tipo_contrato"><option value="indefinido">Indefinido</option><option value="fijo">Fijo</option><option value="obra">Obra o labor</option></select></label><label>Fecha de ingreso<input name="fecha_ingreso" type="date" required></label><label>Fin de contrato (si es fijo)<input name="fecha_fin_contrato" type="date"></label><label>Riesgo ARL (1-5)<input name="riesgo" type="number" min="1" max="5" value="1"></label><label>EPS<input name="eps"></label><label>AFP<input name="afp"></label><label>Caja<input name="caja"></label><label><input name="integral" type="checkbox"> Salario integral</label><div class="form-actions"><button class="button primary">Crear empleado</button></div>';
        f.addEventListener('submit', async ev => { ev.preventDefault(); const d = Object.fromEntries(new FormData(f)); d.integral = !!d.integral; try { await post('/crm/contabilidad/nomina/empleados', d); message('Empleado creado.'); pintar(); } catch (er) { falla(er); } });
        const baja = x => boton('Dar de baja', async () => {
          const fecha = prompt('Fecha de retiro (AAAA-MM-DD):', new Date().toISOString().slice(0, 10)); if (!fecha) return;
          const causa = prompt('Causa: renuncia, justa_causa, sin_justa_causa, mutuo_acuerdo o fin_contrato', 'renuncia'); if (!causa) return;
          const v = await post(`/crm/contabilidad/nomina/empleados/${x.id}/baja`, { fecha_retiro: fecha, causa, confirmar: false });
          if (confirm(`Liquidación final de ${x.nombre}: ${cop(v.total)} (indemnización ${cop(v.indemnizacion)}).\n¿Confirmas la baja?`)) { await post(`/crm/contabilidad/nomina/empleados/${x.id}/baja`, { fecha_retiro: fecha, causa, confirmar: true }); message('Empleado dado de baja.'); pintar(); }
        });
        const liq = node('div'); const per = node('input'); per.type = 'month'; per.value = mes();
        const calcular = boton('Calcular', async () => { const r = await post('/crm/contabilidad/nomina/liquidar', { periodo: per.value, guardar: false });
          liq.replaceChildren(node('p', `Neto a pagar: ${cop(r.total_neto)} · Costo total para CIRCULA: ${cop(r.total_costo)}`), tabla(['Empleado', 'Devengado', 'Descuentos', 'Neto', 'Aportes empleador', 'Provisiones', 'Costo total'], r.filas.map(x => [x.empleado.nombre, cop(x.devengado.total), cop(x.descuentos.total), cop(x.neto_a_pagar), cop(x.aportes_empleador_total), cop(x.provisiones_total), cop(x.costo_total_empleador)])), node('small', r.aviso, 'muted')); }, 'button primary');
        const guardar = boton('Guardar como borrador', async () => { await post('/crm/contabilidad/nomina/liquidar', { periodo: per.value }); message('Borrador guardado.'); });
        const aprobar = boton('Aprobar nómina', async () => { await post('/crm/contabilidad/nomina/aprobar', { periodo: per.value, estado: 'Aprobada' }); message('Nómina aprobada.'); });
        const row = node('div', undefined, 'inline'); row.append(per, calcular, ...(manage ? [guardar, aprobar] : []));
        box.replaceChildren(node('h2', 'Nómina (empleados directos)'), node('p', `Parámetros ${par.anio}: salario mínimo ${cop(par.smmlv)} · auxilio de transporte ${cop(par.aux_transporte)} · UVT ${cop(par.uvt)}. Cálculo de apoyo: valídalo con tu contador.`, 'muted'),
          tabla(['Nombre', 'Documento', 'Cargo', 'Contrato', 'Salario', 'Ingreso', 'Estado', ''], e.items.map(x => [x.nombre, x.documento, x.cargo, x.tipo_contrato, cop(x.salario), x.fecha_ingreso, x.activo ? 'Activo' : 'Retirado ' + x.fecha_retiro, manage && x.activo ? baja(x) : vacio()])),
          manage ? node('h3', 'Nuevo empleado') : vacio(), manage ? f : vacio(), node('h3', 'Liquidar un mes'), row, liq);
      }
    } catch (e) { box.replaceChildren(node('p', e.message, 'notice')); }
  }
})();
