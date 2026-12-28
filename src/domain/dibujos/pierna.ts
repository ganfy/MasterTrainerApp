import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';

/** Pierna en máquina. Los pies se colocan con la planta sobre la plataforma: `fp` es lo que dobla el tobillo para lograrlo. */

// ---------- Prensa a 45°: el carro corre por una guía inclinada y la plataforma mira 20° hacia abajo ----------
const PLACA = 20;
/** Pies sobre la plataforma a `d` cm del punto más bajo, siguiendo la guía de 45°. */
export const enPrensa = (d: number, mas: Partial<Pose> = {}, fp = 0): Pose => {
  const a: Vec = [44 + d * Math.SQRT1_2, 64 + d * Math.SQRT1_2];
  return { h: [0, 22], T: 135, P1: { a, d: 1, fp }, B1: { m: [-8, 26], e: 1 }, ...mas };
};
export const PRENSA_PROPS: Prop[] = [
  { t: 'linea', de: [30, 6], a: [112, 88], ancho: 3.4, rol: 'estructura' }, { t: 'linea', de: [-70, 3], a: [40, 3], ancho: 4, rol: 'estructura' },
  { t: 'linea', de: [-44, 4], a: [-44, 56], ancho: 4, rol: 'estructura' },
  { t: 'linea', de: [9, 12], a: [-64, 85], ancho: 9 }, { t: 'linea', de: [7, 12], a: [22, 22], ancho: 8 },
];

/** Tumbada boca abajo en la máquina de curl: la rodilla en el borde del banco y las manos en las asas. */
export const curlFemoral = (s: number, pv: number): Pose => ({
  h: [0, 41], T: -4, pv, c: 6, P1: { t: 176, s, fp: 6 }, B1: { m: [66, 18], e: 1 },
});

export const sentadaMaquina = (z: number): Pose => ({
  h: [0, 52], T: 90, P1: { t: 0, s: -90, z }, P2: { t: 180, s: -90, z },
  B1: { m: [25, 62], codo: [30, 82] }, B2: { m: [-25, 62], codo: [-30, 82] },
});

/** Borde del escalón, para subir el talón. */
export const ALTO_ESCALON = 18;
/** De pie sobre la base de los dedos: `g`, grados que sube el talón; `rod`, cuánto se dobla la rodilla. */
export const enPuntas = (g: number, rod = 0, T = 88): Pose => {
  const a = (g * Math.PI) / 180, tob: Vec = [12 - 12 * Math.cos(a) + 8 * Math.sin(a), ALTO_ESCALON + 12 * Math.sin(a) + 8 * Math.cos(a)];
  const t = -90 + rod * 0.5, s = -90 - rod * 0.5, q = (x: number) => (x * Math.PI) / 180;
  const h: Vec = [tob[0] - 44 * Math.cos(q(s)) - 46 * Math.cos(q(t)), tob[1] - 44 * Math.sin(q(s)) - 46 * Math.sin(q(t))];
  return { h, T, pv: 0, P1: { a: tob, d: 1, ta: 0, sobre: ALTO_ESCALON }, P2: { t: -84 + rod * 0.3, s: -152, fp: 24 }, B1: { m: [35, 128 + (h[1] - 116) * 0.4], e: -1 }, B2: { u: -92, f: -84 } };
};

/** Boca arriba con un pie apoyado en `pieX`; la otra pierna, estirada con el ángulo `libre`. */
export const puenteUna = (T: number, R: number, pv: number, pieX: number, libre: number): Pose => ({
  s: [-56, 10], T, R, Rc: 0.25, pv, c: 180 - T, P1: { a: [pieX, 8], d: 1 }, P2: { t: libre, s: libre, fp: 10 }, B1: { u: -3, f: -1 },
});

/** Puente con los dos pies: `pieX`, dónde se apoyan. */
export const puenteDos = (T: number, R: number, pv: number, pieX: number): Pose => ({
  s: [-56, 10], T, R, Rc: 0.25, pv, c: 180 - T, P1: { a: [pieX, 8], d: 1 }, B1: { u: -3, f: -1 },
});

