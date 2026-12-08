(() => {
  'use strict';
  // Cambio obligatorio de la contraseña temporal. Se carga DESPUÉS de crm.js; crm.js lo llama desde showApp.
  const C = window.__crm;
  if (!C) return;
  const { api, node } = C;

  window.eqForzarCambio = (user, permisos) => {
    document.getElementById('login-card').hidden = true;
    document.getElementById('crm-app').hidden = true;
    let caja = document.getElementById('eq-cambio');
    if (caja) caja.remove();
    caja = node('section', undefined, 'login-card'); caja.id = 'eq-cambio';
    const form = node('form', undefined, 'stack'); form.autocomplete = 'off';
    const campo = (texto, nombre, auto) => { const l = node('label', texto); const i = node('input'); i.type = 'password'; i.name = nombre; i.required = true; i.autocomplete = auto; l.append(i); return l; };
    const aviso = node('p', '', 'notice'); aviso.setAttribute('role', 'status');
    const boton = node('button', 'Guardar y entrar', 'button primary');
    form.append(campo('Contraseña temporal (la que te dieron)', 'actual', 'current-password'),
      campo('Contraseña nueva (mínimo 12, con letras y números)', 'nueva', 'new-password'),
      campo('Repite la contraseña nueva', 'repite', 'new-password'), boton, aviso);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;                                  // se guarda antes del await
      const d = Object.fromEntries(new FormData(f));
      if (d.nueva !== d.repite) { aviso.textContent = 'Las contraseñas nuevas no son iguales.'; return; }
      aviso.textContent = 'Guardando…';
      try {
        await api('/crm/clave', { method: 'POST', body: { actual: d.actual, nueva: d.nueva } });
        caja.remove();
        C.showApp({ ...user, debe_cambiar_clave: false }, permisos);
      } catch (err) { aviso.textContent = err.message; }
    });
    caja.append(node('p', 'EQUIPO CIRCULA', 'eyebrow'), node('h1', 'Crea tu contraseña definitiva'),
      node('p', `Hola ${user.nombre.split(' ')[0]}. Entraste con una contraseña temporal; por seguridad debes cambiarla ahora.`, 'muted'), form);
    document.body.append(caja);
  };
})();
