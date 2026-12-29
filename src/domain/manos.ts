import type { Vec } from './figura';

/**
 * La mano que agarra, dibujada de cerca y tal como la ves desde tus ojos. En cm, mano DERECHA, con la muñeca en el origen y
 * los dedos hacia arriba (y crece hacia arriba); la izquierda es su espejo. Hay tres dibujos, uno por agarre, porque lo que
 * se ve de la mano es distinto, y tiene que notarse sin leer nada: la palma va siempre en rosa y el pulgar, en ámbar.
 * - prono: el dorso claro, con los nudillos y los dedos que se pierden tras la barra; el pulgar asoma hacia dentro;
 * - supino: la palma, con sus líneas, y los dedos que vuelven hacia ti con sus uñas; el pulgar cierra por fuera;
 * - neutro: el canto del pulgar; el asa se ve de punta, entre el pulgar y el índice;
 * - canto: el lado del meñique, que es lo que enseña la mano en prono a quien te mira de lado.
 */
export type Orientacion = 'prono' | 'supino' | 'neutro';
export type CapaMano = {
  t: 'piel' | 'palma' | 'pulgar' | 'nudillo' | 'monte' | 'raya' | 'musculo' | 'tendon' | 'linea' | 'pliegue' | 'una' | 'sombra' | 'funde';
  d: string;
  /** Detrás de lo que se agarra. */
  detras?: boolean;
  /** Solo del antebrazo: no se dibuja cuando la mano va sobre un cuerpo que ya lo tiene. */
  ante?: boolean;
};

const n2 = (n: number) => Math.round(n * 100) / 100;
/** Cuánto se estira el antebrazo por debajo de la muñeca mientras se dibuja una mano (ver `manoDe`). */
let estira = 1;
/** La muñeca se estrecha hasta el ancho de la del cuerpo (ver `manoSuelta`). */
let afina = false;
const xy = (v: Vec) => (afina && v[1] < 1.5
  ? `${n2(Math.max(-2.7, Math.min(2.7, v[0])) * (0.76 + 0.24 * Math.max(0, v[1] / 1.5)))},${n2(-(v[1] < 0 ? v[1] * 0.3 : v[1]))}`
  : `${n2(v[0])},${n2(-(v[1] < 0 ? v[1] * estira : v[1]))}`);

/** Curva suave que pasa por los puntos (Catmull-Rom). */
function curva(p: Vec[], cerrada = false): string {
  const n = p.length, q = (i: number): Vec => (cerrada ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]);
  let d = `M${xy(p[0])}`;
  for (let i = 0; i < (cerrada ? n : n - 1); i++) {
    const [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    d += `C${xy([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${xy([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${xy(c)}`;
  }
  return cerrada ? `${d}Z` : d;
}

/** Dedo: una línea central con su grosor en cada punto y las dos puntas redondeadas. */
function dedo(centro: Vec[], r: number[]): Vec[] {
  const izq: Vec[] = [], der: Vec[] = [];
  const n = centro.length;
  const dirDe = (i: number): Vec => {
    const a = centro[Math.max(0, i - 1)], b = centro[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  centro.forEach((c, i) => {
    const [dx, dy] = dirDe(i);
    izq.push([c[0] - dy * r[i], c[1] + dx * r[i]]);
    der.push([c[0] + dy * r[i], c[1] - dx * r[i]]);
  });
  const punta = (i: number, s: 1 | -1): Vec[] => {
    const [dx, dy] = dirDe(i), c = centro[i], k = r[i];
    return [-0.7, 0, 0.7].map((g): Vec => { const co = Math.cos(g) * s, se = Math.sin(g) * s; return [c[0] + k * (dx * co + dy * se), c[1] + k * (dy * co - dx * se)]; });
  };
  return [...izq, ...punta(n - 1, 1), ...der.reverse(), ...punta(0, -1)];
}

const elipse = (c: Vec, a: number, b: number, g = 0): string => {
  const r = (g * Math.PI) / 180;
  return curva(Array.from({ length: 10 }, (_, i): Vec => {
    const t = (i * 2 * Math.PI) / 10, x = a * Math.cos(t), y = b * Math.sin(t);
    return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)];
  }), true);
};

/** Altura del centro de lo que se agarra, por encima de la muñeca. */
export const EJE_AGARRE = { prono: 8.9, supino: 8.7, neutro: 7.7, canto: 7.7 } as const;
/** Hasta dónde se dibuja el antebrazo por debajo de la muñeca. */
const FONDO = -13;

