/* CIRCULA · recuperar contraseña en la web pública.
   No toca app.js: agrega (1) el enlace «¿Olvidaste tu contraseña?» bajo el formulario de ingreso y
   (2) la pregunta de seguridad + respuesta en «Crear cuenta» y «Vincular cuenta».
   Los dos datos viajan con el registro porque este script los añade a la petición /app/signup y /app/register. */
(() => {
  const Q = [
    '¿Cómo se llamaba tu primera mascota?', '¿En qué ciudad o pueblo nació tu mamá?', '¿Cómo se llamaba tu escuela o colegio de primaria?',
    '¿Cuál era el apodo que te decían de niño/a?', '¿Cuál fue tu primer trabajo?', '¿Cómo se llama tu mejor amigo/a de la infancia?',
    '¿Cuál es tu comida favorita de cuando eras niño/a?', '¿En qué calle o barrio viviste de pequeño/a?'];
  const mk = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props || {}); n.append(...kids); return n; };
  function addQuestion(form) {
    if (!form || form.querySelector('[name="pregunta_seguridad"]')) return;
    const sel = mk('select', { name: 'pregunta_seguridad', required: true }, mk('option', { value: '', textContent: 'Elige una pregunta…' }), ...Q.map((t, i) => mk('option', { value: String(i + 1), textContent: t })));
    const ans = mk('input', { name: 'respuesta_seguridad', maxLength: 80, minLength: 3, required: true, autocomplete: 'off' });
    const l1 = mk('label', {}, 'Pregunta de seguridad', sel), l2 = mk('label', {}, 'Tu respuesta (te la pediremos si olvidas la contraseña)', ans);
    const note = mk('p', { className: 'status-note', textContent: 'Guarda esta respuesta: solo tú la sabes y sirve para recuperar tu contraseña.' });
    const anchor = form.querySelector('[name="documento_frontal"]')?.closest('label') || form.querySelector('button[type="submit"]');
    anchor.before(l1, l2, note);
  }
  function addForgot() {
    const f = document.getElementById('login-form');
    if (!f || document.getElementById('olvide-clave')) return;
    f.append(mk('p', { id: 'olvide-clave', className: 'status-note' }, mk('a', { href: 'recuperar.html', textContent: '¿Olvidaste tu contraseña?' })));
  }
  const apiBase = () => String(window.CIRCULA_CONFIG?.apiBaseUrl || '').replace(/\/$/, '');
  const prev = window.fetch.bind(window);
  window.fetch = (url, opts = {}) => {
    try {
      const u = String(url);
      if (opts.body instanceof FormData && /\/app\/(signup|register)$/.test(u)) {
        const form = document.getElementById(/signup$/.test(u) ? 'signup-form' : 'link-form');
        for (const n of ['pregunta_seguridad', 'respuesta_seguridad']) { const el = form?.querySelector(`[name="${n}"]`); if (el) opts.body.set(n, el.value); }
      }
    } catch (_) { /* nunca bloquear el envío */ }
    return prev(url, opts);
  };
  const init = () => { addForgot(); addQuestion(document.getElementById('signup-form')); addQuestion(document.getElementById('link-form')); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
