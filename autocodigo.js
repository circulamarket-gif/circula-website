/* CIRCULA · Autocompletar «CIRC-» en todos los campos donde se pide un código de cliente o de equipo.
   Basta escribir el número (10010 → CIRC-10010). Funciona también en campos creados después (usa eventos delegados). */
(function () {
  'use strict';
  const esCampoCodigo = el => el && el.tagName === 'INPUT' && /^CIRC-\d+$/i.test(el.getAttribute('placeholder') || '') && !el.readOnly && el.type !== 'hidden';
  function normalizar(valor) {
    const limpio = String(valor || '').toUpperCase().replace(/^\s*(CIRC-?|CIR|CI|C)/, '').replace(/[^0-9]/g, '');
    return limpio ? 'CIRC-' + limpio : '';
  }
  document.addEventListener('focusin', e => {
    const el = e.target;
    if (!esCampoCodigo(el) || el.value) return;
    el.value = 'CIRC-';
    setTimeout(() => { try { el.setSelectionRange(5, 5); } catch (_) { /* sin cursor */ } }, 0);
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (!esCampoCodigo(el)) return;
    const n = normalizar(el.value);
    el.value = n || (el.value ? 'CIRC-' : '');
  });
  document.addEventListener('focusout', e => {
    const el = e.target;
    if (esCampoCodigo(el) && el.value === 'CIRC-') el.value = '';      // solo el prefijo = vacío (para que "obligatorio" avise)
  });
  document.addEventListener('paste', e => {
    const el = e.target;
    if (!esCampoCodigo(el)) return;
    const texto = (e.clipboardData || window.clipboardData).getData('text');
    const n = normalizar(texto);
    if (n) { e.preventDefault(); el.value = n; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
})();
