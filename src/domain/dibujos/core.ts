import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose } from '../figura';

/** Core. En los ejercicios tumbados la cabeza queda a la izquierda. */
const BANCO: Prop[] = [{ t: 'banco', x: [-76, 24], h: 45 }, { t: 'agarre', oculto: true }];

/**
 * Dragon flag: solo se apoyan la cabeza y la parte alta de la espalda. `g` es cuánto queda la línea hombro-rodilla por
 * encima de la horizontal. El cuerpo no es una tabla: arriba la pelvis va metida y la espalda, redondeada; al bajar se
 * desenrolla desde los hombros hasta quedar casi larga, con el abdomen frenando.
 */
const bandera = (g: number, flex: number, curva: number, pv: number, s: [number, number], cad: number): Pose => ({
  s, T: 180 + g, c: -g, pv, R: curva, Rc: 0.42,
  P1: { t: g + cad, s: g + cad - flex, fp: 32 }, B1: { m: [-76, 49], e: -1, es: -3 },
});

/** Banco declinado a 18°: los rodillos quedan arriba, a la derecha, y la cabeza abajo. */
const DECLINADO: Prop[] = [
  { t: 'linea', de: [-88, 8], a: [-70, 30], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [52, 2], a: [48, 70], ancho: 5, rol: 'estructura' },
  { t: 'linea', de: [-90, 2], a: [66, 2], ancho: 4, rol: 'estructura' },
  { t: 'linea', de: [-88, 27], a: [30, 67], ancho: 7 },
  { t: 'rodillo', seg: 'muslo', k: 0.93, lado: -9, r: 5 }, { t: 'rodillo', seg: 'pierna', k: 0.9, lado: 6.5, r: 4.5 },
  { t: 'disco', en: 'mano', r: 11, canto: true }, { t: 'agarre', oculto: true },
];
/** `T` es la cuerda cadera-hombro: 198° es toda la espalda en el banco. El disco viaja pegado al pecho. */
const declinado = (T: number, R: number, pv: number, c: number): Pose => {
  const g = (T * Math.PI) / 180, cad: [number, number] = [0, 66];
  // Muñeca a 41 cm de la cadera siguiendo el tronco y 12 cm por delante, con el disco entre la mano y el pecho.
  const largo = 41 - R * 0.06, frente = 12 - R * 0.01;
  const m: [number, number] = [cad[0] + largo * Math.cos(g) + frente * Math.sin(g), cad[1] + largo * Math.sin(g) - frente * Math.cos(g)];
  return { h: cad, T, R, Rc: 0.62, pv, c: -c, P1: { t: 24, s: -62, fp: -4 }, B1: { m, e: -1, mu: T - 24, re: -1 } };
};

/** Crunch inverso: los hombros no se mueven y la pelvis rueda hacia las costillas. */
const inverso = (T: number, R: number, pv: number, t: number, s: number): Pose => ({
  s: [-56, 10], T, R, Rc: 0.3, pv, c: 180 - T, P1: { t, s, fp: 20 }, B1: { u: 0, f: 0 },
});

export const CORE: Record<string, Ejecucion> = {
  'dragon flag con rodillas dobladas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Arriba, con el peso en los hombros y las rodillas dobladas', 'Baja en 5 s como una sola pieza: del hombro a la rodilla no se dobla nada'],
    props: BANCO,
    poses: [bandera(66, 122, 44, 20, [-36, 56], 16), bandera(12, 92, 11, 7, [-40, 53.5], -1)],
    media: bandera(42, 108, 30, 15, [-38, 55], 7),
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 5 }],
    claves: ['Línea recta hombro, cadera y rodilla', 'El peso va en los hombros, no en el cuello', 'Apoya los pies antes de que la lumbar se arquee'],
    ajustes: [
      { texto: 'Manos agarradas al borde del banco, detrás de la cabeza.', ancla: { seg: 'antebrazo', k: 1 }, d: [-10, 26] },
      { texto: 'Se apoya la parte alta de la espalda; el cuello queda suelto.', ancla: { seg: 'tronco', k: 0.96, lado: 7 }, d: [4, -20] },
    ],
  },
  'crunch en banco declinado': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Espalda apoyada en el banco, disco pegado al pecho', 'Enrolla el tronco: las costillas van hacia la pelvis y la lumbar sigue apoyada'],
    props: DECLINADO,
    poses: [declinado(198, 4, 4, 0), declinado(178, 52, 14, 14)],
    media: declinado(188.5, 31, 10, 8),
    claves: ['Solo despegan los omóplatos: la lumbar no se levanta', 'Sube el pecho, no la cabeza: el cuello va suelto', 'Baja en 2 o 3 segundos, sin dejarte caer'],
    ajustes: [
      { texto: 'Rodillas sobre el rodillo de arriba y tobillos sujetos por el de abajo.', ancla: { seg: 'pierna', k: 0.95 }, d: [18, -12] },
      { texto: 'Disco abrazado contra el pecho, con las muñecas rectas.', ancla: { seg: 'antebrazo', k: 1.2 }, d: [14, -26] },
    ],
  },
  'ej-crunch-inverso': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, caderas y rodillas a 90°, brazos en el suelo', 'Enrolla la pelvis hacia las costillas hasta despegarla unos centímetros'],
    props: [{ t: 'colchoneta', x: [-90, 24] }],
    poses: [inverso(180, 4, 4, 90, 2), inverso(191, 46, 28, 128, 30)],
    media: inverso(185, 24, 17, 112, 18),
    claves: ['La pelvis se enrolla; las piernas no dan impulso', 'Baja despacio y para antes de que la lumbar se arquee', 'Hombros y cabeza quietos en el suelo'],
  },
};
