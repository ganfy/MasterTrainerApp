import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';

/** Pierna en máquina. Los pies se colocan con la planta sobre la plataforma: `fp` es lo que dobla el tobillo para lograrlo. */

// ---------- Prensa a 45°: el carro corre por una guía inclinada y la plataforma mira 20° hacia abajo ----------
const PLACA = 20;
/** Pies sobre la plataforma a `d` cm del punto más bajo, siguiendo la guía de 45°. */
const enPrensa = (d: number, mas: Partial<Pose> = {}, fp = 0): Pose => {
  const a: Vec = [44 + d * Math.SQRT1_2, 64 + d * Math.SQRT1_2];
  return { h: [0, 22], T: 135, P1: { a, d: 1, fp }, B1: { m: [-8, 26], e: 1 }, ...mas };
};
export const PRENSA_PROPS: Prop[] = [
  { t: 'linea', de: [30, 6], a: [112, 88], ancho: 3.4, rol: 'estructura' }, { t: 'linea', de: [-70, 3], a: [40, 3], ancho: 4, rol: 'estructura' },
  { t: 'linea', de: [-44, 4], a: [-44, 56], ancho: 4, rol: 'estructura' },
  { t: 'linea', de: [9, 12], a: [-64, 85], ancho: 9 }, { t: 'linea', de: [7, 12], a: [22, 22], ancho: 8 },
];

/** Tumbada boca abajo en la máquina de curl: la rodilla en el borde del banco y las manos en las asas. */
const curlFemoral = (s: number, pv: number): Pose => ({
  h: [0, 41], T: -4, pv, c: 6, P1: { t: 176, s, fp: 6 }, B1: { m: [66, 18], e: 1 },
});

const sentadaMaquina = (z: number): Pose => ({
  h: [0, 52], T: 90, P1: { t: 0, s: -90, z }, P2: { t: 180, s: -90, z },
  B1: { m: [25, 62], codo: [30, 82] }, B2: { m: [-25, 62], codo: [-30, 82] },
});

export const PIERNA: Record<string, Partial<Ejecucion>> = {
  'ej-prensa-trineo': {
    fases: ['Baja hasta donde la pelvis siga pegada al asiento', 'Empuja con todo el pie hasta casi estirar, sin bloquear las rodillas'],
    props: [...PRENSA_PROPS, { t: 'placa', ang: PLACA }, { t: 'asa', r: 3 }],
    poses: [enPrensa(0, {}, -24), enPrensa(25, {}, 6)],
  },
  'elevacion de talones en prensa': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Base de los dedos en la plataforma: deja que el talón se hunda y aguanta 1 o 2 segundos', 'Empuja con la base de los dedos hasta estirar el tobillo, sin mover las rodillas'],
    props: [...PRENSA_PROPS, { t: 'placa', ang: 38, bola: true }, { t: 'asa', r: 3 }],
    poses: [
      { h: [0, 22], T: 135, P1: { t: 50, s: 33, fp: -16 }, B1: { m: [-8, 26], e: 1 } },
      { h: [0, 22], T: 135, P1: { t: 50, s: 33, fp: 38 }, B1: { m: [-8, 26], e: 1 } },
    ],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['Rodillas casi estiradas y quietas, sin bloquear', 'Todo el movimiento es del tobillo', 'Sube derecho, sin irte al borde de fuera del pie'],
    ajustes: [
      { texto: 'Solo la base de los dedos en el borde bajo de la plataforma, con el talón en el aire.', ancla: { seg: 'pierna', k: 1.05 }, d: [-16, 22] },
      { texto: 'No sueltes los seguros del carro: los pies tienen menos apoyo que en la prensa.', ancla: { seg: 'antebrazo', k: 1.2 }, d: [-18, -8] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'asas', texto: 'Manos en las asas laterales, junto a los seguros.' },
  },
  'ej-extension-cuadriceps': {
    fases: ['Sentada con las rodillas dobladas a 90°', 'Sube hasta unos 45°, sin bloquear la rodilla, y baja despacio'],
    poses: [
      { h: [0, 56], T: 97, P1: { t: -3, s: -93, fp: -4 }, B1: { m: [2, 58], e: 1 } },
      { h: [0, 56], T: 97, P1: { t: -3, s: -48, fp: -4 }, B1: { m: [2, 58], e: 1 } },
    ],
    claves: ['De 90° a 45° es el tramo que menos aprieta la rótula', 'Eje de la máquina a la altura de la rodilla', 'Rodillo sobre el tobillo, no sobre el empeine'],
  },
  'ej-curl-femoral': {
    fases: ['Boca abajo, rodillas casi estiradas', 'Lleva los talones hacia los glúteos y baja en 3 segundos'],
    props: [
      { t: 'linea', de: [-34, 31], a: [84, 24], ancho: 7 }, { t: 'linea', de: [-20, 3], a: [-20, 30], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [64, 3], a: [64, 22], ancho: 4, rol: 'estructura' },
      { t: 'linea', de: [-60, 3], a: [80, 3], ancho: 4, rol: 'estructura' },
      { t: 'rodillo', seg: 'pierna', k: 0.9, lado: -7, r: 4.5, pivote: true }, { t: 'agarre' },
    ],
    poses: [curlFemoral(176, 0), curlFemoral(80, 4)],
    claves: ['La cadera no se levanta del banco', 'Baja en 3 segundos: es la parte que más ayuda al tendón', 'Las puntas de los pies miran al frente, sin girar'],
  },
  'ej-hip-thrust': {
    poses: [
      { s: [-66, 51], T: 152, pv: 0, c: 14, P1: { a: [40, 8], d: 1 }, B1: { m: [-20, 34], e: -1 } },
      // Arriba, la pelvis algo metida (costillas abajo): la cadera se extiende sin arquear la zona lumbar.
      { s: [-66, 52], T: 179, pv: 12, c: -14, P1: { a: [40, 8], d: 1 }, B1: { m: [-20, 61], e: -1 } },
    ],
    claves: ['Arriba: pelvis metida y costillas abajo, sin arquear la lumbar', 'Espinillas verticales arriba', 'La barbilla baja un poco y la mirada queda al frente'],
  },
  'ej-abduccion-maquina': {
    poses: [sentadaMaquina(0.14), sentadaMaquina(0.62)],
    ajustes: [
      { texto: 'Almohadillas en la cara externa de los muslos, justo encima de las rodillas.', ancla: { seg: 'pierna', k: 0, lado: 7, i: 0 }, d: [20, 22] },
      { texto: 'Espalda apoyada en el respaldo y pelvis al fondo del asiento.', ancla: { seg: 'tronco', k: 0.6 }, d: [-40, 22] },
      { texto: 'Manos en las asas laterales; los pies quedan apoyados, sin empujar con ellos.', ancla: { seg: 'antebrazo', k: 1, i: 1 }, d: [-22, -4] },
    ],
    claves: ['Abres desde la cadera, sin balancear el tronco', 'Cierra despacio: no dejes que las placas choquen'],
  },
};
