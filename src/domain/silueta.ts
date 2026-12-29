import { LARGO, pie, type Esqueleto, type Vec } from './figura';
import { aplastar, bultoDe } from './cuerpo/blando';
import { troncoDe } from './cuerpo/rig';
import { contornoPie, dibujoMano } from './cuerpo/extremidades';

/**
 * Silueta anatómica del muñeco: en vez de cápsulas, cada segmento se dibuja con un perfil de anchos (muslo con el
 * cuádriceps delante y los isquiotibiales detrás, pantorrilla con el gemelo, tronco con glúteo, abdomen y pecho…).
 * Los perfiles van en centímetros sobre el eje del hueso; el ancho no se estira cuando el hueso se acorta por la
 * perspectiva. Sobre la silueta se marcan los músculos que trabajan, con las mismas regiones del perfil.
 *
 * Es un dibujo esquemático con proporciones genéricas: sirve para leer el movimiento, no es anatomía exacta.
 */

/** [posición a lo largo del hueso (0 = base, 1 = punta), ancho de un lado, ancho del otro] en cm. */
type Perfil = ReadonlyArray<readonly [number, number, number]>;

// ---------- Perfiles ----------
// Vista lateral: el primer ancho es la cara anterior (delante) y el segundo la posterior.
export const MUSLO_L: Perfil = [[0, 7.4, 8.2], [0.12, 7.9, 8.1], [0.3, 8.1, 7.5], [0.5, 7.5, 6.7], [0.7, 6.5, 5.8], [0.87, 5.3, 4.9], [1, 5.1, 4.6]];
export const PIERNA_L: Perfil = [[0, 4.5, 4.7], [0.1, 4.1, 5.8], [0.25, 3.7, 6.2], [0.42, 3.2, 5.0], [0.6, 2.8, 3.5], [0.8, 2.4, 2.5], [1, 2.5, 2.6]];
export const BRAZO_L: Perfil = [[-0.17, 2.6, 2.6], [-0.09, 4.4, 4.4], [0, 5.0, 5.0], [0.18, 4.9, 4.8], [0.42, 3.8, 4.2], [0.66, 3.4, 3.6], [0.86, 2.9, 3.0], [1, 2.7, 2.8]];
export const ANTEBRAZO_L: Perfil = [[0, 2.8, 2.9], [0.2, 3.3, 3.1], [0.45, 2.8, 2.6], [0.8, 2.0, 1.9], [1, 1.8, 1.7]];
// Vista frontal: el primer ancho es la cara externa (lateral) y el segundo la interna (medial).
export const MUSLO_F: Perfil = [[0, 5.4, 5.2], [0.06, 6.9, 6.3], [0.15, 7.5, 6.3], [0.35, 6.9, 5.5], [0.6, 5.9, 4.7], [0.85, 4.7, 4.3], [1, 4.5, 4.3]];
export const PIERNA_F: Perfil = [[0, 4.3, 4.3], [0.12, 4.5, 5.1], [0.28, 4.3, 5.2], [0.5, 3.5, 3.8], [0.75, 2.5, 2.7], [1, 2.2, 2.4]];
export const BRAZO_F: Perfil = [[-0.17, 2.4, 2.0], [-0.09, 4.6, 3.2], [0, 5.4, 4.0], [0.2, 4.9, 3.7], [0.5, 3.8, 3.4], [0.8, 3.1, 2.9], [1, 2.8, 2.7]];
export const ANTEBRAZO_F: Perfil = [[0, 2.8, 2.7], [0.25, 3.2, 3.0], [0.6, 2.5, 2.3], [1, 1.8, 1.7]];

/** Tronco de lado (u: 0 = cadera, 1 = hombro, sobre la columna; v en cm, positivo hacia delante). */
export const TRONCO_DELANTE: ReadonlyArray<readonly [number, number]> = [
  [-0.07, 5.8], [0.04, 7.8], [0.22, 7.4], [0.44, 7.8], [0.56, 9.6], [0.64, 10.8], [0.73, 10.0], [0.81, 8.2], [0.92, 7.0], [1.02, 5.6], [1.07, 3.6],
];
export const TRONCO_DETRAS: ReadonlyArray<readonly [number, number]> = [
  [-0.13, -4.6], [-0.06, -10.2], [0.05, -10.8], [0.16, -9.4], [0.29, -7.4], [0.45, -7.6], [0.62, -9.0], [0.8, -9.2], [0.95, -7.4], [1.03, -5.6], [1.07, -3.8],
];
/** Tronco de frente: medio ancho (cm) a cada altura. */
export const TRONCO_FRENTE: ReadonlyArray<readonly [number, number]> = [
  [-0.12, 0.8], [-0.085, 5.2], [-0.04, 11.6], [0.0, 15.4], [0.05, 15.9], [0.12, 15.0], [0.22, 12.2], [0.34, 10.4], [0.5, 10.9], [0.66, 12.2], [0.82, 13.0], [0.92, 13.6], [0.98, 12.2], [1.02, 8.6], [1.055, 5.2], [1.07, 3.9],
];

