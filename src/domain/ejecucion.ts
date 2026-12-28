import type { Ancla, Pose, Segmento, Vec, Vista } from './figura';
import { CORE } from './dibujos/core';
import { MOVILIDAD } from './dibujos/movilidad';
import { PROPIOS } from './dibujos/propios';
import { PIERNA } from './dibujos/pierna';
import { SUPERIOR } from './dibujos/superior';

/** Elementos del escenario (banco, polea, rodillos…) en coordenadas del mundo: x, altura. */
export type Prop =
  | { t: 'banco'; x: [number, number]; h: number }
  | { t: 'linea'; de: Vec; a: Vec; ancho?: number; rol?: 'estructura' }
  | { t: 'disco'; en: 'cadera' | 'mano' | 'tobillo' | 'hombro' | 'rodilla'; r?: number; d?: Vec; detras?: boolean; /** Visto de canto, plano contra el pecho (vista lateral). */ canto?: boolean }
  /** Barra vista de frente sobre los hombros o en las manos; se mueve con el cuerpo. `ancho`: medio largo en cm. */
  | { t: 'barra'; en: 'hombro' | 'mano'; ancho: number; dh?: number; /** Barra de polea, sin discos. */ lisa?: boolean; /** Queda al otro lado del cuerpo: se dibuja detrás. */ detras?: boolean }
  /** Banda elástica entre dos puntos del cuerpo (`rodilla.0`, `tobillo.1`…) o de un punto a un anclaje fijo. */
  | { t: 'banda'; de: string; a: string | Vec }
  /** Cable de polea desde la mano (o el tobillo cercano) hasta `a`. */
  | { t: 'cable'; a: Vec; de?: 'mano' | 'tobillo' | 'barra'; i?: 0 | 1; detras?: boolean }
  /** Plataforma bajo el pie, perpendicular a `ang` (grados). `bola`: se apoya solo la base de los dedos y la placa la sigue. */
  | { t: 'placa'; ang: number; bola?: boolean }
  /**
   * Mancuerna en cada mano (o solo en la mano `i`). `largo`: se ve a lo largo (agarre neutro de lado, prono o supino de
   * frente); sin él, se ve de punta. Va cruzada en el puño, perpendicular al antebrazo. `hueca`: el disco de punta se
   * transparenta para que se vea la mano.
   */
  | { t: 'mancuerna'; largo?: boolean; hueca?: boolean; i?: 0 | 1 | 'ambos'; r?: number }
  /** Kettlebell colgando de la mano `i` (o entre las dos): el asa en el puño y la bola en la dirección de la mano. */
  | { t: 'kettlebell'; i?: 0 | 1; r?: number }
  /** Barra o asa vista de punta en el puño, con el disco detrás si `disco` (radio en cm). */
  | { t: 'agarre'; disco?: number; i?: 0 | 1 | 'ambos'; /** Solo cierra las manos: lo agarrado ya está en el escenario. */ oculto?: boolean }
  /** Pared o respaldo macizo: `x` es la cara que toca el cuerpo y `hacia` el lado donde está el muro (1 = derecha). */
  | { t: 'pared'; x: number; hacia: 1 | -1; alto?: number }
  /** Cajón o escalón macizo, del suelo a `h`. */
  | { t: 'cajon'; x: [number, number]; h: number }
  | { t: 'colchoneta'; x: [number, number] }
  /** Torre de poleas: columna en `x` y polea en `polea`, de donde sale el cable. */
  | { t: 'torre'; x: number; polea: Vec; alto?: number }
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

/**
 * Con qué se agarra al elegir otro agarre. Se conserva lo del ejercicio (las asas de la máquina, las mancuernas…), salvo que
 * no permita ese agarre: una barra recta no se coge en neutro, ni un triángulo o una cuerda en prono o supino.
 */
export function conQueSeAgarra(propio: Agarre, elegido: Agarre): Agarre['con'] {
  const neutro = elegido.orientacion === 'neutro';
  const imposible = propio.con === 'barra' ? neutro : propio.con === 'triangulo' || propio.con === 'cuerda' ? !neutro : false;
  return imposible || elegido.con === 'cuerda' || elegido.con === 'suelo' ? elegido.con : propio.con;
}

/** Cómo van las manos sobre lo que se agarra. */
export interface Agarre {
  /** Prono: nudillos arriba. Supino: nudillos abajo (palmas hacia ti). Neutro: palmas enfrentadas. */
  orientacion: 'prono' | 'supino' | 'neutro';
  ancho: 'estrecho' | 'hombros' | 'ancho';
  con: 'barra' | 'asas' | 'cuerda' | 'mancuernas' | 'triangulo' | 'banda' | 'suelo';
  /** Se trabaja con una sola mano: no hay ancho que comparar. */
  una?: boolean;
  texto: string;
}

/**
 * Guías de alineación (verdes, discontinuas, como en una lámina de técnica). Los puntos se nombran como en las guías
 * de técnica: `cadera`, `hombro`, `rodilla.0`, `tobillo.1`, `punta.0`… (0 = pierna cercana o derecha de la figura).
 */
export type Guia =
  /** Recta por dos puntos, prolongada `mas` cm por cada extremo. */
  | { t: 'linea'; de: string; a: string; mas?: number }
  /** Vertical que pasa por un punto, hasta el suelo o `alto` cm por encima y por debajo. */
  | { t: 'vertical'; por: string; alto?: number }
  /** Ángulo en `vertice` (arco y valor en grados, que cambia con el movimiento). */
  | { t: 'angulo'; vertice: string; a: string; b: string; r?: number }
  /** Nivel entre dos puntos (pelvis u hombros): recta con topes en los extremos. */
  | { t: 'nivel'; de: string; a: string };

/** Otra vista del mismo movimiento, que se anima a la vez que la principal (como el frente de una lámina). */
export interface VistaControl {
  titulo: string;
  vista: Vista;
  poses: [Pose, Pose];
  media?: Pose;
  props?: Prop[];
  guias?: Guia[];
  /** Qué comprobar en esta vista (lista corta, con ✓). */
  claves?: string[];
  /** Vista de frente, pero desde atrás: cambian los músculos que se ven. */
  espalda?: boolean;
}

