import type { Ejecucion, Prop } from '../ejecucion';
import { calcular, type Pose, type Vec } from '../figura';
import { sentadilla } from './clasicos';
import { bicho, barco } from './core';
import { EQUIPO } from './equipo';
import { hipThrustDesdePies } from './frente';
import { ALTO_ESCALON, PIERNA, sentadaMaquina } from './pierna';
import { SUPERIOR } from './superior';

/** Lo último del catálogo que seguía con el dibujo anterior. */
const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });
const MAT = (a: number, b: number): Prop => ({ t: 'colchoneta', x: [a, b] });
const entre = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------- De pie: cajón, escalón, salto ----------
const CAJON = 30;
const natural = (a: number, b: number): Pick<Pose, 'B1' | 'B2'> => ({ B1: { u: a, f: a + 26, es: -0.5 }, B2: { u: b, f: b + 26, es: -0.5 } });
const subirFrente = (h: number, rod: Vec, libre: { a: Vec; rodilla: Vec }): Pose => ({ h: [4, h], T: 90, P1: { a: [10, 8 + CAJON], rodilla: rod }, P2: libre, B1: { u: -76, f: -86 }, B2: { u: -104, f: -94 } });
const bajarFrente = (h: number, rod: Vec, libre: { a: Vec; rodilla: Vec }, u: number): Pose => ({ h: [4, h], T: 90, P1: { a: [10, 8 + ALTO_ESCALON], rodilla: rod }, P2: libre, B1: { u, f: u - 14 }, B2: { u: -180 - u, f: -166 - u } });
const DE_FRENTE: Pick<NonNullable<Ejecucion['control']>, 'guias'> = { guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }] };

// ---------- De lado en el suelo ----------
/** Tumbada de lado, vista de frente: la cabeza en el brazo de abajo y la mano de arriba en la pelvis, que no se mueve. */
const deCostado = (P1: Pose['P1'], P2: Pose['P2']): Pose => ({ h: [0, 17], T: 178, c: -8, P1, P2, B1: { codo: [-27, 48], m: [-2, 32], es: -0.6 }, B2: { u: 183, f: 178, es: 1 } });
const almeja = (g: number): Pose => { const q = (g * Math.PI) / 180; return deCostado({ rodilla: [32, 19 + 31 * Math.sin(q)], a: [50, 17] }, { rodilla: [32, 6], a: [50, 7] }); };
const abre = (g: number): Pose => { const q = (g * Math.PI) / 180, c = Math.cos(q), s = Math.sin(q); return deCostado({ rodilla: [46 * c, 25 + 46 * s], a: [90 * c, 25 + 90 * s] }, { rodilla: [41, 7], a: [72, 7] }); };
export const ABDUCCION_TUMBADA: Ejecucion = {
  vista: 'frontal', titulo: 'De lado en el suelo, vista de frente',
  fases: ['De lado, cuerpo en línea y la pierna de abajo algo doblada', 'Sube la pierna de arriba sin que la pelvis ruede ni la punta mire al techo'],
  props: [MAT(-112, 108)], poses: [abre(-2), abre(29)],
  guias: [{ t: 'linea', de: 'cadera.1', a: 'cadera.0', mas: 10 }],
  claves: ['Una cadera justo encima de la otra', 'Empuja el talón lejos y arriba', 'Sube solo mientras la pelvis no se mueve'],
};

