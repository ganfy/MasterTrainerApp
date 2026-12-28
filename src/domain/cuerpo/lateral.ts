import { puntos as P } from './geometria';
import type { Pieza } from './tipos';
import { SUPERIOR_L } from './lateralSup';

/**
 * Piezas de la vista LATERAL (de perfil, mirando a la derecha). La pierna y el brazo son los cercanos: se ve su cara
 * externa. Cada músculo es una pieza que sigue su hueso; los puntos van en «tile» `(u, s)` (ver tipos.ts) salvo las que
 * llevan `sis: 'cm'`. Los músculos vecinos comparten bordes, así el cuerpo queda teselado como en una lámina.
 */
export const PIERNAS_L: Pieza[] = [
  // ----- Muslo, cara externa -----
  { id: 'aductores', m: 'aductores', t: 'm', h: 'muslo', p: P('0.05,-0.25 0.1,0.15 0.4,0.3 0.62,0.25 0.6,-0.05 0.4,-0.22') },
  { id: 'vasto-lateral', m: 'cuádriceps', t: 'm', h: 'muslo', p: P('0.10,0.34 0.22,0.38 0.5,0.33 0.82,0.38 1,0.58 1,0.08 0.84,-0.10 0.5,-0.16 0.22,-0.10 0.08,0.04') },
  { id: 'recto-femoral', m: 'cuádriceps', t: 'm', h: 'muslo', p: P('0,0.5 0.05,0.82 0.18,0.97 0.5,0.97 0.82,0.95 0.97,0.8 1,0.58 0.82,0.38 0.5,0.33 0.22,0.36 0.05,0.3') },
  { id: 'biceps-femoral', m: 'isquiotibiales', t: 'm', h: 'muslo', p: P('0.05,-0.42 0.14,-0.82 0.32,-0.97 0.62,-0.97 0.86,-0.9 1.02,-0.7 1.07,-0.46 0.98,-0.26 0.78,-0.2 0.5,-0.22 0.26,-0.2 0.1,-0.22') },
  { id: 'banda-iliotibial', t: 't', h: ['muslo', 'pierna', -40, -52], p: P('0.02,-0.06 0.5,-0.22 0.97,-0.14 1.06,0.18 1.15,0.45 1.1,0.52 1,0.26 0.96,0 0.5,-0.04 0.06,0.08') },
  // ----- Cadera -----
  { id: 'tensor-fascia-lata', m: 'tensor de la fascia lata', t: 'm', sis: 'cm', h: ['torso', 'muslo', 2, -8], p: P('3.4,9 5.2,5 5,-2 3.4,-9 1.8,-3 1.8,4') },
  { id: 'gluteo-medio', m: 'glúteo medio', t: 'm', sis: 'cm', h: ['torso', 'muslo', 4, -8], p: P('1.8,15 -3,16.5 -8.2,11.5 -8.8,6 -5,2.5 -1,-1 1.6,3 2.4,9') },
  { id: 'gluteo-mayor', m: 'glúteo mayor', t: 'm', sis: 'cm', h: ['torso', 'muslo', -3, -13], p: P('-1.5,8.5 -5.4,10 -9,6.5 -10.4,-0.5 -10,-7 -8.2,-11.2 -4.6,-12.8 -0.8,-12.4 1.3,-6 1,1.5') },
  { id: 'rotadores-externos', m: 'rotadores externos de cadera', t: 'm', sis: 'cm', h: ['torso', 'muslo', -3, -13], p: P('-2.5,0.5 -5.5,-1.5 -8,-4 -6.5,-6.5 -3.5,-4.5 -1.2,-2.5') },
  // ----- Rodilla -----
  { id: 'rotula', t: 't', sis: 'cm', h: 'muslo', p: P('6,-46 5,-44 3,-44 2,-46 3,-48.2 5,-48.2') },
  { id: 'tendon-rotuliano', t: 't', sis: 'cm', h: 'pierna', p: P('3.4,-48 4.8,-48 4.9,-53 3.5,-53') },
  // ----- Pierna -----
  { id: 'soleo', m: 'sóleo', t: 'm', h: 'pierna', p: P('0.3,-0.3 0.36,-0.7 0.5,-0.95 0.68,-0.97 0.9,-0.8 0.95,-0.55 0.84,-0.4 0.7,-0.2 0.5,-0.1 0.38,-0.1') },
  { id: 'peroneo', m: 'estabilizadores del tobillo', t: 'm', h: 'pierna', p: P('0.08,0.1 0.14,0.35 0.4,0.45 0.7,0.35 0.88,0.2 0.95,0 0.8,-0.15 0.5,-0.1 0.25,-0.05') },
  { id: 'gemelo-lateral', m: 'gemelos', t: 'm', h: 'pierna', p: P('0,-0.55 0.06,-0.9 0.18,-0.98 0.3,-0.97 0.48,-0.8 0.68,-0.65 0.82,-0.45 0.76,-0.3 0.55,-0.25 0.35,-0.25 0.15,-0.3') },
  { id: 'tibial-anterior', m: 'tibial anterior', t: 'm', h: 'pierna', p: P('0.04,0.45 0.08,0.8 0.2,0.96 0.45,0.94 0.7,0.78 0.9,0.6 0.96,0.45 0.8,0.38 0.55,0.38 0.3,0.4') },
  { id: 'tendon-aquiles', t: 't', sis: 'cm', h: ['pierna', 'pie', -86, -94], p: P('-1.9,-76 -3.4,-76 -2.9,-86 -3.1,-90 -4.6,-93.6 -5.4,-95 -4.2,-94.8 -2.6,-92 -1.8,-88') },
  // ----- Pie (tobillo en y = −90, planta en −98; talón a −6 y punta a 19) -----
  { id: 'extensores-pie', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('2.2,-89 5.2,-91.8 10,-94 14.6,-95.4') },
  { id: 'extensores-pie-2', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('2.4,-90.4 6,-93.4 11,-95.4') },
  { id: 'dorso-pie', t: 't', sis: 'cm', h: 'pie', p: P('2.6,-89.6 5.8,-91.6 9.6,-93.6 13.4,-94.9 17.6,-96 18.4,-97 15,-96.9 10,-96.2 5,-95.4 2.4,-93.4') },
  { id: 'peroneo-pie', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('-1.6,-90 -0.6,-93.2 2.6,-95.2 6.4,-96') },
  { id: 'maleolo', t: 't', sis: 'cm', h: 'pie', p: P('0.9,-88.4 1.3,-90.2 0.5,-92 -0.7,-92.2 -1.4,-90.6 -1,-88.6') },
  { id: 'calcaneo', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('-3.2,-93.6 -4.6,-95 -4.4,-96.8') },
  { id: 'dedos', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('14.4,-95.6 15,-96.6 14.6,-97.8') },
  { id: 'dedos-2', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('16.8,-96 17.4,-96.8 17,-97.8') },
];

export const LATERAL: Pieza[] = [...PIERNAS_L, ...SUPERIOR_L];