export interface Ejecucion {
  vista: Vista;
  /** La vista principal es de frente pero desde atrás (cambian los músculos que se ven). */
  espalda?: boolean;
  /** Nombre de la vista principal («Vista lateral»). */
  titulo?: string;
  guias?: Guia[];
  /** Qué comprobar en la vista principal (lista corta, con ✓). */
  claves?: string[];
  /** Segunda vista sincronizada. */
  control?: VistaControl;
  /** Músculos que se marcan cuando quien dibuja no los da (por ejemplo, en prehab). */
  musculos?: { primarios: string[]; secundarios?: string[] };
  /** Posición inicial y posición final del movimiento. */
  poses: [Pose, Pose];
  /** Pose por la que pasa a mitad del recorrido, si no es la media de las otras dos (una curva que se deshace, por ejemplo). */
  media?: Pose;
  /** Encuadre de cerca, cuando el resto del cuerpo no se mueve: [x, altura] de dos esquinas, en cm. */
  cerca?: [Vec, Vec];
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
    // Pelvis algo metida (retroversión ligera): glúteos firmes y la zona lumbar sin hundirse.
    { s: [47, 36], T: 9.1, pv: 8, P1: { a: [-96, 13] }, B1: { u: -90, f: 0 } },
    { s: [47, 36], T: 9.1, pv: 8, P1: { a: [-96, 13] }, B1: { u: -90, f: 0 } },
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
      // Arriba, la pelvis algo metida (costillas abajo): la cadera se extiende sin arquear la zona lumbar.
      { s: [-66, 52], T: 178, pv: 8, P1: { a: [40, 8], d: 1 }, B1: { u: 11, f: 11 } },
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
      { h: [-14, 86], T: 12, P1: { a: [0, 8], d: 1 }, P2: { t: -170, s: -170 }, B1: { u: -90, f: -90 } },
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
    espalda: true,
    titulo: 'Vista posterior',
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
      // Al subir, la pelvis se mete (retroversión): es lo que hace trabajar al abdomen y no solo a los flexores de cadera.
      { s: [0, 151], T: 100, pv: 18, P1: { t: 12, s: -100 }, B1: { m: [0, 205] } },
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
    // De cara a la máquina, con la polea alta por delante. Lo que se mueve es la columna (se enrolla: `R`), no la cadera:
    // la pelvis queda casi quieta sobre las rodillas y las manos no se separan de la cabeza (los brazos no tiran).
    props: [{ t: 'cable', a: [34, 205] }, { t: 'asa', r: 3.4 }],
    poses: [
      // Tronco casi vertical y abdomen estirado (columna neutra o apenas extendida).
      { h: [0, 54], T: 82, R: -4, c: 4, pv: 0, P1: { t: -90, s: 180 }, B1: { m: [12, 124] } },
      // Enrollada: costillas hacia la pelvis, la espalda bien redondeada y la barbilla hacia el pecho; la cadera apenas se flexiona.
      // Al final la pelvis se mete (retroversión), que es la parte baja del enrollado.
      { h: [0, 54], T: 42, R: 55, c: -18, pv: 16, P1: { t: -90, s: 180 }, B1: { m: [55, 94] } },
    ],
    claves: ['La cadera no se va atrás: se enrolla la espalda', 'Costillas hacia la pelvis, codos hacia los muslos', 'Las manos no se separan de la cabeza'],
    ajustes: [
      { texto: 'Cuerda a los lados de la cabeza, con las manos junto a las orejas: los brazos no tiran.', ancla: { seg: 'antebrazo', k: 1 }, d: [-22, 8] },
      { texto: 'De rodillas, con la cadera sobre las rodillas y una colchoneta debajo.', ancla: { seg: 'muslo', k: 1 }, d: [22, 10] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'cuerda', texto: 'Un extremo de la cuerda en cada mano, pulgares hacia ti.' },
  },
};

// Variantes que se dibujan igual que otro ejercicio. Las que solo se parecen se marcan como genéricas.
const REUTILIZADAS = new Set(['ej-press-banca-mancuernas', 'ej-dominada-asistida', 'ej-remo-mancuerna',
  // Ejecuciones con otro equipo del mismo recorrido: el dibujo del principal como guía general (sin las asas ni los rodillos).
  'ej-aperturas-posteriores-banco', 'ej-hip-thrust-smith', 'ej-hip-thrust-maquina', 'ej-hip-thrust-mancuerna',
  'ej-peso-muerto-rumano-mancuernas', 'ej-peso-muerto-rumano-smith', 'ej-sentadilla-bulgara-smith', 'ej-press-banca-barra', 'ej-press-banca-smith']);
PROPIAS['ej-prensa-piernas'] = PROPIAS['ej-prensa-trineo'];
PROPIAS['ej-press-banca-mancuernas'] = PRESS_PECHO;
PROPIAS['ej-sentadilla-goblet'] = GOBLET;
PROPIAS['ej-sentadilla-barra'] = SENTADILLA;
PROPIAS['ej-sentadilla-caja'] = SENTADILLA;
PROPIAS['ej-peso-muerto-rumano'] = BISAGRA;
PROPIAS['ej-dominada-asistida'] = JALON;
PROPIAS['ej-remo-mancuerna'] = REMO;
// La apertura posterior en banco inclinado es la de la máquina, con el pecho en el banco y una mancuerna en cada mano.
PROPIAS['ej-aperturas-posteriores-banco'] = PROPIAS['ej-aperturas-posteriores'];
for (const id of ['ej-hip-thrust-smith', 'ej-hip-thrust-maquina', 'ej-hip-thrust-mancuerna']) PROPIAS[id] = PROPIAS['ej-hip-thrust'];
for (const id of ['ej-peso-muerto-rumano-mancuernas', 'ej-peso-muerto-rumano-smith']) PROPIAS[id] = BISAGRA;
PROPIAS['ej-sentadilla-bulgara-smith'] = PROPIAS['ej-sentadilla-bulgara'];
for (const id of ['ej-press-banca-barra', 'ej-press-banca-smith']) PROPIAS[id] = PRESS_PECHO;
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

// ---------- Vistas de control, guías verdes y dibujos de la lámina de técnica ----------
// Las claves cortas resumen las recomendaciones del atlas biomecánico (ver `claves.ts`); no imponen un ángulo fijo.

/** Sentadilla de frente: pies entre el ancho de cadera y de hombros, rodillas sobre la línea del pie. */
const sentF = (h: number, rx: number, ry: number, brazos: (h: number) => Pick<Pose, 'B1' | 'B2'>): Pose => ({
  h: [0, h], T: 90, P1: { a: [12, 8], rodilla: [rx, ry] }, P2: { a: [-12, 8], rodilla: [-rx, ry] }, ...brazos(h),
});
const MANOS_PECHO = (h: number): Pick<Pose, 'B1' | 'B2'> => ({ B1: { m: [2.5, h + 42], codo: [10, h + 28] }, B2: { m: [-2.5, h + 42], codo: [-10, h + 28] } });
const MANOS_BARRA = (h: number): Pick<Pose, 'B1' | 'B2'> => ({ B1: { m: [25, h + 60], codo: [26, h + 44] }, B2: { m: [-25, h + 60], codo: [-26, h + 44] } });
const MANOS_LADOS = (h: number): Pick<Pose, 'B1' | 'B2'> => ({ B1: { m: [19, h - 4], codo: [19, h + 24] }, B2: { m: [-19, h - 4], codo: [-19, h + 24] } });
const MANOS_CADERA = (h: number, x = 0): Pick<Pose, 'B1' | 'B2'> => ({ B1: { m: [x + 15, h + 8], codo: [x + 28, h + 28] }, B2: { m: [x - 15, h + 8], codo: [x - 28, h + 28] } });