// ---------- En cuatro apoyos y planchas ----------
const perro = (k: number): Pose => ({
  h: [0, 54], T: 1, R: 3, pv: 4 + 2 * k, c: -8, P1: { t: entre(-90, -181, k), s: entre(-180, -180, k), fp: entre(50, 12, k) }, P2: { t: -90, s: 180 },
  B1: { m: [57, 2], e: -1, pa: 0, re: -1 }, B2: k === 0 ? { m: [57, 2], e: -1, pa: 0, re: -1 } : { u: entre(-90, 8, k), f: entre(-90, 4, k), es: 1.2 * k, re: -0.6 },
});
/** Plancha sobre los antebrazos; los pies en el origen. `k`: 0, rodillas apoyadas; 1, cuerpo en línea. */
const antebrazos: Pose['B1'] = { codo: [143, 5], m: [168, 4], re: -1.4, pa: 0 };
const PLANCHA_1: Pose = { h: [88.4, 28.6], T: 5.5, R: 6, Rc: 0.5, pv: 10, c: 4, P1: { a: [-1, 20], d: 1, ta: 13 }, B1: antebrazos };
const PLANCHA_0: Pose = { h: [86, 24], T: 10.5, R: -8, Rc: 0.35, pv: -6, c: 8, P1: { a: [-1, 20], rodilla: [42, 8], ta: 13 }, B1: { ...antebrazos, re: 1 } };
const antebrazosR: Pose['B1'] = { codo: [98, 5], m: [123, 4], re: -1.4, pa: 0 };
const RODILLAS_1: Pose = { h: [44.4, 19.2], T: 15.3, R: 6, Rc: 0.5, pv: 10, c: 2, P1: { a: [-43, 11], rodilla: [0, 7], fp: 40 }, B1: antebrazosR };
const RODILLAS_0: Pose = { h: [43, 14.5], T: 20, R: -12, Rc: 0.35, pv: -8, c: 8, P1: { a: [-43, 11], rodilla: [0, 7], fp: 40 }, B1: { ...antebrazosR, re: 1 } };
const SUELO_RODILLAS = [MAT(-58, 134)];

// ---------- Rueda ----------
const RUEDA: Prop[] = [{ t: 'disco', en: 'mano', r: 9 }];
/** Brazos estirados hasta la rueda, que nunca se despega del suelo: la mano sale de dónde queda el hombro. */
const conRueda = (p: Omit<Pose, 'B1'>, es: number): Pose => {
  let B1 = { m: [150, 15] as Vec, e: -1 as const, es, re: -1.4 };
  // El omóplato gira con el brazo y mueve el hombro: en tres vueltas se queda quieto.
  for (let i = 0; i < 3; i++) {
    const [x, y] = calcular({ ...p, B1 }, 'lateral').hombro[0];
    B1 = { ...B1, m: [x + Math.sqrt(Math.max(0, 53.7 ** 2 - (y - 15) ** 2)), 15] };
  }
  return { ...p, B1 };
};
const ruedaRodillas = (t: number, T: number, R: number, pv: number, es: number): Pose => conRueda({ apoyo: [-44, 12], T, R, Rc: 0.5, c: -14, pv, P1: { t, s: 174, fp: 32 } }, es);
const ruedaPie = (t: number, T: number, R: number, es: number): Pose => conRueda({ apoyo: [0, 8], T, R, Rc: 0.5, c: -10, pv: 12, P1: { t, s: t } }, es);
const AGARRE_RUEDA: Ejecucion['agarre'] = { orientacion: 'prono', ancho: 'estrecho', con: 'asas', texto: 'Una mano en cada asa de la rueda, con las muñecas rectas.' };

// ---------- Boca arriba ----------
/** Hombros a la izquierda, rodillas dobladas y pies apoyados. */
const boca = (mas: Partial<Pose> = {}): Pose => ({ h: [0, 11], T: 180, R: -3, Rc: 0.2, pv: 2, c: 0, P1: { a: [42, 8], d: 1 }, B1: { u: -3, f: -1 }, ...mas });
const crunch = (k: number): Pose => ({
  h: [0, 11], T: 180 - 13 * k, R: 2 + 44 * k, Rc: 0.62, pv: 6 + 6 * k, c: -14 * k, P1: { a: [40, 8], d: 1 },
  B1: { codo: [entre(-66, -58, k), entre(29, 46, k)], m: [entre(-71, -66, k), entre(15, 34, k)] },
});
/** Aprieta el balón: desde los pies, las rodillas se acercan. */
const APOYADO = boca({ pv: 6 });
const balon = (r: number): Pose => hipThrustDesdePies({ poses: [APOYADO, APOYADO] }, 0, { pies: 10, rodillas: [r, r] });