// ---------- Geometría ----------

const suma = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const resta = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const esc = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];
const largo = (a: Vec) => Math.hypot(a[0], a[1]) || 1e-6;
const unidad = (a: Vec): Vec => esc(a, 1 / largo(a));
/** Giro de 90° antihorario. */
const izq = (a: Vec): Vec => [-a[1], a[0]];

/** Sistema local de un segmento: punto a lo largo (u de 0 a 1) desplazado `v` cm hacia el lado «positivo». */
interface Marco { en: (u: number, v: number) => Vec }

function marcoRecto(a: Vec, b: Vec, positivo: Vec | 'izq' | 'der'): Marco {
  const d = resta(b, a);
  const l = largo(d);
  const t = esc(d, 1 / l);
  let n = izq(t);
  if (positivo === 'der') n = esc(n, -1);
  else if (positivo !== 'izq' && n[0] * positivo[0] + n[1] * positivo[1] < 0) n = esc(n, -1);
  return { en: (u, v) => suma(suma(a, esc(d, u)), esc(n, v)) };
}

/** El tronco, con la curva de la columna y lo que ceden la piel y los músculos: `v` hacia delante (de lado) o a la derecha (de frente). */
const marcoTronco = (e: Esqueleto): Marco => { const T = troncoDe(e); return { en: (u, v) => T([v, u * LARGO.tronco]) }; };

