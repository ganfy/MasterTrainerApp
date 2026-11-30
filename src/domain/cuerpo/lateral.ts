import { puntos as P } from './geometria';
import type { Pieza } from './tipos';

/**
 * Piezas de la vista LATERAL (de perfil, mirando a la derecha). La pierna y el brazo son los cercanos: se ve su cara
 * externa. Cada músculo es una pieza que sigue su hueso; los puntos van en «tile» `(u, s)` (ver tipos.ts) salvo las que
 * llevan `sis: 'cm'`. Los músculos vecinos comparten bordes, así el cuerpo queda teselado como en una lámina.
 */
export const LATERAL: Pieza[] = [
  // ----- Muslo, cara externa -----
  { id: 'vasto-lateral', m: 'cuádriceps', t: 'm', h: 'muslo', p: P('0.10,0.34 0.22,0.38 0.5,0.33 0.82,0.38 1,0.58 1,0.08 0.84,-0.10 0.5,-0.16 0.22,-0.10 0.08,0.04') },
  { id: 'recto-femoral', m: 'cuádriceps', t: 'm', h: 'muslo', p: P('0,0.5 0.05,0.82 0.18,0.97 0.5,0.97 0.82,0.95 0.97,0.8 1,0.58 0.82,0.38 0.5,0.33 0.22,0.36 0.05,0.3') },
  { id: 'biceps-femoral', m: 'isquiotibiales', t: 'm', h: 'muslo', p: P('0.05,-0.42 0.14,-0.82 0.32,-0.97 0.62,-0.97 0.86,-0.9 1.02,-0.7 1.07,-0.46 0.98,-0.26 0.78,-0.2 0.5,-0.22 0.26,-0.2 0.1,-0.22') },
  { id: 'banda-iliotibial', t: 't', h: ['muslo', 'pierna', -40, -52], p: P('0.02,-0.06 0.5,-0.22 0.97,-0.14 1.06,0.18 1.15,0.45 1.1,0.52 1,0.26 0.96,0 0.5,-0.04 0.06,0.08') },
  // ----- Cadera -----
  { id: 'tensor-fascia-lata', m: 'tensor de la fascia lata', t: 'm', sis: 'cm', h: ['torso', 'muslo', 2, -8], p: P('3.4,9 5.2,5 5,-2 3.4,-9 1.8,-3 1.8,4') },
  { id: 'gluteo-medio', m: 'glúteo medio', t: 'm', sis: 'cm', h: ['torso', 'muslo', 4, -8], p: P('1.8,15 -3,16.5 -8.2,11.5 -8.8,6 -5,2.5 -1,-1 1.6,3 2.4,9') },
  { id: 'gluteo-mayor', m: 'glúteo mayor', t: 'm', sis: 'cm', h: ['torso', 'muslo', -3, -13], p: P('-1.5,8.5 -5.4,10 -9,6.5 -10.4,-0.5 -10,-7 -8.2,-11.2 -4.6,-12.8 -0.8,-12.4 1.3,-6 1,1.5') },
  // ----- Rodilla -----
  { id: 'rotula', t: 't', sis: 'cm', h: 'muslo', p: P('6,-46 5,-44 3,-44 2,-46 3,-48.2 5,-48.2') },
  { id: 'tendon-rotuliano', t: 't', sis: 'cm', h: 'pierna', p: P('3.4,-48 4.8,-48 4.9,-53 3.5,-53') },
  // ----- Pierna -----
  { id: 'soleo', m: 'sóleo', t: 'm', h: 'pierna', p: P('0.3,-0.3 0.36,-0.7 0.5,-0.95 0.68,-0.97 0.9,-0.8 0.95,-0.55 0.84,-0.4 0.7,-0.2 0.5,-0.1 0.38,-0.1') },
  { id: 'peroneo', m: 'estabilizadores del tobillo', t: 'm', h: 'pierna', p: P('0.08,0.1 0.14,0.35 0.4,0.45 0.7,0.35 0.88,0.2 0.95,0 0.8,-0.15 0.5,-0.1 0.25,-0.05') },
  { id: 'gemelo-lateral', m: 'gemelos', t: 'm', h: 'pierna', p: P('0,-0.55 0.06,-0.9 0.18,-0.98 0.3,-0.97 0.48,-0.8 0.68,-0.65 0.82,-0.45 0.76,-0.3 0.55,-0.25 0.35,-0.25 0.15,-0.3') },
  { id: 'tibial-anterior', m: 'tibial anterior', t: 'm', h: 'pierna', p: P('0.04,0.45 0.08,0.8 0.2,0.96 0.45,0.94 0.7,0.78 0.9,0.6 0.96,0.45 0.8,0.38 0.55,0.38 0.3,0.4') },
  { id: 'tendon-aquiles', t: 't', sis: 'cm', h: ['pierna', 'pie', -86, -94], p: P('-2.1,-78 -3.7,-78 -3.4,-92 -3.9,-96.5 -2,-96.5 -1.9,-90') },
  // ----- Pie -----
  { id: 'maleolo', t: 't', sis: 'cm', h: 'pie', p: P('1.2,-91.5 0.2,-90 -1.4,-90.4 -1.8,-92.2 -0.6,-93.4 0.9,-93') },
  { id: 'dorso-pie', t: 't', sis: 'cm', h: 'pie', p: P('2.6,-91 5.6,-93.4 9.6,-95.6 12.6,-96.6 12.4,-97.8 7.5,-97.2 2.5,-96.2 1.4,-93.6') },
  { id: 'dedos', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('11,-96.4 11.5,-97.9 12.8,-97.8') },
  { id: 'tendon-tibial', t: 'l', abierta: true, sis: 'cm', h: 'pie', p: P('2.6,-86 4.2,-91 7,-95') },
  // ----- Tronco -----
  { id: 'oblicuo', m: 'oblicuos', t: 'm', h: 'torso', p: P('0.1,0.1 0.1,0.45 0.3,0.45 0.55,0.55 0.6,0.3 0.5,-0.1 0.35,-0.3 0.2,-0.2') },
  { id: 'recto-abdominal', m: 'abdominales', t: 'm', h: 'torso', p: P('0.05,0.78 0.12,0.97 0.3,0.99 0.5,0.97 0.58,0.9 0.55,0.55 0.4,0.45 0.2,0.45 0.08,0.5') },
  { id: 'erectores', m: 'erectores espinales', t: 'm', h: 'torso', p: P('0,-0.95 0.1,-1 0.3,-0.97 0.55,-0.9 0.6,-0.5 0.4,-0.45 0.2,-0.5 0.05,-0.55') },
  { id: 'dorsal-ancho', m: 'dorsal ancho', t: 'm', h: 'torso', p: P('0.2,-0.4 0.4,-0.5 0.6,-0.95 0.8,-0.95 0.85,-0.6 0.7,-0.2 0.45,-0.1 0.25,-0.2') },
  { id: 'trapecio', m: 'trapecio superior', t: 'm', h: 'torso', p: P('0.78,-0.5 0.88,-0.95 1.02,-0.7 1.05,-0.2 0.95,0.2 0.9,0') },
  { id: 'pectoral', m: 'pectoral mayor', t: 'm', h: 'torso', p: P('0.58,0.5 0.62,0.9 0.7,0.99 0.82,0.9 0.82,0.6 0.72,0.35 0.62,0.3') },
  // ----- Brazo -----
  { id: 'deltoides-posterior', m: 'deltoides posterior', t: 'm', h: 'brazo', p: P('-0.06,-0.28 -0.04,-0.8 0.06,-1 0.24,-0.97 0.38,-0.7 0.47,-0.3 0.36,-0.2 0.16,-0.22 0,-0.24') },
  { id: 'deltoides-anterior', m: 'deltoides anterior', t: 'm', h: 'brazo', p: P('-0.06,0.28 -0.04,0.8 0.06,1 0.24,0.97 0.38,0.7 0.47,0.3 0.36,0.2 0.16,0.22 0,0.2') },
  { id: 'deltoides-medio', m: 'deltoides medio', t: 'm', h: 'brazo', p: P('-0.1,-0.28 -0.1,0.28 0,0.2 0.16,0.22 0.36,0.2 0.47,0 0.36,-0.22 0.16,-0.28 0,-0.3') },
  { id: 'biceps', m: 'bíceps', t: 'm', h: 'brazo', p: P('0.3,0.06 0.34,0.55 0.48,0.85 0.7,0.92 0.88,0.75 0.9,0.35 0.72,0.12 0.5,0.02') },
  { id: 'triceps', m: 'tríceps', t: 'm', h: 'brazo', p: P('0.2,-0.1 0.22,-0.7 0.4,-0.95 0.66,-0.95 0.9,-0.75 0.92,-0.3 0.72,-0.1 0.5,0 0.3,0') },
  { id: 'antebrazo-flexores', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.04,0.1 0.06,0.8 0.25,0.95 0.5,0.7 0.8,0.45 0.95,0.1 0.7,0 0.4,-0.05 0.15,-0.05') },
  { id: 'antebrazo-extensores', m: 'antebrazo', t: 'm', h: 'antebrazo', p: P('0.04,-0.1 0.06,-0.8 0.25,-0.95 0.5,-0.7 0.8,-0.45 0.95,-0.1 0.7,0 0.4,0.05 0.15,0.05') },
];
