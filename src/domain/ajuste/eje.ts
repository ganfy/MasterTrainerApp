import { extremosDe, sobreSegmento, type Esqueleto, type Vec } from '../figura';
import type { Eje } from './tipos';

/**
 * Dónde toca el rodillo: la palanca no cambia de largo, así que es el punto de la pierna (con su grosor) que queda a esa
 * distancia del eje. Con el eje en la articulación siempre es el mismo; si no, el rodillo resbala mientras se mueve.
 */
export function rodilloEn(e: Esqueleto, eje: Eje): { centro: Vec; /** Punto del segmento: 0 en la articulación, 1 en el otro extremo. */ k: number } | null {
  const r = eje.rodillo;
  if (!r) return null;
  const a = sobreSegmento(e, r.seg, 0, r.lado), b = sobreSegmento(e, r.seg, 1, r.lado), [p, q] = extremosDe(e, r.seg);
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Vec = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const d: Vec = [a[0] - eje.en[0], a[1] - eje.en[1]], m = d[0] * u[0] + d[1] * u[1], c = d[0] ** 2 + d[1] ** 2 - r.largo ** 2;
  const t = -m + Math.sqrt(Math.max(0, m * m - c));
  return { centro: [a[0] + u[0] * t, a[1] + u[1] * t], k: t / l };
}
