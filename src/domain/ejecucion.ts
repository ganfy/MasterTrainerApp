import type { Pose, Vec, Vista } from './figura';

/** Elementos fijos del escenario (banco, polea…) en coordenadas del mundo: x, altura. */
export type Prop =
  | { t: 'banco'; x: [number, number]; h: number }
  | { t: 'linea'; de: Vec; a: Vec; ancho?: number }
  | { t: 'disco'; en: 'cadera' | 'mano' | 'tobillo'; r?: number }
  | { t: 'cable'; a: Vec }
  | { t: 'placa'; ang: number };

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
    { t: 'disco', en: 'mano', r: 3 },
  ],
  poses: [
    { h: [0, 56], T: 100, P1: { t: -5, s: -95 }, B1: { m: [16, 158], e: -1 } },
    { h: [0, 56], T: 104, P1: { t: -5, s: -95 }, B1: { m: [20, 98], e: -1 } },
  ],
};

const REMO: Ejecucion = {
  vista: 'lateral',
  fases: ['Brazos estirados, tronco apenas inclinado', 'Tira hacia el abdomen juntando las escápulas'],
  props: [
    { t: 'banco', x: [-26, 10], h: 48 },
    { t: 'cable', a: [120, 96] },
    { t: 'disco', en: 'mano', r: 3 },
  ],
  poses: [
    { h: [0, 56], T: 78, P1: { a: [64, 26], d: 1 }, B1: { m: [58, 106], e: -1 } },
    { h: [0, 56], T: 96, P1: { a: [64, 26], d: 1 }, B1: { m: [10, 90], e: -1 } },
  ],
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
    props: [{ t: 'banco', x: [-100, -58], h: 46 }, { t: 'disco', en: 'cadera', r: 6 }],
    poses: [
      { s: [-66, 50], T: 150, P1: { a: [40, 8], d: 1 }, B1: { u: -20, f: -10 } },
      { s: [-66, 52], T: 178, P1: { a: [40, 8], d: 1 }, B1: { u: -10, f: 0 } },
    ],
  },
  'ej-prensa-trineo': {
    vista: 'lateral',
    fases: ['Rodillas flexionadas, pies en la plataforma', 'Empuja hasta casi extender las piernas, sin bloquear'],
    props: [{ t: 'linea', de: [8, 12], a: [-62, 82], ancho: 9 }, { t: 'placa', ang: 45 }],
    poses: [
      { h: [0, 22], T: 135, P1: { a: [36, 64], d: 1 }, B1: { u: -70, f: -50 } },
      { h: [0, 22], T: 135, P1: { a: [64, 76], d: 1 }, B1: { u: -70, f: -50 } },
    ],
  },
  'ej-sentadilla-bulgara': {
    vista: 'lateral',
    fases: ['Pie trasero en el banco, peso sobre la pierna de adelante', 'Baja en vertical hasta que el muslo quede casi paralelo'],
    props: [{ t: 'banco', x: [-106, -74], h: 40 }, { t: 'disco', en: 'mano', r: 4 }],
    poses: [
      { h: [-18, 94], T: 88, P1: { a: [0, 8], d: 1 }, P2: { a: [-84, 48], d: 1 }, B1: { u: -90, f: -90 } },
      { h: [-30, 50], T: 78, P1: { a: [0, 8], d: 1 }, P2: { a: [-84, 48], d: 1 }, B1: { u: -90, f: -90 } },
    ],
  },
  'ej-curl-femoral': {
    vista: 'lateral',
    fases: ['Boca abajo, piernas estiradas', 'Lleva los talones hacia los glúteos y vuelve despacio'],
    props: [{ t: 'linea', de: [-92, 26], a: [112, 26], ancho: 8 }, { t: 'disco', en: 'tobillo', r: 5 }],
    poses: [
      { h: [0, 34], T: 0, P1: { t: 180, s: 180 }, B1: { u: -5, f: 15 } },
      { h: [0, 34], T: 0, P1: { t: 180, s: 78 }, B1: { u: -5, f: 15 } },
    ],
  },
  'ej-extension-cuadriceps': {
    vista: 'lateral',
    fases: ['Sentada con las rodillas dobladas a 90 grados', 'Estira las rodillas y vuelve con control'],
    props: [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'linea', de: [-16, 52], a: [-30, 130], ancho: 6 }],
    poses: [
      { h: [0, 56], T: 96, P1: { t: -4, s: -90 }, B1: { u: -90, f: -60 } },
      { h: [0, 56], T: 96, P1: { t: -4, s: 6 }, B1: { u: -90, f: -60 } },
    ],
  },
  'ej-abduccion-maquina': {
    vista: 'frontal',
    generica: false,
    fases: ['Piernas juntas', 'Separa la pierna hacia afuera con control (en la máquina se hace sentada)'],
    poses: [
      { h: [0, 98], T: 90, P1: { t: -90, s: -90 }, P2: { a: [-7, 8], d: -1 }, B1: { u: -80, f: -100 }, B2: IZQ(-80, -100) },
      { h: [0, 98], T: 90, P1: { t: -60, s: -60 }, P2: { a: [-7, 8], d: -1 }, B1: { u: -80, f: -100 }, B2: IZQ(-80, -100) },
    ],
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
    poses: [
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, P2: { t: -95, s: -95 }, B1: { u: -90, f: -90 } },
      { h: [-14, 86], T: 12, P1: { a: [0, 8], d: 1 }, P2: { t: 190, s: 190 }, B1: { u: -90, f: -90 } },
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
  'ej-press-pecho-maquina': PRESS_PECHO,
  'ej-aperturas-posteriores': {
    vista: 'frontal',
    fases: ['Brazos al frente, manos juntas', 'Abre los brazos hacia los lados juntando las escápulas'],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 }, B1: { u: -75, f: 140 }, B2: IZQ(-75, 140) },
      { h: [0, 98], T: 90, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 }, B1: { u: 5, f: -10 }, B2: IZQ(5, -10) },
    ],
  },
  'ej-elevaciones-laterales': {
    vista: 'frontal',
    fases: ['Brazos a los costados', 'Sube los brazos hasta la altura de los hombros, con los codos apenas flexionados'],
    props: [{ t: 'disco', en: 'mano', r: 4 }],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 }, B1: { u: -85, f: -85 }, B2: IZQ(-85, -85) },
      { h: [0, 98], T: 90, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 }, B1: { u: 3, f: 8 }, B2: IZQ(3, 8) },
    ],
  },
  'ej-elevacion-piernas': {
    vista: 'lateral',
    fases: ['Colgada de la barra, cuerpo quieto', 'Sube las rodillas hacia el pecho curvando un poco la pelvis'],
    props: [{ t: 'linea', de: [-34, 205], a: [34, 205], ancho: 4 }],
    poses: [
      { s: [0, 151], T: 90, P1: { t: -90, s: -90 }, B1: { m: [0, 205] } },
      { s: [0, 151], T: 100, P1: { t: 12, s: -100 }, B1: { m: [0, 205] } },
    ],
  },
  'ej-plancha': PLANCHA,
  'ej-crunch-polea': {
    vista: 'lateral',
    fases: ['De rodillas, cuerda junto a la cabeza', 'Enrolla el tronco llevando las costillas hacia la pelvis'],
    props: [{ t: 'cable', a: [14, 205] }],
    poses: [
      { h: [0, 54], T: 90, P1: { t: -90, s: 180 }, B1: { m: [8, 124] } },
      { h: [0, 54], T: 38, P1: { t: -90, s: 180 }, B1: { m: [50, 100] } },
    ],
  },
};

