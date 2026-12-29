import type { Vec } from '../figura';
import { RAD, S, tope } from './lamina';

/**
 * La muñeca derecha en tres dimensiones, mirando el borde del meñique desde el dorso, para ver qué hace el tendón del
 * cubital posterior cuando el antebrazo gira. El cúbito no se mueve: el radio y la mano giran a su alrededor, que es lo que
 * pasa de verdad al poner la palma hacia arriba. Medidas de un adulto medio: es una ilustración de la anatomía general.
 *
 * Coordenadas con la palma hacia arriba (cm): x hacia el meñique, y hacia los dedos, z hacia el dorso. El origen es la
 * cabeza del cúbito.
 */
export type V3 = readonly [number, number, number];

/** Postura: `giro` 0 = palma arriba, 90 = pulgar arriba (martillo); `menique`, grados hacia el meñique (negativo, hacia el pulgar); `palma`, grados enrollada. */
export interface PosturaMuneca { giro: number; menique: number; palma: number }

export interface PiezaMuneca { id: string; t: 'hueso' | 'mango'; d: string; z: number }

export interface Muneca3D {
  piel: string[];
  /** De atrás hacia delante. */
  piezas: PiezaMuneca[];
  almohadilla: string;
  tendon: string;
  vientre: string;
  /** Tramo del tendón que sale de la funda, para teñirlo según lo que tira. */
  salida: string;
  /** Tendón del lado de la palma, hasta el pisiforme. */
  tendonPalma: string;
  /** Cinta de la punta del cúbito a los huesos de ese lado. */
  cinta: string;
  /** Tendones que abren la mano (dorso) y que la cierran (palma), por el centro. */
  dorso: string;
  cierra: string;
  /** Tendones y borde del lado del pulgar. */
  bordePulgar: string;
  funda: string;
  aros: string[];
  /** Por dónde seguiría el tendón si saliera recto. */
  recto: string;
  cuna: string;
  puntos: { tendon: Vec; funda: Vec; almohadilla: Vec; palma: Vec; cinta: Vec; pulgar: Vec; menique: Vec; cubito: Vec; radio: Vec; codo: Vec; centro: Vec; nudillos: Vec; dorso: Vec; cierra: Vec; bordePulgar: Vec };
}

/**
 * Desde dónde se mira. `borde`: el antebrazo quieto, por el dorso y el lado del meñique. `dorso` y `canto` acompañan a la mano
 * cuando el antebrazo gira: de frente al dorso (para ver si se ladea) o por el canto del meñique (para ver si se dobla).
 * `palma`: el antebrazo quieto, visto por el lado de la palma cuando está hacia arriba, para ver cómo el radio cruza al cúbito.
 */
export type VistaMuneca = 'borde' | 'dorso' | 'canto' | 'palma';

/** Encuadre, en cm. */
export const VISTA_MUNECA = { x: -7.6, y: -13.9, w: 15.8, h: 19.6 } as const;

const r2 = (n: number) => Math.round(n * 100) / 100;
const mas = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const entre = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
type Giro = (p: V3) => V3;
/** Giro de `g` radianes alrededor de un eje paralelo a x, y o z que pasa por `c`. */
const gira = (eje: 0 | 1 | 2, g: number, c: V3 = [0, 0, 0]): Giro => {
  const [i, j] = eje === 0 ? [1, 2] : eje === 1 ? [2, 0] : [0, 1], co = Math.cos(g), se = Math.sin(g);
  return (p) => {
    const q: [number, number, number] = [p[0], p[1], p[2]], a = p[i] - c[i], b = p[j] - c[j];
    q[i] = c[i] + a * co - b * se;
    q[j] = c[j] + a * se + b * co;
    return q;
  };
};

/** La cámara mira el dorso, girada hacia el lado del meñique y un poco desde los dedos. */
const PITCH = gira(0, 9 * RAD), GIRO_VISTA: Record<VistaMuneca, number> = { borde: -24, dorso: -10, canto: -78, palma: 180 };
let camara: Giro = (p) => p;
const mira = (v: VistaMuneca, giro: number) => { const y = gira(1, (GIRO_VISTA[v] + (v === 'borde' || v === 'palma' ? 0 : giro)) * RAD); camara = (p) => PITCH(y(p)); };
mira('borde', 0);
const plano = (p: V3): Vec => { const q = camara(p); return [q[0], q[1]]; };

// ---------- De volumen a contorno ----------

