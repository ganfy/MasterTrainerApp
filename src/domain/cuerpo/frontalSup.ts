import { almohadilla, puntos as P } from './geometria';
import type { Pieza } from './tipos';

/**
 * Tronco, cuello, cabeza, brazo, antebrazo y mano de FRENTE. Tronco: `(u, s)` con u de la cadera (0) al hombro (1) y s del eje
 * (0) al borde del cuerpo (1); `sim` dibuja las dos mitades. Brazo y antebrazo: u a lo largo del hueso y s +1 = borde externo,
 * −1 = interno. Cuello: u de la base (0) a la nuca (1). Cabeza y mano: cm de la pose de referencia (`sis: 'cm'`).
 */

/** Los cuatro tramos del recto abdominal: entre las intersecciones tendinosas (lo blanco entre ellos). */
const RECTO: Array<[number, number, number, number]> = [
  [0.03, 0.2, 0.065, 0.54], [0.218, 0.33, 0.065, 0.62], [0.348, 0.448, 0.065, 0.64], [0.466, 0.56, 0.065, 0.64],
];

export const SUPERIOR_F: Pieza[] = [
  // ----- Cadera -----
  { id: 'gluteo-medio', m: 'glúteo medio', t: 'm', h: ['torso', 'muslo', 6, -2], sim: true, p: P('-0.02,0.58 0.04,0.92 0.16,1 0.26,0.86 0.22,0.62 0.12,0.5') },

  // ----- Tronco: hueso y pared abdominal -----
  { id: 'esternon', t: 't', h: 'torso', p: P('0.985,-0.075 0.98,0.075 0.9,0.062 0.8,0.05 0.66,0.045 0.58,0 0.66,-0.045 0.8,-0.05 0.9,-0.062') },
  { id: 'oblicuo-externo', m: 'oblicuos', t: 'm', h: 'torso', sim: true, p: P('0.56,0.64 0.5,0.8 0.44,0.96 0.32,1.02 0.2,0.98 0.12,0.88 0.07,0.74 0.05,0.62 0.14,0.62 0.3,0.63 0.46,0.62') },
  { id: 'fibras-oblicuo', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.52,0.7 0.4,0.82 0.28,0.9') },
  { id: 'fibras-oblicuo-2', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.46,0.66 0.34,0.76 0.2,0.82') },
  { id: 'fibras-oblicuo-3', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.36,0.64 0.24,0.72 0.12,0.76') },
  ...RECTO.map(([u0, u1, s0, s1], i): Pieza => ({ id: `recto-${i}`, m: 'abdominales', t: 'm', h: 'torso', sim: true, p: almohadilla(u0, u1, s0, s1, 0.02, 0.16) })),
  { id: 'ombligo', t: 'r', abierta: true, h: 'torso', p: P('0.205,-0.03 0.195,0 0.205,0.03') },
  { id: 'linea-alba', t: 't', h: 'torso', p: P('0.58,-0.035 0.58,0.035 0.3,0.032 0.0,0.03 0.0,-0.03 0.3,-0.032') },

  { id: 'dorsal-ancho-borde', m: 'dorsal ancho', t: 'm', h: 'torso', sim: true, p: P('0.74,0.9 0.7,1.0 0.55,1.04 0.42,1.0 0.46,0.9 0.6,0.86') },

  // ----- Tronco: serrato anterior (cinco dígitos sobre las costillas) -----
  ...[0, 1, 2, 3, 4].map((i): Pieza => {
    const u = 0.745 - i * 0.052;
    return { id: `serrato-${i}`, t: 'm', h: 'torso', sim: true, p: P(`${u + 0.03},1.01 ${u + 0.005},0.9 ${u - 0.018},0.8 ${u - 0.05},0.775 ${u - 0.06},0.83 ${u - 0.04},0.93 ${u - 0.012},1.01`) };
  }),

  // ----- Tronco: pectoral mayor (haz clavicular y haz esternocostal) -----
  { id: 'pecho-clavicular', m: 'pectoral mayor', t: 'm', h: 'torso', sim: true, p: P('0.955,0.1 0.962,0.38 0.95,0.68 0.915,0.98 0.88,1.12 0.83,1.06 0.8,0.8 0.8,0.45 0.84,0.14') },
  { id: 'pecho-esternocostal', m: 'pectoral mayor', t: 'm', h: 'torso', sim: true, p: P('0.85,0.09 0.89,0.45 0.895,0.82 0.87,1.08 0.8,1.1 0.74,0.97 0.69,0.83 0.63,0.66 0.585,0.45 0.565,0.26 0.575,0.1 0.68,0.07') },
  { id: 'fibras-pecho', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.8,0.12 0.82,0.55 0.85,1.0') },
  { id: 'fibras-pecho-2', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.7,0.1 0.74,0.5 0.8,0.95') },
  { id: 'fibras-pecho-3', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.62,0.12 0.67,0.45 0.75,0.8') },

  // ----- Hombro y cuello -----
  { id: 'clavicula', t: 't', h: 'torso', sim: true, p: P('0.975,0.08 0.99,0.35 0.995,0.72 0.985,1.1 0.97,1.26 0.95,1.24 0.955,1.1 0.962,0.75 0.958,0.36 0.95,0.1') },
  { id: 'trapecio-superior', m: 'trapecio superior', t: 'm', h: 'torso', sim: true, p: P('1.075,0.52 1.055,0.72 1.03,0.96 1.0,1.2 0.985,1.27 0.975,1.05 0.98,0.78 0.99,0.5 1.03,0.36') },
  { id: 'esternocleidomastoideo', t: 'm', h: 'cuello', sim: true, p: P('-0.12,0.1 -0.05,0.32 0.3,0.44 0.62,0.62 0.98,0.86 1.06,0.82 1.0,0.62 0.7,0.4 0.4,0.2 0.12,0.06') },
  { id: 'trapecio-cuello', m: 'trapecio superior', t: 'm', h: 'cuello', sim: true, p: P('-0.4,1.0 -0.35,1.2 0.0,1.28 0.4,1.1 0.35,0.95 0.0,0.92') },

  // ----- Brazo (u: hombro → codo; s: +externo, −interno) -----
  { id: 'deltoides-medio', m: 'deltoides medio', t: 'm', h: 'brazo', p: P('-0.2,0.15 -0.22,0.6 -0.12,0.98 0.08,1.04 0.3,0.92 0.43,0.58 0.4,0.22 0.3,0.08 0.1,0.02') },
  { id: 'deltoides-anterior', m: 'deltoides anterior', t: 'm', h: 'brazo', p: P('-0.16,-0.58 -0.05,-0.95 0.12,-0.92 0.28,-0.7 0.4,-0.3 0.4,0.1 0.2,0.16 0.0,0.1 -0.14,-0.1') },
  { id: 'fibras-deltoides', t: 'l', abierta: true, h: 'brazo', p: P('-0.05,0.3 0.15,0.4 0.34,0.34') },
  { id: 'biceps', m: 'bíceps', t: 'm', h: 'brazo', p: P('0.22,0.25 0.2,-0.3 0.3,-0.62 0.52,-0.75 0.74,-0.6 0.88,-0.2 0.82,0.15 0.6,0.4 0.38,0.42') },
  { id: 'surco-biceps', t: 'l', abierta: true, h: 'brazo', p: P('0.3,-0.1 0.5,-0.15 0.75,-0.1') },
  { id: 'braquial', m: 'braquial', t: 'm', h: 'brazo', p: P('0.45,0.96 0.4,0.5 0.52,0.4 0.7,0.45 0.9,0.62 0.97,0.85 0.8,1.0') },
  { id: 'triceps-lateral', m: 'tríceps', t: 'm', h: 'brazo', p: P('0.2,1.02 0.26,0.78 0.42,0.62 0.5,0.8 0.4,1.02') },
  { id: 'triceps-largo', m: 'tríceps', t: 'm', h: 'brazo', p: P('0.25,-0.8 0.3,-1.0 0.55,-1.03 0.8,-0.97 0.86,-0.8 0.6,-0.74') },
  { id: 'tendon-biceps', t: 't', h: 'brazo', p: P('0.8,-0.14 0.86,-0.02 0.98,0.0 1.06,-0.06 1.0,-0.2 0.9,-0.2') },

  // ----- Antebrazo (u: codo → muñeca; s: +radial, −cubital) -----
  { id: 'braquiorradial', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('-0.04,0.7 -0.02,0.2 0.14,0.06 0.34,0.3 0.5,0.62 0.55,0.8 0.38,0.96 0.15,0.98') },
  { id: 'pronador-redondo', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.02,0.12 0.04,-0.18 0.16,-0.5 0.34,-0.5 0.36,-0.2 0.26,0.1 0.14,0.18') },
  { id: 'flexores', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.2,0.02 0.2,-0.6 0.38,-0.85 0.62,-0.74 0.76,-0.42 0.72,-0.02 0.55,0.26 0.36,0.32') },
  { id: 'tendones-muneca', t: 't', h: 'antebrazo', p: P('0.72,-0.5 0.74,0.05 0.86,0.3 1.04,0.3 1.04,-0.45 0.9,-0.58') },
  { id: 'tendon-muneca-1', t: 'l', abierta: true, h: 'antebrazo', p: P('0.82,-0.3 0.95,-0.3 1.04,-0.3') },

  // ----- Mano (cm; muñeca en x = 17, y = 2) -----
  { id: 'eminencia-tenar', t: 'm', sis: 'cm', h: 'mano', p: P('15.9,1.4 17.3,1.6 18.4,0.2 18.2,-1.4 17.2,-1.8 16.2,-0.4') },
  { id: 'dedo-mano-1', t: 'r', abierta: true, sis: 'cm', h: 'mano', p: P('15.7,-1.8 15.6,-3.4 15.7,-5.2') },
  { id: 'dedo-mano-2', t: 'r', abierta: true, sis: 'cm', h: 'mano', p: P('16.8,-1.9 16.8,-3.6 16.9,-5.6') },
  { id: 'dedo-mano-3', t: 'r', abierta: true, sis: 'cm', h: 'mano', p: P('17.8,-1.9 17.9,-3.6 18.0,-5.4') },

  // ----- Cabeza (cm): sin cara, solo las orejas -----
  { id: 'oreja', t: 't', sis: 'cm', h: 'cabeza', sim: true, p: P('7.5,76.4 8.5,76.2 8.9,74.6 8.5,72.6 7.8,71.8 7.4,72.6') },
  { id: 'oreja-hélix', t: 'r', abierta: true, sis: 'cm', h: 'cabeza', sim: true, p: P('8.2,75.6 8.4,74.4 8.0,73.2') },
];