function prono(): CapaMano[] {
  // Nudillos (índice, medio, anular, meñique) y hasta dónde asoma cada dedo antes de doblarse al otro lado de la barra.
  const nud: Vec[] = [[-3.1, 8.3], [-1.05, 8.9], [1, 8.6], [2.95, 7.7]];
  const fin: Vec[] = [[-3.25, 11.2], [-1.1, 11.9], [1.1, 11.6], [3.15, 10.4]];
  const g = [1.08, 1.12, 1.06, 0.94];
  const capas: CapaMano[] = [
    { t: 'pulgar', detras: true, d: curva(dedo([[-1.9, 2.6], [-4.4, 4.7], [-5.5, 7], [-5.3, 9.4], [-4.3, 11.2]], [1.3, 1.36, 1.24, 1.14, 0.95]), true) },
    { t: 'piel', d: curva([[-3.9, FONDO], [-3.7, -8], [-2.95, -2.6], [-2.75, 0], [-3.25, 1.8], [-4.35, 4.1], [-4.5, 5.6], [-4.05, 7.2], [-3.9, 8.6], [-2.4, 9.6], [-1, 9.9], [1.2, 9.6], [3, 8.8], [3.95, 7.7], [3.85, 5], [3.05, 1.9], [2.75, 0], [3, -2.6], [3.9, -8], [4.1, FONDO]], true) },
    // Extensores del antebrazo: vientres que acaban en tendón antes de la muñeca.
    { t: 'musculo', ante: true, d: curva([[-3.7, FONDO], [-3.4, -8.5], [-2.5, -4.6], [-1.9, -3.4], [-1.7, -5], [-1.75, -9], [-1.6, FONDO]], true) },
    { t: 'musculo', ante: true, d: curva([[-1.4, FONDO], [-1.5, -8.6], [-0.9, -4.4], [0, -3], [0.9, -4.4], [1.35, -8.6], [1.4, FONDO]], true) },
    { t: 'musculo', ante: true, d: curva([[1.7, FONDO], [1.65, -8.6], [1.8, -4.8], [2.2, -3.4], [2.75, -5], [3.55, -8.6], [3.85, FONDO]], true) },
    // Primer interóseo, entre el pulgar y el índice.
    { t: 'sombra', d: curva([[-2.75, 2.2], [-3.9, 4.3], [-3.9, 6.2], [-3.3, 7.4], [-2.75, 6], [-2.4, 3.8]], true) },
  ];
  const haz: Vec[] = [[-0.75, 0.4], [-0.25, 0.4], [0.3, 0.4], [0.8, 0.3]];
  nud.forEach((k, i) => capas.push({ t: 'tendon', d: curva([[haz[i][0] * 0.9, -3.6], haz[i], [(haz[i][0] + k[0]) / 2, 4.6], [k[0], k[1] - 0.4]]) }));
  capas.push({ t: 'tendon', d: curva([[2, -3.4], [2.25, 0.2], [2.35, 1.6]]) }, { t: 'tendon', d: curva([[-1.9, -3.6], [-2.05, 0], [-1.9, 1.5]]) });
  // El retináculo, la correa que sujeta los tendones en la muñeca.
  capas.push({ t: 'pliegue', d: curva([[-2.75, 0.5], [0, 0.95], [2.75, 0.5]]) }, { t: 'pliegue', d: curva([[-2.75, -0.5], [0, -0.1], [2.75, -0.5]]) });
  for (const i of [3, 0, 2, 1]) {
    capas.push({ t: 'piel', d: curva(dedo([nud[i], [(nud[i][0] + fin[i][0]) / 2, (nud[i][1] + fin[i][1]) / 2], fin[i]], [g[i], g[i] * 1.02, g[i] * 0.9]), true) });
    capas.push({ t: 'sombra', d: elipse([nud[i][0], nud[i][1] - 0.05], g[i] * 0.78, g[i] * 0.7) });
    capas.push({ t: 'nudillo', d: curva([[nud[i][0] - g[i] * 0.82, nud[i][1] - 0.15], [nud[i][0] - g[i] * 0.45, nud[i][1] - 0.78], [nud[i][0] + g[i] * 0.45, nud[i][1] - 0.78], [nud[i][0] + g[i] * 0.82, nud[i][1] - 0.15]]) });
    capas.push({ t: 'linea', d: curva([[fin[i][0] - g[i] * 0.55, fin[i][1] + 0.1], [fin[i][0], fin[i][1] + 0.32], [fin[i][0] + g[i] * 0.55, fin[i][1] + 0.1]]) });
    capas.push({ t: 'linea', d: curva([[fin[i][0] - g[i] * 0.45, fin[i][1] - 0.3], [fin[i][0], fin[i][1] - 0.1], [fin[i][0] + g[i] * 0.45, fin[i][1] - 0.3]]) });
  }
  return capas;
}