const GUIAS_RODILLAS_F: Guia[] = [
  { t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'linea', de: 'rodilla.1', a: 'tobillo.1', mas: 8 },
  { t: 'nivel', de: 'cadera.1', a: 'cadera.0' },
];
const CLAVES_SENTADILLA_F = ['Pies entre el ancho de cadera y de hombros, apoyo completo', 'Rodillas sobre la línea del pie, sin irse hacia dentro'];
const GUIAS_SENTADILLA_L: Guia[] = [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }, { t: 'linea', de: 'cadera', a: 'hombro', mas: 4 }];
const CLAVES_SENTADILLA_L = ['Talón, base del dedo gordo y del meñique apoyados', 'Bajas hasta donde controlas pelvis y tronco'];

const controlSentadilla = (brazos: (h: number) => Pick<Pose, 'B1' | 'B2'>, props?: Prop[]): VistaControl => ({
  titulo: 'Vista frontal: rodillas y pies', vista: 'frontal',
  poses: [sentF(98, 10.4, 53, brazos), sentF(60, 15, 45, brazos)],
  props, guias: GUIAS_RODILLAS_F, claves: CLAVES_SENTADILLA_F,
});

{
  const conVistas = (e: Ejecucion, control: VistaControl): Ejecucion => ({
    ...e, titulo: 'Vista lateral', guias: GUIAS_SENTADILLA_L, claves: CLAVES_SENTADILLA_L, control,
  });
  PROPIAS['ej-sentadilla-goblet'] = conVistas(GOBLET, { ...controlSentadilla(MANOS_PECHO, [{ t: 'disco', en: 'mano', r: 4 }]) });
  const smithL: Ejecucion = {
    ...SENTADILLA,
    fases: ['De pie bajo la barra, apoyada en la parte alta de la espalda', 'Baja con la barra guiada y sube empujando el suelo'],
    props: [
      { t: 'linea', de: [-9, 0], a: [-9, 196], ancho: 3, rol: 'estructura' },
      { t: 'disco', en: 'hombro', r: 9, d: [-7, 4] },
    ],
    poses: [
      { ...SENTADILLA.poses[0], B1: { m: [-4, 158], e: 1 } },
      { ...SENTADILLA.poses[1], B1: { m: [-2, 108.5], e: 1 } },
    ],
    ajustes: [
      { texto: 'Barra sobre la parte alta de la espalda (trapecio), no sobre el cuello.', ancla: { seg: 'tronco', k: 1, lado: 8 }, d: [-24, 10] },
      { texto: 'Pies un poco por delante de la barra, al ancho de cadera u hombros.', ancla: { seg: 'pierna', k: 1 }, d: [24, 14] },
    ],
    agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Manos algo más abiertas que los hombros, muñecas rectas y codos bajo la barra.' },
  };
  const rieles: Prop[] = [
    { t: 'linea', de: [-46, 0], a: [-46, 200], ancho: 3, rol: 'estructura' },
    { t: 'linea', de: [46, 0], a: [46, 200], ancho: 3, rol: 'estructura' },
    { t: 'barra', en: 'hombro', ancho: 50, dh: 4 },
  ];
  PROPIAS['ej-sentadilla-smith'] = conVistas(smithL, controlSentadilla(MANOS_BARRA, rieles));
  const barraL: Ejecucion = { ...smithL, props: [{ t: 'disco', en: 'hombro', r: 9, d: [-7, 4] }], fases: ['De pie, barra sobre la parte alta de la espalda', 'Baja con la espalda neutra y sube empujando el suelo'] };
  PROPIAS['ej-sentadilla-barra'] = conVistas(barraL, controlSentadilla(MANOS_BARRA, [{ t: 'barra', en: 'hombro', ancho: 50, dh: 4 }]));
  PROPIAS['ej-sentadilla-caja'] = conVistas({ ...SENTADILLA, props: [{ t: 'banco', x: [-62, -24], h: 44 }] }, controlSentadilla(MANOS_PECHO));
}

// Zancada y sentadilla dividida: de lado y de frente, con el mismo paso.
{
  const zan = (h: Vec, T: number): Pose => ({ h, T, P1: { a: [0, 8], d: 1, ta: 0 }, P2: { a: [-66, 16], d: 1, ta: 10 }, B1: { u: -90, f: -90 } });
  const zanF = (h: Vec, kx: number, ky: number, rodAtras: Vec, atras: Vec = [-14, 14]): Pose => ({
    h, T: 90, P1: { a: [14, 8], rodilla: [kx, ky] }, P2: { a: atras, rodilla: rodAtras }, ...MANOS_LADOS(h[1]),
  });
  const zancada: Ejecucion = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Paso atrás: pie de delante entero, el de atrás sobre la punta', 'Baja en vertical hasta acercar la rodilla de atrás al suelo'],
    props: [{ t: 'disco', en: 'mano', r: 4 }],
    poses: [zan([-28, 92], 88), zan([-33, 56], 84)],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }, { t: 'linea', de: 'cadera', a: 'hombro', mas: 4 }],
    claves: ['Rodilla de delante en la línea del pie', 'Tronco estable y descenso vertical'],
    control: {
      titulo: 'Vista frontal: rodilla y pelvis', vista: 'frontal',
      poses: [zanF([0, 96], 15, 52, [-14, 56]), zanF([0, 66], 17, 40, [-14, 30])],
      props: [{ t: 'disco', en: 'mano', r: 4 }],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Pies separados a lo ancho, no en una sola línea', 'Pelvis nivelada al bajar'],
    },
  };
  PROPIAS['ej-zancada-atras'] = zancada;
  PROPIAS['ej-sentadilla-dividida'] = { ...zancada, props: [], poses: [{ ...zancada.poses[0], B1: { u: -80, f: -100 } }, { ...zancada.poses[1], B1: { u: -80, f: -100 } }], fases: ['Pies separados en paso largo, el de atrás sobre la punta', 'Baja en vertical y sube sin mover los pies'], control: { ...zancada.control!, props: [] } };
  const bul = PROPIAS['ej-sentadilla-bulgara'];
  PROPIAS['ej-sentadilla-bulgara'] = {
    ...bul, titulo: 'Vista lateral',
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Pie trasero en un apoyo estable y bajo', 'Rodilla de delante acompaña al pie'],
    control: {
      titulo: 'Vista frontal: rodilla y pelvis', vista: 'frontal',
      poses: [zanF([0, 96], 15, 52, [-13, 66], [-12, 44]), zanF([0, 62], 17, 40, [-13, 40], [-12, 44])],
      props: [{ t: 'disco', en: 'mano', r: 4 }],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Base con anchura lateral suficiente', 'Pelvis al frente y nivelada'],
    },
  };
}

