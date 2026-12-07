/** Iconos de línea de 24×24 para el menú. Decorativos: el texto del botón ya dice lo mismo. */
const base = { viewBox: '0 0 24 24', width: 26, height: 26, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export type IdIcono = 'entrenamiento' | 'prehab' | 'molestias' | 'patrones' | 'consideraciones' | 'hipotesis' | 'tests' | 'datos' | 'dieta' | 'social';

export function Icono({ id }: { id: IdIcono }) {
  switch (id) {
    case 'entrenamiento': return <svg {...base}><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" /></svg>;
    case 'prehab': return <svg {...base}><path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6l7-3z" /><path d="M9 12l2.2 2.2L15.2 10" /></svg>;
    case 'molestias': return <svg {...base}><path d="M3 12h4l2.5-6 4 12 2.5-6H21" /></svg>;
    case 'patrones': return <svg {...base}><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></svg>;
    case 'consideraciones': return <svg {...base}><path d="M12 3l9 16H3L12 3z" /><path d="M12 10v4M12 17v.5" /></svg>;
    case 'hipotesis': return <svg {...base}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.2" /></svg>;
    case 'tests': return <svg {...base}><rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4.5h6M9 12.5l2 2 4-4.5" /></svg>;
    case 'dieta': return <svg {...base}><path d="M4 11h16a8 8 0 0 1-16 0z" /><path d="M9 7c0-1.5 1-2 1-3.5M13.5 7c0-1.5 1-2 1-3.5" /></svg>;
    case 'social': return <svg {...base}><circle cx="9" cy="8" r="3.2" /><circle cx="17" cy="9.5" r="2.5" /><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M14.5 14.6c.8-.4 1.6-.6 2.5-.6 2.1 0 3.6 1.4 4 3.8" /></svg>;
    case 'datos': return <svg {...base}><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" /></svg>;
  }
}
