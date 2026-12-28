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

/** Boca arriba con la pelvis algo metida, para que la zona lumbar siga en el suelo. */
export const bicho = (P1: Pose['P1'], u: number, R = 3): Pose => ({ h: [0, 11], T: 180, R, Rc: 0.4, c: 0, pv: 10, P1, P2: { t: 90, s: 0 }, B1: { u: 90, f: 90 }, B2: { u, f: u } });
export const barco = (T: number, R: number, t: number, s: number, u: number): Pose => ({ h: [0, 11], T, R, Rc: 0.6, c: -14, pv: 14, P1: { t, s, fp: 30 }, B1: { u, f: u, es: 1 } });
/** Paso con el peso en la mano cercana: la otra pierna y el otro brazo, al revés. */
export const pasoCarga = (adelante: boolean): Pose => {
  const del = { a: [21, 9] as [number, number], d: 1 as const, pu: 3 }, det = { a: [-19, 12] as [number, number], d: 1 as const, ta: 7 };
  return { h: [0, 96.5], T: 90, R: 0, Rc: 0.5, P1: adelante ? { ...del } : { ...det }, P2: adelante ? { ...det } : { ...del }, B1: { u: -91, f: -88 }, B2: { u: adelante ? -76 : -106, f: adelante ? -62 : -96 } };
};
const maletaF = (P2: Pose['P1']): Pose => ({ h: [3, 97], T: 90, P1: { a: [10, 8], rodilla: [11, 52] }, P2, B1: { u: -80, f: -86 }, B2: { u: -124, f: -112 } });

/**
 * De lado sobre el antebrazo, vista de frente: `cad`, altura de la cadera. Los pies (o la rodilla, con `rod`) no se mueven;
 * la pierna y el brazo de arriba son los «0».
 */
export const deLado = (cad: number, mas: Partial<Pose> = {}): Pose => {
  const H: [number, number] = [-54, 48], h: [number, number] = [0, cad], T = (Math.atan2(H[1] - cad, H[0]) * 180) / Math.PI, pie: [number, number] = [88, 13];
  const n = Math.hypot(pie[0], pie[1] - cad), ux = pie[0] / n, uy = (pie[1] - cad) / n;
  const en = (d: number, sube: number): [number, number] => [ux * d, cad + uy * d + sube];
  return {
    h, T, P1: { a: en(n, 6), rodilla: en(46, 6) }, P2: { a: en(n, -5), rodilla: en(46, -5) },
    B1: { m: [-4, cad + 15], codo: [-30, cad + 34], es: -1 }, B2: { codo: [-58, 4], m: [-46, 3], es: -1 }, ...mas,
  };
};
/** Copenhague corta: el muslo de arriba, cerca de la rodilla, en el banco; la otra pierna cuelga suelta. */
export const copenhague = (cad: number, mas: Partial<Pose> = {}): Pose => deLado(cad, { P1: { a: [84, 51], rodilla: [45, 51] }, P2: { a: [70, 12], rodilla: [38, cad * 0.5 + 4] }, ...mas });
export const COPENHAGUE_PROPS: Prop[] = [{ t: 'banco', x: [34, 96], h: 44 }];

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
  'ej-dead-bug': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, caderas y rodillas a 90°, brazos al techo', 'Estira una pierna y el brazo contrario sin que la zona lumbar se despegue'],
    props: [{ t: 'colchoneta', x: [-94, 96] }],
    poses: [bicho({ t: 90, s: 0 }, 90), bicho({ t: 12, s: 12, fp: 10 }, 166)],
    media: bicho({ t: 56, s: -4 }, 128),
    claves: ['Costillas abajo: la zona lumbar no se mueve', 'Baja solo hasta donde la mantienes y suelta el aire', 'Si se arquea, deja la rodilla doblada'],
    musculos: { primarios: ['abdominales'], secundarios: ['flexores de cadera'] },
  },
  'ej-hollow-hold': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, rodillas al pecho y zona lumbar en el suelo', 'Despega los omóplatos y estira las piernas; aguanta respirando'],
    props: [{ t: 'colchoneta', x: [-94, 96] }],
    poses: [barco(179, 10, 116, 10, 24), barco(171, 34, 17, 17, 158)],
    media: barco(174, 28, 62, 8, 92),
    claves: ['La zona lumbar pegada manda: es lo que se entrena', 'Más fácil: piernas más altas, rodillas dobladas o brazos a los lados', 'Barbilla suave, sin tirar del cuello'],
    musculos: { primarios: ['abdominales'], secundarios: ['flexores de cadera', 'oblicuos'] },
  },
  'ej-paseo-maleta': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Peso en una mano, tronco alto y paso corto', 'Cambia de pie sin que el peso te mueva el tronco'],
    props: [{ t: 'kettlebell', i: 0 }],
    poses: [pasoCarga(true), pasoCarga(false)],
    media: { h: [0, 97.6], T: 90, R: 0, Rc: 0.5, P1: { a: [1, 8], d: 1, pu: 0, ta: 0 }, P2: { a: [3, 19], d: 1, ta: 0, pu: 0 }, B1: { u: -91, f: -88 }, B2: { u: -91, f: -79 } },
    claves: ['Pasos cortos y lentos', 'El peso cuelga quieto, sin balancearse'],
    control: {
      titulo: 'De frente: tronco y pelvis', vista: 'frontal', props: [{ t: 'kettlebell', i: 0 }],
      poses: [maletaF({ a: [-9, 8], rodilla: [-10, 52] }), maletaF({ a: [-9, 26], rodilla: [-9, 60] })],
      guias: [{ t: 'nivel', de: 'cadera.1', a: 'cadera.0' }, { t: 'nivel', de: 'hombro.1', a: 'hombro.0' }],
      claves: ['Hombros y pelvis nivelados', 'No te inclines hacia el peso ni al lado contrario'],
    },
    musculos: { primarios: ['oblicuos', 'antebrazo'], secundarios: ['glúteo medio', 'trapecio superior', 'abdominales'] },
  },
  'ej-plancha-lateral': {
    vista: 'frontal', titulo: 'De lado, vista de frente',
    fases: ['De lado, antebrazo bajo el hombro y pies uno sobre otro', 'Sube la cadera hasta que el cuerpo quede en línea y aguanta'],
    props: [{ t: 'colchoneta', x: [-90, 112] }],
    poses: [deLado(17), deLado(34)],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    claves: ['Codo justo debajo del hombro', 'El pecho mira al frente: el cuerpo no se gira', 'La cadera de abajo no cae'],
    musculos: { primarios: ['oblicuos', 'glúteo medio'], secundarios: ['abdominales', 'deltoides medio'] },
  },
  'ej-plancha-copenhague': {
    vista: 'frontal', titulo: 'De lado, vista de frente (versión corta)',
    fases: ['De lado, rodilla de arriba apoyada en el banco y la otra pierna suelta', 'Aprieta el muslo contra el banco y sube la cadera hasta la línea'],
    props: COPENHAGUE_PROPS,
    poses: [copenhague(20), copenhague(43)],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    claves: ['El apoyo va por encima de la rodilla, nunca en la espinilla', 'Codo debajo del hombro', 'Para si molesta la cara interna de la rodilla'],
    musculos: { primarios: ['aductores'], secundarios: ['oblicuos', 'abdominales'] },
  },
};