// Subida al cajón y descenso de escalón: de lado y de frente, con la pelvis nivelada.
{
  const libreLado = (a: Vec, d: 1 | -1 = 1): Pose['P2'] => ({ a, d });
  PROPIAS['ej-subida-cajon'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Un pie entero sobre el cajón, el otro en el suelo', 'Sube empujando con la pierna de arriba, sin impulso de la de abajo'],
    props: [{ t: 'banco', x: [-4, 36], h: 30 }],
    poses: [
      { h: [-10, 84], T: 84, P1: { a: [12, 38], d: 1 }, P2: libreLado([-24, 8]), B1: { u: -100, f: -80 } },
      { h: [6, 127], T: 90, P1: { a: [12, 38], d: 1 }, P2: libreLado([0, 54]), B1: { u: -90, f: -90 } },
    ],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Toda la planta sobre el cajón', 'Altura que te permita controlar la bajada'],
    control: {
      titulo: 'Vista frontal: rodilla y pelvis', vista: 'frontal',
      props: [{ t: 'banco', x: [-2, 26], h: 30 }],
      poses: [
        { h: [3, 86], T: 90, P1: { a: [10, 38], rodilla: [13, 66] }, P2: { a: [-9, 8], rodilla: [-9, 46] }, B1: { u: -80, f: -100 }, B2: { u: -100, f: -80 } },
        { h: [3, 127], T: 90, P1: { a: [10, 38], rodilla: [10, 83] }, P2: { a: [-9, 52], rodilla: [-9, 88] }, B1: { u: -80, f: -100 }, B2: { u: -100, f: -80 } },
      ],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Pelvis nivelada, sin caer hacia el lado libre', 'Rodilla de apoyo sobre el pie'],
    },
  };
  PROPIAS['ej-step-down'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie sobre el escalón con una pierna, la otra al frente', 'Baja despacio hasta rozar el suelo con el talón libre y vuelve'],
    props: [{ t: 'banco', x: [-34, 4], h: 22 }],
    poses: [
      { h: [-8, 120], T: 90, P1: { a: [-6, 30], d: 1 }, P2: libreLado([8, 40]), B1: { u: -60, f: -30 } },
      { h: [-18, 96], T: 82, P1: { a: [-6, 30], d: 1 }, P2: libreLado([8, 10]), B1: { u: -40, f: -10 } },
    ],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Baja lento: el descenso es el ejercicio', 'Empieza con poca altura'],
    control: {
      titulo: 'Vista frontal: rodilla y pelvis', vista: 'frontal',
      props: [{ t: 'banco', x: [-2, 26], h: 22 }],
      poses: [
        { h: [3, 120], T: 90, P1: { a: [10, 30], rodilla: [10, 75] }, P2: { a: [-9, 36], rodilla: [-9, 76] }, B1: { u: -60, f: -20 }, B2: { u: -120, f: -160 } },
        { h: [3, 96], T: 90, P1: { a: [10, 30], rodilla: [13, 62] }, P2: { a: [-9, 9], rodilla: [-9, 52] }, B1: { u: -50, f: -10 }, B2: { u: -130, f: -170 } },
      ],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Rodilla sin irse hacia dentro', 'Pelvis nivelada durante la bajada'],
    },
  };
  const eq = PROPIAS['ej-equilibrio-unipodal'];
  PROPIAS['ej-equilibrio-unipodal'] = {
    ...eq, titulo: 'Vista lateral', claves: ['Rodilla de apoyo desbloqueada', 'Mirada fija en un punto'],
    control: {
      titulo: 'Vista frontal: pelvis nivelada', vista: 'frontal',
      poses: [
        { h: [0, 98], T: 90, P1: { a: [10, 8], rodilla: [9, 53] }, P2: { a: [-10, 8], rodilla: [-9, 53] }, B1: { u: -75, f: -95 }, B2: { u: -105, f: -85 } },
        { h: [3, 97], T: 90, P1: { a: [10, 8], rodilla: [11, 52] }, P2: { a: [-9, 34], rodilla: [-9, 62] }, B1: { u: -45, f: -60 }, B2: { u: -135, f: -120 } },
      ],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Trípode del pie de apoyo', 'Pelvis nivelada y tronco quieto'],
    },
  };
}

// Vista posterior de los tirones: se ve cómo bajan y se juntan las escápulas y cómo trabajan el dorsal y el trapecio.
{
  const sentadoAtras = (brazos: (h: number) => Pick<Pose, 'B1' | 'B2'>): Pose => sentF(56, 12, 52, brazos);
  const asiento: Prop = { t: 'banco', x: [-16, 16], h: 48 };
  const jalon = PROPIAS['ej-jalon'];
  PROPIAS['ej-jalon'] = {
    ...jalon, titulo: 'Vista lateral',
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      props: [asiento, { t: 'disco', en: 'mano', r: 3 }],
      poses: [
        sentadoAtras((h) => ({ B1: { m: [27, h + 104], codo: [31, h + 80] }, B2: { m: [-27, h + 104], codo: [-31, h + 80] } })),
        sentadoAtras((h) => ({ B1: { m: [24, h + 44], codo: [31, h + 32] }, B2: { m: [-24, h + 44], codo: [-31, h + 32] } })),
      ],
      claves: ['Escápulas hacia abajo y atrás al tirar', 'Hombros lejos de las orejas'],
    },
  };
  const remo = PROPIAS['ej-remo-polea'];
  PROPIAS['ej-remo-polea'] = {
    ...remo, titulo: 'Vista lateral',
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      props: [asiento, { t: 'disco', en: 'mano', r: 3, detras: true }],
      poses: [
        sentadoAtras((h) => ({ B1: { m: [10, h + 48], codo: [14, h + 50] }, B2: { m: [-10, h + 48], codo: [-14, h + 50] } })),
        sentadoAtras((h) => ({ B1: { m: [11, h + 42], codo: [28, h + 50] }, B2: { m: [-11, h + 42], codo: [-28, h + 50] } })),
      ],
      claves: ['Escápulas juntas al final del tirón', 'Hombros abajo, sin encogerlos'],
    },
  };
}

