import type { Ancla, Pose, Segmento, Vec, Vista } from './figura';

/** Elementos del escenario (banco, polea, rodillos…) en coordenadas del mundo: x, altura. */
export type Prop =
  | { t: 'banco'; x: [number, number]; h: number }
  | { t: 'linea'; de: Vec; a: Vec; ancho?: number; rol?: 'estructura' }
  | { t: 'disco'; en: 'cadera' | 'mano' | 'tobillo'; r?: number }
  | { t: 'cable'; a: Vec }
  | { t: 'placa'; ang: number }
  /**
   * Rodillo o almohadilla de la máquina apoyado en una parte del cuerpo; se marca en color porque es donde hay que
   * colocarlo y se mueve con el cuerpo. `lado` lo separa del segmento (hacia la izquierda de base→punta); con `largo`
   * es un cojín alargado en vez de un rodillo visto de punta; `placa` dibuja detrás el disco de una barra; con `pivote`
   * se dibuja la palanca paralela al segmento.
   */
  | { t: 'rodillo'; seg: Segmento; k: number; lado: number; r?: number; largo?: number; placa?: number; pivote?: boolean; i?: 0 | 1 | 'ambos' }
  /** Asa o barra que se sujeta, en la mano; con `pivote`, la palanca de la máquina hasta ese punto. */
  | { t: 'asa'; pivote?: Vec; r?: number };

/** Una indicación de colocación: se numera en el dibujo y se lista debajo. */
export interface Ajuste {
  texto: string;
  /** A qué apunta la marca. */
  ancla: Ancla;
  /** Dónde se dibuja la insignia numerada, respecto del ancla (unidades del dibujo). */
  d: Vec;
}

/** Cómo van las manos sobre lo que se agarra. */
export interface Agarre {
  /** Prono: nudillos arriba. Supino: nudillos abajo (palmas hacia ti). Neutro: palmas enfrentadas. */
  orientacion: 'prono' | 'supino' | 'neutro';
  ancho: 'estrecho' | 'hombros' | 'ancho';
  con: 'barra' | 'asas' | 'cuerda' | 'mancuernas' | 'triangulo';
  texto: string;
}

export interface Ejecucion {
  vista: Vista;
  /** Posición inicial y posición final del movimiento. */
  poses: [Pose, Pose];
  fases: [string, string];
  props?: Prop[];
  /** Se mantiene la posición (plancha): no se anima. */
  estatico?: boolean;
  /** Dibujo del patrón de movimiento, no del ejercicio exacto. */
  generica?: boolean;
  /** Dónde colocar rodillos, almohadillas y manos según la máquina. */
  ajustes?: Ajuste[];
  agarre?: Agarre;
}

const espejo = (a: number) => 180 - a;
const IZQ = (u: number, f: number) => ({ u: espejo(u), f: espejo(f) });

// ---------- Poses reutilizables ----------

const SENTADILLA: Ejecucion = {
  vista: 'lateral',
  fases: ['De pie, pies al ancho de caderas', 'Baja con la espalda neutra y vuelve a subir'],
  poses: [
    { h: [-2, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -60, f: 40 } },
    { h: [-28, 56], T: 60, P1: { a: [0, 8], d: 1 }, B1: { u: -60, f: 40 } },
  ],
};

const GOBLET: Ejecucion = {
  ...SENTADILLA,
  props: [{ t: 'disco', en: 'mano', r: 4 }],
  ajustes: [
    { texto: 'Sostén la mancuerna o la kettlebell contra el pecho, con los codos hacia abajo.', ancla: { seg: 'antebrazo', k: 1 }, d: [22, 6] },
    { texto: 'Pies al ancho de las caderas o un poco más, con las puntas ligeramente hacia afuera.', ancla: { seg: 'pierna', k: 1 }, d: [26, 16] },
  ],
  agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'mancuernas', texto: 'Ambas manos bajo un extremo de la mancuerna, o en las asas de la kettlebell.' },
};

