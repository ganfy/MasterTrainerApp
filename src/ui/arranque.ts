/** Quita la animación de arranque de index.html cuando la app está lista (como mínimo tras dibujarse el logo). */
const INICIO = performance.now();
const MINIMO = 2300;

export function ocultarArranque() {
  const el = document.getElementById('arranque');
  if (!el || el.classList.contains('fuera')) return;
  const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const espera = reducido ? 0 : Math.max(0, MINIMO - (performance.now() - INICIO));
  window.setTimeout(() => {
    el.classList.add('fuera');
    el.setAttribute('aria-busy', 'false');
    window.setTimeout(() => el.remove(), 400);
  }, espera);
}