const HT = PIERNA['ej-hip-thrust'], SALTO = EQUIPO['ej-salto-vertical'];
const LIBRE = { t: 68, s: -22, fp: 4 };
const pared = (h: Vec, T: number, a: Vec, ta: number, my: number, x: number, mas: Partial<Pose> = {}): Pose => ({ h, T, R: 2, pv: 2, P1: { a, d: 1, ta }, B1: { m: [x, my], e: -1, pa: 90 }, ...mas });

export const RESTANTES: Record<string, Partial<Ejecucion>> = {
  'ej-subida-cajon': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Un pie entero sobre el cajón y el tronco algo adelante', 'Sube empujando con la pierna de arriba, sin impulso de la de abajo'],
    props: [{ t: 'cajon', x: [6, 54], h: CAJON }],
    poses: [
      { h: [-13, 93], T: 76, R: 3, Rc: 0.5, pv: 0, c: -4, P1: { a: [20, 38], d: 1 }, P2: { a: [-22, 8], d: 1 }, ...natural(-122, -70) },
      { h: [19, 127], T: 90, R: 2, Rc: 0.5, pv: 4, c: 0, P1: { a: [20, 38], d: 1 }, P2: { t: -82, s: -122, fp: 14 }, ...natural(-88, -92) },
    ],
    media: { h: [7, 106], T: 70, R: 4, Rc: 0.5, pv: 0, c: -6, P1: { a: [20, 38], d: 1 }, P2: { t: -104, s: -124, fp: 22 }, ...natural(-108, -78) },
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Toda la planta sobre el cajón', 'La pierna de abajo no da impulso', 'Baja en 2 o 3 segundos, sin dejarte caer'],
    control: {
      titulo: 'De frente: rodilla y pelvis', vista: 'frontal', props: [{ t: 'cajon', x: [-1, 40], h: CAJON }],
      poses: [subirFrente(92, [12, 70], { a: [-10, 8], rodilla: [-10, 50] }), subirFrente(127, [10, 83], { a: [-8, 50], rodilla: [-8, 86] })],
      ...DE_FRENTE, claves: ['La rodilla sube en la línea del pie', 'La pelvis no cae hacia el lado libre'],
    },
  },
  'ej-step-down': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Sobre el escalón con una pierna, la otra delante en el aire', 'Baja en 3 segundos hasta rozar el suelo con el talón y vuelve'],
    props: [{ t: 'cajon', x: [-50, 14], h: ALTO_ESCALON }],
    poses: [
      { h: [-7, 115.5], T: 90, R: 2, Rc: 0.5, pv: 3, c: 0, P1: { a: [-6, 26], d: 1 }, P2: { t: -64, s: -80, fp: -4 }, ...natural(-80, -84) },
      { h: [-19, 89], T: 75, R: 3, Rc: 0.5, pv: 0, c: -4, P1: { a: [-6, 26], d: 1 }, P2: { a: [20, 9], d: 1, pu: 5 }, ...natural(-44, -48) },
    ],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Baja lento: el descenso es el ejercicio', 'El talón solo roza: el peso sigue arriba', 'Empieza con un escalón bajo'],
    control: {
      titulo: 'De frente: rodilla y pelvis', vista: 'frontal', props: [{ t: 'cajon', x: [-36, 40], h: ALTO_ESCALON }],
      poses: [bajarFrente(115.5, [10, 71], { a: [-9, 34], rodilla: [-9, 74] }, -72), bajarFrente(89, [12.5, 58], { a: [-9, 9], rodilla: [-9, 50] }, -54)],
      ...DE_FRENTE, claves: ['La rodilla no se va hacia dentro', 'Las dos crestas de la pelvis, a la misma altura'],
    },
  },
  'ej-sentadilla-salto': {
    ...SALTO, fases: ['Baja a sentadilla con los brazos atrás', 'Salta estirando cadera, rodillas y tobillos; cae en silencio'],
    poses: [sentadilla([-29, 56], 56, { u: -132, f: -112 }, { R: 3 }), SALTO.poses[1]],
    claves: ['Las caderas son las que lanzan', 'Cae con las rodillas blandas, en la línea de los pies', 'Para cuando dejes de caer sin ruido'],
  },
  'ej-aduccion-maquina': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Sentada, con los muslos abiertos hasta donde la ingle está cómoda', 'Junta los muslos sin impulso y vuelve despacio'],
    props: [{ t: 'banco', x: [-22, 22], h: 45 }, { t: 'rodillo', seg: 'pierna', k: 0, lado: -7, r: 3.6, largo: 24, i: 'ambos' }, { t: 'agarre', oculto: true }],
    poses: [sentadaMaquina(0.62), sentadaMaquina(0.12)],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
    claves: ['Aprieta desde la parte alta del muslo', 'Pelvis pegada al asiento', 'Abre en 3 segundos: no dejes que las placas te abran'],
    ajustes: [
      { texto: 'Almohadillas por dentro de los muslos, justo encima de las rodillas.', ancla: { seg: 'pierna', k: 0, lado: -7, i: 0 }, d: [2, 28] },
      { texto: 'Espalda apoyada en el respaldo y pelvis al fondo del asiento.', ancla: { seg: 'tronco', k: 0.6 }, d: [-40, 22] },
      { texto: 'Gradúa la apertura inicial antes de cargar: cómoda, sin tirón en la ingle.', ancla: { seg: 'pierna', k: 0, lado: -7, i: 1 }, d: [-2, 28] },
    ],
  },
  'ej-hip-thrust-unilateral': {
    ...HT, titulo: 'Vista lateral',
    fases: ['Espalda alta en el banco, un pie apoyado y la otra pierna en el aire', 'Empuja con el talón hasta alinear hombro, cadera y rodilla, sin girar la pelvis'],
    poses: [{ ...HT.poses![0], P2: { t: 62, s: -28, fp: 4 } }, { ...HT.poses![1], P2: LIBRE }],
    claves: ['La pelvis no cae hacia la pierna libre', 'Arriba: pelvis metida, sin arquear la lumbar', 'Espinilla vertical al terminar'],
  },
  'ej-clamshell': {
    vista: 'frontal', titulo: 'De lado en el suelo, vista de frente',
    fases: ['De lado, una cadera sobre otra y rodillas dobladas', 'Abre la rodilla de arriba con los talones juntos, sin que la pelvis ruede'],
    props: [MAT(-112, 84), { t: 'banda', de: 'rodilla.0', a: 'rodilla.1' }],
    poses: [almeja(0), almeja(48)],
    guias: [{ t: 'linea', de: 'cadera.1', a: 'cadera.0', mas: 10 }],
    claves: ['Los talones no se separan', 'La mano en la pelvis avisa si rueda hacia atrás', 'Abre hasta justo antes de que se mueva'],
  },
  'ej-abduccion-tumbada': ABDUCCION_TUMBADA,
  'ej-bird-dog': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['En cuatro apoyos, espalda larga y abdomen firme', 'Alarga un brazo y la pierna contraria sin que la espalda se mueva'],
    props: [MAT(-70, 88)], poses: [perro(0), perro(1)],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
    claves: ['Alárgate hacia delante y atrás, no hacia arriba', 'Las dos caderas miran al suelo', 'La mano de apoyo empuja el suelo'],
    musculos: m(['glúteo mayor', 'erectores espinales'], ['abdominales', 'deltoides']),
  },
  'ej-plancha': {
    vista: 'lateral', titulo: 'Vista lateral', estatico: undefined,
    fases: ['Codos bajo los hombros y rodillas en el suelo', 'Estira las piernas, mete la pelvis y empuja el suelo: del hombro al talón, una línea. Aguanta ahí'],
    props: [MAT(-24, 178)], poses: [PLANCHA_0, PLANCHA_1],
    guias: [{ t: 'linea', de: 'hombro', a: 'tobillo.0', mas: 4 }],
    claves: ['La zona lumbar no se hunde', 'Empuja el suelo: el pecho no cuelga entre los omóplatos', 'Respira; termina cuando pierdas la línea'],
  },
  'ej-plancha-rodillas': {
    vista: 'lateral', titulo: 'Vista lateral', estatico: undefined,
    fases: ['Codos bajo los hombros y rodillas en el suelo', 'Mete la pelvis y sube la cadera: del hombro a la rodilla, una línea. Aguanta ahí'],
    props: SUELO_RODILLAS, poses: [RODILLAS_0, RODILLAS_1],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }],
    claves: ['La zona lumbar no se hunde', 'Glúteos firmes', 'Respira sin perder la línea'],
  },
  'ej-rueda-abdominal-rodillas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De rodillas, manos en la rueda bajo los hombros y pelvis metida', 'Rueda hacia delante sin que la zona lumbar se arquee y vuelve'],
    props: [MAT(-58, 20), ...RUEDA],
    poses: [ruedaRodillas(-90, 17, 34, 18, 0), ruedaRodillas(-160, 8, 14, 14, 1.6)],
    media: ruedaRodillas(-128, 11, 26, 17, 0.8),
    claves: ['Espalda algo redondeada: costillas y pelvis se acercan', 'Llega solo hasta donde la lumbar no se arquea', 'Vuelve tirando desde el abdomen'],
    ajustes: [
      { texto: 'Rodillas sobre una colchoneta, al ancho de las caderas.', ancla: { seg: 'muslo', k: 1 }, d: [-4, 24] },
      { texto: 'Al empezar, la rueda justo debajo de los hombros y los brazos estirados.', ancla: { seg: 'antebrazo', k: 1 }, d: [20, 20] },
    ],
    agarre: AGARRE_RUEDA,
  },
  'ej-rueda-abdominal-pie': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie, piernas estiradas y la rueda delante de los pies', 'Rueda hasta casi tumbarte, con el cuerpo en línea, y vuelve'],
    props: RUEDA,
    poses: [ruedaPie(-115, -25, 30, 0.4), ruedaPie(-164, 1, 7, 1.6)],
    media: ruedaPie(-138, -11, 18, 1),
    claves: ['Pelvis metida: la zona lumbar no se arquea', 'Primero domina la versión de rodillas', 'Vuelve tirando desde el abdomen, no desde la cadera'],
    ajustes: [
      { texto: 'Pies al ancho de las caderas; las piernas no se doblan.', ancla: { seg: 'pierna', k: 1 }, d: [-20, 14] },
      { texto: 'Al empezar, la rueda delante de los pies y los brazos estirados.', ancla: { seg: 'antebrazo', k: 1 }, d: [20, 20] },
    ],
    agarre: AGARRE_RUEDA,
  },
  'ej-crunch': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, rodillas dobladas y manos junto a la cabeza', 'Enrolla el tronco hasta despegar los omóplatos y baja despacio'],
    props: [MAT(-94, 62)], poses: [crunch(0), crunch(1)],
    claves: ['Las costillas van hacia la pelvis', 'La zona lumbar sigue en el suelo', 'Las manos acompañan la cabeza, sin tirar'],
  },
  'ej-elevacion-piernas-suelo': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, piernas hacia el techo y zona lumbar apoyada', 'Bájalas en 3 segundos solo hasta donde la lumbar sigue en el suelo'],
    props: [MAT(-94, 100)],
    poses: [barcoPlano(92, 86, 12), barcoPlano(22, 17, 11)],
    claves: ['Si la lumbar se despega, no bajes más', 'Más fácil: rodillas dobladas', 'Suelta el aire al bajar'],
  },
};
function barcoPlano(t: number, s: number, pv: number): Pose { return { ...barco(180, 4, t, s, 0), c: 0, pv, B1: { u: -2, f: 0 } }; }