/** Búlgara de lado: el pie de delante en 0 y el empeine de atrás en el banco. `x`, `y`, la cadera; `banco`, dónde queda el banco. */
export const bulgara = (h: Vec, T: number, mas: Partial<Pose> = {}, banco = -84): Pose => ({
  h, T, R: 3, Rc: 0.4, pv: 0, c: 0, P1: { a: [0, 8], d: 1 }, P2: { a: [banco, 48], d: 1 }, B1: { u: -90, f: -88, es: -0.6 }, ...mas,
});
export const bulgaraProps = (banco = -84): Prop[] => [{ t: 'banco', x: [banco - 22, banco + 10], h: 40 }, { t: 'mancuerna', largo: true }];
/** De frente: la rodilla de delante (`kx`, `ky`) se da como se proyecta. */
export const bulgaraFrente = (h: Vec, kx: number, ky: number, T = 90): Pose => ({
  h, T, P1: { a: [12, 8], rodilla: [kx, ky] }, P2: { a: [-11, 44], rodilla: [-11, (h[1] + 30) / 2 - 8] },
  B1: { m: [h[0] + 25, h[1] + 3], codo: [h[0] + 22, h[1] + 28], es: -0.6 }, B2: { m: [h[0] - 25, h[1] + 3], codo: [h[0] - 22, h[1] + 28], es: -0.6 },
});

/** Peso muerto a una pierna: el tronco y la pierna libre giran juntos sobre la cadera de apoyo. */
export const unaPierna = (g: number, mas: Partial<Pose> = {}): Pose => {
  const k = g / 80, h: Vec = [-13 * k, 97.5 - 7 * k];
  return { h, T: 90 - g, R: -3 * k, Rc: 0.5, pv: -3 * k, c: -6 * k, P1: { a: [0, 8], d: 1 }, P2: { t: -93 - g * 0.98, s: -96 - g * 0.98, fp: 6 }, B1: { u: -90, f: -90, re: 0.6 }, B2: { u: -90, f: -90, re: 0.6 }, ...mas };
};

/** Paso lateral con banda, de frente y en semisentadilla: `h`, la cadera; `a` y `b`, los pies; `da` y `db`, cuánto se meten las rodillas. */
export const lateral = (h: Vec, a: number, b: number, da = 0, db = 0, T = 90): Pose => {
  const ky = 8 + (h[1] - 8) * 0.5, m = (x: number, d: number) => x + (h[0] + 9 * Math.sign(x - h[0]) - x) * 0.2 - Math.sign(x - h[0]) * d;
  return {
    h, T, P1: { a: [a, 8], rodilla: [m(a, da), ky] }, P2: { a: [b, 8], rodilla: [m(b, db), ky] },
    B1: { m: [h[0] + 15, h[1] + 9], codo: [h[0] + 29, h[1] + 29] }, B2: { m: [h[0] - 15, h[1] + 9], codo: [h[0] - 29, h[1] + 29] },
  };
};
export const BANDA: Prop[] = [{ t: 'banda', de: 'tobillo.0', a: 'tobillo.1' }];

/** Bisagra con las dos piernas: la cadera va atrás y la espalda llega larga. `k`, de 0 (de pie) a 1 (abajo). */
export const bisagra = (k: number, mas: Partial<Pose> = {}): Pose => ({
  h: [-2 - 30 * k, 98 - 11 * k], T: 90 - 72 * k, R: 4 - 8 * k, Rc: 0.5, pv: -4 * k, c: -8 * k, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90, re: 0.6 }, ...mas,
});
/** Sentada con el antepié en una tabla: `g`, grados que sube el talón. */
export const talonSentada = (g: number): Pose => {
  const a = (g * Math.PI) / 180, tob: Vec = [58 - 12 * Math.cos(a) + 8 * Math.sin(a), 4 + 12 * Math.sin(a) + 8 * Math.cos(a)];
  return { h: [0, 56], T: 93, R: 4, Rc: 0.5, pv: 0, P1: { a: tob, d: 1, ta: 0, sobre: 4 }, B1: { m: [30, 74], e: -1 } };
};
export const SENTADA_PROPS: Prop[] = [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'cajon', x: [53, 74], h: 4 }, { t: 'rodillo', seg: 'muslo', k: 0.84, lado: 11, r: 3, largo: 26 }];
/** Equilibrio, de lado. */
const enUna = (t: number, s: number, u: number): Pose => ({ h: [0, 97.5], T: 90, R: 3, Rc: 0.5, pv: 2, P1: { a: [0, 8], d: 1 }, P2: { t, s, fp: 8 }, B1: { u, f: u + 16 }, B2: { u: u + 4, f: u + 20 } });
/** De frente: la pelvis, nivelada o caída hacia el lado libre. */
export const enUnaFrente = (h: Vec, rod: Vec, libre: { a: Vec; rodilla: Vec }, T = 90, b = 0): Pose => ({ h, T, P1: { a: [9, 8], rodilla: rod }, P2: libre, B1: { u: -52 + b, f: -66 + b }, B2: { u: -128 - b, f: -114 - b } });