/** Interpolación suave de un perfil en `u` (columna 1 o 2). */
export function anchoEn(p: Perfil | ReadonlyArray<readonly [number, number]>, u: number, col = 1): number {
  if (u <= p[0][0]) return p[0][col] as number;
  for (let i = 1; i < p.length; i++) {
    if (u <= p[i][0]) {
      const k = (u - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      const s = k * k * (3 - 2 * k);
      return (p[i - 1][col] as number) + ((p[i][col] as number) - (p[i - 1][col] as number)) * s;
    }
  }
  return p[p.length - 1][col] as number;
}

const n1 = (n: number) => Math.round(n * 10) / 10;
/** Del mundo (altura hacia arriba) a la pantalla (y hacia abajo). */
const P = (v: Vec) => `${n1(v[0])},${n1(-v[1])}`;

/** Trazo cerrado y suave por una lista de puntos (Catmull-Rom convertido a Bézier). */
export function curvaCerrada(pts: Vec[]): string {
  const n = pts.length;
  if (n < 3) return '';
  let d = `M${P(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1: Vec = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Vec = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d + 'Z';
}

/** Trazo abierto y suave. */
export function curvaAbierta(pts: Vec[]): string {
  const n = pts.length;
  if (n < 2) return '';
  let d = `M${P(pts[0])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const c1: Vec = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Vec = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d;
}

const circulo = (c: Vec, r: number) => {
  const [x, y] = [n1(c[0]), n1(-c[1])];
  return `M${n1(x - r)},${y}a${r},${r} 0 1 0 ${n1(2 * r)},0a${r},${r} 0 1 0 ${n1(-2 * r)},0Z`;
};

/** Contorno de un segmento con perfil: un lado de base a punta y el otro de vuelta. */
function contorno(m: Marco, p: Perfil, u0 = 0, u1 = 1, pasos = 10): Vec[] {
  const ida: Vec[] = [];
  const vuelta: Vec[] = [];
  for (let i = 0; i <= pasos; i++) {
    const u = u0 + ((u1 - u0) * i) / pasos;
    ida.push(m.en(u, anchoEn(p, u, 1)));
    vuelta.push(m.en(u, -anchoEn(p, u, 2)));
  }
  return [...ida, ...vuelta.reverse()];
}

// ---------- Músculos ----------

export type NivelMusculo = 'principal' | 'secundario';
type Seg = 'muslo' | 'pierna' | 'tronco' | 'brazo' | 'antebrazo';
/**
 * Región de un músculo en el perfil de un segmento: tramo `u` y franja `v` como fracción del ancho
 * (positivo = cara anterior en vista lateral, cara externa en vista frontal; negativo = el otro lado).
 * Con `ambos`, en vista frontal se marca en los dos lados del cuerpo.
 */
interface Region { seg: Seg; u: [number, number]; v: [number, number] }
type Vistas = { L?: Region[]; F?: Region[]; D?: Region[] };

const R = (seg: Seg, u: [number, number], v: [number, number]): Region => ({ seg, u, v });

/** Dónde se ve cada músculo: de lado (L), de frente (F) y de espaldas (D). */
export const REGIONES: Record<string, Vistas> = {
  'cuádriceps': { L: [R('muslo', [0.08, 0.92], [0.12, 0.94])], F: [R('muslo', [0.06, 0.9], [-0.5, 0.86])] },
  'isquiotibiales': { L: [R('muslo', [0.06, 0.94], [-0.94, -0.18])], D: [R('muslo', [0.08, 0.92], [-0.6, 0.7])] },
  'glúteo mayor': { L: [R('tronco', [-0.13, 0.17], [-0.95, -0.35])], D: [R('tronco', [-0.1, 0.17], [0.06, 0.92])] },
  'glúteo medio': { L: [R('tronco', [0.02, 0.22], [-0.55, 0.15])], F: [R('tronco', [-0.02, 0.2], [0.62, 0.96])], D: [R('tronco', [0.1, 0.24], [0.45, 0.95])] },
  'glúteo menor': { L: [R('tronco', [0.03, 0.18], [-0.35, 0.2])], F: [R('tronco', [0.0, 0.16], [0.7, 0.96])] },
  'tensor de la fascia lata': { L: [R('tronco', [-0.02, 0.12], [0.05, 0.5]), R('muslo', [0, 0.3], [-0.2, 0.3])], F: [R('muslo', [0, 0.3], [0.55, 0.95])] },
  'rotadores externos de cadera': { L: [R('tronco', [-0.04, 0.08], [-0.7, -0.2])], D: [R('tronco', [-0.04, 0.06], [0.2, 0.85])] },
  'aductores': { L: [R('muslo', [0.04, 0.6], [-0.15, 0.3])], F: [R('muslo', [0.04, 0.72], [-0.96, -0.45])], D: [R('muslo', [0.04, 0.6], [-0.96, -0.6])] },
  'flexores de cadera': { L: [R('tronco', [-0.05, 0.16], [0.3, 0.9]), R('muslo', [0, 0.18], [0.3, 0.9])], F: [R('tronco', [-0.06, 0.12], [0.25, 0.6])] },
  'gemelos': { L: [R('pierna', [0.04, 0.5], [-0.95, -0.12])], F: [R('pierna', [0.08, 0.46], [-0.96, -0.55])], D: [R('pierna', [0.04, 0.5], [-0.9, 0.9])] },
  'sóleo': { L: [R('pierna', [0.36, 0.8], [-0.9, -0.05])], F: [R('pierna', [0.42, 0.74], [-0.96, -0.58]), R('pierna', [0.42, 0.74], [0.6, 0.96])], D: [R('pierna', [0.42, 0.8], [-0.8, 0.8])] },
  'tibial anterior': { L: [R('pierna', [0.06, 0.72], [0.18, 0.94])], F: [R('pierna', [0.08, 0.66], [0.0, 0.55])] },
  'estabilizadores del tobillo': { L: [R('pierna', [0.55, 0.95], [-0.5, 0.5])], F: [R('pierna', [0.5, 0.92], [0.3, 0.95])], D: [R('pierna', [0.6, 0.95], [-0.6, 0.6])] },
  'abdominales': { L: [R('tronco', [0.06, 0.52], [0.45, 0.95])], F: [R('tronco', [0.04, 0.6], [-0.36, 0.36])] },
  'oblicuos': { L: [R('tronco', [0.14, 0.56], [-0.15, 0.5])], F: [R('tronco', [0.12, 0.6], [0.45, 0.92])] },
  'erectores espinales': { L: [R('tronco', [0.05, 0.6], [-0.92, -0.45])], D: [R('tronco', [0.08, 0.66], [-0.3, 0.3])] },
  'dorsal ancho': { L: [R('tronco', [0.4, 0.86], [-0.85, -0.05])], F: [R('tronco', [0.5, 0.8], [0.84, 0.98])], D: [R('tronco', [0.36, 0.86], [0.2, 0.96])] },
  'redondo mayor': { L: [R('tronco', [0.76, 0.92], [-0.8, -0.3])], D: [R('tronco', [0.78, 0.9], [0.55, 0.92])] },
  'romboides': { L: [R('tronco', [0.68, 0.94], [-0.95, -0.6])], D: [R('tronco', [0.68, 0.92], [0.05, 0.38])] },
  'trapecio medio': { L: [R('tronco', [0.72, 0.96], [-0.95, -0.55])], D: [R('tronco', [0.76, 0.98], [0.05, 0.62])] },
  'trapecio inferior': { L: [R('tronco', [0.5, 0.8], [-0.95, -0.6])], D: [R('tronco', [0.5, 0.82], [0.05, 0.4])] },
  'trapecio superior': { L: [R('tronco', [0.92, 1.06], [-0.9, 0.1])], F: [R('tronco', [0.9, 1.04], [0.3, 0.72])], D: [R('tronco', [0.9, 1.06], [0.08, 0.75])] },
  'manguito rotador': { L: [R('tronco', [0.8, 0.96], [-0.9, -0.4])], D: [R('tronco', [0.8, 0.94], [0.38, 0.8])] },
  'pectoral mayor': { L: [R('tronco', [0.62, 0.94], [0.3, 0.95])], F: [R('tronco', [0.66, 0.92], [0.08, 0.72])] },
  'deltoides': { L: [R('brazo', [0, 0.4], [-0.95, 0.95])], F: [R('brazo', [0, 0.4], [-0.6, 0.96])], D: [R('brazo', [0, 0.4], [-0.6, 0.96])] },
  'deltoides anterior': { L: [R('brazo', [0, 0.38], [0.1, 0.95])], F: [R('brazo', [0, 0.38], [-0.7, 0.3])] },
  'deltoides medio': { L: [R('brazo', [0, 0.36], [-0.5, 0.5])], F: [R('brazo', [0, 0.38], [0.2, 0.96])], D: [R('brazo', [0, 0.38], [0.2, 0.96])] },
  'deltoides posterior': { L: [R('brazo', [0, 0.38], [-0.95, -0.1])], D: [R('brazo', [0, 0.38], [-0.7, 0.3])] },
  'bíceps': { L: [R('brazo', [0.3, 0.9], [0.12, 0.95])], F: [R('brazo', [0.3, 0.88], [-0.55, 0.45])] },
  'braquial': { L: [R('brazo', [0.55, 0.94], [-0.1, 0.55])], F: [R('brazo', [0.6, 0.94], [0.4, 0.9])] },
  'tríceps': { L: [R('brazo', [0.22, 0.92], [-0.95, -0.12])], F: [R('brazo', [0.25, 0.85], [-0.96, -0.6])], D: [R('brazo', [0.22, 0.9], [-0.55, 0.55])] },
  'antebrazo': { L: [R('antebrazo', [0.05, 0.75], [-0.9, 0.9])], F: [R('antebrazo', [0.05, 0.72], [-0.85, 0.85])], D: [R('antebrazo', [0.05, 0.72], [-0.85, 0.85])] },
};

/** Músculos que se pueden marcar sobre el muñeco. */
export const MUSCULOS_DIBUJABLES = Object.keys(REGIONES);

/** Una región con forma de huso: los dos bordes se juntan en los extremos para que no quede un rectángulo. */
function huso(m: Marco, r: Region, ancho: (u: number, lado: 1 | -1) => number): Vec[] {
  const pasos = 9;
  const [a, b] = r.u;
  const [v0, v1] = r.v;
  const medio = (v0 + v1) / 2;
  const borde = (f: number, u: number): number => (f >= 0 ? f * ancho(u, 1) : f * ancho(u, -1));
  const ida: Vec[] = [];
  const vuelta: Vec[] = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const u = a + (b - a) * t;
    const s = Math.pow(Math.sin(Math.PI * t), 0.55);
    ida.push(m.en(u, borde(medio + (v1 - medio) * s, u)));
    vuelta.push(m.en(u, borde(medio + (v0 - medio) * s, u)));
  }
  return [...ida, ...vuelta.reverse()];
}

// ---------- Resultado ----------

export interface FormaMusculo { musculo: string; nivel: NivelMusculo; d: string }

/** Un grupo se rellena como una sola pieza (contorno común), y encima van sus líneas y sus músculos. */
export interface Grupo {
  id: string;
  lejano: boolean;
  formas: string[];
  lineas: string[];
  /** Líneas finas de la mano (dedos, nudillos), encima de todo. */
  detalles?: string[];
  musculos: FormaMusculo[];
}

export interface Silueta { grupos: Grupo[] }

interface Segmento { seg: Seg; m: Marco; perfil: Perfil | null; ancho: (u: number, lado: 1 | -1) => number }

function segmentoRecto(e: Esqueleto, i: 0 | 1, seg: Exclude<Seg, 'tronco'>, a: Vec, b: Vec, perfil: Perfil, positivo: Vec | 'izq' | 'der'): Segmento {
  const recto = marcoRecto(a, b, positivo), f = bultoDe(e, seg, i), A = aplastar(e, seg === 'brazo' || seg === 'antebrazo' ? i : undefined);
  const m: Marco = { en: (u, v) => A(recto.en(u, v * f(u, v >= 0 ? 1 : -1))) };
  return { seg, m, perfil, ancho: (u, lado) => anchoEn(perfil, u, lado === 1 ? 1 : 2) };
}

function musculosDe(segs: Segmento[], vista: 'L' | 'F' | 'D', resaltados: Record<string, NivelMusculo>): FormaMusculo[] {
  const r: FormaMusculo[] = [];
  const orden = Object.entries(resaltados).sort((x, y) => (x[1] === y[1] ? 0 : x[1] === 'secundario' ? -1 : 1));
  for (const [musculo, nivel] of orden) {
    const regiones = REGIONES[musculo]?.[vista] ?? [];
    for (const reg of regiones) {
      for (const s of segs) {
        if (s.seg !== reg.seg) continue;
        r.push({ musculo, nivel, d: curvaCerrada(huso(s.m, reg, s.ancho)) });
        // El tronco de frente o de espaldas es uno solo: la región se repite en el otro lado.
        if (s.seg === 'tronco' && vista !== 'L' && Math.abs(reg.v[0] + reg.v[1]) > 1e-6) {
          const espejo: Region = { ...reg, v: [-reg.v[1], -reg.v[0]] };
          r.push({ musculo, nivel, d: curvaCerrada(huso(s.m, espejo, s.ancho)) });
        }
      }
    }
  }
  return r;
}

/** Pie de frente: del tobillo al suelo, un poco más ancho abajo y con la punta algo hacia fuera. */
function pieFrontal(tob: Vec, punta: Vec, lado: 1 | -1, empeine?: number, abre = 0): Vec[] {
  const x = tob[0];
  // Mirado desde arriba se ve el empeine entero: el mismo contorno, más largo.
  const suelo = empeine ? tob[1] - empeine : Math.min(punta[1] - 1, tob[1] - 7), alto = empeine ? empeine / 8 : 1;
  // `f` positivo va hacia fuera: el maléolo externo queda más bajo que el interno y el dedo gordo, por dentro.
  const en = (f: number, h: number): Vec => [x + (f + abre * (1 - h / 9)) * lado * Math.sign(alto), suelo + h * alto];
  return [en(-2.6, 9), en(-3.1, 7.4), en(-3.0, 5), en(-3.7, 2.8), en(-3.9, 0.9), en(-2.9, 0), en(0.6, 0), en(3.6, 0), en(5.0, 0.7), en(4.7, 2.2), en(3.4, 4.4), en(3.2, 6.6), en(2.7, 9)];
}

/** Cabeza de perfil (centro en la cabeza; mira hacia el lado `delante`). */
function cabezaLateral(centro: Vec, eje: Vec, delante: Vec): Vec[] {
  const en = (u: number, v: number) => suma(suma(centro, esc(eje, u)), esc(delante, v));
  return [
    en(9.4, -0.6), en(7.6, -5.6), en(2.8, -8.4), en(-2.6, -7.6), en(-6.2, -4.6), en(-7.8, -1.2), en(-9.2, 2.6),
    en(-9.4, 5.6), en(-7.6, 7.2), en(-5.2, 7.8), en(-3.8, 7.4), en(-2.6, 8.0), en(-0.9, 8.8), en(0.4, 7.7),
    en(2.6, 7.6), en(5.6, 6.6), en(8.4, 3.6),
  ];
}

function cabezaFrontal(centro: Vec, eje: Vec, lateral: Vec): Vec[] {
  const en = (u: number, v: number) => suma(suma(centro, esc(eje, u)), esc(lateral, v));
  return [en(9.8, 0), en(8.6, 5.4), en(4.4, 7.6), en(-0.6, 7.6), en(-4.6, 6.4), en(-7.6, 3.8), en(-9.4, 0), en(-7.6, -3.8), en(-4.6, -6.4), en(-0.6, -7.6), en(4.4, -7.6), en(8.6, -5.4)];
}

/**
 * La silueta completa del esqueleto. `espalda`: en vista frontal, la persona se ve de espaldas (cambian los
 * músculos visibles, no la geometría).
 */
export function silueta(e: Esqueleto, resaltados: Record<string, NivelMusculo> = {}, espalda = false, agarra = false): Silueta {
  const frontal = e.vista === 'frontal';
  const vistaM: 'L' | 'F' | 'D' = frontal ? (espalda ? 'D' : 'F') : 'L';
  const grupos: Grupo[] = [];
  const midCadera: Vec = esc(suma(e.cadera[0], e.cadera[1]), 0.5);
  const midHombro: Vec = e.base;
  const ejeTronco = unidad(resta(midHombro, midCadera));

  // ----- Piernas -----
  const pierna = (i: 0 | 1): Grupo => {
    const cad = e.cadera[i];
    const rod = e.piernas[i].articulacion;
    const tob = e.piernas[i].extremo;
    // La cara externa gira con el hueso: a la izquierda de su dirección en el lado derecho de la pantalla y a la derecha en el otro.
    const fuera = frontal && i === 1 ? 'der' : 'izq';
    const segs = [
      segmentoRecto(e, i, 'muslo', cad, rod, frontal ? MUSLO_F : MUSLO_L, fuera),
      segmentoRecto(e, i, 'pierna', rod, tob, frontal ? PIERNA_F : PIERNA_L, fuera),
    ];
    const f = pie(e, i);
    const lado: 1 | -1 = i === 0 ? 1 : -1;
    const formas = [
      curvaCerrada(contorno(segs[0].m, segs[0].perfil!)),
      curvaCerrada(contorno(segs[1].m, segs[1].perfil!)),
      // La cabeza del muslo redondea la unión con la pelvis al abrir o levantar la pierna.
      ...(frontal ? [circulo(cad, 6.6)] : []),
      circulo(rod, frontal ? 4.4 : 4.8),
      circulo(tob, 2.6),
      curvaCerrada(frontal ? pieFrontal(tob, f.punta, lado, e.empeine?.[i], e.abre?.[i]) : contornoPie(e, i)),
    ];
    const lineas: string[] = [];
    const ms = segs[0].m;
    const ps = segs[1].m;
    if (frontal) {
      // Bordes del recto femoral y rótula.
      lineas.push(curvaAbierta([ms.en(0.12, 1.6), ms.en(0.5, 2.6), ms.en(0.84, 1.6)]));
      lineas.push(curvaAbierta([ms.en(0.18, -2.4), ms.en(0.55, -1.6), ms.en(0.86, -2.6)]));
      lineas.push(curvaAbierta([ms.en(0.93, -2.2), ms.en(1.0, -2.6), ps.en(0.04, -1.6), ps.en(0.06, 1.6), ms.en(1.0, 2.4), ms.en(0.93, 2.0)]));
      lineas.push(curvaAbierta([ps.en(0.12, -0.4), ps.en(0.5, 0.2), ps.en(0.82, 0.4)]));
    } else {
      // Cintilla iliotibial, borde del gemelo, rótula y tibia.
      lineas.push(curvaAbierta([ms.en(0.14, -1.6), ms.en(0.5, -0.8), ms.en(0.92, -0.4)]));
      lineas.push(curvaAbierta([ms.en(0.62, 4.6), ms.en(0.86, 4.4), ms.en(1.0, 3.4)]));
      lineas.push(curvaAbierta([ps.en(0.06, -2.4), ps.en(0.26, -2.0), ps.en(0.5, -1.0)]));
      lineas.push(curvaAbierta([ps.en(0.08, 2.4), ps.en(0.5, 1.6), ps.en(0.86, 1.2)]));
    }
    return { id: `pierna${i}`, lejano: e.lejano[i], formas, lineas, musculos: musculosDe(segs, vistaM, resaltados) };
  };

  // ----- Brazos -----
  const brazo = (i: 0 | 1): Grupo => {
    const hom = e.hombro[i];
    const codo = e.brazos[i].articulacion;
    const mano = e.brazos[i].extremo;
    const fuera = frontal && i === 1 ? 'der' : 'izq';
    const segs = [
      segmentoRecto(e, i, 'brazo', hom, codo, frontal ? BRAZO_F : BRAZO_L, fuera),
      segmentoRecto(e, i, 'antebrazo', codo, mano, frontal ? ANTEBRAZO_F : ANTEBRAZO_L, fuera),
    ];
    const dibujo = dibujoMano(e, i, agarra);
    const formas = [
      circulo(hom, 4.7),
      curvaCerrada(contorno(segs[0].m, segs[0].perfil!, -0.17, 1, 12)),
      curvaCerrada(contorno(segs[1].m, segs[1].perfil!)),
      circulo(codo, 2.8),
      ...dibujo.contornos.map(curvaCerrada),
    ];
    const lineas = [curvaAbierta([segs[0].m.en(0.36, -1.6), segs[0].m.en(0.4, 0.6), segs[0].m.en(0.34, 2.8)])];
    return { id: `brazo${i}`, lejano: e.lejano[i], formas, lineas, detalles: dibujo.lineas.map(curvaAbierta), musculos: musculosDe(segs, vistaM, resaltados) };
  };

  /** De frente: la piel que une el costado, el hombro y el brazo (pectoral por delante, dorsal y redondo por detrás). */
  const axila = (i: 0 | 1): Vec[] => {
    const s = i === 0 ? 1 : -1;
    const M = marcoTronco(e);
    const T = (u: number, v: number) => M.en(u, v * s);
    const h = e.hombro[i];
    const codo = e.brazos[i].articulacion;
    const B = marcoRecto(h, codo, i === 1 ? 'der' : 'izq');
    const k = Math.min(1, largo(resta(codo, h)) / LARGO.brazo);
    // El pliegue de la axila: del costado al brazo, más alto en el brazo cuanto más levantado está.
    const a = T(0.74, 12.4), b = B.en(0.4 * k, -2.8);
    const c = B.en(0.12 * k, -3.6);
    const pliegue: Vec = [(a[0] + b[0]) * 0.42 + c[0] * 0.16, (a[1] + b[1]) * 0.42 + c[1] * 0.16];
    return [T(1.03, 4), T(1.055, 7), T(1.03, 11), B.en(-0.1, 0.6), B.en(0.06 * k, 2.6), B.en(0.24 * k, 0.4), b, pliegue, a, T(0.58, 10.7), T(0.62, 6)];
  };

  // ----- Tronco -----
  const tronco = (): Grupo => {
    let m: Marco;
    let pts: Vec[];
    let ancho: (u: number, lado: 1 | -1) => number;
    const lineas: string[] = [];
    const formasExtra: string[] = [];
    if (frontal) {
      m = marcoTronco(e);
      const der = TRONCO_FRENTE.map(([u, w]) => m.en(u, w));
      const izqL = TRONCO_FRENTE.map(([u, w]) => m.en(u, -w)).reverse();
      pts = [...der, ...izqL];
      ancho = (u) => anchoEn(TRONCO_FRENTE, u, 1);
      for (const i of [0, 1] as const) formasExtra.push(curvaCerrada(axila(i)));
      if (!espalda) {
        lineas.push(curvaAbierta([m.en(0.08, 0), m.en(0.58, 0)]));
        for (const u of [0.3, 0.42]) lineas.push(curvaAbierta([m.en(u, -3.4), m.en(u + 0.01, 0), m.en(u, 3.4)]));
        for (const s of [1, -1]) {
          lineas.push(curvaAbierta([m.en(0.74, s * 1.4), m.en(0.6, s * 4.6), m.en(0.62, s * 9.4), m.en(0.72, s * 11.2)]));
          lineas.push(curvaAbierta([m.en(0.98, s * 2.2), m.en(0.99, s * 7), m.en(0.96, s * 11.8)]));
          lineas.push(curvaAbierta([m.en(-0.08, s * 2.6), m.en(0.02, s * 6.8), m.en(0.14, s * 11.4)]));
        }
      } else {
        lineas.push(curvaAbierta([m.en(-0.06, 0), m.en(0.98, 0)]));
        for (const s of [1, -1]) {
          lineas.push(curvaAbierta([m.en(0.17, s * 1.0), m.en(0.06, s * 7), m.en(-0.08, s * 10)]));
          lineas.push(curvaAbierta([m.en(0.86, s * 3.2), m.en(0.7, s * 6.6), m.en(0.82, s * 10.6)]));
        }
      }
    } else {
      m = marcoTronco(e);
      const delante = TRONCO_DELANTE.map(([u, v]) => m.en(u, v));
      const detras = TRONCO_DETRAS.map(([u, v]) => m.en(u, v)).reverse();
      pts = [...delante, ...detras];
      ancho = (u, lado) => (lado === 1 ? anchoEn(TRONCO_DELANTE, u) : -anchoEn(TRONCO_DETRAS, u));
      // Pliegue del glúteo, borde del pecho, oblicuo y escápula.
      lineas.push(curvaAbierta([m.en(0.17, -9.0), m.en(0.08, -5.6), m.en(-0.06, -4.4), m.en(-0.12, -3.6)]));
      lineas.push(curvaAbierta([m.en(0.56, 8.8), m.en(0.55, 6.2), m.en(0.62, 3.4)]));
      lineas.push(curvaAbierta([m.en(0.18, 4.4), m.en(0.34, 1.4), m.en(0.52, 1.0)]));
      lineas.push(curvaAbierta([m.en(0.66, -6.4), m.en(0.78, -6.8), m.en(0.9, -5.4)]));
    }
    const seg: Segmento = { seg: 'tronco', m, perfil: null, ancho };
    return { id: 'tronco', lejano: false, formas: [curvaCerrada(pts), ...formasExtra], lineas, musculos: musculosDe([seg], vistaM, resaltados) };
  };

  // ----- Cuello y cabeza -----
  const cabeza = (): Grupo => {
    const eje = unidad(resta(e.cabeza, e.cuello));
    const base = frontal ? midHombro : e.hombro[0];
    const cuelloM = marcoRecto(suma(base, esc(ejeTronco, -2)), e.cabeza, frontal ? 'izq' : 'der');
    const cuello = frontal
      ? contorno(cuelloM, [[0, 4.8, 4.8], [0.3, 3.1, 3.1], [1, 3.0, 3.0]], 0, 0.62, 4)
      : contorno(cuelloM, [[0, 4.6, 4.6], [0.35, 3.2, 3.4], [1, 3.2, 3.4]], 0, 0.8, 4);
    // De lado, «delante» es el lado derecho de la dirección cuello → cabeza (la nariz).
    const delante: Vec = [eje[1], -eje[0]];
    const forma = frontal ? cabezaFrontal(e.cabeza, eje, izq(eje)) : cabezaLateral(e.cabeza, eje, delante);
    const lineas: string[] = [];
    if (!frontal) {
      const oreja = suma(suma(e.cabeza, esc(eje, -0.6)), esc(delante, -1.8));
      lineas.push(curvaAbierta([suma(oreja, esc(eje, 1.8)), suma(oreja, esc(delante, -1.4)), suma(oreja, esc(eje, -2))]));
    }
    return { id: 'cabeza', lejano: false, formas: [curvaCerrada(cuello), curvaCerrada(forma)], lineas, musculos: [] };
  };

  // De espaldas, las manos que quedan delante del pecho las tapa el tronco.
  const delante = (i: 0 | 1): boolean => espalda && delanteDelPecho(e, i);
  if (frontal) {
    const b = [0, 1] as const;
    grupos.push(pierna(0), pierna(1), ...b.filter(delante).map(brazo), tronco(), cabeza(), ...b.filter((i) => !delante(i)).map(brazo));
  } else {
    // De lado: primero lo lejano (pierna y brazo del otro lado), luego la pierna cercana, el tronco, la cabeza y el brazo cercano.
    grupos.push(pierna(1), brazo(1), pierna(0), tronco(), cabeza(), brazo(0));
  }
  return { grupos };
}

/** De frente o de espaldas: la mano queda a la altura del tronco y dentro de su ancho (a menos de `ancho` cm del centro y de `techo` cm sobre la cadera). */
export function delanteDelPecho(e: Esqueleto, i: 0 | 1, ancho = 13, techo = 56): boolean {
  const m = e.brazos[i].extremo, c = esc(suma(e.cadera[0], e.cadera[1]), 0.5);
  const t = unidad(resta(e.base, c)), alto = (m[0] - c[0]) * t[0] + (m[1] - c[1]) * t[1];
  return alto > 8 && alto < techo && Math.abs((m[0] - c[0]) * t[1] - (m[1] - c[1]) * t[0]) < ancho;
}
