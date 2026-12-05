/* CIRCULA: el campo «Código CIRCULA» ya trae «CIRC-» escrito; la persona solo digita su número.
   El valor completo (CIRC-10010) es el que se envía y el que guarda/autocompleta el navegador (Google, etc.). */
(() => {
  'use strict';
  const PREFIJO = 'CIRC-';
  const normalizar = (valor) => {
    const digitos = String(valor || '').toUpperCase().replace(/\s+/g, '').replace(/^CIRC-?/, '').replace(/\D/g, '').slice(0, 10);
    return PREFIJO + digitos;
  };
  function preparar(campo) {
    if (campo.dataset.prefijoListo) return;
    campo.dataset.prefijoListo = '1';
    campo.value = normalizar(campo.value);
    campo.placeholder = 'CIRC-10010';
    campo.inputMode = 'numeric';
    campo.autocapitalize = 'characters';
    const corregir = () => { const bueno = normalizar(campo.value); if (campo.value !== bueno) campo.value = bueno; };
    campo.addEventListener('input', corregir);
    campo.addEventListener('change', corregir);
    campo.addEventListener('blur', corregir);
    // Si el cursor queda dentro de «CIRC-», se pasa al final (solo entonces: nunca interfiere mientras se escribe).
    const alFinal = () => { try { if (campo.selectionStart < PREFIJO.length) campo.setSelectionRange(campo.value.length, campo.value.length); } catch (_) {} };
    campo.addEventListener('focus', () => { corregir(); alFinal(); requestAnimationFrame(alFinal); });
    campo.addEventListener('click', alFinal);
    campo.addEventListener('keyup', alFinal);
    campo.addEventListener('keydown', (evento) => {
      if ((evento.key === 'Backspace' || evento.key === 'Delete') && campo.selectionStart <= PREFIJO.length && campo.selectionEnd <= PREFIJO.length) evento.preventDefault();
    });
    if (campo.form) campo.form.addEventListener('reset', () => setTimeout(() => { campo.value = PREFIJO; }, 0));
  }
  const iniciar = () => document.querySelectorAll('input[name="codigo"][pattern^="CIRC-"]').forEach(preparar);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window.addEventListener('circula:logout', iniciar);
})();