const BISAGRA: Ejecucion = {
  vista: 'lateral',
  fases: ['De pie, rodillas sueltas', 'Lleva la cadera atrás y baja el tronco con la espalda recta'],
  poses: [
    { h: [-2, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90 } },
    { h: [-34, 84], T: 15, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90 } },
  ],
};

const SALTO: Ejecucion = {
  vista: 'lateral',
  fases: ['Agáchate y lleva los brazos atrás', 'Salta extendiendo todo el cuerpo y aterriza suave'],
  poses: [
    { h: [-28, 58], T: 55, P1: { a: [0, 8], d: 1 }, B1: { u: -130, f: -120 } },
    { h: [2, 124], T: 90, P1: { a: [2, 38], d: 1 }, B1: { u: 70, f: 80 } },
  ],
};

const JALON: Ejecucion = {
  vista: 'lateral',
  fases: ['Brazos estirados arriba, hombros abajo', 'Lleva la barra al pecho con los codos hacia abajo'],
  props: [
    { t: 'banco', x: [-26, 10], h: 48 },
    { t: 'linea', de: [-12, 50], a: [-28, 128], ancho: 6 },
    { t: 'cable', a: [14, 208] },
    { t: 'rodillo', seg: 'muslo', k: 0.78, lado: 9, r: 5 },
    { t: 'asa', r: 3.4 },
  ],
  poses: [
    { h: [0, 56], T: 100, P1: { t: -5, s: -95 }, B1: { m: [16, 158], e: -1 } },
    { h: [0, 56], T: 104, P1: { t: -5, s: -95 }, B1: { m: [20, 98], e: -1 } },
  ],
  ajustes: [
    { texto: 'Rodillos de los muslos: bájalos hasta que sujeten firme la parte alta de los muslos.', ancla: { seg: 'muslo', k: 0.78, lado: 9 }, d: [20, 20] },
    { texto: 'Barra con agarre prono (nudillos arriba), un poco más abierto que los hombros.', ancla: { seg: 'antebrazo', k: 1 }, d: [22, 0] },
    { texto: 'Pecho arriba y tronco apenas inclinado hacia atrás: la barra baja hasta la parte alta del pecho.', ancla: { seg: 'tronco', k: 0.55, lado: -9 }, d: [24, -14] },
  ],
  agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Una vez y media el ancho de los hombros, con el pulgar rodeando la barra.' },
};

const REMO: Ejecucion = {
  vista: 'lateral',
  fases: ['Brazos estirados, tronco apenas inclinado', 'Tira hacia el abdomen juntando las escápulas'],
  props: [
    { t: 'banco', x: [-26, 10], h: 48 },
    { t: 'cable', a: [120, 96] },
    { t: 'placa', ang: 10 },
    { t: 'asa', r: 3.4 },
  ],
  poses: [
    { h: [0, 56], T: 78, P1: { a: [64, 26], d: 1 }, B1: { m: [58, 106], e: -1 } },
    { h: [0, 56], T: 96, P1: { a: [64, 26], d: 1 }, B1: { m: [10, 90], e: -1 } },
  ],
  ajustes: [
    { texto: 'Pies en la plataforma, con las rodillas apenas flexionadas (nunca bloqueadas).', ancla: { seg: 'pierna', k: 1 }, d: [10, 24] },
    { texto: 'Agarre neutro (triángulo): palmas enfrentadas y codos pegados al cuerpo.', ancla: { seg: 'antebrazo', k: 1 }, d: [0, 22] },
    { texto: 'Tronco erguido y pecho al frente: tira con los codos y las escápulas, sin balancear la espalda.', ancla: { seg: 'tronco', k: 0.6, lado: 9 }, d: [-22, 10] },
  ],
  agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'triangulo', texto: 'Las dos manos en el triángulo, con los pulgares hacia ti.' },
};

