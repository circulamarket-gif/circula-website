(() => {
  'use strict';
  // Pestaña «Temas y skins» del CRM (solo superadministrador, manager general o quien tenga el permiso «skin.gestionar»).
  // Web y app son independientes: cada skin tiene su casilla y su calendario (MM-DD → MM-DD, se repite cada año) en cada canal.
  const C = window.__crm;
  const CLAVE_TEMA = 'circula_tema_web';
  const base = String(window.CIRCULA_CONFIG?.apiBaseUrl || '').replace(/\/$/, '');

  // El tema de colores de la web también rige en el CRM: se sincroniza con lo que diga el servidor (ruta pública).
  function aplicarTemaCrm(activo) {
    try { localStorage.setItem(CLAVE_TEMA, activo ? '1' : '0'); } catch (_) {}
    const hoja = document.getElementById('crm-tema-css');
    if (!activo && hoja) hoja.remove();
    if (activo && !hoja) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'crm-tema-css'; l.href = 'crm-tema.css?v=20261228'; document.head.appendChild(l); }
  }
  if (base) fetch(base + '/skin?canal=web', { cache: 'no-store' }).then((r) => r.json()).then((e) => { if (typeof e.tema_colores === 'boolean') aplicarTemaCrm(e.tema_colores); }).catch(() => {});
  if (!C) return;

  const { api, node, button, message, $ } = C;
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const NOMBRE_ADORNO = { luces: 'Luces', banderines: 'Banderines', corazones: 'Corazones', flores: 'Flores', calabazas: 'Calabazas' };
  const NOMBRE_PARTICULA = { nieve: 'Nieve', corazones: 'Corazones', petalos: 'Pétalos', burbujas: 'Burbujas', confeti: 'Confeti', cometas: 'Cometas', hojas: 'Hojas' };
  const CANALES = [['web', '🌐 Web'], ['app', '📱 App']];
  let datos = null, abierto = '';

  const raiz = () => $('#sk-root');
  const ddmm = (v) => { const [m, d] = String(v).split('-').map(Number); return `${d} ${MESES[m - 1].slice(0, 3)}`; };
  const resumen = (c) => (c.activo ? (c.ventanas.length ? c.ventanas.map(([a, b]) => `${ddmm(a)} → ${ddmm(b)}`).join(' · ') : 'sin fechas') : 'apagado');

  async function abrir() {
    const r = raiz(); if (!r) return;
    if (!datos) r.replaceChildren(node('p', 'Cargando…', 'muted'));
    try { datos = await api('/crm/skin'); pintar(); }
    catch (e) { r.replaceChildren(node('p', e.message, 'empty')); message(e.message); }
  }

  async function enviar(ruta, cuerpo, okMsg) {
    try { datos = await api('/crm/skin' + ruta, { method: 'POST', body: cuerpo }); message(okMsg || 'Guardado.'); if (typeof datos.tema?.web === 'boolean') aplicarTemaCrm(datos.tema.web); pintar(); }
    catch (e) { message(e.message); }
  }

  function casilla(texto, marcada, alCambiar, ayuda) {
    const l = node('label', '', 'sk-check'); const i = node('input'); i.type = 'checkbox'; i.checked = !!marcada;
    i.addEventListener('change', () => alCambiar(i.checked)); l.append(i, node('span', ' ' + texto)); if (ayuda) l.title = ayuda; return l;
  }

  function seccionTema() {
    const caja = node('div', '', 'panel'); caja.append(node('h3', 'Tema de colores «Bosque vivo»'));
    caja.append(node('p', 'Los verdes de bosque de la portada, el CRM y la app. Web y CRM web van juntos; la app se actualiza la próxima vez que se abra.', 'muted'));
    const f = node('div', '', 'toolbar');
    CANALES.forEach(([c, t]) => f.append(casilla(t, datos.tema[c], (v) => enviar('/ajustes', { tema: { [c]: v } }, 'Tema ' + (v ? 'encendido' : 'apagado') + ' en ' + c + '.'))));
    caja.append(f); return caja;
  }

  function seccionPromo() {
    const p = datos.promo; if (!p) return node('span');
    const caja = node('div', '', 'panel'); caja.append(node('h3', 'Promoción «' + (p.estado.web.sello || '50% OFF') + '» (sello y precios tachados)'));
    caja.append(node('p', 'Muestra el sello en «Elige cómo quieres circular» y el precio de lista tachado en los planes y en las suscripciones de Tiendas. Es solo visual: no cambia lo que se cobra. Fecha de fin vacía = no termina (vitalicia). Web y app van por separado.', 'muted'));
    CANALES.forEach(([c, t]) => {
      const fila = node('div', '', 'toolbar'); const e = p.estado[c];
      fila.append(casilla(t, p[c].activo, (v) => enviar('/promo', { [c]: { activo: v } }, 'Promoción ' + (v ? 'encendida' : 'apagada') + ' en ' + c + '.')));
      const f = node('input'); f.type = 'date'; f.value = p[c].hasta || ''; f.title = 'Fecha de fin (vacía = sin fin)';
      f.addEventListener('change', () => enviar('/promo', { [c]: { hasta: f.value } }, f.value ? 'La promoción de ' + c + ' termina el ' + f.value + '.' : 'La promoción de ' + c + ' ya no tiene fin.'));
      fila.append(node('span', 'Termina el:', 'muted'), f, node('span', e.activo ? 'Ahora: se ve' : 'Ahora: oculta', 'muted'));
      caja.append(fila);
    });
    const fp = node('div', '', 'toolbar'); const n = node('input'); n.type = 'number'; n.min = 10; n.max = 90; n.step = 5; n.value = p.porcentaje; n.style.width = '80px';
    fp.append(node('span', 'Descuento mostrado (%):'), n, button('Guardar', () => enviar('/promo', { porcentaje: Number(n.value) }, 'Porcentaje guardado.')));
    const tx = node('textarea'); tx.rows = 2; tx.maxLength = 200; tx.value = p.texto; tx.style.width = '100%';
    caja.append(fp, node('p', 'Texto bajo el sello:', 'muted'), tx, button('Guardar texto', () => enviar('/promo', { texto: tx.value }, 'Texto guardado.')), button('Volver a lo de fábrica', () => enviar('/promo', { restaurar: true }, 'Promoción restaurada.')));
    return caja;
  }

  function seccionVersion() {
    const v = datos.version; if (!v) return node('span');
    const caja = node('div', '', 'panel'); caja.append(node('h3', 'Aviso de nueva versión de la app'));
    caja.append(node('p', 'Cuando publiques una versión nueva: escribe el enlace de descarga, el número de la versión nueva (lo que va después del + en pubspec.yaml) y enciende el aviso. Quien tenga la app abierta verá un cartel con el botón «Actualizar ahora». Si pones un número mínimo, quien tenga una versión menor no podrá cerrar el cartel.', 'muted'));
    const campo = (rotulo, el) => { const f = node('div', '', 'toolbar'); f.append(node('span', rotulo), el); caja.append(f); return el; };
    const url = node('input'); url.type = 'url'; url.value = v.url || ''; url.placeholder = 'https://…'; url.style.width = '100%'; campo('Enlace de descarga:', url);
    const nom = node('input'); nom.value = v.nombre || ''; nom.maxLength = 20; nom.placeholder = '0.1.3'; nom.style.width = '120px'; campo('Nombre de la versión:', nom);
    const act = node('input'); act.type = 'number'; act.min = 1; act.value = v.build_actual; act.style.width = '90px'; campo('Número de la versión nueva:', act);
    const min = node('input'); min.type = 'number'; min.min = 0; min.value = v.build_minimo || ''; min.placeholder = '0'; min.style.width = '90px'; campo('Obligatoria desde el número (vacío = nadie obligado):', min);
    const notas = node('textarea'); notas.rows = 2; notas.maxLength = 300; notas.value = v.notas || ''; notas.style.width = '100%';
    caja.append(node('p', 'Novedades que verá la persona (opcional):', 'muted'), notas);
    const fila = node('div', '', 'toolbar');
    fila.append(casilla('Aviso encendido', v.activo, (x) => enviar('/version', { activo: x }, 'Aviso ' + (x ? 'encendido' : 'apagado') + '.')),
      button('Guardar datos', () => enviar('/version', { url: url.value, nombre: nom.value, build_actual: act.value, build_minimo: min.value, notas: notas.value }, 'Datos de la versión guardados.')),
      button('Volver a lo de fábrica', () => enviar('/version', { restaurar: true }, 'Aviso de versión restaurado.')));
    caja.append(fila); return caja;
  }

  function seccionModo() {
    const caja = node('div', '', 'panel'); caja.append(node('h3', 'Qué se ve ahora'));
    caja.append(node('p', 'Automático = sigue el calendario de abajo. Puedes forzar un skin (para probarlo) o apagarlos todos en un canal.', 'muted'));
    CANALES.forEach(([c, t]) => {
      const fila = node('div', '', 'toolbar'); fila.append(node('strong', t));
      const sel = node('select');
      [['auto', 'Automático (calendario)'], ['off', 'Apagado'], ...datos.skins.map((s) => [s.clave, `Forzar: ${s.emoji} ${s.nombre}`])].forEach(([v, x]) => { const o = node('option', x); o.value = v; sel.append(o); });
      sel.value = datos.forzar[c]; sel.addEventListener('change', () => enviar('/ajustes', { forzar: { [c]: sel.value } }, 'Modo de ' + c + ' guardado.'));
      const e = datos.estado[c];
      fila.append(sel, node('span', e.activo ? `Ahora: ${e.emoji} ${e.nombre}${e.hasta ? ' (hasta ' + e.hasta + ')' : ''}` : 'Ahora: sin decoración', 'muted'));
      caja.append(fila);
    });
    return caja;
  }

  function selector(opciones, valor) { const s = node('select'); opciones.forEach(([v, t]) => { const o = node('option', t); o.value = v; s.append(o); }); s.value = String(valor); return s; }

  function fechaEditor(valor, alCambiar) {
    const [m, d] = valor.split('-').map(Number);
    const sm = selector(MESES.map((n, i) => [i + 1, n]), m), sd = selector(Array.from({ length: 31 }, (_, i) => [i + 1, String(i + 1)]), d);
    const cambio = () => { const dia = Math.min(Number(sd.value), DIAS_MES[Number(sm.value) - 1]); sd.value = dia; alCambiar(`${String(sm.value).padStart(2, '0')}-${String(dia).padStart(2, '0')}`); };
    sm.addEventListener('change', cambio); sd.addEventListener('change', cambio);
    const w = node('span', '', 'sk-fecha'); w.append(sd, sm); return w;
  }

  function editorCanal(titulo, canal, borrador) {
    const c = borrador[canal];
    const caja = node('fieldset', '', 'sk-canal'); caja.append(node('legend', titulo));
    caja.append(casilla('Activo en ' + titulo.replace(/^\S+\s/, ''), c.activo, (v) => { c.activo = v; }));
    const lista = node('div');
    const pintarLista = () => {
      lista.replaceChildren();
      c.ventanas.forEach((v, i) => {
        const fila = node('div', '', 'toolbar');
        fila.append(node('span', 'Desde'), fechaEditor(v[0], (x) => { v[0] = x; }), node('span', 'hasta'), fechaEditor(v[1], (x) => { v[1] = x; }),
          button('Quitar', () => { c.ventanas.splice(i, 1); pintarLista(); }));
        lista.append(fila);
      });
      if (!c.ventanas.length) lista.append(node('p', 'Sin fechas: este skin no se activará solo (aún puedes forzarlo arriba).', 'muted'));
    };
    pintarLista();
    caja.append(lista, button('+ Agregar fechas', () => { if (c.ventanas.length < datos.max_ventanas) { c.ventanas.push(['01-01', '01-31']); pintarLista(); } else message('Máximo ' + datos.max_ventanas + ' ventanas.'); }));
    caja.append(node('p', 'Se repite cada año. Si «hasta» es anterior a «desde», cruza de año (ej. 15 dic → 10 ene).', 'muted'));
    return caja;
  }

  function editor(s) {
    const b = JSON.parse(JSON.stringify(s)); const caja = node('div', '', 'panel sk-editor');
    const nombre = node('input'); nombre.value = b.nombre; nombre.maxLength = 40;
    const emoji = node('input'); emoji.value = b.emoji; emoji.maxLength = 8; emoji.size = 4;
    const adorno = selector(datos.adornos.map((a) => [a, NOMBRE_ADORNO[a] || a]), b.adorno);
    const part = selector(datos.particulas.map((a) => [a, NOMBRE_PARTICULA[a] || a]), b.particula);
    const saludo = node('input'); saludo.value = b.saludo || ''; saludo.maxLength = 120; saludo.placeholder = 'Frase corta para el menú del bot (opcional)';
    const colores = b.paleta.map((c, i) => { const x = node('input'); x.type = 'color'; x.value = c; x.addEventListener('input', () => { b.paleta[i] = x.value; }); return x; });
    const rejilla = node('div', '', 'form-grid');
    const campo = (t, el) => { const l = node('label', t); l.append(el); return l; };
    rejilla.append(campo('Nombre', nombre), campo('Emoji', emoji), campo('Adorno de arriba', adorno), campo('Partículas', part));
    const paleta = node('div', '', 'toolbar'); paleta.append(node('span', 'Colores (4)'), ...colores);
    caja.append(rejilla, paleta, campo('Saludo del bot', saludo), editorCanal('🌐 Web', 'web', b), editorCanal('📱 App', 'app', b));
    const acciones = node('div', '', 'toolbar');
    acciones.append(button('Guardar', () => enviar('/' + s.clave, { nombre: nombre.value, emoji: emoji.value, adorno: adorno.value, particula: part.value, paleta: b.paleta, saludo: saludo.value, web: b.web, app: b.app }, 'Skin guardado.'), 'button primary'));
    if (s.propio) acciones.append(button('Eliminar skin', () => { if (confirm('¿Eliminar «' + s.nombre + '»? No se puede deshacer.')) enviar('/' + s.clave, { eliminar: true }, 'Skin eliminado.'); }));
    else acciones.append(button('Restaurar de fábrica', () => { if (confirm('¿Volver a los valores de fábrica de «' + s.nombre + '»?')) enviar('/' + s.clave, { restaurar: true }, 'Restaurado.'); }));
    acciones.append(button('Cerrar', () => { abierto = ''; pintar(); }));
    caja.append(acciones); return caja;
  }

  function fila(s) {
    const tr = node('div', '', 'sk-fila');
    const franja = node('span', '', 'sk-franja'); s.paleta.forEach((c) => { const p = node('i'); p.style.background = c; franja.append(p); });
    const titulo = node('strong', `${s.emoji} ${s.nombre}`);
    if (s.propio) titulo.append(node('small', '  · propio', 'muted'));
    const info = node('div'); info.append(titulo, franja);
    const canales = node('div', '', 'sk-canales');
    CANALES.forEach(([c, t]) => {
      const bloque = node('div'); const marca = casilla(t, s[c].activo, (v) => enviar('/' + s.clave, { [c]: { activo: v } }, `${s.nombre}: ${t} ${v ? 'activo' : 'apagado'}.`));
      bloque.append(marca, node('small', (s['hoy_' + c] ? '🟢 hoy · ' : '') + resumen(s[c]), 'muted')); canales.append(bloque);
    });
    tr.append(info, canales, button(abierto === s.clave ? 'Cerrar' : 'Editar', () => { abierto = abierto === s.clave ? '' : s.clave; pintar(); }));
    return tr;
  }

  function pintar() {
    const r = raiz(); r.replaceChildren();
    r.append(seccionTema(), seccionPromo(), seccionVersion(), seccionModo());
    const lista = node('div', '', 'panel'); const cab = node('div', '', 'toolbar');
    cab.append(node('h3', 'Skins de temporada'), button('+ Crear skin nuevo', crear, 'button primary'), button('Actualizar', abrir));
    lista.append(cab, node('p', `Hoy es ${datos.hoy}. Marca dónde se ve cada skin y edita sus fechas. Si dos coinciden en una fecha, gana el de más arriba (los propios van primero).`, 'muted'));
    datos.skins.forEach((s) => { lista.append(fila(s)); if (abierto === s.clave) lista.append(editor(s)); });
    r.append(lista);
  }

  function crear() {
    const n = prompt('Nombre del skin nuevo (por ejemplo: Aniversario CIRCULA):'); if (!n || !n.trim()) return;
    enviar('/nuevo', { nombre: n.trim() }, 'Skin creado: ahora ponle fechas y activa su casilla.').then(() => { const p = datos.skins.find((s) => s.propio && s.nombre === n.trim().replace(/\s+/g, ' ')); if (p) { abierto = p.clave; pintar(); } });
  }

  window.skAbrir = abrir;   // crm.js la llama al abrir la pestaña
})();
