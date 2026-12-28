import type { Vec } from '../figura';
import { puntos as P, trazo, type PuntoArte } from '../cuerpo/geometria';
import type { FormaHueso } from './armar';

/** Lo que comparten las regiones ampliadas: marcos girados, arcos y la lámina donde se ponen las piezas. */
export type Marco = (p: Vec) => Vec;
export const RAD = Math.PI / 180;
export const S = (v: number, a: number, b: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const campana = (v: number, c: number, w: number): number => Math.exp(-(((v - c) / w) ** 2));
export const tope = (v: number): number => Math.min(1, Math.max(0, v));
export const ang = (a: Vec, b: Vec): number => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const vuelta = (g: number): number => Math.atan2(Math.sin(g), Math.cos(g));
/** Marco con origen en `o` y girado `g` radianes. */
export const marco = (o: Vec, g: number): Marco => { const c = Math.cos(g), s = Math.sin(g); return ([x, y]) => [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
export const polar = (r: number, g: number): Vec => [r * Math.cos(g), r * Math.sin(g)];
export const arco = (r: number, de: number, a: number, n = 10, c: Vec = [0, 0]): Vec[] =>
  Array.from({ length: n + 1 }, (_, i) => { const q = polar(r, (de + ((a - de) * i) / n) * RAD); return [c[0] + q[0], c[1] + q[1]]; });

const ABIERTAS = new Set<FormaHueso['t']>(['linea', 'cartilago', 'ligamento', 'tendon', 'nervio', 'bolsa']);

export class Lamina {
  formas: FormaHueso[] = [];
  /** Añade una pieza: sus puntos, en cm del marco `F`. */
  pon(id: string, t: FormaHueso['t'], F: Marco, p: string | ReadonlyArray<PuntoArte | Vec>, mas: { g?: number; tenue?: boolean } = {}): Vec[] {
    const q = typeof p === 'string' ? P(p) : p;
    const pts = q.map((x) => F([x[0], x[1]]));
    const n = pts.length;
    this.formas.push({
      id, t, lado: 0, lejano: false, g: mas.g, tenue: mas.tenue, d: trazo(pts, q.map((x) => x.length === 3), !ABIERTAS.has(t), true),
      centro: ABIERTAS.has(t) ? pts[n >> 1] : [pts.reduce((s, v) => s + v[0], 0) / n, pts.reduce((s, v) => s + v[1], 0) / n],
    });
    return pts;
  }
}

export const mundo: Marco = (p) => p;

/** Metacarpiano o falange entre dos puntos: ancho en las cabezas y más fino en medio. */
export const hueso = (a: Vec, b: Vec, w: number): Vec[] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), M = marco(a, ang(a, b));
  return ([[0, 0.5], [0.12, 0.52], [0.4, 0.33], [0.72, 0.36], [0.9, 0.56], [1, 0.36], [1, -0.36], [0.9, -0.56], [0.72, -0.36], [0.4, -0.33], [0.12, -0.52], [0, -0.5]] as Vec[]).map(([u, v]) => M([u * l, v * w]));
};