const PRESS_PECHO: Ejecucion = {
  vista: 'lateral',
  fases: ['Manos a la altura del pecho, codos atrás', 'Empuja hacia adelante sin bloquear los codos'],
  props: [
    { t: 'banco', x: [-26, 12], h: 48 },
    { t: 'linea', de: [-14, 52], a: [-26, 134], ancho: 6 },
  ],
  poses: [
    { h: [0, 56], T: 94, P1: { t: -5, s: -90 }, B1: { m: [20, 108], e: -1 } },
    { h: [0, 56], T: 94, P1: { t: -5, s: -90 }, B1: { m: [50, 112], e: -1 } },
  ],
};

const PRESS_PECHO_MAQUINA: Ejecucion = {
  ...PRESS_PECHO,
  props: [...(PRESS_PECHO.props ?? []), { t: 'asa', pivote: [-36, 110], r: 3.4 }],
  ajustes: [
    { texto: 'Sube o baja el asiento hasta que las asas queden a la altura del pecho (línea de las axilas).', ancla: { seg: 'antebrazo', k: 1 }, d: [14, 22] },
    { texto: 'Espalda pegada al respaldo, con las escápulas hacia atrás y abajo.', ancla: { seg: 'tronco', k: 0.65, lado: 9 }, d: [-20, 14] },
    { texto: 'Muñecas rectas sobre las asas; empuja sin bloquear los codos.', ancla: { seg: 'antebrazo', k: 0.5 }, d: [4, -24] },
  ],
  agarre: { orientacion: 'prono', ancho: 'ancho', con: 'asas', texto: 'Asas a la anchura del pecho, con las muñecas alineadas con los antebrazos.' },
};

const PRESS_VERTICAL: Ejecucion = {
  vista: 'lateral',
  fases: ['Manos a la altura de los hombros', 'Empuja hacia arriba sin arquear la zona lumbar'],
  poses: [
    { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { m: [14, 154], e: -1 } },
    { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { m: [8, 204], e: -1 } },
  ],
};

const PLANCHA: Ejecucion = {
  vista: 'lateral',
  estatico: true,
  fases: ['Cuerpo en línea recta, abdomen y glúteos firmes', 'Mantén la posición respirando'],
  poses: [
    { s: [47, 36], T: 9.1, P1: { a: [-96, 13] }, B1: { u: -90, f: 0 } },
    { s: [47, 36], T: 9.1, P1: { a: [-96, 13] }, B1: { u: -90, f: 0 } },
  ],
};

// ---------- Ejercicios con dibujo propio ----------

