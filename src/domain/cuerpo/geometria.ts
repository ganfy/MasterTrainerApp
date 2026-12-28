import type { Vec } from '../figura';

/** Punto de una pieza dibujada: [x, y] en cm de la pose de referencia (y hacia arriba); con un 1 detrás es una esquina. */
export type PuntoArte = readonly [number, number] | readonly [number, number, 1];

/** Lee una lista de puntos en texto: «7.4,-5 8.1,-14 5,-46!» (con «!» el vértice es una esquina, sin suavizar). */
export function puntos(s: string): PuntoArte[] {
  return s.trim().split(/\s+/).map((t) => {
    const esquina = t.endsWith('!');
    const [x, y] = t.replace('!', '').split(',').map(Number);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Punto mal escrito: «${t}»`);
    return esquina ? ([x, y, 1] as const) : ([x, y] as const);
  });
}

/** Espejo en x (la pierna o el brazo del otro lado). */
export const espejar = (p: readonly PuntoArte[]): PuntoArte[] => p.map((q) => (q.length === 3 ? ([-q[0], q[1], 1] as const) : ([-q[0], q[1]] as const)));

const n1 = (n: number) => Math.round(n * 10) / 10;
/** Del mundo (altura hacia arriba) a la pantalla (y hacia abajo). */
const P = (v: Vec) => `${n1(v[0])},${n1(-v[1])}`;
/** Con más decimales, para lo que se ve ampliado (rayos X). */
const n3 = (n: number) => Math.round(n * 1000) / 1000;
const P3 = (v: Vec) => `${n3(v[0])},${n3(-v[1])}`;

/**
 * Trazo suave por una lista de puntos (Catmull-Rom convertido a Bézier). Las esquinas no se suavizan: la curva llega
 * a ellas y sale en línea recta.
 */
export function trazo(pts: Vec[], esquinas: boolean[], cerrado: boolean, fino = false): string {
  const Q = fino ? P3 : P;
  const n = pts.length;
  if (n < 2) return '';
  const g = (i: number) => (cerrado ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  const esq = (i: number) => (cerrado ? esquinas[(i + n) % n] : esquinas[Math.min(n - 1, Math.max(0, i))]) || (!cerrado && (i <= 0 || i >= n - 1));
  let d = `M${Q(pts[0])}`;
  const tramos = cerrado ? n : n - 1;
  for (let i = 0; i < tramos; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const c1: Vec = esq(i) ? p1 : [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Vec = esq(i + 1) ? p2 : [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${Q(c1)} ${Q(c2)} ${Q(p2)}`;
  }
  return d + (cerrado ? 'Z' : '');
}

/** Una pieza redondeada («almohadilla») entre dos alturas y dos lados de un tile: vientre de abdominal, nudillo, etc. */
export function almohadilla(u0: number, u1: number, s0: number, s1: number, bulto = 0, corte = 0.28): PuntoArte[] {
  const du = u1 - u0, ds = s1 - s0, um = (u0 + u1) / 2, sm = (s0 + s1) / 2;
  return [
    [u0 + du * corte, s0 + ds * 0.02], [um, s0 - bulto * ds], [u1 - du * corte, s0 + ds * 0.02],
    [u1 - du * 0.02, s0 + ds * corte], [u1 + bulto * du, sm], [u1 - du * 0.02, s1 - ds * corte],
    [u1 - du * corte, s1 - ds * 0.02], [um, s1 + bulto * ds], [u0 + du * corte, s1 - ds * 0.02],
    [u0 + du * 0.02, s1 - ds * corte], [u0 - bulto * du, sm], [u0 + du * 0.02, s0 + ds * corte],
  ];
}
