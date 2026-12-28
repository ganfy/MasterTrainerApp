import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';

/** Ejercicios que no están en el catálogo y se buscan por nombre (sin tildes): máquinas y variantes de core. */
const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });

/** De pie en la máquina de abductores, de frente: los dos pies se abren a la vez, con la cadera algo atrás. */
const dePie = (x: number, rod: number): Pose => ({
  h: [0, 88], T: 90, P1: { a: [x, 12], rodilla: [rod, 52] }, P2: { a: [-x, 12], rodilla: [-rod, 52] },
  B1: { m: [24, 98], codo: [30, 118] }, B2: { m: [-24, 98], codo: [-30, 118] },
});

/** Crunch en máquina: la cadera no se mueve y el tronco se enrolla; las asas van a los lados de la cabeza. */
const crunchMaquina = (T: number, R: number, pv: number, manos: Vec): Pose => ({
  h: [0, 56], T, R, Rc: 0.6, pv, c: -R * 0.35, P1: { a: [44, 10], d: 1 }, B1: { m: manos, e: -1, re: -1 },
});

/** Cuadrupedia: rodillas a `alto` cm del suelo, manos bajo los hombros. */
export const oso = (alto: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 45 + alto], T: 9, R: 12, Rc: 0.7, pv: 6, c: -4, P1: { a: [-34, 14 + alto * 0.3], rodilla: [3, 6 + alto], ta: 8 },
  B1: { m: [57, 3], e: -1, pa: 0, re: -2.4 }, ...mas,
});

/** Banco predicador: el brazo descansa en la almohadilla y solo gira el antebrazo. */
const predicador = (f: number): Pose => ({ h: [-6, 58], T: 80, R: 8, Rc: 0.6, c: -4, P1: { a: [38, 8], d: 1 }, B1: { u: -42, f } });

/** Dragon flag con las piernas largas: del hombro al tobillo, una sola pieza. */
export const banderaLarga = (g: number, curva: number, pv: number, s: Vec, cad: number, mas: Partial<Pose> = {}): Pose => ({
  s, T: 180 + g, c: -g, pv, R: curva, Rc: 0.42, P1: { t: g + cad, s: g + cad - 2, fp: 34 }, B1: { m: [-76, 49], e: -1, es: -3 }, ...mas,
});
export const BANCO_BANDERA: Prop[] = [{ t: 'banco', x: [-76, 24], h: 45 }, { t: 'agarre', oculto: true }];

/** Extensión lumbar sentada: la cadera, fija; el respaldo va con la espalda alta. */
export const lumbarMaquina = (T: number, R: number, pv: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 56], T, R, Rc: 0.4, pv, c: 90 - T > 0 ? (90 - T) * 0.2 : 0, P1: { a: [44, 10], d: 1 }, B1: { m: [18 + 30 * Math.cos((T * Math.PI) / 180), 58 + 36 * Math.sin((T * Math.PI) / 180)], e: -1 }, ...mas,
});
export const LUMBAR_PROPS: Prop[] = [{ t: 'banco', x: [-20, 14], h: 48 }, { t: 'linea', de: [40, 2], a: [54, 10], ancho: 5, rol: 'estructura' }, { t: 'rodillo', seg: 'tronco', k: 0.84, lado: 11.5, r: 5 }];

/** De lado en el banco romano a 45°, visto de frente a la persona: los pies abajo a la izquierda. */
const romano = (T: number): Pose => ({
  h: [6, 76], T, c: 0, P1: { a: [-52, 14], rodilla: [-20, 48] }, P2: { a: [-60, 22], rodilla: [-29, 54] },
  B1: { m: [6 + 46 * Math.cos((T * Math.PI) / 180) - 10 * Math.sin((T * Math.PI) / 180), 76 + 46 * Math.sin((T * Math.PI) / 180) + 10 * Math.cos((T * Math.PI) / 180)], e: 1 },
  B2: { m: [6 + 42 * Math.cos((T * Math.PI) / 180) + 8 * Math.sin((T * Math.PI) / 180), 76 + 42 * Math.sin((T * Math.PI) / 180) - 8 * Math.cos((T * Math.PI) / 180)], e: -1 },
});

/** Fondos en máquina: sentada, las asas bajan junto a la cadera. */
export const fondos = (manos: Vec, es: number, re: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 56], T: 94, R: -4, Rc: 0.7, pv: 0, c: 0, P1: { a: [44, 8], d: 1 }, B1: { m: manos, e: -1, es, re }, ...mas,
});
export const FONDOS_PROPS: Prop[] = [{ t: 'banco', x: [-26, 14], h: 48 }, { t: 'linea', de: [-17, 52], a: [-24, 134], ancho: 6 }, { t: 'asa', pivote: [-46, 84], r: 3.2 }];