/** Sentadilla a una pierna hasta rozar un cajón, de lado; `k`, de 0 a 1. */
export const unaAlCajon = (k: number, mas: Partial<Pose> = {}): Pose => ({
  h: [-1 - 34 * k, 97.5 - 41 * k], T: 90 - 30 * k, R: 3, Rc: 0.5, pv: 0, c: -6 * k, P1: { a: [0, 8], d: 1 }, P2: { t: -66 + 68 * k - 18 * k * k, s: -118 + 158 * k - 76 * k * k, fp: 6 }, B1: { u: -88 + 72 * k, f: -80 + 80 * k }, ...mas,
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
  'ej-gemelos-unilateral': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Base de los dedos en el borde, talón por debajo y un dedo en la pared', 'Sube todo lo que puedas con la rodilla estirada y baja despacio'],
    props: [{ t: 'cajon', x: [7, 40], h: ALTO_ESCALON }, { t: 'pared', x: 46, hacia: 1, alto: 190 }],
    poses: [enPuntas(-10), enPuntas(38)], guias: [{ t: 'linea', de: 'cadera', a: 'tobillo.0', mas: 4 }],
    claves: ['Rodilla estirada: solo se mueve el tobillo', 'El talón llega siempre igual de alto', 'Empuja con la base del dedo gordo, sin rodar hacia fuera'],
  },
  'ej-puente-una-pierna': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, un pie cerca del glúteo y la otra pierna estirada', 'Mete la pelvis y sube hasta alinear hombro, cadera y rodilla'],
    props: [{ t: 'colchoneta', x: [-92, 52] }],
    poses: [puenteUna(181, 4, 0, 28, 36), puenteUna(207, 4, 14, 28, 29)],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }],
    claves: ['La pelvis no cae hacia la pierna libre', 'Empuja con el talón', 'Terminas con el glúteo, no con la espalda'],
  },
  'ej-puente-gluteo': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca arriba, talones cerca de los glúteos', 'Mete la pelvis, sube hasta alinear hombro, cadera y rodilla, y aguanta 2 segundos'],
    props: [{ t: 'colchoneta', x: [-92, 52] }],
    poses: [puenteDos(181, 4, 0, 30), puenteDos(207, 4, 14, 30)],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }],
    claves: ['El pubis sube hacia las costillas antes de despegar', 'Empuja con los talones', 'Terminas con el glúteo, no con la espalda'],
  },
  'ej-extension-cuadriceps-unilateral': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Sentada, una pierna trabaja y la otra descansa doblada', 'Sube hasta unos 45°, sin bloquear la rodilla, y baja despacio'],
    poses: [
      { h: [0, 56], T: 97, P1: { t: -3, s: -93, fp: -4 }, P2: { t: -3, s: -95 }, B1: { m: [2, 58], e: 1 } },
      { h: [0, 56], T: 97, P1: { t: -3, s: -48, fp: -4 }, P2: { t: -3, s: -95 }, B1: { m: [2, 58], e: 1 } },
    ],
    claves: ['De 90° a 45° es el tramo que menos aprieta la rótula', 'La cadera no se levanta del asiento', 'Mismo peso y mismas repeticiones en los dos lados'],
  },
  'ej-sentadilla-bulgara': {
    fases: ['Empeine de atrás en el banco, peso sobre la pierna de delante', 'Baja en vertical, con la espinilla de delante casi de pie, y empuja el suelo'],
    props: bulgaraProps(),
    poses: [bulgara([-16, 94], 87), bulgara([-33, 51], 74, { R: 4 })],
    claves: ['Pie entero en el suelo: el talón no se levanta', 'La rodilla sigue la línea del pie', 'La pierna de atrás solo equilibra'],
    control: {
      titulo: 'De frente: rodilla y pelvis', vista: 'frontal', props: [{ t: 'mancuerna', largo: true }],
      poses: [bulgaraFrente([2, 95], 12, 52), bulgaraFrente([2, 58], 14, 45)],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Pies separados a los lados, no en fila', 'Pelvis nivelada'],
    },
  },
  'ej-peso-muerto-unilateral': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie sobre una pierna, rodilla suelta', 'La cadera va atrás y el tronco y la pierna libre bajan y suben como una sola pieza'],
    props: [{ t: 'mancuerna', i: 1 }],
    poses: [unaPierna(0), unaPierna(74)], media: unaPierna(37),
    guias: [{ t: 'linea', de: 'hombro', a: 'tobillo.1', mas: 4 }],
    claves: ['Las dos crestas de la pelvis miran al suelo', 'Espalda larga: para cuando deja de serlo', 'La punta del pie libre mira al suelo, no hacia fuera'],
    ajustes: [
      { texto: 'Mancuerna en la mano contraria a la pierna de apoyo: así trabaja más el glúteo medio.', ancla: { seg: 'antebrazo', k: 1, i: 1 }, d: [22, 6] },
      { texto: 'Rodilla de apoyo suelta, no bloqueada, y el peso en el pie entero.', ancla: { seg: 'pierna', k: 0, lado: 0 }, d: [24, 8] },
    ],
  },
  'ej-caminata-banda': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Media sentadilla, pies al ancho de las caderas y banda tensa', 'Empuja con la pierna que se queda y da un paso corto; luego acerca el otro pie sin juntarlos'],
    props: BANDA,
    poses: [lateral([0, 77], 15, -15), lateral([12, 77], 34, -15)],
    claves: ['Quédate en media sentadilla todo el recorrido', 'Rodillas en la línea de los pies', 'El tronco no se inclina para dar el paso'],
  },
  'ej-peso-muerto-rumano': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie, rodillas sueltas y el peso pegado al cuerpo', 'La cadera va atrás y el tronco baja con la espalda larga, hasta notar los isquios'],
    props: [{ t: 'kettlebell', i: 0 }],
    poses: [bisagra(0), bisagra(1)], media: bisagra(0.5),
    claves: ['Empuja la cadera hacia atrás, como para cerrar una puerta', 'El peso baja rozando las piernas', 'Paras cuando la espalda deja de estar larga'],
    ajustes: [
      { texto: 'Kettlebell, mancuernas o barra: siempre cerca de las piernas.', ancla: { seg: 'antebrazo', k: 1 }, d: [24, 6] },
      { texto: 'Pies al ancho de las caderas; el peso repartido en todo el pie.', ancla: { seg: 'pierna', k: 1 }, d: [24, 14] },
    ],
  },
  'ej-gemelos-sentada': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Base de los dedos en la tabla y disco sobre los muslos: el talón baja y aguanta 2 segundos', 'Sube los talones todo lo que puedas y baja despacio'],
    props: SENTADA_PROPS, poses: [talonSentada(-8), talonSentada(36)],
    claves: ['Disco sobre los muslos, no sobre la rótula', 'Trabaja sobre todo el sóleo, porque la rodilla va doblada', 'El talón llega siempre igual de alto'],
  },
  'ej-tibial': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Espalda en la pared y talones un paso por delante', 'Sube las puntas hacia las espinillas y baja despacio, sin dejarlas caer'],
    props: [{ t: 'pared', x: -26, hacia: -1, alto: 184 }],
    poses: [
      { h: [-15, 95], T: 91, R: 3, P1: { a: [10, 8], d: 1, pu: 0 }, B1: { u: -92, f: -86 } },
      { h: [-15, 95], T: 91, R: 3, P1: { a: [10, 8], d: 1, pu: 11 }, B1: { u: -92, f: -86 } },
    ],
    claves: ['Los talones no se mueven', 'Cuanto más lejos los pies de la pared, más cuesta', 'Rodillas estiradas y cadera quieta'],
  },
  'ej-equilibrio-unipodal': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie sobre los dos pies, mirada en un punto fijo', 'Levanta un pie y aguanta con la pelvis nivelada'],
    poses: [enUna(-91, -91, -84), enUna(-34, -112, -48)],
    claves: ['Rodilla de apoyo suelta', 'Talón, base del dedo gordo y base del meñique en el suelo', 'Más difícil: cierra los ojos junto a una pared'],
    control: {
      titulo: 'De frente: pelvis nivelada', vista: 'frontal',
      poses: [enUnaFrente([0, 98], [9, 53], { a: [-9, 8], rodilla: [-9, 53] }, 90, -24), enUnaFrente([4, 97], [10, 52], { a: [-7, 36], rodilla: [-8, 64] })],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Las dos caderas a la misma altura', 'Rodilla en la línea del pie'],
    },
  },
  'ej-sentadilla-una-pierna-caja': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie sobre una pierna, delante de un cajón o banco alto', 'Siéntate hacia atrás hasta rozarlo y sube sin tomar impulso'],
    props: [{ t: 'cajon', x: [-66, -22], h: 45 }],
    poses: [unaAlCajon(0), unaAlCajon(1)], media: unaAlCajon(0.5),
    claves: ['Rozas el cajón, no te dejas caer', 'Rodilla hacia el segundo dedo', 'Cuanto más alto el cajón, más fácil'],
    control: {
      titulo: 'De frente: rodilla y pelvis', vista: 'frontal',
      poses: [enUnaFrente([2, 97], [9, 53], { a: [-8, 20], rodilla: [-9, 58] }, 90, -8), enUnaFrente([4, 62], [13, 49], { a: [-8, 22], rodilla: [-10, 52] }, 90, 30)],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['La pelvis no cae del lado libre', 'La rodilla baja encima del pie'],
    },
  },
};
