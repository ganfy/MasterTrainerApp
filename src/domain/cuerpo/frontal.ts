import { puntos as P } from './geometria';
import type { Pieza } from './tipos';

/**
 * Piezas de la vista FRONTAL (de frente), escritas para el lado derecho de la pantalla (s positivo = borde externo);
 * el otro lado se espeja. En el tronco, `sim` dibuja también la mitad izquierda. Ver lateral.ts para el formato.
 */
export const FRONTAL: Pieza[] = [
  // ----- Muslo -----
  { id: 'vasto-lateral', m: 'cuádriceps', t: 'm', h: 'muslo', p: P('0.06,0.30 0.03,0.82 0.16,0.98 0.5,0.98 0.82,0.92 1,0.72 1,0.18 0.8,0.06 0.5,0.02 0.24,0.06') },
  { id: 'recto-femoral', m: 'cuádriceps', t: 'm', h: 'muslo', p: P('0.02,0.16 0.12,0.42 0.4,0.46 0.75,0.36 0.97,0.16 0.92,-0.08 0.7,-0.2 0.4,-0.22 0.16,-0.18 0.05,-0.04') },
  { id: 'vasto-medial', m: 'cuádriceps', t: 'm', h: 'muslo', p: P('0.42,-0.28 0.58,-0.08 0.84,0.06 1,0.18 1,-0.28 0.97,-0.7 0.82,-0.92 0.64,-0.86 0.5,-0.6') },
  { id: 'aductores', m: 'aductores', t: 'm', h: 'muslo', p: P('0,-0.16 0.14,-0.34 0.42,-0.46 0.62,-0.6 0.72,-0.82 0.6,-0.95 0.34,-0.98 0.1,-0.98 -0.02,-0.9 -0.02,-0.4') },
  { id: 'sartorio', m: 'flexores de cadera', t: 'm', h: 'muslo', p: P('0,0.8 0.06,0.62 0.3,0.3 0.55,-0.1 0.82,-0.5 1,-0.74 0.94,-0.86 0.78,-0.72 0.54,-0.38 0.28,0.02 0.04,0.44 -0.04,0.72') },
  { id: 'tensor-fascia-lata', m: 'tensor de la fascia lata', t: 'm', h: 'muslo', p: P('-0.03,0.62 0,0.95 0.08,0.99 0.2,0.86 0.18,0.62 0.08,0.48') },
  { id: 'banda-iliotibial', t: 't', h: ['muslo', 'pierna', -40, -52], p: P('0.1,0.97 0.5,1 0.9,0.95 1.1,0.6 1.16,0.35 1.08,0.34 1,0.6 0.9,0.84 0.5,0.9 0.12,0.86') },
  // ----- Rodilla -----
  { id: 'rotula', t: 't', sis: 'cm', h: 'muslo', p: P('11.9,-46.5 10.8,-44.3 8.6,-44.3 7.2,-46.5 8.6,-48.7 10.8,-48.7') },
  { id: 'tendon-rotuliano', t: 't', sis: 'cm', h: 'pierna', p: P('8.4,-48.5 10,-48.5 10.1,-53.5 8.5,-53.5') },
  // ----- Pie -----
  { id: 'dorso-pie', t: 't', sis: 'cm', h: 'pie', p: P('7.2,-90.4 10.8,-90.4 11.7,-94.6 11.9,-97.8 6.7,-97.8 6.2,-94.6') },
  { id: 'dedos', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('7.6,-97.9 7.7,-96.6 8.1,-95.6') },
  { id: 'dedos-2', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('9.3,-97.9 9.3,-96.2 9.5,-94.8') },
  // ----- Pierna -----
  { id: 'soleo', m: 'sóleo', t: 'm', h: 'pierna', p: P('0.46,-0.38 0.6,-0.72 0.8,-0.9 0.92,-0.7 0.88,-0.36 0.7,-0.2 0.55,-0.2') },
  { id: 'peroneos', m: 'estabilizadores del tobillo', t: 'm', h: 'pierna', p: P('0.1,0.55 0.12,0.97 0.4,1 0.7,0.92 0.88,0.65 0.78,0.45 0.5,0.46 0.3,0.5') },
  { id: 'gemelo-medial', m: 'gemelos', t: 'm', h: 'pierna', p: P('0.06,-0.44 0.08,-0.96 0.24,-1 0.46,-0.92 0.62,-0.7 0.62,-0.4 0.4,-0.3 0.2,-0.28') },
  { id: 'tibial-anterior', m: 'tibial anterior', t: 'm', h: 'pierna', p: P('0.05,0.04 0.07,0.55 0.28,0.62 0.6,0.5 0.86,0.28 0.98,0.1 0.88,-0.04 0.6,-0.1 0.3,-0.08') },
  // ----- Cadera y tronco (simétricos) -----
  { id: 'gluteo-medio', m: 'glúteo medio', t: 'm', h: ['torso', 'muslo', 6, -2], sim: true, p: P('-0.02,0.58 0.04,0.92 0.16,1 0.26,0.86 0.22,0.62 0.12,0.5') },
  { id: 'recto-abdominal-1', m: 'abdominales', t: 'm', h: 'torso', sim: true, p: P('0.06,0.05 0.07,0.34 0.18,0.38 0.2,0.05') },
  { id: 'recto-abdominal-2', m: 'abdominales', t: 'm', h: 'torso', sim: true, p: P('0.23,0.05 0.23,0.37 0.34,0.4 0.36,0.05') },
  { id: 'recto-abdominal-3', m: 'abdominales', t: 'm', h: 'torso', sim: true, p: P('0.39,0.05 0.39,0.36 0.5,0.38 0.52,0.05') },
  { id: 'oblicuo', m: 'oblicuos', t: 'm', h: 'torso', sim: true, p: P('0.08,0.45 0.1,0.85 0.3,0.95 0.52,0.9 0.58,0.6 0.46,0.45 0.3,0.4 0.16,0.4') },
  { id: 'pectoral', m: 'pectoral mayor', t: 'm', h: 'torso', sim: true, p: P('0.58,0.06 0.6,0.55 0.72,0.9 0.84,0.9 0.9,0.7 0.88,0.3 0.78,0.06 0.68,0.02') },
  { id: 'trapecio', m: 'trapecio superior', t: 'm', h: 'torso', sim: true, p: P('0.9,0.12 0.96,0.5 1,0.9 1.04,0.62 1.04,0.2 1,0.1') },
  // ----- Brazo -----
  { id: 'deltoides', m: 'deltoides', t: 'm', h: 'brazo', p: P('-0.08,-0.5 -0.06,0.95 0.1,1.05 0.3,0.95 0.46,0.5 0.46,-0.3 0.3,-0.5 0.1,-0.58') },
  { id: 'biceps', m: 'bíceps', t: 'm', h: 'brazo', p: P('0.3,-0.35 0.32,0.5 0.5,0.7 0.78,0.55 0.88,0.2 0.8,-0.2 0.55,-0.4') },
  { id: 'antebrazo', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.05,-0.8 0.08,0.8 0.3,0.95 0.6,0.7 0.9,0.3 0.95,-0.2 0.6,-0.6 0.3,-0.8') },
];
