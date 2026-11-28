/**
 * Figura anatómica esquemática (femenina), de frente y de espalda, dibujada con curvas suaves
 * a partir de puntos de control. Es un dibujo propio, pensado para orientarse: no es anatomía exacta.
 *
 * Cada vista ocupa un lienzo de 200 × 500 centrado en x = 100 (y crece hacia abajo).
 * Las formas se dan solo para el lado izquierdo de la imagen (x < 100) y se reflejan.
 */
export type Vista = 'frente' | 'espalda';
export type Vec = [number, number];
/** Un punto de control; con un 1 al final es un vértice (no se suaviza). */
export type Punto = Vec | [number, number, 1];

export const ANCHO = 200;
export const ALTO = 500;
const CENTRO = ANCHO / 2;

/** `par`: forma del lado izquierdo y su reflejo. `centro`: mitad izquierda (de arriba a abajo por el centro) que se cierra con su espejo. */
export interface Parte { pts: Punto[]; tipo: 'par' | 'centro' }
const par = (pts: Punto[]): Parte => ({ pts, tipo: 'par' });
const centro = (pts: Punto[]): Parte => ({ pts, tipo: 'centro' });

/** Rectángulo de esquinas redondeadas (para los bloques del abdomen). */
const bloque = (x0: number, y0: number, x1: number, y1: number, r = 3): Punto[] => [
  [x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r],
];

const refl = (p: Punto): Punto => (p.length === 3 ? [ANCHO - p[0], p[1], 1] : [ANCHO - p[0], p[1]]);

/** Contornos cerrados de una parte (uno para `centro`, dos para `par`). */
export function contornos(parte: Parte): Punto[][] {
  if (parte.tipo === 'par') return [parte.pts, parte.pts.map(refl).reverse()];
  const espejo = parte.pts.slice(1, -1).map(refl).reverse();
  return [[...parte.pts, ...espejo]];
}

const f = (n: number) => Math.round(n * 100) / 100;

/**
 * Curva suave cerrada que pasa por los puntos. La tangente en cada punto va hacia sus vecinos
 * y su alcance es proporcional al tramo, así que no se pasa aunque los puntos estén desparejos.
 */
