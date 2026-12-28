import { almohadilla, puntos as P } from './geometria';
import type { Pieza } from './tipos';

/**
 * Tronco, cuello, cabeza, brazo, antebrazo y mano DE LADO (la persona mira a la derecha; se ve el lado cercano). Tronco: `(u, s)`
 * con u de la cadera (0) al hombro (1), s +1 el borde de delante (pecho, abdomen) y −1 el de atrás (espalda). Brazo y antebrazo:
 * u a lo largo del hueso, s +1 = cara de delante (flexora), −1 = cara de atrás (extensora). Cabeza y mano en cm (`sis: 'cm'`).
 */

const RECTO: Array<[number, number]> = [[0.03, 0.2], [0.218, 0.33], [0.348, 0.448], [0.466, 0.56]];

export const SUPERIOR_L: Pieza[] = [
  // ----- Espalda (de abajo arriba, de lo profundo a lo superficial) -----
  { id: 'erectores', profundo: true, m: 'erectores espinales', t: 'm', h: 'torso', p: P('-0.06,-0.8 0.08,-0.97 0.3,-0.92 0.5,-0.84 0.7,-0.86 0.88,-0.82 0.9,-0.68 0.7,-0.64 0.5,-0.62 0.3,-0.6 0.1,-0.58 -0.05,-0.62') },
  { id: 'fibras-erectores', t: 'l', abierta: true, h: 'torso', p: P('0.06,-0.78 0.3,-0.76 0.6,-0.74') },
  { id: 'romboides', profundo: true, m: 'romboides', t: 'm', h: 'torso', p: P('0.62,-0.96 0.66,-0.7 0.78,-0.62 0.9,-0.7 0.94,-0.9 0.82,-1.0 0.7,-1.0') },
  { id: 'dorsal-ancho', m: 'dorsal ancho', t: 'm', h: { h: 'torso', a: 'hombro', y: [28, 42] }, p: P('0.08,-0.62 0.12,-0.28 0.3,-0.12 0.5,0.0 0.68,0.04 0.74,-0.14 0.72,-0.42 0.6,-0.66 0.44,-0.8 0.28,-0.76 0.16,-0.7') },
  { id: 'fibras-dorsal', t: 'l', abierta: true, h: { h: 'torso', a: 'hombro', y: [28, 42] }, p: P('0.16,-0.5 0.4,-0.3 0.66,-0.12') },
  { id: 'fibras-dorsal-2', t: 'l', abierta: true, h: { h: 'torso', a: 'hombro', y: [28, 42] }, p: P('0.2,-0.62 0.46,-0.52 0.68,-0.36') },
  { id: 'trapecio-inferior', m: 'trapecio inferior', t: 'm', h: 'torso', p: P('0.46,-0.9 0.52,-0.7 0.66,-0.58 0.82,-0.62 0.78,-0.82 0.64,-0.94') },
  { id: 'trapecio-medio', m: 'trapecio medio', t: 'm', h: { h: 'torso', a: 'escapula', y: [50, 57] }, p: P('0.82,-0.98 0.84,-0.74 0.96,-0.62 1.04,-0.4 1.03,-0.7 0.97,-0.92') },
  { id: 'infraespinoso', m: 'manguito rotador', t: 'm', h: 'escapula', p: P('0.9,-0.72 0.9,-0.5 0.82,-0.36 0.72,-0.4 0.72,-0.58 0.8,-0.72') },
  { id: 'redondo-mayor', m: 'redondo mayor', t: 'm', h: 'escapula', p: P('0.74,-0.4 0.76,-0.2 0.68,-0.08 0.6,-0.14 0.62,-0.34') },
  { id: 'trapecio-superior', m: 'trapecio superior', t: 'm', h: { h: 'torso', a: 'hombro', y: [50, 57] }, p: P('1.07,-0.1 1.06,-0.45 0.98,-0.7 0.94,-0.5 0.95,-0.25 1.0,0.05') },

  // ----- Pared abdominal y pecho -----
  { id: 'oblicuo-externo', m: 'oblicuos', t: 'm', h: 'torso', p: P('0.56,0.5 0.5,0.78 0.4,0.82 0.28,0.8 0.16,0.7 0.1,0.5 0.12,0.2 0.2,-0.02 0.32,-0.14 0.44,-0.12 0.54,0.04') },
  { id: 'fibras-oblicuo', t: 'l', abierta: true, h: 'torso', p: P('0.5,0.0 0.4,0.3 0.28,0.55') },
  { id: 'fibras-oblicuo-2', t: 'l', abierta: true, h: 'torso', p: P('0.42,-0.06 0.3,0.2 0.18,0.4') },
  ...RECTO.map(([u0, u1], i): Pieza => ({ id: `recto-${i}`, m: 'abdominales', t: 'm', h: 'torso', p: almohadilla(u0, u1, 0.62, 1.0, 0.02, 0.2) })),
  ...[0, 1, 2, 3].map((i): Pieza => {
    const u = 0.76 - i * 0.07;
    return { id: `serrato-${i}`, t: 'm', h: 'torso', p: P(`${u + 0.03},0.0 ${u + 0.015},0.28 ${u - 0.01},0.52 ${u - 0.045},0.58 ${u - 0.058},0.48 ${u - 0.04},0.22 ${u - 0.02},-0.04`) };
  }),
  { id: 'pectoral', m: 'pectoral mayor', t: 'm', h: { h: 'torso', a: 'hombro', x: [7, 2], y: [38, 46] }, p: P('0.58,0.92 0.62,1.0 0.72,0.99 0.84,0.88 0.92,0.6 0.9,0.3 0.84,0.14 0.74,0.2 0.66,0.4 0.6,0.65') },
  { id: 'fibras-pectoral', t: 'l', abierta: true, h: { h: 'torso', a: 'hombro', x: [7, 2], y: [38, 46] }, p: P('0.66,0.9 0.78,0.62 0.86,0.3') },
  { id: 'fibras-pectoral-2', t: 'l', abierta: true, h: { h: 'torso', a: 'hombro', x: [7, 2], y: [38, 46] }, p: P('0.74,0.95 0.84,0.7 0.9,0.42') },

  // ----- Cuello (de lado) y cabeza (sin cara) -----
  { id: 'trapecio-cuello', m: 'trapecio superior', t: 'm', h: 'cuello', p: P('-0.4,-0.98 0.1,-1.02 0.6,-1.0 1.0,-0.82 1.12,-0.5 0.7,-0.6 0.3,-0.7 -0.1,-0.7') },
  { id: 'esternocleidomastoideo', t: 'm', h: 'cuello', p: P('-0.12,0.88 -0.08,0.6 0.3,0.22 0.68,-0.2 1.0,-0.58 1.12,-0.46 1.04,-0.1 0.7,0.32 0.36,0.66 0.08,0.98') },
  { id: 'oreja', t: 't', sis: 'cm', h: 'cabeza', p: P('-1.0,75.6 -2.2,75.8 -3.1,74.3 -3.0,72.2 -1.9,71.2 -0.9,72.0 -0.7,74.0') },
  { id: 'oreja-borde', t: 'r', abierta: true, sis: 'cm', h: 'cabeza', p: P('-1.5,74.9 -2.3,74.6 -2.5,73.2 -1.8,72.4') },

  // ----- Brazo (u: hombro → codo; s: + delante, − detrás) -----
  { id: 'triceps-largo', m: 'tríceps', t: 'm', h: 'brazo', p: P('0.08,-0.3 0.16,-0.8 0.4,-1.0 0.62,-0.96 0.72,-0.7 0.6,-0.4 0.4,-0.12 0.2,-0.02') },
  { id: 'triceps-lateral', m: 'tríceps', t: 'm', h: 'brazo', p: P('0.24,0.0 0.3,-0.35 0.5,-0.55 0.72,-0.5 0.8,-0.2 0.66,0.12 0.44,0.2') },
  { id: 'tendon-triceps', t: 't', h: 'brazo', p: P('0.68,-0.6 0.78,-0.78 0.96,-0.82 1.06,-0.6 1.04,-0.2 0.92,0.0 0.8,-0.2') },
  { id: 'biceps', m: 'bíceps', t: 'm', h: 'brazo', p: P('0.2,0.12 0.22,0.55 0.34,0.85 0.56,0.97 0.76,0.88 0.84,0.55 0.72,0.2 0.5,0.06 0.3,0.02') },
  { id: 'surco-biceps', t: 'l', abierta: true, h: 'brazo', p: P('0.28,0.3 0.5,0.38 0.74,0.4') },
  { id: 'braquial', m: 'braquial', t: 'm', h: 'brazo', p: P('0.5,0.3 0.62,0.1 0.8,0.08 0.94,0.3 0.98,0.6 0.9,0.9 0.8,0.96 0.82,0.6') },
  { id: 'tendon-biceps', t: 't', h: 'brazo', p: P('0.84,0.64 0.92,0.9 1.04,0.96 1.1,0.8 1.04,0.5 0.94,0.4') },
  { id: 'deltoides-posterior', m: 'deltoides posterior', t: 'm', h: { h: 'brazo', a: 'escapula', y: [47, 61], gira: true }, p: P('-0.12,-0.2 -0.1,-0.74 0.02,-1.0 0.18,-0.96 0.34,-0.64 0.44,-0.2 0.3,-0.04 0.1,-0.08') },
  { id: 'deltoides-anterior', m: 'deltoides anterior', t: 'm', h: { h: 'brazo', a: 'escapula', y: [47, 61], gira: true }, p: P('-0.12,0.2 -0.1,0.74 0.02,1.0 0.18,0.96 0.34,0.64 0.44,0.2 0.3,0.04 0.1,0.08') },
  { id: 'deltoides-medio', m: 'deltoides medio', t: 'm', h: { h: 'brazo', a: 'escapula', y: [47, 61], gira: true }, p: P('-0.15,-0.4 -0.16,0.4 0.0,0.56 0.22,0.36 0.48,0.05 0.48,-0.05 0.22,-0.36 0.0,-0.56') },
  { id: 'fibras-deltoides', t: 'l', abierta: true, h: { h: 'brazo', a: 'escapula', y: [47, 61], gira: true }, p: P('-0.1,0.0 0.14,0.0 0.38,0.0') },

  // ----- Antebrazo (u: codo → muñeca; s: + flexora, − extensora) -----
  { id: 'extensores', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.02,-0.1 0.04,-0.62 0.24,-0.9 0.5,-0.86 0.74,-0.55 0.76,-0.2 0.5,-0.04 0.26,0.04') },
  { id: 'braquiorradial', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('-0.04,0.9 -0.04,0.4 0.1,0.1 0.34,0.25 0.52,0.55 0.52,0.8 0.32,0.92 0.1,0.98') },
  { id: 'flexores', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.04,0.2 0.2,0.0 0.45,0.02 0.7,0.14 0.8,0.36 0.7,0.62 0.48,0.76 0.26,0.66 0.12,0.45') },
  { id: 'tendones-muneca', t: 't', h: 'antebrazo', p: P('0.72,-0.6 0.78,0.0 0.82,0.5 1.04,0.5 1.04,-0.6 0.9,-0.7') },

];