// Bisagras y empujes de cadera: guías de espalda y de alineación.
{
  PROPIAS['ej-peso-muerto-rumano'] = {
    ...BISAGRA, titulo: 'Vista lateral',
    props: [{ t: 'disco', en: 'mano', r: 4.5 }],
    poses: [BISAGRA.poses[0], { ...BISAGRA.poses[1], P1: { a: [0, 8], d: 1 } }],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }, { t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Cadera atrás, rodillas suavemente flexionadas', 'Pesas cerca de muslos y piernas', 'Paras cuando ya no mantienes la espalda neutra'],
    ajustes: [
      { texto: 'Una mancuerna en cada mano, rozando los muslos y luego las piernas.', ancla: { seg: 'antebrazo', k: 1 }, d: [22, 6] },
      { texto: 'Pies al ancho de las caderas; el peso repartido en todo el pie.', ancla: { seg: 'pierna', k: 1 }, d: [24, 14] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas hacia los muslos, brazos largos y codos sin doblar.' },
  };
  const pmu = PROPIAS['ej-peso-muerto-unilateral'];
  PROPIAS['ej-peso-muerto-unilateral'] = {
    ...pmu, titulo: 'Vista lateral',
    guias: [{ t: 'linea', de: 'hombro', a: 'tobillo.1', mas: 4 }],
    claves: ['Tronco y pierna libre como una sola pieza', 'Las dos crestas de la pelvis miran al suelo'],
  };
  const ht = PROPIAS['ej-hip-thrust'];
  const guiasHt: Guia[] = [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }, { t: 'vertical', por: 'tobillo.0', alto: 22 }];
  PROPIAS['ej-hip-thrust'] = { ...ht, titulo: 'Vista lateral', guias: guiasHt, claves: ['Escápulas en el banco, cuello libre', 'Arriba: cadera extendida, costillas abajo'] };
  const htu = PROPIAS['ej-hip-thrust-unilateral'];
  PROPIAS['ej-hip-thrust-unilateral'] = { ...htu, titulo: 'Vista lateral', guias: guiasHt, claves: ['Pelvis horizontal todo el recorrido', 'Rodilla de apoyo en la línea del pie'] };

  // Puente de glúteo en el suelo: hombros apoyados; el tronco gira alrededor de ellos.
  const puente = (T: number, extra: Partial<Pose> = {}): Pose => ({
    s: [-56, 9], T, c: 180 - T, P1: { a: [38, 8], d: 1 }, B1: { u: -2, f: -2 }, ...extra,
  });
  PROPIAS['ej-puente-gluteo'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, rodillas dobladas y pies apoyados', 'Eleva la pelvis hasta alinear hombros, cadera y rodillas'],
    poses: [puente(190), puente(205, { pv: 8 })],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }],
    claves: ['Pies planos a una distancia cómoda', 'Subes sin arquear la zona lumbar'],
  };
  PROPIAS['ej-puente-una-pierna'] = {
    ...PROPIAS['ej-puente-gluteo'],
    fases: ['Boca arriba, un pie apoyado y la otra pierna estirada', 'Eleva la pelvis sin que caiga hacia el lado libre'],
    poses: [puente(190, { P2: { t: 22, s: 22 } }), puente(205, { P2: { t: 10, s: 10 }, pv: 8 })],
    claves: ['Pelvis nivelada al subir', 'Empuja con el talón de apoyo'],
  };
}

// Máquinas: guías del ángulo de la rodilla y de la espalda apoyada.
{
  const pr = PROPIAS['ej-prensa-trineo'];
  const prensa: Ejecucion = {
    ...pr, titulo: 'Vista lateral',
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }, { t: 'linea', de: 'cadera', a: 'hombro', mas: 4 }],
    claves: ['Pelvis y espalda pegadas al respaldo', 'Rodillas en la línea de los pies', 'Arriba, sin bloquear las rodillas'],
  };
  PROPIAS['ej-prensa-trineo'] = prensa;
  PROPIAS['ej-prensa-piernas'] = prensa;
  PROPIAS['ej-prensa-unilateral'] = {
    ...prensa,
    fases: ['Un pie en el centro de la plataforma, rodilla flexionada', 'Empuja con esa pierna sin que la pelvis gire'],
    poses: [{ ...prensa.poses[0], P2: { a: [30, 14], d: 1 } }, { ...prensa.poses[1], P2: { a: [30, 14], d: 1 } }],
    claves: ['Las dos caderas apoyadas, sin girar la pelvis', 'Menos recorrido si la pelvis se despega'],
  };
  const ext = PROPIAS['ej-extension-cuadriceps'];
  PROPIAS['ej-extension-cuadriceps'] = {
    ...ext, titulo: 'Vista lateral',
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Eje de la máquina a la altura de la rodilla', 'Rodillo sobre el tobillo, no sobre el empeine'],
  };
  const cf = PROPIAS['ej-curl-femoral'];
  PROPIAS['ej-curl-femoral'] = {
    ...cf, titulo: 'Vista lateral',
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0', r: 9 }],
    claves: ['Rodillo cerca del tendón de Aquiles', 'Pelvis apoyada, sin rebotes'],
  };
  const ab = PROPIAS['ej-abduccion-maquina'];
  PROPIAS['ej-abduccion-maquina'] = {
    ...ab, titulo: 'Vista frontal',
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
    claves: ['Abres desde la cadera, sin balancear el tronco', 'Sin rebotar contra los topes'],
  };
  PROPIAS['ej-aduccion-maquina'] = {
    ...ab, titulo: 'Vista frontal',
    fases: ['Sentada con los muslos abiertos en un rango cómodo', 'Cierra los muslos sin impulso y vuelve despacio'],
    props: [{ t: 'banco', x: [-22, 22], h: 45 }, { t: 'rodillo', seg: 'pierna', k: 0, lado: -7, r: 3.6, largo: 24, i: 'ambos' }],
    poses: [ab.poses[1], ab.poses[0]],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
    claves: ['Apertura inicial cómoda para la ingle', 'Pelvis apoyada, sin golpear las placas'],
    ajustes: [
      { texto: 'Almohadillas en la cara interna de los muslos, por encima de las rodillas.', ancla: { seg: 'pierna', k: 0, lado: -7, i: 0 }, d: [4, 26] },
      { texto: 'Espalda apoyada en el respaldo y pelvis al fondo del asiento.', ancla: { seg: 'tronco', k: 0.6 }, d: [-34, 22] },
      { texto: 'Ajusta la apertura inicial a un rango cómodo antes de cargar.', ancla: { seg: 'pierna', k: 0, lado: -7, i: 1 }, d: [-8, 28] },
    ],
  };
}