export function curva(pts: Punto[], cerrada = true): string {
  const n = pts.length;
  if (n < 3) return '';
  const tan = (i: number): Vec => {
    const p = pts[i];
    if (p.length === 3) return [0, 0];
    const a = pts[cerrada ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[cerrada ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  };
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  const tramos = cerrada ? n : n - 1;
  for (let i = 0; i < tramos; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const t1 = tan(i);
    const t2 = tan((i + 1) % n);
    const l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 3;
    d += `C${f(p1[0] + t1[0] * l)},${f(p1[1] + t1[1] * l)} ${f(p2[0] - t2[0] * l)},${f(p2[1] - t2[1] * l)} ${f(p2[0])},${f(p2[1])}`;
  }
  return cerrada ? `${d}Z` : d;
}

const memoria = new WeakMap<Parte, string[]>();
/** Trazos SVG (`d`) de una parte, calculados una sola vez. */
export function trazos(parte: Parte): string[] {
  let r = memoria.get(parte);
  if (!r) { r = contornos(parte).map((c) => curva(c)); memoria.set(parte, r); }
  return r;
}

export interface Caja { x0: number; y0: number; x1: number; y1: number }
export function caja(partes: Parte[]): Caja | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of partes) for (const c of contornos(p)) for (const q of c) { xs.push(q[0]); ys.push(q[1]); }
  if (xs.length === 0) return null;
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

// ---------- Silueta ----------

export const SILUETA: Record<Vista, Parte[]> = (() => {
  const cabeza = centro([[100, 3], [112, 5], [118, 15], [120, 30], [117, 44], [110, 56], [100, 64]]);
  const cuello = centro([[100, 54], [89, 56], [87, 70], [85, 82], [100, 88]]);
  const brazo = par([[61, 90], [50, 87], [42, 93], [37, 108], [34, 130], [32, 152], [32, 172], [33, 190], [40, 200], [49, 198], [52, 186], [54, 168], [57, 150], [60, 130], [62, 114], [63, 100]]);
  const antebrazo = par([[33, 192], [27, 208], [23, 232], [24, 256], [26, 268], [40, 268], [42, 254], [45, 232], [48, 212], [50, 196], [44, 188]]);
  const mano = par([[26, 264], [22, 282], [21, 300], [24, 314], [30, 320], [36, 314], [38, 302], [44, 294], [46, 284], [42, 276], [41, 266]]);
  const pierna = par([
    [54, 232], [51, 256], [52, 286], [56, 320], [61, 350], [62, 370], [59, 396], [63, 422], [70, 446],
    [68, 458], [65, 476], [62, 488], [66, 495], [84, 496], [92, 489], [93, 476], [91, 458],
    [90, 446], [93, 420], [94, 392], [92, 366], [93, 350], [92, 320], [95, 288], [98, 262], [99, 246], [88, 236],
  ]);
  const torsoFrente = centro([[100, 78], [86, 80], [70, 84], [58, 90], [52, 100], [54, 116], [56, 128], [56, 142], [61, 158], [67, 176], [67, 194], [62, 212], [54, 230], [52, 244], [58, 258], [76, 266], [100, 270]]);
  const torsoEspalda = centro([[100, 78], [86, 80], [70, 84], [58, 90], [52, 100], [54, 116], [57, 130], [59, 146], [63, 162], [67, 178], [67, 196], [62, 212], [54, 230], [52, 246], [58, 260], [76, 268], [100, 272]]);
  return {
    frente: [pierna, mano, antebrazo, brazo, torsoFrente, cuello, cabeza],
    espalda: [pierna, mano, antebrazo, brazo, torsoEspalda, cuello, cabeza],
  };
})();

// ---------- Músculos ----------

/** Una capa: un músculo (o un grupo de formas que se resaltan juntas) en una vista. `musculo` vacío = solo decorado. */
export interface Capa { id: string; musculo?: string; partes: Parte[] }

const FRENTE: Capa[] = [
  { id: 'antebrazo-externo', partes: [par([[40, 196], [33, 214], [30, 240], [32, 258], [38, 252], [41, 230], [44, 208]])] },
  { id: 'antebrazo-flexores', partes: [par([[45, 198], [44, 220], [40, 246], [38, 262], [42, 262], [48, 236], [50, 212]])] },
  { id: 'deltoides medio', musculo: 'deltoides medio', partes: [par([[48, 90], [43, 94], [38, 106], [35, 122], [36, 136], [41, 130], [45, 118], [44, 104]])] },
  { id: 'deltoides anterior', musculo: 'deltoides anterior', partes: [par([[60, 91], [52, 89], [47, 93], [44, 104], [45, 118], [50, 128], [55, 122], [58, 108]])] },
  { id: 'bíceps', musculo: 'bíceps', partes: [par([[52, 128], [45, 136], [42, 154], [43, 172], [48, 178], [54, 170], [56, 152], [56, 136]])] },
  { id: 'braquial', musculo: 'braquial', partes: [par([[46, 170], [41, 180], [41, 192], [46, 196], [52, 190], [52, 178]])] },
  { id: 'trapecio superior', musculo: 'trapecio superior', partes: [par([[90, 64], [80, 72], [68, 82], [60, 90], [66, 92], [78, 86], [90, 80], [92, 70]])] },
  { id: 'pectoral mayor', musculo: 'pectoral mayor', partes: [par([[98, 96], [88, 92], [76, 92], [64, 96], [58, 104], [59, 114], [66, 124], [78, 132], [90, 140], [98, 142]])] },
  { id: 'oblicuos', musculo: 'oblicuos', partes: [par([[86, 148], [76, 146], [68, 152], [63, 168], [62, 188], [64, 206], [70, 220], [80, 226], [86, 224], [87, 200], [87, 172]])] },
  { id: 'abdominales', musculo: 'abdominales', partes: [
    par(bloque(87, 148, 98, 166)), par(bloque(89, 169, 98, 186)), par(bloque(89, 189, 98, 206)), par(bloque(90, 209, 98, 226)),
  ] },
  { id: 'tensor de la fascia lata', musculo: 'tensor de la fascia lata', partes: [par([[62, 226], [55, 232], [52, 248], [53, 266], [58, 270], [63, 256], [66, 238]])] },
  { id: 'flexores de cadera', musculo: 'flexores de cadera', partes: [par([[88, 230], [78, 228], [70, 236], [70, 250], [78, 258], [88, 254], [92, 242]])] },
  { id: 'aductores', musculo: 'aductores', partes: [par([[98, 258], [92, 262], [89, 284], [88, 312], [90, 330], [94, 326], [97, 298], [99, 272]])] },
  { id: 'cuádriceps', musculo: 'cuádriceps', partes: [
    par([[60, 262], [54, 274], [53, 296], [56, 322], [62, 342], [68, 338], [68, 312], [66, 284], [66, 268]]),
    par([[76, 244], [70, 258], [68, 286], [70, 316], [74, 336], [80, 336], [82, 312], [82, 282], [82, 258]]),
    par([[88, 296], [82, 308], [82, 330], [86, 344], [92, 342], [94, 326], [93, 306]]),
  ] },
  { id: 'rótula', partes: [par([[70, 342], [77, 338], [85, 342], [86, 352], [80, 360], [72, 358]])] },
  { id: 'tibial anterior', musculo: 'tibial anterior', partes: [par([[66, 368], [62, 382], [63, 406], [68, 432], [74, 442], [77, 430], [76, 404], [74, 382], [72, 368]])] },
  { id: 'estabilizadores del tobillo', musculo: 'estabilizadores del tobillo', partes: [par([[60, 392], [57, 410], [60, 430], [66, 446], [70, 440], [67, 422], [66, 402]])] },
];

const ESPALDA: Capa[] = [
  { id: 'antebrazo-posterior', partes: [par([[30, 196], [26, 230], [28, 262], [38, 262], [44, 236], [46, 206]])] },
  { id: 'tríceps', musculo: 'tríceps', partes: [par([[56, 100], [48, 104], [40, 120], [36, 146], [36, 172], [42, 182], [50, 176], [54, 152], [57, 126]])] },
  { id: 'deltoides medio', musculo: 'deltoides medio', partes: [par([[48, 90], [42, 96], [37, 108], [35, 124], [37, 136], [42, 130], [45, 118], [43, 104]])] },
  { id: 'deltoides posterior', musculo: 'deltoides posterior', partes: [par([[60, 92], [52, 90], [46, 94], [43, 106], [45, 120], [51, 126], [56, 116], [60, 102]])] },
  { id: 'trapecio superior', musculo: 'trapecio superior', partes: [par([[99, 60], [90, 62], [80, 70], [68, 80], [58, 88], [64, 94], [76, 90], [88, 86], [99, 84]])] },
  { id: 'trapecio medio', musculo: 'trapecio medio', partes: [par([[99, 86], [88, 88], [76, 92], [66, 96], [64, 104], [72, 112], [86, 116], [99, 120]])] },
  { id: 'trapecio inferior', musculo: 'trapecio inferior', partes: [par([[99, 122], [88, 118], [76, 114], [78, 126], [86, 142], [94, 158], [99, 166]])] },
  { id: 'romboides', musculo: 'romboides', partes: [par([[97, 124], [88, 126], [82, 136], [84, 150], [92, 156], [98, 150]])] },
  { id: 'manguito rotador', musculo: 'manguito rotador', partes: [
    par([[86, 102], [74, 104], [66, 112], [65, 126], [72, 134], [82, 130], [88, 118]]),
    par([[64, 114], [58, 122], [58, 134], [64, 138], [70, 132], [68, 122]]),
  ] },
  { id: 'dorsal ancho', musculo: 'dorsal ancho', partes: [par([[62, 124], [66, 142], [69, 162], [74, 182], [84, 194], [99, 200], [99, 182], [92, 166], [84, 148], [76, 134], [70, 126]])] },
  { id: 'erectores espinales', musculo: 'erectores espinales', partes: [par([[98, 130], [92, 134], [89, 156], [90, 184], [93, 210], [98, 226], [99, 200], [99, 160]])] },
  { id: 'glúteo medio', musculo: 'glúteo medio', partes: [par([[76, 214], [64, 220], [55, 232], [56, 242], [66, 240], [78, 232], [86, 224]])] },
  { id: 'glúteo mayor', musculo: 'glúteo mayor', partes: [par([[99, 228], [86, 224], [70, 228], [58, 240], [54, 258], [58, 276], [70, 286], [86, 284], [97, 272], [99, 252]])] },
  { id: 'glúteo menor', musculo: 'glúteo menor', partes: [par([[64, 236], [58, 244], [60, 254], [68, 250], [72, 242]])] },
  { id: 'rotadores externos de cadera', musculo: 'rotadores externos de cadera', partes: [par([[60, 262], [54, 270], [56, 282], [66, 284], [76, 282], [72, 270]])] },
  { id: 'isquiotibiales', musculo: 'isquiotibiales', partes: [
    par([[64, 290], [57, 304], [56, 326], [61, 346], [70, 348], [73, 324], [72, 298]]),
    par([[80, 292], [76, 316], [77, 342], [84, 348], [92, 338], [94, 312], [90, 292]]),
  ] },
  { id: 'sóleo', musculo: 'sóleo', partes: [par([[66, 396], [62, 410], [64, 430], [70, 448], [80, 450], [88, 440], [92, 416], [88, 396]])] },
  { id: 'gemelos', musculo: 'gemelos', partes: [
    par([[84, 366], [92, 372], [94, 396], [90, 420], [83, 430], [79, 408], [80, 380]]),
    par([[66, 366], [76, 368], [78, 394], [77, 420], [72, 426], [66, 408], [64, 384]]),
  ] },
  { id: 'estabilizadores del tobillo', musculo: 'estabilizadores del tobillo', partes: [
    par([[58, 404], [55, 420], [60, 440], [66, 452], [69, 444], [66, 424], [64, 408]]),
    par([[77, 436], [81, 436], [82, 456], [78, 458]]),
  ] },
];

export const CAPAS: Record<Vista, Capa[]> = { frente: FRENTE, espalda: ESPALDA };

/** Músculos que se pueden resaltar (con su región en cada vista). */
export const MUSCULOS: Record<string, { frente?: Parte[]; espalda?: Parte[] }> = (() => {
  const r: Record<string, { frente?: Parte[]; espalda?: Parte[] }> = {};
  for (const vista of ['frente', 'espalda'] as const) {
    for (const c of CAPAS[vista]) {
      if (!c.musculo) continue;
      (r[c.musculo] ??= {})[vista] = c.partes;
    }
  }
  return r;
})();

// ---------- Zonas (articulaciones y regiones) ----------

export type FormaZona = { tipo: 'c'; x: number; y: number; r: number } | { tipo: 'e'; x: number; y: number; rx: number; ry: number };
export interface ZonaDibujo { id: string; formas: FormaZona[] }
const c = (x: number, y: number, r: number): FormaZona => ({ tipo: 'c', x, y, r });
const e = (x: number, y: number, rx: number, ry: number): FormaZona => ({ tipo: 'e', x, y, rx, ry });
const ambos = (g: (lado: 1 | -1) => FormaZona): FormaZona[] => [g(-1), g(1)];
/** Posiciona en x un punto del lado izquierdo (x < 100) y su reflejo. */
const lr = (x: number) => (l: 1 | -1) => (l === -1 ? x : ANCHO - x);

export const ZONAS_DIBUJO: Record<Vista, ZonaDibujo[]> = {
  frente: [
    { id: 'z-cervical', formas: [c(100, 70, 12)] },
    { id: 'z-hombro', formas: ambos((l) => c(lr(50)(l), 100, 15)) },
    { id: 'z-codo', formas: ambos((l) => c(lr(40)(l), 192, 11)) },
    { id: 'z-muneca', formas: ambos((l) => c(lr(33)(l), 264, 9)) },
    { id: 'z-cadera', formas: ambos((l) => c(lr(58)(l), 240, 17)) },
    { id: 'z-ingle', formas: ambos((l) => e(lr(88)(l), 252, 9, 14)) },
    { id: 'z-rodilla', formas: ambos((l) => c(lr(77)(l), 352, 17)) },
    { id: 'z-rotula', formas: ambos((l) => c(lr(77)(l), 350, 9)) },
    { id: 'z-tobillo', formas: ambos((l) => c(lr(80)(l), 448, 11)) },
    { id: 'z-pie', formas: ambos((l) => e(lr(78)(l), 482, 14, 9)) },
  ],
  espalda: [
    { id: 'z-cervical', formas: [c(100, 68, 12)] },
    { id: 'z-hombro', formas: ambos((l) => c(lr(50)(l), 100, 15)) },
    { id: 'z-escapula', formas: ambos((l) => c(lr(80)(l), 118, 14)) },
    { id: 'z-dorsal', formas: [e(100, 138, 28, 16)] },
    { id: 'z-lumbar', formas: [e(100, 200, 26, 16)] },
    { id: 'z-codo', formas: ambos((l) => c(lr(40)(l), 192, 11)) },
    { id: 'z-muneca', formas: ambos((l) => c(lr(33)(l), 264, 9)) },
    { id: 'z-cadera', formas: ambos((l) => c(lr(58)(l), 244, 16)) },
    { id: 'z-isquiotibial', formas: ambos((l) => e(lr(76)(l), 318, 14, 30)) },
    { id: 'z-rodilla', formas: ambos((l) => c(lr(77)(l), 352, 15)) },
    { id: 'z-aquiles', formas: ambos((l) => e(lr(80)(l), 440, 5, 14)) },
    { id: 'z-tobillo', formas: ambos((l) => c(lr(80)(l), 452, 10)) },
    { id: 'z-pie', formas: ambos((l) => e(lr(78)(l), 484, 14, 9)) },
  ],
};

export const CENTRO_X = CENTRO;

// ---------- Consultas ----------

export type Nivel = 'principal' | 'secundario';

/** «deltoides» a secas es el hombro entero. */
const SINONIMOS: Record<string, string[]> = {
  deltoides: ['deltoides anterior', 'deltoides medio', 'deltoides posterior'],
};
const expandir = (nombres: string[]) => nombres.flatMap((n) => SINONIMOS[n] ?? [n]);

/** Músculos que no tienen región dibujada (para avisar en vez de callarlos). */
export function sinRegion(nombres: string[]): string[] {
  return expandir(nombres).filter((n) => !(n in MUSCULOS));
}

/** Qué resaltar: los principales y los secundarios (quien es ambos cuenta como principal). Solo músculos con región. */
export function resaltar(primarios: string[], secundarios: string[]): Record<string, Nivel> {
  const r: Record<string, Nivel> = {};
  for (const n of expandir(secundarios)) if (n in MUSCULOS) r[n] = 'secundario';
  for (const n of expandir(primarios)) if (n in MUSCULOS) r[n] = 'principal';
  return r;
}

/** Vista donde más se ve el trabajo (principal pesa el doble). Con empate, frente. */
export function vistaPrincipal(resaltados: Record<string, Nivel>): Vista {
  const peso = (vista: Vista) => Object.entries(resaltados)
    .reduce((s, [n, nivel]) => s + (MUSCULOS[n]?.[vista] ? (nivel === 'principal' ? 2 : 1) : 0), 0);
  return peso('espalda') > peso('frente') ? 'espalda' : 'frente';
}

export interface Recorte { x: number; y: number; w: number; h: number }
const ALTO_MAX = 250;
const ALTO_MIN = 120;
const MARGEN = 20;

/** Tramo de la figura que conviene mostrar en una miniatura: lo resaltado con margen, ni muy bajo ni muy alto. */
export function recorte(vista: Vista, resaltados: Record<string, Nivel>): Recorte {
  const capas = CAPAS[vista].filter((c) => c.musculo && resaltados[c.musculo]);
  const cajaDe = (cs: Capa[]) => caja(cs.flatMap((c) => c.partes));
  let cj = cajaDe(capas);
  if (!cj) return { x: 0, y: 0, w: ANCHO, h: ALTO };
  if (cj.y1 - cj.y0 + 2 * MARGEN > ALTO_MAX) {
    const principales = capas.filter((c) => resaltados[c.musculo!] === 'principal');
    cj = cajaDe(principales.length ? principales : capas)!;
  }
  let y0 = cj.y0 - MARGEN;
  let y1 = cj.y1 + MARGEN;
  const medio = (cj.y0 + cj.y1) / 2;
  if (y1 - y0 > ALTO_MAX) { y0 = medio - ALTO_MAX / 2; y1 = medio + ALTO_MAX / 2; }
  if (y1 - y0 < ALTO_MIN) { y0 = medio - ALTO_MIN / 2; y1 = medio + ALTO_MIN / 2; }
  if (y0 < 0) { y1 -= y0; y0 = 0; }
  if (y1 > ALTO) { y0 -= y1 - ALTO; y1 = ALTO; }
  const h = y1 - y0;
  const w = Math.min(ANCHO, Math.max(cj.x1 - cj.x0 + 2 * MARGEN, h * 0.7, 120));
  return { x: CENTRO - w / 2, y: y0, w, h };
}