const BANDA_DETRAS: Prop[] = [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'linea', de: [-44, 0], a: [-44, 60], ancho: 4, rol: 'estructura' }, { t: 'banda', de: 'tobillo.0', a: [-42, 14] }];
const ejercicio = (id: string): Ejecucion => RESTANTES[id] as Ejecucion;

export const MOVILIDAD_RESTANTE: Record<string, () => Ejecucion> = {
  'mov-bird-dog': () => ejercicio('ej-bird-dog'),
  'mov-dead-bug-suave': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, caderas y rodillas a 90°, brazos al techo', 'Baja un talón hasta rozar el suelo sin que la zona lumbar se despegue'],
    props: [MAT(-94, 78)], poses: [bicho({ t: 90, s: 0, fp: 0 }, 90), bicho({ t: 45, s: -52, fp: -6 }, 90)],
    claves: ['Costillas abajo: la zona lumbar no se mueve', 'La rodilla sigue doblada: así pesa menos', 'Suelta el aire al bajar'],
    musculos: m(['abdominales'], ['flexores de cadera']),
  }),
  'mov-rodillas-pecho': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, manos detrás de los muslos', 'Lleva las rodillas al pecho hasta que la pelvis se enrolle un poco, y respira'],
    props: [MAT(-94, 56)],
    poses: [boca({ P1: { t: 88, s: -14, fp: 14 }, B1: { m: [-5, 34], e: 1 } }), boca({ s: [-56, 11], h: undefined, T: 184, R: 20, Rc: 0.25, pv: 22, P1: { t: 140, s: 14, fp: 16 }, B1: { m: [-25, 34], e: 1 } })],
    claves: ['Tira de los muslos, no de las rodillas', 'Hombros y cabeza sueltos en el suelo', 'Suave: la espalda baja se alarga'],
    musculos: m(['erectores espinales'], ['glúteo mayor']),
  }),
  'mov-respiracion-diafragmatica': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Suelta el aire despacio: el abdomen baja y las costillas se cierran', 'Toma aire por la nariz: el abdomen y las costillas se abren y la mano sube'],
    props: [MAT(-94, 62)],
    poses: [boca({ pv: 7, R: 4, Rc: 0.3, B1: { m: [-24, 24], e: 1 }, B2: { u: -3, f: -1 } }), boca({ pv: -1, R: -7, Rc: 0.45, B1: { m: [-24, 26.8], e: 1 }, B2: { u: -3, f: -1 } })],
    claves: ['Se mueve la mano del abdomen, no los hombros', 'Suelta el aire en el doble de tiempo', 'Sin forzar: 5 o 6 respiraciones'],
    musculos: m(['abdominales']),
  }),
  'mov-isometrico-isquios': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, una rodilla doblada con el talón apoyado', 'Clava el talón y tira de él hacia ti sin que se mueva; aguanta'],
    props: [MAT(-94, 100)],
    poses: [boca({ P1: { a: [50, 8], d: 1 }, P2: { t: 0, s: 0, fp: 14 } }), boca({ pv: 7, R: 3, P1: { a: [50, 9], d: 1, pu: 7 }, P2: { t: 0, s: 0, fp: 14 } })],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['El talón no se desplaza: la fuerza se nota detrás del muslo', 'La pelvis no se levanta', 'Esfuerzo medio, sin calambres'],
    musculos: m(['isquiotibiales']),
  }),
  'mov-aduccion-isometrica': () => ({
    vista: 'frontal', titulo: 'Desde los pies',
    fases: ['Boca arriba, rodillas dobladas y un balón entre ellas', 'Aprieta el balón con esfuerzo medio y aguanta respirando'],
    props: [{ t: 'piso', h: 220 }, { t: 'disco', en: 'rodilla', i: 0, r: 7.5, d: [-13, 2] }], poses: [balon(14), balon(12)],
    control: { titulo: 'De lado', vista: 'lateral', props: [MAT(-94, 62), { t: 'disco', en: 'rodilla', r: 10, d: [-1, 3], detras: true }], poses: [boca({ pv: 0 }), boca({ pv: 7, R: 3 })], claves: ['Pies cerca de los glúteos, planos en el suelo'] },
    claves: ['Aprietan los muslos, no los pies', 'La zona lumbar sigue apoyada', 'Sube la fuerza poco a poco'],
    musculos: m(['aductores']),
  }),
  'mov-puente-banda-clamshell': () => ({
    ...(PIERNA['ej-puente-gluteo'] as Ejecucion),
    fases: ['Boca arriba, banda sobre las rodillas y talones cerca', 'Sube la cadera y, arriba, abre las rodillas contra la banda'],
    control: {
      titulo: 'Desde los pies: rodillas y banda', vista: 'frontal', props: [{ t: 'piso', h: 220 }, { t: 'banda', de: 'rodilla.0', a: 'rodilla.1' }],
      ...puenteDesdePies(), guias: [{ t: 'nivel', de: 'cadera.1', a: 'cadera.0' }], claves: ['Los pies no se mueven', 'Las rodillas empujan hacia fuera sin que la cadera baje'],
    },
    musculos: m(['glúteo mayor', 'glúteo medio'], ['isquiotibiales']),
  }),
  'mov-isometrico-gluteo-medio': () => ({
    ...ABDUCCION_TUMBADA, fases: ['De lado, cuerpo en línea y la pierna de abajo algo doblada', 'Sube la pierna de arriba unos 20 o 30 cm y aguanta sin que la pelvis ruede'],
    poses: [abre(-2), abre(17)], musculos: m(['glúteo medio'], ['glúteo menor', 'tensor de la fascia lata']),
  }),
  'mov-sentadilla-aire': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie, pies al ancho de los hombros', 'Baja con los talones apoyados y sube empujando el suelo'],
    poses: [sentadilla([-1, 97.5], 90, { u: -78, f: -58 }), sentadilla([-30, 48], 60, { u: 0, f: 6 }, { R: 4 })],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Los brazos al frente ayudan a equilibrarte', 'Baja hasta donde la espalda sigue larga', 'Talones en el suelo'],
    control: SALTO.control, musculos: m(['cuádriceps', 'glúteo mayor'], ['aductores']),
  }),
  'mov-tobillo-pared': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Pie a pocos centímetros de la pared, talón apoyado', 'Lleva la rodilla hacia la pared sin que el talón se levante'],
    // La pared queda a 10 cm de la punta: la rodilla llega con el tobillo flexionado unos 33°.
    props: [{ t: 'pared', x: 29, hacia: 1, alto: 176 }],
    poses: [
      pared([-13, 91.5], 87, [0, 8], 0, 134, 25, { P2: { a: [-54, 12], d: 1, ta: 5 } }),
      pared([-9, 78], 82, [0, 8], 0, 124, 25, { R: 4, P2: { a: [-54, 15], d: 1, ta: 9 } }),
    ],
    guias: [{ t: 'linea', de: 'tobillo.0', a: 'rodilla.0', mas: 6 }, { t: 'vertical', por: 'tobillo.0' }],
    claves: ['El talón no se despega: si sube, acerca el pie', 'La rodilla va sobre el segundo dedo', 'Mide la distancia y compárala entre lados'],
    musculos: m(['sóleo'], ['gemelos']),
  }),
  'mov-gemelos-pared': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Manos en la pared, la pierna de atrás estirada y su talón en el suelo', 'Lleva la cadera hacia la pared hasta notar la pantorrilla, sin levantar el talón'],
    props: [{ t: 'pared', x: 52, hacia: 1, alto: 190 }],
    poses: [
      pared([-10, 92], 82, [-38, 8], 0, 134, 48, { P2: { a: [18, 8], d: 1 } }),
      pared([2, 88], 74, [-38, 8], 0, 134, 48, { pv: 4, P2: { a: [18, 8], d: 1 } }),
    ],
    guias: [{ t: 'linea', de: 'cadera', a: 'tobillo.0', mas: 4 }],
    claves: ['Rodilla de atrás estirada; con la rodilla doblada trabaja el sóleo', 'La punta del pie mira a la pared', 'Aguanta 30 segundos, sin rebotar'],
    musculos: m(['gemelos'], ['sóleo']),
  }),
  'mov-rotacion-externa-banda': () => ({ ...SUPERIOR['ej-rotacion-externa-banda'], musculos: m(['manguito rotador'], ['deltoides posterior']) }),
  'mov-elevacion-talones-excentrica': () => ({
    ...(PIERNA['ej-gemelos-unilateral'] as Ejecucion), fases: ['Sube con las dos piernas y quédate en una: aquí termina la bajada, con el talón bajo el borde', 'Arriba del todo: desde aquí baja en 3 segundos con una sola'], musculos: m(['gemelos'], ['sóleo']),
  }),
  'mov-isometrico-cuadriceps': () => ({
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Sentada, rodilla a unos 60° y banda anclada detrás', 'Empuja el tobillo hacia delante contra la banda sin que la pierna se mueva; aguanta'],
    props: BANDA_DETRAS,
    poses: [
      { h: [0, 56], T: 98, R: 6, Rc: 0.5, pv: 6, P1: { t: -3, s: -63, fp: 6 }, P2: { t: -3, s: -95 }, B1: { m: [2, 58], e: 1 } },
      { h: [0, 56], T: 94, R: 1, Rc: 0.5, pv: 0, P1: { t: -3, s: -63, fp: -10 }, P2: { t: -3, s: -95 }, B1: { m: [2, 58], e: 1 } },
    ],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['La rodilla no cambia de ángulo: aprieta el muslo', 'Crece desde el pecho, sin echarte atrás', 'Sin dolor: baja la fuerza si aparece'],
    musculos: m(['cuádriceps']),
  }),
  'mov-plancha-rodillas': () => ({ ...ejercicio('ej-plancha-rodillas'), musculos: m(['abdominales'], ['glúteo mayor', 'deltoides anterior']) }),
  'mov-giros-antebrazo': () => {
    const p: Pose = { h: [0, 98], T: 90, R: 2, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: 2, es: -0.6 }, B2: { u: -92, f: -80 } };
    return {
      vista: 'lateral', titulo: 'Colocación', cerca: [[-34, 90], [66, 190]], antebrazo: [0, 180],
      fases: ['Palma arriba: el radio y el cúbito van paralelos', 'Gira la palma hacia abajo: el radio cruza por encima del cúbito'],
      poses: [p, p],
      claves: ['Codo pegado al costado, a 90°', 'Gira el antebrazo, no el hombro', 'Lento, y para antes de que moleste'],
      musculos: m(['antebrazo'], ['bíceps']),
    };
  },
  'mov-mariposa': () => {
    const f = (x: number, y: number, codo: Vec): Pose => ({ h: [0, 13], T: 90, P1: { a: [5, 8], rodilla: [x, y] }, P2: { a: [-5, 8], rodilla: [-x, y] }, B1: { m: [7, 13], codo }, B2: { m: [-7, 13], codo: [-codo[0], codo[1]] } });
    return {
      vista: 'frontal', titulo: 'Vista frontal',
      fases: ['Sentada, plantas juntas, espalda larga y manos en los pies', 'Deja que las rodillas bajen con su propio peso y respira'],
      props: [MAT(-62, 62)], poses: [f(33, 33, [25, 41]), f(41, 16, [27, 39])],
      guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
      claves: ['No empujes las rodillas con las manos ni rebotes', 'Si la espalda se redondea, siéntate sobre un cojín', 'Talones más lejos: más suave'],
      musculos: m(['aductores']),
    };
  },
};
function puenteDesdePies() {
  const e = PIERNA['ej-puente-gluteo'] as Ejecucion, f = (k: number, r: number): Pose => hipThrustDesdePies(e, k, { pies: 11, rodillas: [r, r] });
  return { poses: [f(0, 11), f(1, 18.5)] as [Pose, Pose], media: f(0.6, 11.5) };
}
