import { puntos as P } from './geometria';
import type { Pieza } from './tipos';
import { SUPERIOR_F } from './frontalSup';

/**
 * Piezas de la vista FRONTAL (de frente), escritas para el lado derecho de la pantalla (s positivo = borde externo);
 * el otro lado se espeja. En el tronco, `sim` dibuja también la mitad izquierda. Ver lateral.ts para el formato.
 */
export const PIERNAS_F: Pieza[] = [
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
  // ----- Pie (el dedo gordo, por dentro) -----
  { id: 'dorso-pie', t: 't', sis: 'cm', h: 'pie', p: P('7.4,-90 10.6,-90 11.2,-93 12.6,-95.2 12.4,-96.4 9,-96.2 5.9,-96 6.1,-94 7,-92.4') },
  { id: 'tendones-pie', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('8.6,-90.4 8,-93 7.2,-95.8') },
  { id: 'tendones-pie-2', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('9.4,-90.4 9.8,-93.2 10.4,-95.8') },
  { id: 'dedo-gordo', t: 'r', abierta: true, sis: 'cm', h: 'pie', p: P('8.1,-97.8 8,-96.4 7.4,-95.6') },
  { id: 'dedo-2', t: 'r', abierta: true, sis: 'cm', h: 'pie', p: P('9.8,-97.9 9.8,-96.6') },
  { id: 'dedo-3', t: 'r', abierta: true, sis: 'cm', h: 'pie', p: P('11.2,-97.8 11.2,-96.6') },
  { id: 'dedo-4', t: 'r', abierta: true, sis: 'cm', h: 'pie', p: P('12.5,-97.6 12.4,-96.6') },
  // ----- Pierna -----
  { id: 'soleo', m: 'sóleo', t: 'm', h: 'pierna', p: P('0.46,-0.38 0.6,-0.72 0.8,-0.9 0.92,-0.7 0.88,-0.36 0.7,-0.2 0.55,-0.2') },
  { id: 'peroneos', m: 'estabilizadores del tobillo', t: 'm', h: 'pierna', p: P('0.1,0.55 0.12,0.97 0.4,1 0.7,0.92 0.88,0.65 0.78,0.45 0.5,0.46 0.3,0.5') },
  { id: 'gemelo-medial', m: 'gemelos', t: 'm', h: 'pierna', p: P('0.06,-0.44 0.08,-0.96 0.24,-1 0.46,-0.92 0.62,-0.7 0.62,-0.4 0.4,-0.3 0.2,-0.28') },
  { id: 'tibial-anterior', m: 'tibial anterior', t: 'm', h: 'pierna', p: P('0.05,0.04 0.07,0.55 0.28,0.62 0.6,0.5 0.86,0.28 0.98,0.1 0.88,-0.04 0.6,-0.1 0.3,-0.08') },
];

export const FRONTAL: Pieza[] = [...PIERNAS_F, ...SUPERIOR_F];