function supino(): CapaMano[] {
  // La palma entera hacia ti; los dedos vuelven por delante de la barra. El pulgar queda a la derecha, por fuera.
  const nudillo: Vec[] = [[3, 11], [0.95, 11.6], [-1.1, 11.3], [-3.05, 10.2]];
  const punta: Vec[] = [[2.45, 6.9], [0.75, 6.5], [-1.05, 6.4], [-2.75, 6.3]];
  const g = [1.04, 1.08, 1.03, 0.92];
  const capas: CapaMano[] = [
    { t: 'piel', detras: true, d: curva([[4.1, FONDO], [3.9, -8], [3, -2.6], [2.75, 0], [3.4, 1.4], [4.3, 3.4], [4.3, 5.6], [4, 7.4], [3.8, 9], [0, 9.6], [-3.6, 8.8], [-4.1, 7], [-4, 4], [-3.3, 1.4], [-2.75, 0], [-3, -2.6], [-3.9, -8], [-4.1, FONDO]], true) },
    { t: 'musculo', detras: true, ante: true, d: curva([[3.8, FONDO], [3.5, -8.4], [2.5, -4.2], [1.9, -3], [1.55, -5], [1.6, -9], [1.5, FONDO]], true) },
    { t: 'musculo', detras: true, ante: true, d: curva([[1.2, FONDO], [1.25, -8.4], [0.8, -4.6], [0.1, -3.2], [-0.6, -4.6], [-1.2, -8.4], [-1.3, FONDO]], true) },
    { t: 'musculo', detras: true, ante: true, d: curva([[-1.6, FONDO], [-1.55, -8.4], [-1.7, -4.8], [-2.1, -3.2], [-2.7, -5], [-3.5, -8.4], [-3.8, FONDO]], true) },
    // Palmar largo y flexores de la muñeca.
    { t: 'tendon', detras: true, d: curva([[0.1, -3.4], [0.05, -1], [0, 0.6]]) },
    { t: 'tendon', detras: true, d: curva([[1.6, -3.2], [1.5, -1], [1.5, 0.4]]) },
    { t: 'tendon', detras: true, d: curva([[-2, -3.2], [-2, -1], [-1.9, 0.4]]) },
    // La palma, y en ella la eminencia del meñique.
    { t: 'palma', detras: true, d: curva([[-2.55, 0.75], [0, 0.95], [2.6, 0.75], [3.5, 2], [4, 3.8], [4, 6], [3.6, 8.6], [0, 9.2], [-3.4, 8.4], [-3.8, 6.8], [-3.7, 4], [-3.1, 1.7]], true) },
    { t: 'monte', detras: true, d: curva([[-1.1, 1.3], [-2.4, 1.1], [-3.3, 2.8], [-3.4, 5], [-2.6, 5.7], [-1.6, 4.4], [-0.9, 2.7]], true) },
    { t: 'pliegue', detras: true, d: curva([[-2.6, 0.35], [0, 0.6], [2.6, 0.35]]) },
    { t: 'pliegue', detras: true, d: curva([[-2.75, -0.55], [0, -0.3], [2.75, -0.55]]) },
  ];
  for (const i of [3, 2, 1, 0]) {
    const a = nudillo[i], b = punta[i], m = (k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const raya = (k: number, w: number): CapaMano => ({ t: 'linea', d: curva([[m(k)[0] - g[i] * w, m(k)[1]], [m(k)[0], m(k)[1] - 0.18], [m(k)[0] + g[i] * w, m(k)[1]]]) });
    capas.push({ t: 'piel', d: curva(dedo([a, m(0.3), m(0.62), b], [g[i] * 0.98, g[i], g[i] * 0.96, g[i] * 0.86]), true) });
    capas.push(raya(0.42, 0.6), raya(0.5, 0.5));
    capas.push({ t: 'sombra', d: elipse([a[0], a[1] - 0.15], g[i] * 0.62, g[i] * 0.5) });
    capas.push({ t: 'una', d: elipse([b[0], b[1] + 0.12], g[i] * 0.58, g[i] * 0.78, 4) });
  }
  // La eminencia del pulgar, con la línea de la vida que la rodea, y el pulgar, que cierra por fuera del índice.
  capas.push(
    { t: 'pulgar', d: curva(dedo([[2.9, 2.6], [4.7, 4.3], [5.75, 6.5], [5.75, 8.8], [4.75, 10.6]], [1.1, 1.32, 1.26, 1.18, 0.98]), true) },
    { t: 'monte', d: curva([[0.7, 1.2], [2.4, 0.95], [3.6, 2], [4.5, 3.7], [4.3, 4.9], [3.2, 5], [1.7, 4.4], [0.7, 2.9]], true) },
    { t: 'raya', d: curva([[0.25, 1.5], [0.2, 3.1], [1.2, 4.7], [3, 5.55]]) },
    { t: 'raya', d: curva([[-3.4, 4.6], [-1.6, 5], [0.4, 5.2], [2.4, 5.7]]) },
    { t: 'linea', d: curva([[4.7, 7.9], [5.7, 7.65], [6.75, 7.95]]) }, { t: 'linea', d: curva([[4.75, 7.5], [5.7, 7.25], [6.8, 7.5]]) },
    { t: 'una', d: elipse([5.1, 10.25], 0.55, 0.85, 26) },
  );
  return capas;
}

function neutro(): CapaMano[] {
  // Desde arriba: el dorso a la derecha, los dedos dan la vuelta por delante y el pulgar cierra por la izquierda.
  return [
    // El dedo medio asoma por debajo del índice.
    { t: 'piel', detras: true, d: curva(dedo([[2.45, 8.4], [1.6, 11.4], [-0.6, 12.5], [-3, 11.2], [-3.4, 8.8]], [1.1, 1.12, 1.05, 1, 0.9]), true) },
    { t: 'piel', detras: true, d: curva([[-3.3, FONDO], [-3.1, -8], [-2.3, -2.6], [-2.1, 0], [-2.2, 1.4], [-2.1, 3], [-2.2, 5], [-1.4, 6.2], [0, 6], [1, 7], [1.4, 8.6], [2.9, 9], [3.6, 7.6], [3.4, 4.6], [2.7, 1.8], [2.3, 0], [2.5, -2.6], [3.3, -8], [3.5, FONDO]], true) },
    // Braquiorradial y extensores del pulgar: el canto del antebrazo que mira hacia ti.
    { t: 'musculo', ante: true, detras: true, d: curva([[-2.9, FONDO], [-2.7, -8.4], [-1.7, -4], [-1, -3], [-0.7, -5], [-0.5, -9], [-0.6, FONDO]], true) },
    { t: 'musculo', ante: true, detras: true, d: curva([[-0.3, FONDO], [-0.2, -8.4], [0.1, -4.4], [0.7, -2.8], [1.3, -4.6], [1.8, -8.6], [1.7, FONDO]], true) },
    { t: 'musculo', ante: true, detras: true, d: curva([[2, FONDO], [2.05, -8.4], [1.9, -4.6], [2.2, -3.6], [2.7, -6], [3.2, FONDO]], true) },
    // Primer interóseo: el músculo entre el pulgar y el índice.
    { t: 'sombra', detras: true, d: curva([[0.6, 1.7], [1.9, 2.6], [2.8, 5.2], [2.6, 7.4], [1.5, 6.8], [0.3, 5], [-0.2, 3.2]], true) },
    { t: 'tendon', detras: true, d: curva([[-0.9, -3.4], [-0.95, -1], [-0.9, 0.3]]) },
    { t: 'tendon', detras: true, d: curva([[0.2, -3], [0.12, -1], [0.1, 0.3]]) },
    { t: 'tendon', detras: true, d: curva([[1.5, -3.8], [1.6, 0.4], [2.6, 4], [3, 7]]) },
    { t: 'pliegue', d: curva([[-2.05, 0.3], [0, 0.65], [2.25, 0.3]]) },
    // Índice: nudillo, vuelta por delante del asa y yema hacia la palma.
    { t: 'piel', d: curva(dedo([[2.7, 7.4], [2.5, 9.6], [0.8, 11], [-1.4, 10.8], [-2.8, 9.4], [-2.9, 8]], [1.18, 1.14, 1.08, 1.02, 0.96, 0.84]), true) },
    { t: 'sombra', d: elipse([2.65, 7.6], 0.75, 0.75) },
    { t: 'linea', d: curva([[1.55, 11.45], [1.2, 10.8], [1.1, 10]]) }, { t: 'linea', d: curva([[1.15, 11.6], [0.8, 10.95], [0.75, 10.1]]) },
    { t: 'linea', d: curva([[-1.9, 11.4], [-1.7, 10.7], [-1.2, 10]]) },
    // Pulgar, por encima de todo, con la uña mirando hacia ti.
    { t: 'pulgar', d: curva(dedo([[-1, 1.8], [-2.05, 4], [-3.2, 6.4], [-3, 8.9], [-1.7, 10.6]], [1.25, 1.38, 1.24, 1.14, 0.94]), true) },
    { t: 'tendon', d: curva([[-0.95, -1.4], [-0.95, 0.4], [-1.5, 2.6], [-2.7, 5], [-3.2, 6.6]]) }, { t: 'tendon', d: curva([[0.12, -1.4], [0.1, 0.3], [-0.4, 1.9], [-1.7, 4]]) },
    { t: 'linea', d: curva([[-4.1, 7.3], [-3.2, 7.45], [-2.3, 7.1]]) }, { t: 'linea', d: curva([[-4.05, 6.9], [-3.2, 7.05], [-2.35, 6.7]]) },
    { t: 'una', d: elipse([-2.05, 10.05], 0.62, 0.92, -36) },
  ];
}

/** De lado, en prono: el canto del meñique. El dorso queda a la izquierda y la palma, a la derecha; el pulgar, al otro lado, no se ve. */
function canto(): CapaMano[] {
  return [
    // El anular asoma por debajo del meñique.
    { t: 'piel', detras: true, d: curva(dedo([[-2.45, 8.4], [-1.6, 11.6], [0.7, 12.6], [3, 11.3], [3.5, 8.9]], [1.05, 1.08, 1.02, 0.96, 0.88]), true) },
    { t: 'piel', detras: true, d: curva([[-3.5, FONDO], [-3.3, -8], [-2.4, -2.6], [-2.2, 0], [-2.6, 1.8], [-3.3, 4.6], [-3.6, 7.4], [-2.9, 8.8], [-1.4, 8.6], [-1, 7], [0.2, 6], [1.6, 6.2], [3, 5.6], [3.5, 3.6], [3, 1.6], [2.2, 0], [2.4, -2.6], [3.2, -8], [3.4, FONDO]], true) },
    { t: 'musculo', detras: true, ante: true, d: curva([[-3, FONDO], [-2.8, -8.4], [-1.8, -4], [-1.1, -3], [-0.8, -5], [-0.4, -9], [-0.4, FONDO]], true) },
    { t: 'musculo', detras: true, ante: true, d: curva([[0.1, FONDO], [0.2, -8.4], [0.5, -4.4], [1.1, -2.8], [1.8, -4.6], [2.8, -8.6], [2.9, FONDO]], true) },
    // La palma, de canto: la eminencia del meñique.
    { t: 'palma', detras: true, d: curva([[1.5, 0.8], [2.4, 1], [3.05, 2.2], [3.35, 3.8], [2.9, 5.4], [2, 5.9], [1.5, 4.6], [1.35, 2.6]], true) },
    { t: 'tendon', detras: true, d: curva([[-1.2, -3.4], [-1.3, 0.2], [-1.9, 4], [-2.5, 7]]) },
    { t: 'tendon', detras: true, d: curva([[1.1, -3], [1.1, -1], [1.2, 0.6]]) },
    { t: 'pliegue', detras: true, d: curva([[-2.1, 0.3], [0, 0.6], [2.1, 0.3]]) },
    // El meñique: nudillo en el dorso, vuelta alrededor de lo que agarra y yema contra la palma.
    { t: 'piel', d: curva(dedo([[-2.7, 7.3], [-2.55, 9.5], [-0.9, 10.9], [1.3, 10.7], [2.75, 9.3], [2.85, 7.6]], [1.1, 1.08, 1.02, 0.98, 0.92, 0.82]), true) },
    { t: 'sombra', d: elipse([-2.65, 7.5], 0.72, 0.72) },
    { t: 'nudillo', d: curva([[-3.6, 6.9], [-3.1, 6.35], [-2.4, 6.35], [-1.8, 6.9]]) },
    { t: 'linea', d: curva([[-1.6, 11.45], [-1.25, 10.7], [-1.15, 9.95]]) }, { t: 'linea', d: curva([[-1.2, 11.6], [-0.85, 10.85], [-0.8, 10.05]]) },
    { t: 'linea', d: curva([[1.85, 11.3], [1.6, 10.6], [1.1, 9.9]]) },
    { t: 'una', d: elipse([3.2, 8.15], 0.36, 0.68, 4) },
  ];
}

/** La palma apoyada: el dorso, con los dedos estirados y algo separados. */
function apoyada(): CapaMano[] {
  const nud: Vec[] = [[-2.9, 8.4], [-0.95, 9], [1.05, 8.7], [2.9, 7.7]];
  const fin: Vec[] = [[-4.3, 15.4], [-1.25, 17.1], [1.75, 16.2], [4.7, 13.1]];
  const g = [1.02, 1.05, 1, 0.88];
  const base = prono();
  const capas: CapaMano[] = [
    { t: 'pulgar', d: curva(dedo([[-1.6, 2.4], [-3.9, 4.5], [-5.6, 6.7], [-6.9, 9.2]], [1.4, 1.35, 1.12, 0.92]), true) },
    { t: 'una', d: elipse([-6.75, 9], 0.55, 0.8, 28) },
    ...base.filter((c) => !c.detras).slice(0, 5),
  ];
  nud.forEach((k, i) => {
    const m = (t: number): Vec => [k[0] + (fin[i][0] - k[0]) * t, k[1] + (fin[i][1] - k[1]) * t];
    const l = Math.hypot(fin[i][0] - k[0], fin[i][1] - k[1]), n: Vec = [(fin[i][1] - k[1]) / l, -(fin[i][0] - k[0]) / l];
    const pliegue = (t: number, w: number): CapaMano => { const c = m(t); return { t: 'linea', d: curva([[c[0] - n[0] * g[i] * w, c[1] - n[1] * g[i] * w], [c[0] - n[1] * 0.18, c[1] + n[0] * 0.18], [c[0] + n[0] * g[i] * w, c[1] + n[1] * g[i] * w]]) }; };
    capas.push({ t: 'piel', d: curva(dedo([m(-0.05), m(0.3), m(0.55), m(0.78), m(1)], [g[i], g[i] * 0.95, g[i], g[i] * 0.9, g[i] * 0.78]), true) });
    capas.push({ t: 'funde', d: elipse([k[0], k[1] - 0.75], g[i] * 0.92, 0.85) }, { t: 'sombra', d: elipse(k, g[i] * 0.66, g[i] * 0.55) });
    capas.push(pliegue(0.53, 0.55), pliegue(0.58, 0.55), pliegue(0.8, 0.45));
    capas.push({ t: 'una', d: elipse(m(0.96), g[i] * 0.5, g[i] * 0.72, (Math.atan2(n[1], n[0]) * 180) / Math.PI) });
  });
  return [...capas, ...base.filter((c) => c.t === 'tendon' || c.t === 'pliegue')];
}

export type DibujoMano = Orientacion | 'canto' | 'apoyada';
const DIBUJOS: Record<DibujoMano, () => CapaMano[]> = { prono, supino, neutro, canto, apoyada };
const hechas = new Map<string, CapaMano[]>();

/** La mano con `antebrazo` cm dibujados por debajo de la muñeca: los vientres quedan hacia el codo y los tendones, hacia la mano. */
export function manoDe(o: DibujoMano, antebrazo = -FONDO): CapaMano[] {
  const largo = Math.max(4, Math.round(antebrazo * 2) / 2), clave = `${o}${largo}`;
  let m = hechas.get(clave);
  if (!m) {
    estira = largo / -FONDO;
    m = DIBUJOS[o]();
    estira = 1;
    hechas.set(clave, m);
  }
  return m;
}

/** La mano sin su antebrazo, con la muñeca del ancho de la del cuerpo: para ponerla en el brazo de un muñeco. */
export function manoSuelta(o: DibujoMano): CapaMano[] {
  const clave = `${o}suelta`;
  let m = hechas.get(clave);
  if (!m) {
    afina = true;
    m = DIBUJOS[o]().filter((c) => !c.ante);
    afina = false;
    hechas.set(clave, m);
  }
  return m;
}
