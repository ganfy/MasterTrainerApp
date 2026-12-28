import { MANO, marcoPie, type Esqueleto, type Vec } from '../figura';

/**
 * Manos y pies del muñeco, en cm. La mano tiene tres formas: abierta, en puño (agarra algo) y apoyada en el suelo; el
 * pie se dobla por la base de los dedos. Se dibujan con el contorno de la piel y unas pocas líneas (dedos, nudillos).
 */
export type FormaMano = 'abierta' | 'puno' | 'apoyo';

/** `[a lo largo, de lado]` en cm desde la muñeca; «de lado» positivo es el lado del pulgar (o el dorso, apoyada). */
interface Dibujo { contornos: Vec[][]; lineas: Vec[][] }

const ABIERTA: Dibujo = {
  contornos: [
    [[-1, 2.1], [1.6, 2.6], [4.6, 3.4], [7.6, 3.5], [11, 3.1], [14.4, 2.2], [16.4, 1.4], [17.3, 0.2], [16.9, -1.2], [15, -2.4], [12.2, -3.2], [8, -3.7], [4.4, -3.4], [1.4, -2.5], [-1, -2]],
    [[0.8, 1.6], [2.8, 3.6], [5.2, 5.2], [7.6, 6.2], [9, 6.1], [9.2, 5.1], [7.6, 4.2], [6.2, 2.8], [4, 1.2]],
  ],
  lineas: [
    [[8.4, 1.7], [11.6, 1.6], [15.8, 1.0]], [[8.4, -0.1], [12, -0.1], [16.6, -0.3]], [[8.2, -1.9], [11.6, -1.9], [15.2, -1.7]],
    [[2.4, 1.7], [4.8, 2.3], [6.6, 3.2]],
  ],
};

const PUNO: Dibujo = {
  contornos: [
    [[-1, 2.1], [1.2, 2.7], [3, 3.7], [5.4, 4.1], [7.6, 3.9], [8.9, 2.7], [9.3, 0.6], [9.1, -1.6], [8.2, -3.4], [6, -4], [3.4, -3.7], [1.2, -2.7], [-1, -2]],
  ],
  lineas: [
    // Los cuatro dedos doblados y el pulgar cruzado por delante.
    [[8.8, 1.9], [6.6, 2.0], [4.8, 1.7]], [[9.2, -0.1], [6.8, 0], [4.6, -0.1]], [[8.8, -2], [6.6, -1.9], [4.6, -1.9]],
    [[2, 2.9], [4.4, 2.5], [5.6, 1.1], [5.4, -0.7], [4.5, -0.6], [3.9, 0.7], [2.6, 1.2]],
  ],
};

/** Palma en el suelo: la muñeca queda unos 4 cm por encima y los dedos planos. */
const APOYO: Dibujo = {
  contornos: [
    [[-1.8, 1.4], [0.6, 2], [3.4, 1], [6.8, -0.4], [10.6, -1.5], [14.6, -2.2], [17, -2.7], [17.3, -3.4], [16.6, -4], [10, -4], [5, -3.9], [1, -4], [-1.6, -3.8], [-2.5, -2.2], [-2.4, 0]],
  ],
  lineas: [[[8.6, -1.2], [9, -2.4], [8.6, -3.4]], [[1.4, -1.6], [4.4, -2.2], [7.4, -3.4]]],
};

const DIBUJOS: Record<FormaMano, Dibujo> = { abierta: ABIERTA, puno: PUNO, apoyo: APOYO };

/** De cm de la mano al mundo. `lado`: hacia qué lado (±1) de la dirección de la mano queda el pulgar. */
export function marcoMano(e: Esqueleto, i: 0 | 1): (p: Vec) => Vec {
  const g = (e.manos[i].dir * Math.PI) / 180;
  const u: Vec = [Math.cos(g), Math.sin(g)];
  // De lado el pulgar va hacia delante (izquierda de la dirección hacia abajo); de frente y de espaldas, hacia fuera.
  const s = e.vista === 'frontal' && i === 1 ? -1 : 1;
  const m = e.brazos[i].extremo;
  return ([a, b]) => [m[0] + u[0] * a - u[1] * b * s, m[1] + u[1] * a + u[0] * b * s];
}

export function dibujoMano(e: Esqueleto, i: 0 | 1, agarra: boolean): { contornos: Vec[][]; lineas: Vec[][] } {
  const d = DIBUJOS[agarra ? 'puno' : e.manos[i].modo === 'apoyo' ? 'apoyo' : 'abierta'];
  const F = marcoMano(e, i);
  return { contornos: d.contornos.map((c) => c.map(F)), lineas: d.lineas.map((c) => c.map(F)) };
}

/** El pie de lado (cara externa), con el tobillo en el origen y la planta en −8. */
const PIE_LADO: Vec[] = [
  [-2.9, 2.6], [-3.2, -0.4], [-4.7, -2.4], [-6, -4.6], [-5.9, -6.6], [-4.6, -7.9], [-1.5, -8], [2.6, -7.7], [6.5, -7.6], [10, -7.9], [12.6, -8],
  [15.6, -7.9], [18.4, -8], [19.3, -7.2], [18.7, -6], [16.2, -5.3], [13, -4.6], [9.4, -3.2], [6, -1.2], [3.6, 0.8], [2.8, 2.6],
];

export function contornoPie(e: Esqueleto, i: 0 | 1): Vec[] {
  return PIE_LADO.map(marcoPie(e, i));
}

export const LARGO_MANO = MANO.largo;