/** Dominada negativa, de espaldas: de la barbilla sobre la barra a los brazos largos. */
const negativa = (h: number, codo: Vec, es: number, re: number): Pose => ({
  h: [0, h], T: 90, P1: { t: -86, s: -92, fp: 30 }, P2: { t: -94, s: -88, fp: 30 },
  B1: { m: [17, 226], codo, es, re }, B2: { m: [-17, 226], codo: [-codo[0], codo[1]], es, re },
});
const BARRA_ALTA: Prop[] = [{ t: 'linea', de: [-62, 232], a: [62, 232], ancho: 3.6, rol: 'estructura' }, { t: 'agarre', oculto: true }];

export const PROPIOS: Record<string, Ejecucion> = {
  'abduccion de pie en maquina': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De pie, rodillas sueltas y almohadillas por fuera de las piernas', 'Abre las dos piernas a la vez hasta un rango cómodo y vuelve despacio'],
    props: [{ t: 'linea', de: [-24, 97], a: [24, 97], ancho: 3.4, rol: 'estructura' }, { t: 'rodillo', seg: 'pierna', k: 0.12, lado: 8.5, r: 4, largo: 16, i: 'ambos' }],
    poses: [dePie(13, 12), dePie(33, 28)],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
    claves: ['El tronco no se balancea', 'Rodillas en la línea de los pies', 'Vuelve en 2 o 3 segundos, sin dejar que las rodillas se cierren'],
    ajustes: [{ texto: 'Almohadillas por fuera, a la altura de las rodillas.', ancla: { seg: 'pierna', k: 0.12, lado: 8, i: 0 }, d: [22, 12] }],
    musculos: m(['glúteo medio', 'glúteo menor'], ['tensor de la fascia lata']),
  },
  'crunch en maquina': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Sentada, espalda larga y manos en las asas', 'Enrolla el tronco: las costillas van hacia la pelvis, y vuelve despacio'],
    props: [{ t: 'banco', x: [-22, 14], h: 48 }, { t: 'linea', de: [-14, 52], a: [-19, 92], ancho: 6 }, { t: 'asa', pivote: [-34, 104], r: 3.2 }],
    poses: [crunchMaquina(93, -2, 0, [16, 128]), crunchMaquina(70, 56, 8, [42, 97])],
    claves: ['Empuja con el abdomen, no con los brazos ni el cuello', 'La cadera se queda pegada al asiento', 'Suelta el aire al enrollarte'],
    musculos: m(['abdominales'], ['oblicuos']),
  },
  'cuadrupedia con rodillas elevadas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Manos bajo los hombros, rodillas bajo la cadera', 'Empuja el suelo y levanta las rodillas unos centímetros; aguanta respirando'],
    props: [{ t: 'colchoneta', x: [-62, 78] }],
    poses: [oso(0), oso(6, { R: 22, B1: { m: [57, 3], e: -1, pa: 0, re: -3.4 } })],
    claves: ['La espalda alta empuja el suelo y se redondea un poco', 'La cadera no sube ni se hunde', 'Si te molesta la muñeca, apoya los puños'],
    musculos: m(['abdominales'], ['serrato', 'cuádriceps', 'deltoides anterior']),
  },
  'pose de tigre (brazo y pierna adelantados)': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Rodillas a unos centímetros del suelo', 'Adelanta una mano y el pie contrario, y aguanta con la pelvis quieta'],
    props: [{ t: 'colchoneta', x: [-62, 96] }],
    poses: [
      oso(6, { P2: { a: [-34, 15.8], rodilla: [3, 12], ta: 8 }, B2: { m: [57, 3], e: -1, pa: 0, re: -2.4 } }),
      oso(6, { h: [4, 50], P2: { a: [-12, 15.8], rodilla: [25, 15], ta: 8 }, B1: { m: [80, 3], e: -1, pa: 0, re: -3 }, B2: { m: [56, 3], e: -1, pa: 0, re: -2.4 } }),
    ],
    claves: ['Las dos caderas miran al suelo', 'Rodillas siempre bajas', 'Da el paso corto: manda la estabilidad'],
    musculos: m(['abdominales'], ['serrato', 'cuádriceps', 'deltoides anterior']),
  },
  'curl de biceps en maquina': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Brazos apoyados en la almohadilla, codos en el eje de la máquina', 'Dobla los codos sin despegar los brazos y baja lento, sin soltar al final'],
    props: [{ t: 'banco', x: [-26, 8], h: 50 }, { t: 'linea', de: [10, 96], a: [36, 74], ancho: 8 }, { t: 'linea', de: [30, 4], a: [30, 74], ancho: 4, rol: 'estructura' }, { t: 'asa', pivote: [25, 88], r: 3 }],
    poses: [predicador(-34), predicador(88)],
    claves: ['El brazo no se despega del apoyo', 'Muñecas en línea con el antebrazo', 'Para antes de estirar del todo y baja en 3 segundos'],
    ajustes: [{ texto: 'El codo queda a la altura del eje de la máquina: sube o baja el asiento.', ancla: { seg: 'brazo', k: 1 }, d: [4, -26] }],
    musculos: m(['bíceps'], ['braquial']),
  },
  'dominada negativa': {
    vista: 'frontal', titulo: 'Vista posterior: escápulas', espalda: true,
    fases: ['Arriba con ayuda del cajón: barbilla sobre la barra y omóplatos abajo', 'Baja en 5 segundos hasta estirar los brazos, sin soltarte'],
    props: BARRA_ALTA,
    poses: [negativa(168, [31, 203], -2.6, 2.4), negativa(118, [19, 199], 1.6, -1)],
    media: negativa(143, [33, 201], -1.4, 1),
    claves: ['Frena todo el recorrido, también el final', 'Hombros lejos de las orejas hasta el último tramo', 'Vuelve a subir con el cajón, no con impulso'],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'asas', texto: 'Palmas enfrentadas o hacia ti, al ancho de los hombros.' },
    musculos: m(['dorsal ancho', 'bíceps'], ['trapecio inferior', 'antebrazo']),
  },
  'dragon flag': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Arriba, con el peso en los hombros y el cuerpo largo', 'Baja lento como una sola pieza: del hombro al tobillo no se dobla nada'],
    props: BANCO_BANDERA,
    poses: [banderaLarga(64, 40, 18, [-36, 56], 12), banderaLarga(9, 9, 7, [-40, 53.5], -1)],
    media: banderaLarga(38, 26, 13, [-38, 55], 5),
    guias: [{ t: 'linea', de: 'hombro', a: 'tobillo.0', mas: 4 }],
    claves: ['El peso va en los hombros, no en el cuello', 'Glúteos y abdomen firmes: la lumbar no se arquea', 'Si se rompe la línea, dobla las rodillas'],
    musculos: m(['abdominales'], ['flexores de cadera', 'dorsal ancho']),
  },
  'extension lumbar en maquina': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Cadera fija y tronco inclinado, con el respaldo en la espalda alta', 'Empuja el respaldo despacio hasta quedar en línea, sin arquearte'],
    props: LUMBAR_PROPS,
    poses: [lumbarMaquina(58, 40, 10), lumbarMaquina(98, 0, 0)],
    claves: ['La cadera no se mueve del asiento', 'Terminas con el tronco en línea, no más atrás', 'Sin impulso: 2 o 3 segundos por tramo'],
    musculos: m(['erectores espinales'], ['glúteo mayor']),
  },
  'flexion lateral en banco romano': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De lado, cadera en la almohadilla: deja bajar el tronco con control', 'Sube hasta que el tronco siga la línea de las piernas, sin girar'],
    props: [{ t: 'linea', de: [-8, 58], a: [12, 76], ancho: 9 }, { t: 'linea', de: [-70, 3], a: [30, 3], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [6, 4], a: [2, 64], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [-68, 6], a: [-58, 14], ancho: 5, rol: 'estructura' }],
    poses: [romano(2), romano(44)],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    claves: ['El pecho mira al frente: no gires', 'Para en la línea del cuerpo, sin pasarte', 'El movimiento sale de la cintura'],
    musculos: m(['oblicuos'], ['abdominales', 'erectores espinales']),
  },
  'press de triceps en maquina (fondos)': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Espalda apoyada y asas junto a las costillas', 'Empuja hacia abajo hasta casi estirar los codos y sube controlando'],
    props: FONDOS_PROPS,
    poses: [fondos([13, 88], -1, 0.6), fondos([9, 60], -1.8, 0.6)],
    claves: ['Hombros lejos de las orejas', 'El codo no sube por detrás de la espalda', 'Muñecas rectas sobre las asas'],
    musculos: m(['tríceps'], ['pectoral mayor', 'deltoides anterior']),
  },
};