// Aislamientos de pierna y tobillo.
{
  PROPIAS['ej-patada-gluteo'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie frente al soporte, tobillera en la pierna de trabajo', 'Lleva el muslo atrás desde la cadera, sin arquear la espalda'],
    props: [{ t: 'linea', de: [40, 0], a: [40, 150], ancho: 4, rol: 'estructura' }, { t: 'cable', a: [-64, 10], de: 'tobillo' }],
    poses: [
      { h: [0, 98], T: 82, P1: { t: -96, s: -100 }, P2: { a: [4, 8], d: 1 }, B1: { m: [36, 120], e: -1 } },
      { h: [0, 98], T: 80, P1: { t: -128, s: -140 }, P2: { a: [4, 8], d: 1 }, B1: { m: [36, 120], e: -1 } },
    ],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    claves: ['Tronco quieto, manos en el soporte', 'Recorrido corto, sin girar la pelvis'],
  };
  const talones = (ta: number, sube: number, extra: Partial<Pose> = {}): Pose => ({
    h: [0, 98 + sube], T: 90, P1: { a: [0, 8 + sube], d: 1, ta }, P2: { a: [0, 8 + sube], d: 1, ta }, B1: { m: [26, 120 + sube], e: -1 }, ...extra,
  });
  const gemelos: Ejecucion = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie, peso en el antepié, manos en un apoyo', 'Sube los talones y baja despacio, sin rebotar'],
    props: [{ t: 'linea', de: [32, 0], a: [32, 140], ancho: 4, rol: 'estructura' }],
    poses: [talones(0, 0), talones(9, 6)],
    guias: [{ t: 'vertical', por: 'tobillo.0', alto: 24 }],
    claves: ['Apoyo entre la base del dedo gordo y del meñique', 'Rodillas estiradas sin bloquear'],
  };
  PROPIAS['ej-gemelos-pie'] = gemelos;
  PROPIAS['ej-gemelos-unilateral'] = {
    ...gemelos,
    fases: ['Sobre una pierna, la otra doblada atrás', 'Sube el talón y baja despacio, sin rebotar'],
    poses: [talones(0, 0, { P2: { t: -96, s: 172 } }), talones(9, 6, { P2: { t: -96, s: 172 } })],
  };
  PROPIAS['ej-gemelos-sentada'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Sentada, antepié sobre la plataforma y almohadilla sobre los muslos', 'Sube los talones desde el tobillo y baja con control'],
    props: [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'rodillo', seg: 'muslo', k: 0.82, lado: 7.5, r: 3.4, largo: 16 }, { t: 'linea', de: [38, 2], a: [64, 2], ancho: 4 }],
    poses: [
      { h: [0, 56], T: 96, P1: { a: [46, 12], d: 1, ta: 0 }, B1: { u: -90, f: -40 } },
      { h: [0, 56], T: 96, P1: { a: [47, 19], d: 1, ta: 9 }, B1: { u: -90, f: -40 } },
    ],
    claves: ['Almohadilla sobre los muslos, no sobre la rótula', 'Se mueve el tobillo, no la rodilla'],
  };
  PROPIAS['ej-tibial'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Espalda contra la pared, talones apoyados', 'Sube las puntas hacia las espinillas y baja despacio'],
    props: [{ t: 'linea', de: [-30, 0], a: [-30, 170], ancho: 4, rol: 'estructura' }],
    poses: [
      { h: [-16, 96], T: 92, P1: { a: [8, 8], d: 1, pu: 0 }, B1: { u: -92, f: -90 } },
      { h: [-16, 96], T: 92, P1: { a: [8, 8], d: 1, pu: 9 }, B1: { u: -92, f: -90 } },
    ],
    claves: ['Talones siempre en el suelo', 'Sin balancear el cuerpo'],
  };
  PROPIAS['ej-caminata-banda'] = {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Semiflexión de cadera y rodillas, banda tensa', 'Paso corto al costado y acerca el otro pie sin juntarlos'],
    props: [{ t: 'banda', de: 'tobillo.0', a: 'tobillo.1' }],
    poses: [
      { h: [0, 90], T: 90, P1: { a: [13, 8], rodilla: [13, 50] }, P2: { a: [-13, 8], rodilla: [-13, 50] }, ...MANOS_CADERA(90) },
      { h: [8, 90], T: 90, P1: { a: [31, 8], rodilla: [27, 50] }, P2: { a: [-10, 8], rodilla: [-8, 50] }, ...MANOS_CADERA(90, 8) },
    ],
    guias: GUIAS_RODILLAS_F,
    claves: ['Pasos cortos, sin juntar los pies', 'Rodillas en la línea de los pies, tronco sin balanceo'],
  };
  // De lado en el suelo, vista desde delante: caderas apiladas (la de arriba es la «0»), cabeza sobre el brazo.
  const tumbada = (P1: Pose['P1'], P2: Pose['P2']): Pose => ({
    h: [0, 16], T: 180, c: 0, P1, P2, B1: { u: -10, f: -60, mu: -8 }, B2: { u: 180, f: 180 },
  });
  PROPIAS['ej-clamshell'] = {
    vista: 'frontal', titulo: 'Vista frontal (de lado en el suelo)',
    fases: ['De lado, caderas apiladas y rodillas dobladas', 'Abre la rodilla de arriba sin separar los pies ni girar la pelvis'],
    props: [{ t: 'banda', de: 'rodilla.0', a: 'rodilla.1' }],
    poses: [
      tumbada({ a: [52, 15], rodilla: [30, 15] }, { a: [52, 8], rodilla: [30, 4] }),
      tumbada({ a: [52, 15], rodilla: [26, 38] }, { a: [52, 8], rodilla: [30, 4] }),
    ],
    guias: [{ t: 'linea', de: 'cadera.1', a: 'cadera.0', mas: 10 }],
    claves: ['Talones juntos todo el tiempo', 'Pelvis quieta: abre solo hasta antes de que ruede'],
  };
  PROPIAS['ej-abduccion-tumbada'] = {
    vista: 'frontal', titulo: 'Vista frontal (de lado en el suelo)',
    fases: ['De lado, cuerpo en línea y pierna de abajo algo doblada', 'Eleva la pierna de arriba sin girar la punta hacia el techo'],
    poses: [
      tumbada({ a: [90, 16] }, { a: [78, 6], rodilla: [42, 4] }),
      tumbada({ a: [86, 44] }, { a: [78, 6], rodilla: [42, 4] }),
    ],
    guias: [{ t: 'linea', de: 'cadera.1', a: 'cadera.0', mas: 10 }],
    claves: ['Oreja, hombro, cadera y tobillo alineados', 'Subes solo mientras la pelvis no se mueve'],
  };
}

// Core en el suelo y hombro con banda (también se usan en prehab).
{
  /** Cuadrupedia: caderas sobre las rodillas y hombros sobre las manos. */
  const CUAD: Pose = { h: [0, 54], T: 0, c: -12, P1: { t: -90, s: 180 }, B1: { u: -90, f: -90 } };
  PROPIAS['ej-bird-dog'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['En cuadrupedia, espalda larga y abdomen firme', 'Estira un brazo y la pierna contraria sin girar la pelvis'],
    // La pierna sube hacia atrás: el muslo pasa de -90° (vertical) a -180° (horizontal, hacia atrás). Con 180° daría la vuelta por delante.
    poses: [{ ...CUAD, B2: { u: -90, f: -90 } }, { ...CUAD, P1: { t: -180, s: 180 }, P2: { t: -90, s: 180 }, B2: { u: 0, f: 0 } }],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
    claves: ['Pelvis nivelada, sin girar', 'Zona lumbar neutra, sin arquear'],
    musculos: { primarios: ['glúteo mayor', 'erectores espinales'], secundarios: ['abdominales', 'deltoides'] },
  };
  /** Boca arriba: hombros a la izquierda, caderas y rodillas a 90° (mesa). */
  // Pelvis algo metida: la zona lumbar se queda apoyada en el suelo.
  const SUP = (P1: Pose['P1'], B: Partial<Pose> = {}): Pose => ({ h: [0, 10], T: 180, c: 0, pv: 8, P1, P2: { t: 90, s: 0 }, B1: { u: 90, f: 90 }, B2: { u: 90, f: 90 }, ...B });
  PROPIAS['ej-dead-bug'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, caderas y rodillas a 90°, brazos al techo', 'Estira una pierna y el brazo contrario sin despegar la zona lumbar'],
    poses: [SUP({ t: 90, s: 0 }), SUP({ t: 14, s: 14 }, { B2: { u: 168, f: 168 } })],
    claves: ['Zona lumbar pegada al suelo', 'Baja solo hasta donde la mantienes'],
    musculos: { primarios: ['abdominales'], secundarios: ['flexores de cadera'] },
  };
  PROPIAS['ej-rotacion-externa-banda'] = {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Codo pegado al costado y doblado a 90°, mano al frente', 'Gira el antebrazo hacia fuera contra la banda y vuelve despacio'],
    props: [{ t: 'banda', de: 'mano.0', a: [-34, 128] }],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { m: [11, 126], codo: [17, 127] }, B2: { u: -100, f: -85 } },
      { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { m: [41, 129], codo: [17, 127] }, B2: { u: -100, f: -85 } },
    ],
    guias: [{ t: 'vertical', por: 'codo.0', alto: 14 }],
    claves: ['Codo pegado al costado', 'Hombro abajo, sin encogerlo'],
  };
}