const envolvente = (ps: Vec[]): Vec[] => {
  const o = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cruz = (a: Vec, b: Vec, c: Vec) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const media = (l: Vec[]) => { const r: Vec[] = []; for (const p of l) { while (r.length > 1 && cruz(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; };
  return [...media(o), ...media(o.reverse())];
};
const cerrado = (ps: Vec[]) => 'M' + ps.map((p) => `${r2(p[0])},${r2(-p[1])}`).join('L') + 'Z';
const abierto = (ps: Vec[]) => 'M' + ps.map((p) => `${r2(p[0])},${r2(-p[1])}`).join('L');
/** Curva suave que pasa por los puntos. */
const suave = (ps: Vec[]): string => {
  let d = `M${r2(ps[0][0])},${r2(-ps[0][1])}`;
  for (let i = 0; i < ps.length - 1; i++) {
    const a = ps[Math.max(0, i - 1)], b = ps[i], c = ps[i + 1], e = ps[Math.min(ps.length - 1, i + 2)];
    d += `C${r2(b[0] + (c[0] - a[0]) / 6)},${r2(-(b[1] + (c[1] - a[1]) / 6))} ${r2(c[0] - (e[0] - b[0]) / 6)},${r2(-(c[1] - (e[1] - b[1]) / 6))} ${r2(c[0])},${r2(-c[1])}`;
  }
  return d;
};

/** Contorno cerrado y suave. */
const redondo = (ps: Vec[]): string => {
  const n = ps.length; let d = `M${r2(ps[0][0])},${r2(-ps[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = ps[(i + n - 1) % n], b = ps[i], c = ps[(i + 1) % n], e = ps[(i + 2) % n];
    d += `C${r2(b[0] + (c[0] - a[0]) / 6)},${r2(-(b[1] + (c[1] - a[1]) / 6))} ${r2(c[0] - (e[0] - b[0]) / 6)},${r2(-(c[1] - (e[1] - b[1]) / 6))} ${r2(c[0])},${r2(-c[1])}`;
  }
  return d + 'Z';
};

/** Una sección: centro y medio ancho en x, y, z. */
type Seccion = readonly [c: V3, a: number, b: number, alto?: number];
const N = 12;
const seccion = ([c, a, b, alto]: Seccion, g: Giro): Vec[] => {
  const ps: Vec[] = [];
  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * i) / N, x = a * Math.cos(t), z = b * Math.sin(t);
    ps.push(plano(g([c[0] + x, c[1], c[2] + z])));
    if (alto) { ps.push(plano(g([c[0] + x * 0.72, c[1] + alto, c[2] + z * 0.72]))); ps.push(plano(g([c[0] + x * 0.72, c[1] - alto, c[2] + z * 0.72]))); }
  }
  return ps;
};
/** Volumen que envuelve sus secciones, de una a la siguiente. */
const volumen = (ss: readonly Seccion[], g: Giro): string => {
  const p = ss.map((s) => seccion(s, g));
  return p.length === 1 ? cerrado(envolvente(p[0])) : p.slice(1).map((q, i) => cerrado(envolvente([...p[i], ...q]))).join('');
};
const fondo = (ss: readonly Seccion[], g: Giro) => ss.reduce((s, x) => s + camara(g(x[0]))[2], 0) / ss.length;
/** Hueso largo de la mano: cabezas anchas y cuerpo fino; `w`, medio ancho. */
const largo = (a: V3, b: V3, w: number): Seccion[] =>
  ([[0, 0.95], [0.16, 0.82], [0.5, 0.6], [0.78, 0.7], [0.93, 0.98], [1, 0.72]] as const).map(([t, k]) => [entre(a, b, t), w * k, w * k, w * k * 0.35] as const);

// ---------- Huesos, con la palma arriba ----------

const CUBITO: Seccion[] = [[[-0.95, -15, 0], 0.7, 0.7], [[-0.5, -9, 0], 0.6, 0.6], [[-0.2, -4, 0], 0.55, 0.55], [[-0.06, -1.7, 0], 0.72, 0.7], [[0, -0.8, 0], 0.98, 0.95], [[0, -0.1, 0], 0.98, 0.95], [[0, 0.12, 0], 0.7, 0.7]];
const ESTILOIDES: Seccion[] = [[[0.72, -0.5, 0.3], 0.34, 0.34], [[0.86, 0.35, 0.22], 0.27, 0.27], [[0.9, 0.85, 0.16], 0.14, 0.14]];
const RADIO: Seccion[] = [[[-2.6, -15, 0], 0.72, 0.62], [[-2.75, -9, 0], 0.72, 0.62], [[-2.8, -4.6, 0], 0.86, 0.72], [[-2.7, -2.2, 0], 1.25, 0.92], [[-2.65, -0.7, 0], 1.6, 1.1], [[-2.7, 0.05, 0], 1.5, 1.02], [[-3.3, 0.5, -0.1], 0.86, 0.7], [[-3.9, 0.85, -0.15], 0.3, 0.3]];
const FILA_1: Array<[string, Seccion[]]> = [
  ['escafoides', [[[-3.15, 1.05, -0.1], 0.68, 0.6, 0.45], [[-3.35, 2.1, -0.45], 0.6, 0.5, 0.4]]],
  ['semilunar', [[[-1.75, 1, 0], 0.75, 0.78, 0.5]]],
  ['piramidal', [[[-0.15, 1.45, 0.1], 0.66, 0.62, 0.45], [[0.5, 1.85, 0.1], 0.5, 0.52, 0.35]]],
  ['pisiforme', [[[0.6, 1.9, -0.85], 0.45, 0.42, 0.42]]],
];
const FILA_2: Array<[string, Seccion[]]> = [
  ['trapecio', [[[-3.9, 2.95, -0.5], 0.58, 0.55, 0.45]]],
  ['trapezoide', [[[-2.85, 3.1, 0.05], 0.46, 0.55, 0.42]]],
  ['grande', [[[-1.75, 1.95, 0], 0.5, 0.55, 0.35], [[-1.75, 3.3, 0.05], 0.62, 0.72, 0.4]]],
  ['ganchoso', [[[-0.7, 2.45, 0], 0.42, 0.5, 0.35], [[0.1, 3.2, 0], 0.95, 0.66, 0.4]]],
];
/** Base y cabeza de cada metacarpiano, del índice al meñique, y su medio ancho. */
const METACARPOS: Array<[V3, V3, number]> = [
  [[-2.95, 4, 0], [-3.35, 9.5, 0.1], 0.56], [[-1.8, 4.1, 0.1], [-1.75, 9.8, 0.25], 0.56],
  [[-0.4, 4, 0.05], [0.05, 9.1, 0.1], 0.5], [[0.85, 3.8, -0.05], [1.65, 8.1, -0.2], 0.5],
];

const EJE_MANO: V3 = [-1.75, 1.6, 0];
/** Donde termina el tendón: la base del quinto metacarpiano, por el borde. */
const AGARRE_TENDON: V3 = [1.55, 3.75, 0.12];
/** Surco del cúbito, en el dorso, junto a la punta. */
const SURCO: V3 = [0.14, 0, 0.98];

/** Cuánto tira la funda del tendón (0–1). Sube al girar la palma arriba, y más con la muñeca hacia el meñique y enrollada. No es una medida. */
export const tiraFunda = ({ giro, menique, palma }: PosturaMuneca): number =>
  tope(0.14 + 0.3 * (1 - S(giro, 5, 90)) + (0.26 * S(menique, 2, 28) + 0.28 * S(palma, 4, 45)) * (0.45 + 0.55 * (1 - S(giro, 5, 90))));
/** Cuánto se alarga el borde del meñique (0–1) al llevar la mano hacia el pulgar. No es una medida. */
export const estiraBorde = ({ menique }: PosturaMuneca): number => tope(0.16 + 0.74 * S(-menique, 0, 22) - 0.12 * S(menique, 0, 28));
/** Cuánto se aprieta la almohadilla entre el cúbito y la mano (0–1), al doblar la muñeca hacia el meñique. No es una medida. */
export const aprietaBorde = ({ menique }: PosturaMuneca): number => tope(0.16 + 0.7 * S(menique, 2, 28) - 0.12 * S(-menique, 0, 22));

export function muneca3D(p: PosturaMuneca, vista: VistaMuneca = 'borde'): Muneca3D {
  mira(vista, p.giro);
  // El radio gira sobre una línea que va de la cabeza del cúbito al codo: abajo casi no se mueve.
  const eje = (y: number) => (y < 0 ? 0.07 * y : 0);
  const pro: Giro = (q) => gira(1, -p.giro * RAD, [eje(q[1]), 0, 0])(q);
  const doblada = (k: number): Giro => {
    const u = gira(2, -p.menique * k * RAD, EJE_MANO), f = gira(0, -p.palma * k * RAD, EJE_MANO);
    return (q) => pro(f(u(q)));
  };
  const F1 = doblada(0.45), M = doblada(1), fijo: Giro = (q) => q;

  const piezas: PiezaMuneca[] = [];
  const pon = (id: string, ss: readonly Seccion[], g: Giro, t: PiezaMuneca['t'] = 'hueso', dz = 0) => piezas.push({ id, t, d: volumen(ss, g), z: fondo(ss, g) + dz });
  pon('cubito', CUBITO, fijo);
  pon('estiloides', ESTILOIDES, fijo, 'hueso', 0.4);
  pon('radio', RADIO, pro);
  FILA_1.forEach(([id, s]) => pon(id, s, F1));
  FILA_2.forEach(([id, s]) => pon(id, s, M));
  const dedos: Seccion[][] = [];
  METACARPOS.forEach(([a, b, w], i) => {
    pon(`metacarpo-${i + 2}`, largo(a, b, w), M);
    // Dedos cerrados alrededor del mango, por el lado de la palma.
    const [x, y] = b, en = (dx: number, dy: number, z: number): V3 => [x + dx, y + dy, z];
    const f1: V3[] = [en(0, 0.35, -0.5), en(0.02, 0.75, -4)], f2: V3[] = [en(0, 0.45, -4.55), en(-0.1, -1.7, -5.1)], f3: V3[] = [en(-0.12, -2.2, -4.95), en(-0.15, -3.2, -4)];
    pon(`falange-1-${i}`, largo(f1[0], f1[1], w * 0.88), M);
    pon(`falange-2-${i}`, largo(f2[0], f2[1], w * 0.74), M);
    pon(`falange-3-${i}`, largo(f3[0], f3[1], w * 0.62), M);
    dedos.push([[a, w * 1.75, w * 1.9, 0.4], [b, w * 1.7, w * 1.7, 0.5]], [[b, w * 1.6, w * 1.6, 0.5], [f1[1], w * 1.5, w * 1.5, 0.6]], [[f2[0], w * 1.45, w * 1.45, 0.6], [f2[1], w * 1.35, w * 1.35, 0.5]]);
  });
  const PULGAR: V3[] = [[-4.35, 3.6, -0.8], [-5.3, 6.6, -2.4], [-5, 9.1, -4.1], [-3.5, 10, -5.4]];
  pon('metacarpo-1', largo(PULGAR[0], PULGAR[1], 0.6), M);
  pon('pulgar-1', largo(mas(PULGAR[1], [0, 0.3, -0.2]), PULGAR[2], 0.5), M);
  pon('pulgar-2', largo(mas(PULGAR[2], [0.15, 0.1, -0.2]), PULGAR[3], 0.42), M);
  dedos.push([[PULGAR[0], 1.15, 1.1, 0.5], [PULGAR[1], 0.95, 0.95, 0.4]], [[PULGAR[1], 0.95, 0.95, 0.4], [PULGAR[2], 0.85, 0.85, 0.4]], [[PULGAR[2], 0.85, 0.85, 0.4], [PULGAR[3], 0.7, 0.7, 0.4]]);
  // El mango, atravesado en la palma.
  const punta = (x: number, y: number): Vec[] => Array.from({ length: 18 }, (_, i) => { const g = (i * Math.PI) / 9; return plano(M([x, y + 1.3 * Math.sin(g), -2.5 + 1.3 * Math.cos(g)])); });
  piezas.push({ id: 'mango', t: 'mango', d: cerrado(envolvente([...punta(-6.4, 8.5), ...punta(4.2, 6.9)])), z: camara(M([-1.2, 7.7, -2.5]))[2] });
  piezas.sort((a, b) => a.z - b.z);

  // Tendón: baja del codo por el dorso, corre por el surco del cúbito y termina en la base del quinto metacarpiano.
  const s0: V3 = mas(SURCO, [-0.04, -1.9, 0]), s1: V3 = mas(SURCO, [0, 0.35, 0.02]), fin = M(AGARRE_TENDON);
  const medio = mas(entre(s1, fin, 0.5), [0.1 * (1 - p.giro / 90), 0, 0.12]);
  const linea = [[-0.75, -11, 1.0], [-0.1, -5, 0.98], s0, mas(SURCO, [0, -0.7, 0.02]), s1, medio, fin] as V3[];
  const t2 = linea.map(plano);
  const dir: Vec = [t2[4][0] - t2[2][0], t2[4][1] - t2[2][1]], ld = Math.hypot(...dir);
  const sal: Vec = [t2[6][0] - t2[4][0], t2[6][1] - t2[4][1]], ls = Math.hypot(...sal);
  const sigue: Vec = [t2[4][0] + (dir[0] / ld) * 4.6, t2[4][1] + (dir[1] / ld) * 4.6];
  const R = Math.min(2.7, ls), g0 = Math.atan2(dir[1], dir[0]), g1 = Math.atan2(sal[1], sal[0]);
  const cuna: Vec[] = [t2[4], ...Array.from({ length: 7 }, (_, i): Vec => { const g = g0 + ((g1 - g0) * i) / 6; return [t2[4][0] + R * Math.cos(g), t2[4][1] + R * Math.sin(g)]; })];
  // Por el lado de la palma: el otro tendón del meñique, y la cinta que une la punta del cúbito con el piramidal.
  const palma = ([[-0.2, -11, -1.3], [0.6, -5, -1.25], [0.95, -1, -1.2]] as V3[]).concat([F1([0.95, 1.75, -1.0])]).map(plano);
  const cinta = [([0.98, 0.5, 0.05] as V3), entre([1.12, 0.5, 0.02], F1([1.12, 1.9, 0]), 0.5), F1([0.98, 2.15, 0])].map(plano);
  const T1 = (a: V3) => plano(pro(a)), T2 = (a: V3) => plano(F1(a)), T3 = (a: V3) => plano(M(a));
  const dorso = [T1([-1.9, -11, 1.75]), T1([-1.8, -4, 1.5]), T1([-1.75, -0.9, 1.45]), T2([-1.75, 1.2, 1.25]), T3([-1.75, 3.4, 1.15]), T3([-1.75, 6.6, 0.9]), T3([-1.75, 9.6, 1.0])];
  const cierra = [T1([-1.6, -11, -1.7]), T1([-1.7, -4, -1.5]), T1([-1.7, -0.9, -1.45]), T2([-1.7, 1.2, -1.3]), T3([-1.7, 3.4, -1.35]), T3([-1.75, 6.8, -1.15]), T3([-1.75, 9.2, -1.3])];
  const bordePulgar = [T1([-3.7, -9, -0.2]), T1([-4.1, -3, -0.2]), T1([-4.6, 0.3, -0.2]), T2([-4.55, 1.7, -0.5]), T3([-4.75, 3.6, -0.8]), T3([-5.6, 6.4, -2.3])];
  // La funda: un túnel propio de unos dos centímetros sobre el surco.
  const aro = (y: number): Vec[] => Array.from({ length: 9 }, (_, i) => { const g = (-12 + (204 * i) / 8) * RAD; return plano([SURCO[0] + 0.47 * Math.cos(g), y, SURCO[2] - 0.08 + 0.42 * Math.sin(g)]); });
  const funda: Seccion[] = [[[SURCO[0], -1.75, SURCO[2]], 0.47, 0.4], [[SURCO[0], 0.3, SURCO[2]], 0.47, 0.4]];

  // Almohadilla triangular: del borde del radio a la punta del cúbito, entre el cúbito y la mano.
  const alm: V3[] = [];
  for (const dy of [0.12, 0.72 - 0.24 * aprietaBorde(p)]) alm.push(...[[-1.05, dy, 0.72], [-1.05, dy, -0.72]].map((q) => pro(q as unknown as V3)), [0.62, dy, 0.42], [0.72, dy, -0.2]);

  const piel = [
    volumen([[[-1.6, -15, 0], 2.9, 2.5], [[-1.5, -9, 0], 2.7, 2.2]], fijo),
    volumen([[[-1.5, -9, 0], 2.7, 2.2], [[-1.45, -4, 0], 2.35, 1.75], [[-1.5, -1, 0], 2.75, 1.65], [[-1.6, 0.6, 0], 2.85, 1.55]], pro),
    volumen([[[-1.6, 0.6, 0], 2.8, 1.5], [[-1.6, 1.9, 0], 2.75, 1.45]], F1),
    volumen([[[-1.6, 1.9, 0], 2.75, 1.45], [[-1.4, 4.2, 0], 3.1, 1.4]], M),
    ...dedos.map((s) => volumen(s, M)),
  ];

  const media = (ps: Vec[]): Vec => [ps.reduce((s, q) => s + q[0], 0) / ps.length, ps.reduce((s, q) => s + q[1], 0) / ps.length];
  return {
    piel, piezas,
    almohadilla: cerrado(envolvente(alm.map(plano))),
    tendon: suave(t2), salida: suave(t2.slice(4)),
    vientre: volumen([[[-1.15, -15, 1.1], 0.75, 0.5], [[-0.85, -11.5, 1.1], 0.7, 0.45], [[-0.45, -8, 1.0], 0.38, 0.3], [[-0.15, -5.4, 0.98], 0.12, 0.12]], fijo),
    tendonPalma: suave(palma), cinta: suave(cinta), dorso: suave(dorso), cierra: suave(cierra), bordePulgar: suave(bordePulgar),
    funda: volumen(funda, fijo), aros: [-1.6, -0.7, 0.2].map((y) => abierto(aro(y))),
    recto: abierto([t2[4], sigue]), cuna: cerrado(cuna),
    puntos: {
      tendon: [(t2[4][0] + t2[6][0]) / 2, (t2[4][1] + t2[6][1]) / 2], funda: plano([SURCO[0], -1, SURCO[2] + 0.3]), almohadilla: media(alm.map(plano)), palma: palma[2], cinta: cinta[1],
      pulgar: plano(M(PULGAR[2])), menique: plano(M(mas(METACARPOS[3][1], [0.2, 0.3, 0]))), cubito: plano([-0.4, -7, 0]), radio: plano(pro([-2.75, -7, 0])),
      codo: T1([-1.6, -9, 0]), centro: T2([-1.7, 1.3, 0]), nudillos: T3([-1.75, 9.6, 0]), dorso: T2([-1.75, 1.5, 1.25]), cierra: T2([-1.7, 1.5, -1.3]), bordePulgar: T2([-4.5, 1.4, -0.4]),
    },
  };
}

// ---------- El corte ----------

export interface CorteMuneca { cubito: string; radio: string; tendon: { c: Vec; g: number }; funda: string; pared: string; tiro: { en: Vec; g: number }; centroRadio: Vec }
export const VISTA_CORTE = { x: -4.9, y: -2.6, w: 7.4, h: 6 } as const;
/** Con la palma arriba, el radio queda al lado del cúbito y sobra lo de abajo. */
export const VISTA_CORTE_BAJA = { ...VISTA_CORTE, h: 4.2 } as const;

/** El antebrazo cortado a la altura de la funda, mirado desde el codo: dorso arriba y meñique a la derecha, como en la otra vista. */
export function corteMuneca(p: PosturaMuneca): CorteMuneca {
  const g = -p.giro * RAD, c = Math.cos(g), s = Math.sin(g);
  // De la vista con la palma arriba al papel: la z es la altura.
  const con = ([x, z]: Vec): Vec => [x * c + z * s, -x * s + z * c];
  const borde = (gr: number, r: number): Vec => [r * Math.sin(gr * RAD), r * Math.cos(gr * RAD)];
  const cub: Vec[] = [];
  // Círculo con el surco arriba, a la derecha, y la punta del cúbito a su lado.
  for (let a = 0; a < 360; a += 10) cub.push(borde(a, 1.25 - 0.32 * Math.exp(-(((a - 16) / 15) ** 2)) + 0.3 * Math.exp(-(((a - 62) / 16) ** 2))));
  const rad: Vec[] = ([[-1.5, 0.75], [-1.38, 0.35], [-1.34, 0], [-1.38, -0.35], [-1.5, -0.8], [-2.2, -1.1], [-3.4, -1.02], [-4.3, -0.55], [-4.45, 0.1], [-4.1, 0.75], [-3.3, 1.12], [-2.8, 1.02], [-2.2, 1.2]] as Vec[]).map(con);
  const tira = tiraFunda(p), va = 0.95 * S(tira, 0.3, 1);
  // Al tirar, el tendón se sube a la pared del surco, hacia el meñique.
  const gt = 16 + 24 * va, ct = borde(gt, 1.25 + 0.05 + 0.2 * va);
  const arco: Vec[] = [borde(-14, 1.24), borde(-8, 1.58), borde(4 + 8 * va, 1.8), borde(gt + 6, 1.78 + 0.3 * va), borde(gt + 20, 1.74 + 0.24 * va), borde(64 + 4 * va, 1.66), borde(76, 1.36)];
  return {
    cubito: redondo(cub), radio: redondo(rad), tendon: { c: ct, g: -gt },
    funda: suave(arco), pared: suave(arco.slice(2)), tiro: { en: borde(gt + 14, 2.1 + 0.2 * va), g: (-gt - 20) * RAD }, centroRadio: con([-2.9, 0.05]),
  };
}