const PROPIAS: Record<string, Ejecucion> = {
  'ej-hip-thrust': {
    vista: 'lateral',
    fases: ['Espalda alta apoyada en el banco, cadera abajo', 'Empuja con los talones hasta alinear rodillas, cadera y hombros'],
    props: [{ t: 'banco', x: [-100, -58], h: 46 }, { t: 'rodillo', seg: 'tronco', k: 0.07, lado: -12, r: 5, placa: 11 }],
    poses: [
      { s: [-66, 50], T: 150, P1: { a: [40, 8], d: 1 }, B1: { u: -20, f: -10 } },
      { s: [-66, 52], T: 178, P1: { a: [40, 8], d: 1 }, B1: { u: 11, f: 11 } },
    ],
    ajustes: [
      { texto: 'El borde del banco queda justo debajo de los omóplatos.', ancla: { xy: [-58, 46] }, d: [-2, 30] },
      { texto: 'La barra va sobre el pliegue de la cadera, con almohadilla; no sobre el abdomen.', ancla: { seg: 'tronco', k: 0.07, lado: -12 }, d: [24, 16] },
      { texto: 'Pies planos al ancho de las caderas; arriba, las espinillas quedan verticales.', ancla: { seg: 'pierna', k: 1 }, d: [16, 26] },
    ],
    agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Manos sobre la barra, más abiertas que los hombros: solo la sujetan, no tiran.' },
  },
  'ej-prensa-trineo': {
    vista: 'lateral',
    fases: ['Rodillas flexionadas, pies en la plataforma', 'Empuja hasta casi extender las piernas, sin bloquear'],
    props: [{ t: 'linea', de: [8, 12], a: [-62, 82], ancho: 9 }, { t: 'placa', ang: 45 }, { t: 'asa', r: 3.4 }],
    poses: [
      { h: [0, 22], T: 135, P1: { a: [36, 64], d: 1 }, B1: { u: -70, f: -50 } },
      { h: [0, 22], T: 135, P1: { a: [64, 76], d: 1 }, B1: { u: -70, f: -50 } },
    ],
    ajustes: [
      { texto: 'Espalda y glúteos pegados al respaldo: la pelvis no se despega al bajar.', ancla: { seg: 'tronco', k: 0.25, lado: 9 }, d: [-16, -14] },
      { texto: 'Pies al ancho de las caderas, en el centro de la plataforma.', ancla: { seg: 'pierna', k: 1 }, d: [-14, 24] },
      { texto: 'Las rodillas siguen la línea de los pies; arriba no las bloquees.', ancla: { seg: 'muslo', k: 1 }, d: [-10, 22] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'asas', texto: 'Manos en las asas laterales del asiento: sujetan, no empujan.' },
  },
  'ej-sentadilla-bulgara': {
    vista: 'lateral',
    fases: ['Pie trasero en el banco, peso sobre la pierna de adelante', 'Baja en vertical hasta que el muslo quede casi paralelo'],
    props: [{ t: 'banco', x: [-106, -74], h: 40 }, { t: 'disco', en: 'mano', r: 4 }],
    poses: [
      { h: [-18, 94], T: 88, P1: { a: [0, 8], d: 1 }, P2: { a: [-84, 48], d: 1 }, B1: { u: -90, f: -90 } },
      { h: [-30, 50], T: 78, P1: { a: [0, 8], d: 1 }, P2: { a: [-84, 48], d: 1 }, B1: { u: -90, f: -90 } },
    ],
    ajustes: [
      { texto: 'Empeine del pie trasero apoyado en el banco, que queda a la altura de la rodilla.', ancla: { seg: 'pierna', k: 1, i: 1 }, d: [0, 28] },
      { texto: 'Pie delantero a un paso largo del banco; la rodilla va en línea con la punta del pie.', ancla: { seg: 'pierna', k: 1, i: 0 }, d: [22, 18] },
      { texto: 'Una mancuerna en cada mano, con los brazos sueltos a los lados.', ancla: { seg: 'antebrazo', k: 1 }, d: [20, 4] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas hacia los muslos y muñecas rectas.' },
  },
  'ej-curl-femoral': {
    vista: 'lateral',
    fases: ['Boca abajo, piernas estiradas', 'Lleva los talones hacia los glúteos y vuelve despacio'],
    props: [{ t: 'linea', de: [-92, 26], a: [112, 26], ancho: 8 }, { t: 'rodillo', seg: 'pierna', k: 0.93, lado: -6, r: 4.5, pivote: true }],
    poses: [
      { h: [0, 34], T: 0, P1: { t: 180, s: 180 }, B1: { u: -5, f: 15 } },
      { h: [0, 34], T: 0, P1: { t: 180, s: 78 }, B1: { u: -5, f: 15 } },
    ],
    ajustes: [
      { texto: 'Rodillo sobre el tendón de Aquiles, justo por encima de los talones.', ancla: { seg: 'pierna', k: 0.93, lado: -6 }, d: [-6, 24] },
      { texto: 'El eje de giro de la máquina queda alineado con las rodillas.', ancla: { seg: 'pierna', k: 0, lado: 0 }, d: [0, -24] },
      { texto: 'Cadera pegada al banco: no la levantes al subir los talones.', ancla: { seg: 'tronco', k: 0.05 }, d: [0, 26] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'asas', texto: 'Asas bajo el pecho, con el pecho pegado al banco.' },
  },
  'ej-extension-cuadriceps': {
    vista: 'lateral',
    fases: ['Sentada con las rodillas dobladas a 90 grados', 'Estira las rodillas y vuelve con control'],
    props: [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'linea', de: [-16, 52], a: [-30, 130], ancho: 6 }, { t: 'rodillo', seg: 'pierna', k: 0.85, lado: 7, r: 4.5 }],
    poses: [
      { h: [0, 56], T: 96, P1: { t: -4, s: -90 }, B1: { u: -90, f: -60 } },
      { h: [0, 56], T: 96, P1: { t: -4, s: 6 }, B1: { u: -90, f: -60 } },
    ],
    ajustes: [
      { texto: 'Rodillo sobre la parte baja de las espinillas, justo encima de los tobillos.', ancla: { seg: 'pierna', k: 0.85, lado: 7 }, d: [22, 0] },
      { texto: 'El eje de giro queda a la altura de las rodillas: mueve el respaldo hasta lograrlo.', ancla: { seg: 'pierna', k: 0, lado: 0 }, d: [-2, 28] },
      { texto: 'Espalda apoyada y cadera al fondo del asiento; el borde queda a 2-3 dedos de la corva.', ancla: { seg: 'tronco', k: 0.25, lado: 9 }, d: [-20, 4] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'asas', texto: 'Manos en las asas laterales del asiento.' },
  },
  'ej-abduccion-maquina': {
    vista: 'frontal',
    fases: ['Sentada con las rodillas casi juntas', 'Abre las rodillas hacia los lados, sin rebotar, y vuelve con control'],
    props: [
      { t: 'banco', x: [-22, 22], h: 45 },
      { t: 'rodillo', seg: 'pierna', k: 0, lado: 7, r: 3.6, largo: 24, i: 'ambos' },
    ],
    poses: [
      { h: [0, 52], T: 90, P1: { t: 0, s: -90, z: 0.12 }, P2: { t: 180, s: -90, z: 0.12 }, B1: { u: -70, f: -120 }, B2: { u: -110, f: -60 } },
      { h: [0, 52], T: 90, P1: { t: 0, s: -90, z: 0.55 }, P2: { t: 180, s: -90, z: 0.55 }, B1: { u: -70, f: -120 }, B2: { u: -110, f: -60 } },
    ],
    ajustes: [
      { texto: 'Almohadillas en la cara externa de los muslos, justo encima de las rodillas.', ancla: { seg: 'pierna', k: 0, lado: 7, i: 0 }, d: [20, 22] },
      { texto: 'Espalda apoyada en el respaldo y pelvis al fondo del asiento.', ancla: { seg: 'tronco', k: 0.6 }, d: [-34, 22] },
      { texto: 'Manos en las asas laterales; los pies quedan apoyados, sin empujar con ellos.', ancla: { seg: 'antebrazo', k: 1, i: 0 }, d: [22, -6] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'asas', texto: 'Asas junto a las caderas: sujetan, no tiran.' },
  },
  'ej-sentadilla-salto': SALTO,
  'ej-zancada-lateral': {
    vista: 'frontal',
    fases: ['De pie, pies juntos', 'Da un paso largo al costado y baja sobre esa pierna, la otra queda estirada'],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 }, B1: { u: -80, f: 130 }, B2: { u: -100, f: 50 } },
      { h: [16, 80], T: 90, P1: { a: [60, 8], d: 1 }, P2: { a: [-34, 8], d: -1 }, B1: { u: -80, f: 130 }, B2: { u: -100, f: 50 } },
    ],
  },
  'ej-peso-muerto-unilateral': {
    vista: 'lateral',
    fases: ['De pie sobre una pierna, rodilla suelta', 'Inclina el tronco llevando la otra pierna atrás, en una sola línea'],
    props: [{ t: 'disco', en: 'mano', r: 4 }],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, P2: { t: -95, s: -95 }, B1: { u: -90, f: -90 } },
      { h: [-14, 86], T: 12, P1: { a: [0, 8], d: 1 }, P2: { t: 190, s: 190 }, B1: { u: -90, f: -90 } },
    ],
    ajustes: [
      { texto: 'Mancuerna en la mano del lado contrario a la pierna de apoyo (opcional).', ancla: { seg: 'antebrazo', k: 1 }, d: [22, 6] },
      { texto: 'La rodilla de apoyo queda suelta, no bloqueada; el peso va sobre el pie entero.', ancla: { seg: 'pierna', k: 0, lado: 0 }, d: [24, 8] },
    ],
  },
  'ej-equilibrio-unipodal': {
    vista: 'lateral',
    fases: ['De pie, apoya los dos pies', 'Levanta un pie y sostén el equilibrio con la pelvis nivelada'],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, P2: { t: -92, s: -92 }, B1: { u: -70, f: -50 } },
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, P2: { t: 5, s: -85 }, B1: { u: -30, f: -20 } },
    ],
  },
  'ej-jalon': JALON,
  'ej-remo-polea': REMO,
  'ej-press-pecho-maquina': PRESS_PECHO_MAQUINA,
  'ej-aperturas-posteriores': {
    vista: 'frontal',
    fases: ['Brazos al frente, manos a la anchura de los hombros', 'Abre los brazos hacia los lados juntando las escápulas'],
    props: [{ t: 'banco', x: [-20, 20], h: 45 }, { t: 'asa', r: 3.4 }],
    poses: [
      { h: [0, 52], T: 90, P1: { t: 0, s: -90, z: 0.12 }, P2: { t: 180, s: -90, z: 0.12 }, B1: { u: 0, f: 0, z: 0.06 }, B2: { u: 180, f: 180, z: 0.06 } },
      { h: [0, 52], T: 90, P1: { t: 0, s: -90, z: 0.12 }, P2: { t: 180, s: -90, z: 0.12 }, B1: { u: 3, f: 6, z: 1 }, B2: { u: 177, f: 174, z: 1 } },
    ],
    ajustes: [
      { texto: 'Pecho apoyado en la almohadilla; sube o baja el asiento hasta que las asas queden a la altura de los hombros.', ancla: { seg: 'tronco', k: 0.6 }, d: [-34, 20] },
      { texto: 'Agarre neutro (palmas enfrentadas) y codos apenas flexionados.', ancla: { seg: 'antebrazo', k: 1, i: 0 }, d: [14, -24] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'ancho', con: 'asas', texto: 'Asas a la altura de los hombros; empuja con los codos, no con las manos.' },
  },
  'ej-elevaciones-laterales': {
    vista: 'frontal',
    fases: ['Brazos a los costados', 'Sube los brazos hasta la altura de los hombros, con los codos apenas flexionados'],
    props: [{ t: 'disco', en: 'mano', r: 4 }],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 }, B1: { u: -85, f: -85 }, B2: IZQ(-85, -85) },
      { h: [0, 98], T: 90, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 }, B1: { u: 3, f: 8 }, B2: IZQ(3, 8) },
    ],
    ajustes: [
      { texto: 'Una mancuerna en cada mano, con las palmas hacia el cuerpo al empezar.', ancla: { seg: 'antebrazo', k: 1, i: 0 }, d: [18, -20] },
      { texto: 'Sube hasta la altura de los hombros, no más arriba, sin encoger el cuello.', ancla: { seg: 'brazo', k: 0.6, i: 0 }, d: [20, 20] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Mancuernas a los lados de los muslos al empezar.' },
  },
  'ej-elevacion-piernas': {
    vista: 'lateral',
    fases: ['Colgada de la barra, cuerpo quieto', 'Sube las rodillas hacia el pecho curvando un poco la pelvis'],
    props: [{ t: 'linea', de: [-34, 205], a: [34, 205], ancho: 4, rol: 'estructura' }],
    poses: [
      { s: [0, 151], T: 90, P1: { t: -90, s: -90 }, B1: { m: [0, 205] } },
      { s: [0, 151], T: 100, P1: { t: 12, s: -100 }, B1: { m: [0, 205] } },
    ],
    ajustes: [
      { texto: 'Agarre prono al ancho de los hombros y hombros lejos de las orejas.', ancla: { seg: 'antebrazo', k: 1 }, d: [26, -18] },
      { texto: 'Si usas soporte de antebrazos: codos a 90° y espalda pegada al respaldo.', ancla: { seg: 'tronco', k: 0.6, lado: 9 }, d: [-24, -6] },
    ],
    agarre: { orientacion: 'prono', ancho: 'hombros', con: 'barra', texto: 'Al ancho de los hombros, con el pulgar rodeando la barra.' },
  },
  'ej-plancha': {
    ...PLANCHA,
    ajustes: [
      { texto: 'Codos justo debajo de los hombros, con los antebrazos paralelos en el suelo.', ancla: { seg: 'brazo', k: 1 }, d: [-2, 26] },
      { texto: 'Cuerpo en una línea desde la cabeza hasta los talones; glúteos y abdomen firmes.', ancla: { seg: 'tronco', k: 0.5, lado: 9 }, d: [0, 22] },
    ],
  },
  'ej-crunch-polea': {
    vista: 'lateral',
    fases: ['De rodillas, cuerda junto a la cabeza', 'Enrolla el tronco llevando las costillas hacia la pelvis'],
    props: [{ t: 'cable', a: [14, 205] }, { t: 'asa', r: 3.4 }],
    poses: [
      { h: [0, 54], T: 90, P1: { t: -90, s: 180 }, B1: { m: [8, 124] } },
      { h: [0, 54], T: 38, P1: { t: -90, s: 180 }, B1: { m: [50, 100] } },
    ],
    ajustes: [
      { texto: 'Cuerda a los lados de la cabeza, con las manos junto a las orejas: los brazos no tiran.', ancla: { seg: 'antebrazo', k: 1 }, d: [-22, 8] },
      { texto: 'De rodillas, con la cadera sobre las rodillas y una colchoneta debajo.', ancla: { seg: 'muslo', k: 1 }, d: [22, 10] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'cuerda', texto: 'Un extremo de la cuerda en cada mano, pulgares hacia ti.' },
  },
};

// Variantes que se dibujan igual que otro ejercicio. Las que solo se parecen se marcan como genéricas.
const REUTILIZADAS = new Set(['ej-press-banca-mancuernas', 'ej-dominada-asistida', 'ej-remo-mancuerna']);
PROPIAS['ej-prensa-piernas'] = PROPIAS['ej-prensa-trineo'];
PROPIAS['ej-press-banca-mancuernas'] = PRESS_PECHO;
PROPIAS['ej-sentadilla-goblet'] = GOBLET;
PROPIAS['ej-sentadilla-barra'] = SENTADILLA;
PROPIAS['ej-sentadilla-caja'] = SENTADILLA;
PROPIAS['ej-peso-muerto-rumano'] = BISAGRA;
PROPIAS['ej-dominada-asistida'] = JALON;
PROPIAS['ej-remo-mancuerna'] = REMO;
// Hip thrust a una pierna: el mismo recorrido que el de dos pies, con la otra pierna recogida (rodilla a 90°, muslo casi vertical).
{
  const HT = PROPIAS['ej-hip-thrust'];
  const LIBRE = { t: 75, s: -15 };
  PROPIAS['ej-hip-thrust-unilateral'] = {
    ...HT,
    fases: ['Espalda alta en el banco, un pie apoyado y la otra pierna recogida', 'Empuja con el talón de apoyo hasta alinear tronco y muslo, sin girar la pelvis'],
    poses: [{ ...HT.poses[0], P2: LIBRE }, { ...HT.poses[1], P2: LIBRE }],
    ajustes: HT.ajustes?.map((a, i) => (i === 2 ? { ...a, texto: 'Pie de apoyo plano; arriba, la espinilla queda vertical y la pelvis nivelada, sin girar hacia el lado libre.' } : a)),
    agarre: HT.agarre,
  };
}

// ---------- Patrones (cuando no hay dibujo propio) ----------

const POR_PATRON: Record<string, Ejecucion | undefined> = {
  'dominante de rodilla': SENTADILLA,
  'bisagra de cadera': BISAGRA,
  'empuje horizontal': PRESS_PECHO,
  'empuje vertical': PRESS_VERTICAL,
  'tracción horizontal': REMO,
  'tracción vertical': JALON,
  impacto: SALTO,
  core: PLANCHA,
};

/** Variantes que reutilizan un dibujo porque el movimiento es prácticamente el mismo. */
const DIRECTAS = new Set(['ej-sentadilla-goblet', 'ej-sentadilla-barra', 'ej-sentadilla-caja', 'ej-peso-muerto-rumano', 'ej-prensa-piernas']);

/**
 * Un dibujo que sirve de guía general no lleva las indicaciones de una máquina concreta: sin rodillos marcados,
 * sin numeración ni esquema de agarre, y las asas pasan a ser una barra sin más.
 */
function comoPatron(e: Ejecucion): Ejecucion {
  const props = e.props?.filter((p) => p.t !== 'rodillo').map((p): Prop => (p.t === 'asa' ? { t: 'disco', en: 'mano', r: 3 } : p));
  return { ...e, props, ajustes: undefined, agarre: undefined, generica: true };
}

/**
 * Ejercicios cuyo patrón se dibuja en otra postura: el dibujo general es una barra, un banco o un salto de pie y
 * ellos son tumbados, a cuatro apoyos, en plancha o caminando. Enseñar ese dibujo sería enseñar otro movimiento,
 * así que no tienen ninguno: la guía muestra el texto, los músculos y las zonas. Se quitan de aquí cuando tengan dibujo propio.
 */
export const SIN_DIBUJO = new Set([
  // core: el patrón es la plancha frontal
  'ej-bird-dog', 'ej-dead-bug', 'ej-plancha-lateral', 'ej-pallof', 'ej-hollow-hold', 'ej-plancha-copenhague',
  'ej-paseo-granjero', 'ej-paseo-maleta', 'ej-lenador-polea',
  // bisagra de cadera: el patrón es de pie con la barra
  'ej-puente-gluteo', 'ej-puente-una-pierna', 'ej-hiperextension',
  // empuje: el patrón es un press sobre un banco o por encima de la cabeza; estos van con las manos en el suelo
  'ej-flexiones', 'ej-flexiones-inclinadas', 'ej-flexiones-rodillas', 'ej-flexiones-pica',
  // tracción horizontal: el patrón es un remo sentada o inclinada; este va con el cuerpo en horizontal bajo una barra
  // y las aperturas posteriores son con los brazos abiertos en un banco inclinado o en una máquina
  'ej-remo-invertido', 'ej-aperturas-posteriores-unilateral',
]);

/**
 * Dibujo de la ejecución de un ejercicio. Si no hay uno propio se usa el del patrón de movimiento
 * y se marca como genérico; los ejercicios de aislamiento sin dibujo, y los de `SIN_DIBUJO`, devuelven null.
 */
export function ejecucionDe(e: { id: string; patron: string }): Ejecucion | null {
  const propia = PROPIAS[e.id];
  if (propia) return DIRECTAS.has(e.id) || !REUTILIZADAS.has(e.id) ? propia : comoPatron(propia);
  if (SIN_DIBUJO.has(e.id)) return null;
  const patron = POR_PATRON[e.patron];
  return patron ? comoPatron(patron) : null;
}

export const IDS_CON_DIBUJO_PROPIO = Object.keys(PROPIAS);
