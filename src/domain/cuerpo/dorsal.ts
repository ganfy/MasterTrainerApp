import { puntos as P } from './geometria';
import type { Pieza } from './tipos';

/**
 * Piezas de la vista POSTERIOR (de espaldas), escritas para el lado derecho de la pantalla (s positivo = borde externo); el otro
 * lado se espeja. Mismo formato que frontal.ts y lateral.ts: tronco `(u, s)` con u de la cadera (0) al hombro (1) y s del eje (0) al
 * borde (1), `sim` dibuja las dos mitades; el romboides y el manguito se dibujan debajo del trapecio y el dorsal, que los tapan en parte.
 */
export const DORSAL: Pieza[] = [
  // ----- Muslo (cara posterior) -----
  { id: 'banda-iliotibial', t: 't', h: ['muslo', 'pierna', -40, -52], p: P('0.05,1.0 0.4,1.08 0.8,1.04 1.1,0.95 1.1,0.88 0.8,0.96 0.4,1.0') },
  { id: 'aductor-mayor', m: 'aductores', t: 'm', h: 'muslo', p: P('0.04,-0.55 0.06,-1.0 0.35,-1.08 0.58,-1.05 0.6,-0.8 0.45,-0.62 0.2,-0.5') },
  { id: 'semimembranoso', m: 'isquiotibiales', t: 'm', h: 'muslo', p: P('0.15,-0.95 0.12,-0.45 0.4,-0.42 0.7,-0.36 0.92,-0.45 1.0,-0.7 0.82,-0.95 0.5,-1.02 0.3,-1.0') },
  { id: 'semitendinoso', m: 'isquiotibiales', t: 'm', h: 'muslo', p: P('0.1,-0.35 0.1,0.1 0.35,0.14 0.6,0.06 0.8,-0.1 0.96,-0.3 0.82,-0.38 0.55,-0.34 0.3,-0.4') },
  { id: 'biceps-femoral', m: 'isquiotibiales', t: 'm', h: 'muslo', p: P('0.08,0.12 0.1,0.55 0.3,0.92 0.62,1.0 0.88,0.9 0.97,0.66 0.86,0.32 0.62,0.1 0.3,0.06') },
  { id: 'fibras-isquios', t: 'l', abierta: true, h: 'muslo', p: P('0.2,0.2 0.5,0.4 0.8,0.55') },
  { id: 'rotula-poplitea', t: 't', sis: 'cm', h: 'pierna', p: P('7.4,-47.8 9.6,-47.8 10.2,-50.2 9.0,-51.6 7.6,-50.2') },

  // ----- Pierna (cara posterior) -----
  { id: 'soleo', m: 'sóleo', t: 'm', h: 'pierna', p: P('0.3,-0.55 0.38,-0.98 0.6,-0.98 0.74,-0.55 0.74,0.5 0.7,0.9 0.55,0.95 0.45,0.6 0.4,0.3 0.38,-0.1') },
  { id: 'peroneos', m: 'estabilizadores del tobillo', t: 'm', h: 'pierna', p: P('0.3,0.62 0.36,0.96 0.66,1.0 0.8,0.82 0.78,0.55 0.62,0.5') },
  { id: 'gemelo-medial', m: 'gemelos', t: 'm', h: 'pierna', p: P('0.02,-0.1 0.03,-0.72 0.14,-1.02 0.34,-1.0 0.5,-0.85 0.58,-0.5 0.48,-0.15 0.25,0.0') },
  { id: 'gemelo-lateral', m: 'gemelos', t: 'm', h: 'pierna', p: P('0.02,0.1 0.04,0.7 0.14,0.95 0.32,0.95 0.46,0.78 0.52,0.45 0.44,0.12 0.22,0.0') },
  { id: 'tendon-aquiles', t: 't', h: 'pierna', p: P('0.45,-0.3 0.45,0.3 0.75,0.22 1.0,0.2 1.02,-0.22 0.75,-0.25') },
  { id: 'talon', t: 't', sis: 'cm', h: 'pie', p: P('7.4,-91.4 10.8,-91.4 11.4,-94.6 10.2,-97.6 8.0,-97.6 6.8,-94.6') },

  // ----- Cadera y pelvis -----
  { id: 'sacro', t: 't', h: 'torso', p: P('0.22,-0.06 0.2,0.06 0.1,0.1 0.02,0.05 0.0,-0.05 0.1,-0.1') },
  { id: 'piriforme', profundo: true, m: 'rotadores externos de cadera', t: 'm', h: 'torso', sim: true, p: P('0.1,0.22 0.1,0.8 0.04,0.96 -0.02,0.74 0.0,0.4') },
  { id: 'gluteo-medio', m: 'glúteo medio', t: 'm', h: 'torso', sim: true, p: P('0.24,0.4 0.22,0.78 0.15,1.0 0.04,1.0 0.07,0.78 0.12,0.55') },
  { id: 'gluteo-mayor', m: 'glúteo mayor', t: 'm', h: 'torso', sim: true, p: P('0.15,0.08 0.14,0.5 0.1,0.86 0.0,1.0 -0.08,0.92 -0.12,0.7 -0.13,0.4 -0.1,0.12 0.0,0.05') },
  { id: 'fibras-gluteo', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.1,0.15 0.04,0.5 -0.02,0.85') },
  { id: 'pliegue-gluteo', t: 'l', abierta: true, h: 'torso', sim: true, p: P('-0.1,0.12 -0.13,0.5 -0.1,0.9') },

  // ----- Espalda -----
  { id: 'columna', t: 't', h: 'torso', p: P('1.04,-0.035 1.04,0.035 0.6,0.03 0.2,0.03 0.0,0.03 0.0,-0.03 0.2,-0.03 0.6,-0.03') },
  { id: 'erectores', profundo: true, m: 'erectores espinales', t: 'm', h: 'torso', sim: true, p: P('0.0,0.07 0.0,0.3 0.15,0.37 0.4,0.33 0.6,0.27 0.82,0.2 0.9,0.1 0.8,0.06 0.4,0.07 0.15,0.06') },
  { id: 'fibras-erectores', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.08,0.18 0.4,0.2 0.8,0.14') },
  { id: 'oblicuo-externo', m: 'oblicuos', t: 'm', h: 'torso', sim: true, p: P('0.14,0.74 0.17,0.97 0.28,1.01 0.37,0.98 0.28,0.86') },
  { id: 'escapula', t: 't', h: 'torso', sim: true, p: P('0.88,0.5 0.9,0.8 0.87,0.96 0.76,0.86 0.65,0.7 0.61,0.58 0.66,0.5 0.76,0.47') },
  { id: 'romboides', profundo: true, m: 'romboides', t: 'm', h: 'torso', sim: true, p: P('0.6,0.1 0.64,0.5 0.74,0.6 0.86,0.5 0.88,0.15 0.74,0.06') },
  { id: 'supraespinoso', profundo: true, m: 'manguito rotador', t: 'm', h: 'torso', sim: true, p: P('0.95,0.5 0.97,0.85 0.9,1.0 0.86,0.78 0.86,0.55') },
  { id: 'infraespinoso', m: 'manguito rotador', t: 'm', h: 'torso', sim: true, p: P('0.89,0.7 0.92,0.96 0.87,1.04 0.77,0.9 0.68,0.7 0.71,0.53 0.8,0.48') },
  { id: 'redondo-menor', m: 'manguito rotador', t: 'm', h: 'torso', sim: true, p: P('0.87,1.02 0.9,1.08 0.84,1.1 0.76,0.96 0.77,0.9') },
  { id: 'redondo-mayor', m: 'redondo mayor', t: 'm', h: { h: 'torso', a: 'brazo', x: [12, 17], y: [38, 50] }, sim: true, p: P('0.69,0.7 0.76,0.92 0.83,1.08 0.78,1.1 0.7,0.98 0.65,0.8') },
  { id: 'dorsal-ancho', m: 'dorsal ancho', t: 'm', h: { h: 'torso', a: 'brazo', x: [11, 15], y: [37, 49] }, sim: true, p: P('0.08,0.08 0.14,0.45 0.2,0.76 0.34,0.97 0.5,1.01 0.64,1.04 0.76,1.12 0.86,1.2 0.87,1.1 0.79,0.98 0.7,0.82 0.66,0.6 0.65,0.36 0.6,0.18 0.42,0.06 0.2,0.05') },
  { id: 'fibras-dorsal', t: 'l', abierta: true, h: { h: 'torso', a: 'brazo', x: [11, 15], y: [37, 49] }, sim: true, p: P('0.3,0.3 0.46,0.6 0.68,0.92') },
  { id: 'fibras-dorsal-2', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.2,0.4 0.36,0.72 0.56,0.94') },
  { id: 'fascia-toracolumbar', t: 't', h: 'torso', sim: true, p: P('0.44,0.02 0.34,0.14 0.22,0.3 0.12,0.4 0.04,0.24 0.0,0.02') },
  { id: 'trapecio-inferior', m: 'trapecio inferior', t: 'm', h: { h: 'torso', a: 'escapula', x: [3, 9], y: [34, 44] }, sim: true, p: P('0.86,0.05 0.875,0.45 0.9,0.7 0.855,0.64 0.76,0.42 0.62,0.22 0.5,0.1 0.42,0.04 0.6,0.035') },
  { id: 'trapecio-medio', m: 'trapecio medio', t: 'm', h: { h: 'torso', a: 'escapula', x: [3, 14] }, sim: true, p: P('0.985,0.05 0.962,0.5 0.955,0.95 0.965,1.16 0.93,1.1 0.9,0.8 0.875,0.45 0.86,0.05') },
  { id: 'trapecio-superior', m: 'trapecio superior', t: 'm', h: { h: 'torso', a: 'hombro', x: [3, 14] }, sim: true, p: P('1.07,0.12 1.055,0.5 1.03,0.85 1.0,1.14 0.975,1.22 0.955,0.95 0.962,0.5 0.985,0.05') },
  { id: 'borde-escapula', t: 'l', abierta: true, h: 'torso', sim: true, p: P('0.88,0.46 0.76,0.46 0.65,0.52 0.61,0.6 0.64,0.7') },
  { id: 'trapecio-nuca', m: 'trapecio superior', t: 'm', h: 'cuello', sim: true, p: P('1.05,0.06 1.0,0.35 0.6,0.62 0.1,0.9 -0.4,1.05 -0.45,0.5 -0.4,0.1 0.2,0.05') },
  { id: 'ligamento-nucal', t: 'l', abierta: true, h: 'cuello', p: P('-0.4,0.0 0.3,0.0 1.0,0.0') },

  // ----- Brazo (cara posterior; u: hombro → codo; s: +externo, −interno) -----
  { id: 'tendon-triceps', t: 't', h: 'brazo', p: P('0.78,-0.55 0.8,-0.2 0.8,0.4 1.0,0.5 1.06,0.1 1.04,-0.55 0.92,-0.65') },
  { id: 'triceps-largo', m: 'tríceps', t: 'm', h: 'brazo', p: P('0.12,-0.2 0.14,-0.7 0.32,-0.98 0.6,-1.0 0.82,-0.9 0.88,-0.6 0.8,-0.35 0.6,-0.18 0.4,-0.1 0.25,-0.05') },
  { id: 'triceps-lateral', m: 'tríceps', t: 'm', h: 'brazo', p: P('0.2,0.0 0.22,0.5 0.3,0.85 0.5,0.95 0.7,0.85 0.78,0.55 0.7,0.2 0.5,0.05 0.35,-0.05') },
  { id: 'fibras-triceps', t: 'l', abierta: true, h: 'brazo', p: P('0.25,0.0 0.5,-0.05 0.75,0.0') },
  { id: 'deltoides-posterior', m: 'deltoides posterior', t: 'm', h: { h: 'brazo', a: 'escapula', y: [47, 61], gira: true }, p: P('-0.12,-0.6 -0.04,-0.95 0.1,-1.0 0.28,-0.8 0.42,-0.3 0.45,0.2 0.2,0.26 0.0,0.18 -0.13,0.1') },
  { id: 'deltoides-medio', m: 'deltoides medio', t: 'm', h: { h: 'brazo', a: 'escapula', y: [47, 61], gira: true }, p: P('-0.1,0.15 -0.12,0.55 -0.05,0.95 0.1,1.04 0.3,0.94 0.45,0.55 0.42,0.25 0.2,0.28 0.0,0.2') },
  { id: 'fibras-deltoides', t: 'l', abierta: true, h: { h: 'brazo', a: 'escapula', y: [47, 61], gira: true }, p: P('-0.05,-0.3 0.15,-0.4 0.34,-0.34') },

  // ----- Antebrazo (cara posterior; u: codo → muñeca; s: +radial, −cubital) -----
  { id: 'tendones-muneca', t: 't', h: 'antebrazo', p: P('0.7,-0.6 0.72,0.5 0.86,0.7 1.04,0.7 1.04,-0.6 0.9,-0.72') },
  { id: 'extensor-cubital', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.2,-0.55 0.34,-0.9 0.6,-0.98 0.72,-0.7 0.7,-0.4 0.5,-0.55 0.36,-0.5') },
  { id: 'extensor-digitorum', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.15,-0.05 0.2,-0.45 0.42,-0.6 0.62,-0.45 0.72,-0.1 0.62,0.2 0.4,0.3 0.22,0.2') },
  { id: 'extensor-radial', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.1,0.1 0.22,0.05 0.45,0.2 0.65,0.45 0.72,0.7 0.6,0.9 0.4,0.85 0.24,0.55') },
  { id: 'braquiorradial', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('-0.04,0.9 -0.04,0.4 0.1,0.12 0.3,0.3 0.48,0.6 0.5,0.85 0.3,0.96 0.1,1.0') },
  { id: 'anconeo', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('-0.04,-0.1 0.04,-0.4 0.2,-0.5 0.3,-0.2 0.2,0.0') },


  // ----- Cabeza (sin cara) -----
  { id: 'oreja', t: 't', sis: 'cm', h: 'cabeza', sim: true, p: P('7.5,76.4 8.5,76.2 8.9,74.6 8.5,72.6 7.8,71.8 7.4,72.6') },
];