// Rueda abdominal: el cuerpo gira sobre las rodillas (o los pies) y la rueda rueda por el suelo con los brazos estirados.
// Las poses se eligieron para que, al animar, la rueda no se despegue del suelo más de 1–2 cm: la mano (centro de la
// rueda) va a 10 cm del suelo y la rueda tiene 9 cm de radio.
{
  const RUEDA: Prop[] = [{ t: 'disco', en: 'mano', r: 9 }];
  const AGARRE_RUEDA: Agarre = { orientacion: 'prono', ancho: 'estrecho', con: 'asas', texto: 'Una mano en cada asa de la rueda, con las muñecas rectas.' };
  const CLAVES_RUEDA = ['Pelvis metida: la zona lumbar no se arquea', 'Llegas solo hasta donde mantienes esa posición', 'Vuelves tirando desde el abdomen, no desde la cadera'];
  PROPIAS['ej-rueda-abdominal-rodillas'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De rodillas, manos en la rueda bajo los hombros y abdomen firme', 'Rueda hacia delante sin arquear la zona lumbar y vuelve'],
    props: RUEDA,
    poses: [
      // Espinilla en el suelo (pie con los dedos apoyados) y muslo vertical; espalda algo redondeada: pelvis metida.
      { apoyo: [-44, 12], T: 10, R: 24, c: -25, pv: 14, P1: { t: -90, s: 174, fp: 32 }, B1: { u: -79.7, f: -79.7 } },
      // Extendida: el muslo a 20° del suelo, la cadera apenas flexionada y la espalda todavía algo redondeada: la
      // curva «de gato» se mantiene en todo el recorrido, que es cuando la zona lumbar tiende a arquearse.
      { apoyo: [-44, 12], T: 6, R: 16, c: -10, pv: 12, P1: { t: -160, s: 174, fp: 32 }, B1: { u: -20.6, f: -20.6 } },
    ],
    claves: ['Espalda un poco redondeada, como el gato: pelvis metida y costillas abajo', 'La curva se mantiene hasta el final: la zona lumbar nunca se arquea', 'Vuelves tirando desde el abdomen, no desde la cadera'],
    ajustes: [
      { texto: 'Rodillas sobre una colchoneta, al ancho de las caderas.', ancla: { seg: 'muslo', k: 1 }, d: [-4, 24] },
      { texto: 'Al empezar, la rueda justo debajo de los hombros y los brazos estirados.', ancla: { seg: 'antebrazo', k: 1 }, d: [20, 20] },
    ],
    agarre: AGARRE_RUEDA,
  };
  PROPIAS['ej-rueda-abdominal-pie'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie, piernas estiradas y manos en la rueda delante de los pies', 'Rueda hasta casi tumbarte, con el cuerpo en línea, y vuelve'],
    props: RUEDA,
    poses: [
      // Cadera alta y tronco hacia la rueda (en «V» invertida), piernas estiradas.
      { apoyo: [0, 8], T: -28, R: 20, c: -20, pv: 10, P1: { t: -115, s: -115 }, B1: { u: -80.6, f: -80.6 } },
      // Casi horizontal: piernas a 16° del suelo y tronco en línea con ellas.
      { apoyo: [0, 8], T: 1, R: 6, c: -8, pv: 10, P1: { t: -164, s: -164 }, B1: { u: -26.1, f: -26.1 } },
    ],
    claves: CLAVES_RUEDA,
    ajustes: [
      { texto: 'Pies al ancho de las caderas; las piernas no se doblan.', ancla: { seg: 'pierna', k: 1 }, d: [-20, 14] },
      { texto: 'Al empezar, la rueda delante de los pies y los brazos estirados.', ancla: { seg: 'antebrazo', k: 1 }, d: [20, 20] },
    ],
    agarre: AGARRE_RUEDA,
  };
}

// Abdominales en el suelo, boca arriba (cabeza a la izquierda). La pelvis metida (`pv`) es lo que mantiene la zona
// lumbar apoyada; en el crunch inverso es el movimiento mismo.
{
  PROPIAS['ej-crunch'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, rodillas dobladas y manos junto a la cabeza', 'Despega los omóplatos enrollando el tronco y baja despacio'],
    poses: [
      { h: [0, 10], T: 180, c: 0, pv: 4, P1: { a: [44, 8], d: 1 }, B1: { m: [-66, 16] } },
      // Solo sube la parte alta: el tronco se enrolla (R) y la zona lumbar sigue en el suelo.
      { h: [0, 10], T: 160, R: 50, c: -18, pv: 12, P1: { a: [44, 8], d: 1 }, B1: { m: [-61, 44] } },
    ],
    claves: ['Subes enrollando, no con el cuello', 'La zona lumbar no se despega', 'Las manos sostienen la cabeza sin tirar'],
  };
  PROPIAS['ej-crunch-inverso'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, caderas y rodillas a 90°, brazos en el suelo', 'Lleva las rodillas al pecho despegando un poco la pelvis, sin impulso'],
    poses: [
      { s: [-56, 10], T: 180, pv: 4, P1: { t: 90, s: 0 }, B1: { u: 0, f: 0 } },
      // La pelvis rueda hacia el pecho: se mete mucho y se despega unos centímetros; los hombros no se mueven.
      { s: [-56, 10], T: 192, R: 34, pv: 26, P1: { t: 135, s: 45 }, B1: { u: 0, f: 0 } },
    ],
    claves: ['La pelvis se despega rodando, no saltando', 'Bajas despacio hasta los 90°'],
  };
  PROPIAS['ej-elevacion-piernas-suelo'] = {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, piernas estiradas hacia el techo', 'Bájalas solo hasta donde la zona lumbar sigue en el suelo y vuelve'],
    poses: [
      { h: [0, 10], T: 180, pv: 8, P1: { t: 90, s: 90 }, B1: { u: 0, f: 0 } },
      { h: [0, 10], T: 180, pv: 10, P1: { t: 22, s: 22 }, B1: { u: 0, f: 0 } },
    ],
    claves: ['Zona lumbar pegada al suelo: si se despega, no bajes más', 'Piernas juntas y casi estiradas'],
  };
  // Plancha de antebrazos con las rodillas apoyadas: el cuerpo en línea de las rodillas a los hombros.
  const PLANCHA_RODILLAS: Pose = { s: [47, 36], T: 16.5, pv: 8, P1: { t: -163.5, s: 174 }, B1: { u: -90, f: 0 } };
  PROPIAS['ej-plancha-rodillas'] = {
    vista: 'lateral', titulo: 'Vista lateral', estatico: true,
    fases: ['Rodillas y antebrazos apoyados, cuerpo en línea', 'Mantén la posición respirando'],
    poses: [PLANCHA_RODILLAS, PLANCHA_RODILLAS],
    claves: ['Línea de las rodillas a los hombros', 'Pelvis algo metida: la cadera no cae'],
  };
}

