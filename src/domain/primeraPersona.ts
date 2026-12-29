import type { Vec } from './figura';

/**
 * Cámara y superficies de las vistas del agarre: puntos en 3D que se proyectan a un dibujo plano. Es un esquema geométrico
 * con proporciones genéricas, no una medición.
 *
 * Mundo: x a la derecha, y hacia delante, z hacia arriba. Todo en centímetros.
 */

export type V3 = readonly [number, number, number];

const res = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const esc = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const pto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = (a: V3) => Math.hypot(a[0], a[1], a[2]) || 1e-9;
const uni = (a: V3): V3 => esc(a, 1 / norma(a));
export const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
const n1 = (n: number) => Math.round(n * 10) / 10;

// ---------- Cámara ----------

export interface Camara {
  ojo: V3; mira: V3; focal: number;
  /** Qué dirección del mundo queda hacia arriba en la imagen (por defecto, la vertical). */
  arriba?: V3;
  /**
   * Proyección ortográfica (dibujo plano, sin perspectiva): las láminas son 2D y así sus piezas no se deforman.
   * `escala` son unidades de pantalla por cm.
   */
  orto?: boolean;
  escala?: number;
}

/** Unidades de pantalla por cm a una profundidad `z` (en ortográfica, constante). */
export const escalaCamara = (c: Camara, z: number) => (c.orto ? c.escala ?? 1 : c.focal / Math.max(z, 4));
export interface Proyectado { s: Vec; z: number }

export function proyector(c: Camara) {
  const f = uni(res(c.mira, c.ojo));
  let r = cruz(f, c.arriba ?? [0, 0, 1]);
  if (norma(r) < 1e-6) r = [1, 0, 0];
  r = uni(r);
  const u = cruz(r, f);
  return (p: V3): Proyectado => {
    const d = res(p, c.ojo);
    const z = pto(d, f);
    const k = escalaCamara(c, z);
    return { s: [k * pto(d, r), k * pto(d, u)], z: c.orto ? Math.max(z, 50) : z };
  };
}

export interface Superficie {
  puntos: V3[];
  clase: 'plataforma' | 'suelo' | 'banco';
  /** Líneas de referencia sobre la superficie (antideslizante, centro, tercios). */
  lineas?: Array<{ de: V3; a: V3; clase?: 'ref' | 'textura' }>;
  rotulos?: Array<{ en: V3; texto: string }>;
}

// ---------- Dibujo ----------

/** Una capa del dibujo: un trazo SVG con su clase. */
export interface Capa { d: string; clase: string; titulo?: string }
export interface Guia { d: string; ok: boolean }
export interface Rotulo { p: Vec; texto: string }

const P = (v: Vec) => `${n1(v[0])},${n1(-v[1])}`;
const segmento = (a: Vec, b: Vec) => `M${P(a)}L${P(b)}`;

/** Superficie (plataforma, suelo, banco) con su textura, sus referencias y sus rótulos. */
export function dibujarSuperficie(proy: (p: V3) => Proyectado, sup: Superficie): { capas: Capa[]; rotulos: Rotulo[] } {
  const capas: Capa[] = [];
  const pts = sup.puntos.map((q) => proy(q).s);
  capas.push({ d: `M${pts.map(P).join('L')}Z`, clase: `pp-${sup.clase}` });
  const tex = (sup.lineas ?? []).filter((l) => l.clase === 'textura').map((l) => segmento(proy(l.de).s, proy(l.a).s));
  if (tex.length) capas.push({ d: tex.join(''), clase: 'pp-textura' });
  const ref = (sup.lineas ?? []).filter((l) => l.clase !== 'textura').map((l) => segmento(proy(l.de).s, proy(l.a).s));
  if (ref.length) capas.push({ d: ref.join(''), clase: 'pp-ref' });
  return { capas, rotulos: (sup.rotulos ?? []).map((r) => ({ p: proy(r.en).s, texto: r.texto })) };
}