// Variantes que se dibujan igual que otro ejercicio. Las que solo se parecen se marcan como genéricas.
const REUTILIZADAS = new Set(['ej-press-banca-mancuernas', 'ej-dominada-asistida', 'ej-remo-mancuerna']);
PROPIAS['ej-prensa-piernas'] = PROPIAS['ej-prensa-trineo'];
PROPIAS['ej-press-banca-mancuernas'] = PRESS_PECHO;
PROPIAS['ej-sentadilla-goblet'] = SENTADILLA;
PROPIAS['ej-sentadilla-barra'] = SENTADILLA;
PROPIAS['ej-sentadilla-caja'] = SENTADILLA;
PROPIAS['ej-peso-muerto-rumano'] = BISAGRA;
PROPIAS['ej-dominada-asistida'] = JALON;
PROPIAS['ej-remo-mancuerna'] = REMO;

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
 * Dibujo de la ejecución de un ejercicio. Si no hay uno propio se usa el del patrón de movimiento
 * y se marca como genérico; los ejercicios de aislamiento sin dibujo devuelven null.
 */
export function ejecucionDe(e: { id: string; patron: string }): Ejecucion | null {
  const propia = PROPIAS[e.id];
  if (propia) return DIRECTAS.has(e.id) || !REUTILIZADAS.has(e.id) ? propia : { ...propia, generica: true };
  const patron = POR_PATRON[e.patron];
  return patron ? { ...patron, generica: true } : null;
}

export const IDS_CON_DIBUJO_PROPIO = Object.keys(PROPIAS);