// ---------- Dibujos por familias (`dibujos/`) ----------

/** Los de los ejercicios propios van por nombre: su id es de cada persona y no se escribe en el código. */
const POR_NOMBRE: Record<string, Ejecucion> = { ...PROPIOS };
// Pierna: se cambia lo que mejora sobre el dibujo que ya había (las indicaciones de la máquina se conservan).
// La extensión a una pierna es la misma máquina, con la otra pierna en reposo.
PROPIAS['ej-extension-cuadriceps-unilateral'] = { ...PROPIAS['ej-extension-cuadriceps'] };
for (const [clave, e] of Object.entries(PIERNA)) {
  if (clave.startsWith('ej-')) PROPIAS[clave] = { ...PROPIAS[clave], ...e }; else POR_NOMBRE[clave] = e as Ejecucion;
}
PROPIAS['ej-prensa-piernas'] = PROPIAS['ej-prensa-trineo'];
for (const [clave, e] of Object.entries({ ...SUPERIOR, ...CORE })) {
  if (clave.startsWith('ej-')) PROPIAS[clave] = e; else POR_NOMBRE[clave] = e;
}
/**
 * Ejercicios y movilidades con el dibujo ya rehecho: enseñan el movimiento por sí solos, así que la hoja no carga además la
 * animación de la biblioteca externa. Los demás la conservan hasta que les toque.
 */
const REHECHOS = new Set([
  ...Object.keys({ ...SUPERIOR, ...CORE, ...PIERNA }).filter((c) => c.startsWith('ej-')),
  'ej-prensa-piernas', 'ej-crunch-polea', ...Object.keys(MOVILIDAD), 'mov-circulos-brazos', 'mov-flexor-cadera-arrodillada', 'mov-90-90-rotacion',
]);
export const dibujoRehecho = (id: string): boolean => REHECHOS.has(id);
const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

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
const DIRECTAS = new Set(['ej-sentadilla-goblet', 'ej-sentadilla-barra', 'ej-sentadilla-caja', 'ej-peso-muerto-rumano', 'ej-prensa-piernas', 'ej-sentadilla-dividida']);

/**
 * Un dibujo que sirve de guía general no lleva las indicaciones de una máquina concreta: sin rodillos marcados,
 * sin numeración ni esquema de agarre, y las asas pasan a ser una barra sin más.
 */
function comoPatron(e: Ejecucion): Ejecucion {
  const props = e.props?.filter((p) => p.t !== 'rodillo').map((p): Prop => (p.t === 'asa' ? { t: 'disco', en: 'mano', r: 3 } : p));
  return { ...e, props, ajustes: undefined, agarre: undefined, claves: undefined, control: undefined, generica: true };
}

/**
 * Ejercicios cuyo patrón se dibuja en otra postura: el dibujo general es una barra, un banco o un salto de pie y
 * ellos son tumbados, a cuatro apoyos, en plancha o caminando. Enseñar ese dibujo sería enseñar otro movimiento,
 * así que no tienen ninguno: la guía muestra el texto, los músculos y las zonas. Se quitan de aquí cuando tengan dibujo propio.
 */
export const SIN_DIBUJO = new Set([
  // core: el patrón es la plancha frontal
  'ej-plancha-lateral', 'ej-pallof', 'ej-plancha-copenhague',
  'ej-paseo-granjero', 'ej-lenador-polea',
  // bisagra de cadera: el patrón es de pie con la barra
  'ej-hiperextension',
  // empuje: el patrón es un press sobre un banco o por encima de la cabeza; estos van con las manos en el suelo
  'ej-flexiones', 'ej-flexiones-inclinadas', 'ej-flexiones-rodillas', 'ej-flexiones-pica',
  // tracción horizontal: el patrón es un remo sentada o inclinada; este va con el cuerpo en horizontal bajo una barra
  // y las aperturas posteriores son con los brazos abiertos en un banco inclinado o en una máquina
  'ej-remo-invertido', 'ej-aperturas-posteriores-unilateral', 'ej-aperturas-posteriores-inclinada', 'ej-aperturas-posteriores-polea',
  // core en el suelo o en plancha con movimiento que el dibujo de la plancha no enseña (pendientes de dibujo propio)
  'ej-toques-talon', 'ej-crunch-bicicleta', 'ej-giro-ruso', 'ej-escaladores', 'ej-plancha-toque-hombro', 'ej-superman',
  'ej-plancha-lateral-rodillas',
  // empuje vertical: el patrón es un press por encima de la cabeza; los fondos van con las manos en un banco detrás
  'ej-fondos-banco',
]);

/**
 * Dibujo de la ejecución de un ejercicio. Si no hay uno propio se usa el del patrón de movimiento
 * y se marca como genérico; los ejercicios de aislamiento sin dibujo, y los de `SIN_DIBUJO`, devuelven null.
 */
export function ejecucionDe(e: { id: string; patron: string; nombre?: string }): Ejecucion | null {
  const porNombre = e.nombre && !e.id.startsWith('ej-propio-') ? undefined : POR_NOMBRE[sinAcentos(e.nombre ?? '')];
  if (porNombre) return porNombre;
  const propia = PROPIAS[e.id];
  if (propia) return DIRECTAS.has(e.id) || !REUTILIZADAS.has(e.id) ? propia : comoPatron(propia);
  if (SIN_DIBUJO.has(e.id)) return null;
  const patron = POR_PATRON[e.patron];
  return patron ? comoPatron(patron) : null;
}

export const IDS_CON_DIBUJO_PROPIO = Object.keys(PROPIAS);

/** Dibujo propio de un ejercicio, tal cual (para reutilizarlo en prehab). */
export const dibujoPropio = (id: string): Ejecucion | undefined => PROPIAS[id];

/** Piezas reutilizables para otros dibujos (prehab). */
export const BASES = { SENTADILLA, BISAGRA, MANOS_PECHO: (h: number) => MANOS_PECHO(h), sentF };
