import { ISQUIOS_PROPS, RACK, balancea, isquios } from '../dibujos/movilidad';
import { BANDA, bulgara, bulgaraFrente, bulgaraProps, lateral, puenteDos, unaPierna } from '../dibujos/pierna';
import { EJERCICIOS_RX } from '../ejerciciosRX';
import type { Pose, Vec } from '../figura';
import { TESTS_RX, type TestRX } from '../testsRX';
import { LUMBAR_ARQUEADA, PIE_LEJOS } from './pie';
import { espaldaRedonda } from './superior';
import { BIEN, FACETAS, LUMBAR, MAL, deRX, type ErrorRX, type PorAgarre } from './tipos';

/** Pierna en máquina, escalón y flexores de cadera. */

const HIP_THRUST = deRX('ej-hip-thrust', {
  corto: 'Lumbar arqueada', tipo: 'cuida', zona: 'zona lumbar', senal: ['hombro', 'columna', 'cadera'], marco: { punto: 'cadera', d: [-14, 10], r: 56 },
  corrige: 'Sube un poco menos, con las costillas abajo y el pubis hacia arriba. Terminas con el glúteo, no con la espalda.',
});
const PRENSA = deRX('ej-prensa-piernas', {
  corto: 'Bajar de más', tipo: 'cuida', zona: 'rótula, y la zona lumbar si la pelvis se despega', senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [-2, -4], r: 58 },
  corrige: 'Pon el tope de seguridad donde la pelvis todavía no se despega. Gana recorrido poco a poco, si no molesta.',
});
const EXTENSION = deRX('ej-extension-cuadriceps', {
  corto: 'Bloquear arriba', laxitud: true, tipo: 'cuida', zona: 'rótula', senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [2, -6], r: 50 },
  corrige: 'Para a unos 45° y baja despacio. Si la máquina lo permite, limita ahí el recorrido.',
});
const ESCALON = deRX('ej-step-down', {
  corto: 'Rodilla hacia dentro', tipo: 'cuida', zona: 'rótula y cara interna de la rodilla', senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [-4, 6], r: 48 },
  corrige: 'Baja el escalón y lleva la rodilla hacia el dedo pequeño del pie. Con una mano en la pared es más fácil.',
});
const FLEXOR = deRX('mov-flexor-cadera-arrodillada', {
  corto: 'Lumbar arqueada', tipo: 'resta', zona: 'el estiramiento se va a la espalda', senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [0, 26], r: 54 },
  corrige: 'Aprieta el glúteo de atrás, mete la pelvis y avanza solo unos centímetros.',
});

/** Boca abajo en la máquina: la cadera se queda en el banco. */
const tumbada = (h: Vec, T: number, R: number, pv: number, t: number, s: number): Pose => ({ h, T, R, Rc: 0.3, pv, c: 6, P1: { t, s, fp: 6 }, B1: { m: [66, 18], e: 1 } });
const caderaArriba: ErrorRX = {
  testId: 'ej-curl-femoral', id: 'cadera-arriba', corto: 'Cadera arriba', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [], fases: ['Piernas largas', 'Talones hacia el glúteo'],
  musculos: { primarios: ['isquiotibiales'], secundarios: ['gemelos'] },
  props: [{ t: 'linea', de: [-34, 31], a: [84, 24], ancho: 7 }, { t: 'rodillo', seg: 'pierna', k: 0.9, lado: -7, r: 4.5, pivote: true }, { t: 'agarre' }],
  senal: ['rodilla.0', 'cadera', 'hombro'], marco: { punto: 'cadera', d: [4, 12], r: 58 },
  estructuras: LUMBAR.map((e) => ({ ...e, d: (e.piezas[0] === 'carilla-0' ? [-8, 13.6] : e.piezas[0] === 'disco-1' ? [12, -9] : [-11, -12]) as Vec })),
  estados: [
    { ...BIEN, poses: [tumbada([0, 41], -4, 0, 0, 176, 176), tumbada([0, 41], -4, 0, 4, 176, 80)], que: 'La cadera no se despega del banco y solo se doblan las rodillas.' },
    {
      ...MAL, poses: [tumbada([0, 41], -4, 0, 0, 176, 176), tumbada([2, 53], -13, -34, -20, 194, 84)], que: 'La cadera sube y la espalda se arquea para terminar el recorrido.',
      procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras se juntan y cargan.' }],
    },
  ],
  corrige: 'Aprieta el abdomen contra el banco y baja el peso hasta que la cadera no se mueva. La bajada, en tres segundos.',
  certeza: { nivel: 'parcial', texto: 'Que arquearse cargue más esos topes se ha medido en columnas de laboratorio. Además, con la cadera arriba el isquiotibial hace menos recorrido.' },
  fuentes: [FACETAS],
};

const suave = (k: number) => k * k * (3 - 2 * k);
type Base = Pick<TestRX, 'testId' | 'fases' | 'props' | 'musculos'>;

// ---------- Rodilla que se mete, de frente: la misma articulación que en el descenso de escalón ----------
const ESCALON_RX = EJERCICIOS_RX.find((t) => t.testId === 'ej-step-down')!;
export const rodillaDentro = (b: Base, bien: [Pose, Pose], mal: [Pose, Pose], mas: Pick<ErrorRX, 'marco' | 'corrige'> & { que: string; bienQue: string }): ErrorRX => ({
  ...ESCALON_RX, ...b, id: 'rodilla-dentro', corto: 'Rodilla hacia dentro', tipo: 'cuida', zona: 'rótula y cara interna de la rodilla', marcas: [], curva: undefined, porque: undefined,
  senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: mas.marco, corrige: mas.corrige,
  estados: [
    { ...BIEN, poses: bien, contexto: (k) => ({ flexionada: suave(k) }), que: mas.bienQue },
    { ...MAL, poses: mal, contexto: (k) => ({ flexionada: suave(k), cierre: suave(k) }), que: mas.que, procesos: ESCALON_RX.estados[1].procesos },
  ],
});

const BULGARA: Base = { testId: 'ej-sentadilla-bulgara', fases: ['Arriba', 'Abajo'], props: bulgaraProps(), musculos: { primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores', 'isquiotibiales'] } };
const BULGARA_DENTRO = rodillaDentro({ ...BULGARA, props: [{ t: 'mancuerna', largo: true }] },
  [bulgaraFrente([2, 95], 12, 52), bulgaraFrente([2, 58], 14, 45)], [bulgaraFrente([2, 95], 12, 52), bulgaraFrente([4, 58], 1, 44, 93)], {
    marco: { punto: 'rodilla.0', d: [-4, 8], r: 48 }, bienQue: 'La rodilla baja encima del pie y la pelvis queda nivelada.',
    que: 'El muslo gira y la rodilla se mete hacia la otra pierna.',
    corrige: 'Separa un poco más los pies a los lados y lleva la rodilla hacia el dedo pequeño. Con menos peso, o con una mano apoyada, se controla mejor.',
  });
const PASO_CORTO: ErrorRX = {
  ...BULGARA, id: 'paso-corto', corto: 'Paso muy corto', titulo: 'Pierna', tipo: 'resta', zona: 'pasa trabajo del glúteo a la rodilla', vista: 'lateral', foco: { punto: 'rodilla.0', d: [0, 0], r: 14 }, marcas: [],
  senal: ['cadera', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [-22, 4], r: 60 }, estructuras: [],
  estados: [
    { ...BIEN, poses: [bulgara([-16, 94], 87), bulgara([-33, 51], 74, { R: 4 })], que: 'La espinilla casi no se inclina y el pie entero sigue en el suelo.' },
    { ...MAL, poses: [bulgara([-10, 95], 90), bulgara([-7, 50], 86, { P1: { a: [0, 13], d: 1, ta: 9 } })], que: 'El cuerpo cae hacia delante, la rodilla pasa la punta del pie y el talón se levanta.' },
  ],
  corrige: 'Aleja el pie del banco hasta un paso del largo de tu pierna, más o menos, y siéntate hacia atrás.',
  certeza: { nivel: 'firme', texto: 'No es lesivo: es otro reparto. En 20 hombres, con pasos más largos la cadera hizo más esfuerzo y la rodilla algo menos. Si te molesta la rodilla, el paso largo suele ser más cómodo.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10667687/'],
};

// ---------- Peso muerto a una pierna ----------
const REDONDA: ErrorRX = {
  ...espaldaRedonda, testId: 'ej-peso-muerto-unilateral', fases: ['De pie', 'Abajo'], props: [{ t: 'mancuerna', i: 1 }],
  musculos: { primarios: ['glúteo mayor', 'isquiotibiales'], secundarios: ['glúteo medio', 'erectores espinales'] },
  marco: { punto: 'cadera', d: [18, 0], r: 66 },
  estructuras: espaldaRedonda.estructuras.map((e, i) => ({ ...e, d: ([[10, -13], [-6, 14.6], [-13, -12]] as Vec[])[i] })),
  estados: [
    { ...espaldaRedonda.estados[0], poses: [unaPierna(0), unaPierna(74)], que: 'La espalda llega larga: se dobla la cadera, no la columna.' },
    {
      ...espaldaRedonda.estados[1], poses: [unaPierna(0), unaPierna(70, { R: 62, Rc: 0.34, pv: 26, c: -26, P2: { t: -140, s: -152, fp: 6 }, B1: { u: -90, f: -90, re: -2.4 }, B2: { u: -90, f: -90, re: -2.4 } })],
      que: 'La cadera se frena y la espalda se redondea para que la mano llegue más abajo.',
    },
  ],
  corrige: 'Baja solo hasta donde la espalda sigue larga: no hace falta tocar el suelo. Con los dedos en una pared el equilibrio no manda.',
};

// ---------- Prehab ----------
const GLUTEO_MEDIO = { primarios: ['glúteo medio', 'glúteo menor'], secundarios: ['tensor de la fascia lata'] };
const LATERAL: Base = { testId: 'ej-caminata-banda', fases: ['Pies al ancho de las caderas', 'Paso al costado'], props: BANDA, musculos: GLUTEO_MEDIO };
const LATERAL_BIEN: [Pose, Pose] = [lateral([0, 77], 15, -15), lateral([12, 77], 34, -15)];
const LATERAL_DENTRO = rodillaDentro(LATERAL, LATERAL_BIEN, [lateral([0, 77], 15, -15, 6, 6), lateral([12, 77], 34, -15, 13, 11)], {
  marco: { punto: 'rodilla.0', d: [-12, 2], r: 46 }, bienQue: 'Las rodillas van en la línea de los pies y mantienen la banda tensa.',
  que: 'La banda gana: las rodillas se juntan y los pies ruedan hacia dentro.',
  corrige: 'Empuja la banda hacia fuera con las rodillas antes de dar el paso, y da pasos más cortos. Si aun así se cierran, usa una banda más suave.',
});
const DE_PIE: ErrorRX = {
  ...LATERAL, id: 'de-pie', corto: 'Hacerlo de pie', titulo: 'Cadera', tipo: 'resta', zona: 'el glúteo trabaja menos', vista: 'frontal', foco: { punto: 'cadera.0', d: [0, 0], r: 16 }, marcas: [],
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [4, 6], r: 88 }, estructuras: [],
  estados: [
    { ...BIEN, poses: LATERAL_BIEN, que: 'Te quedas en media sentadilla durante todos los pasos.' },
    { ...MAL, poses: [lateral([0, 98], 12, -12), lateral([4, 96], 36, -14, 0, 0, 112)], que: 'Las piernas van estiradas y el tronco se inclina para poder abrir.' },
  ],
  corrige: 'Siéntate un poco, como para una silla alta, y no subas hasta terminar los pasos.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo. En 24 personas sanas, en media sentadilla los glúteos trabajaron más, y el músculo del costado de la cadera menos, que de pie.' },
  fuentes: ['https://brookbushinstitute.com/articles/differences-in-hip-muscle-activation-with-variations-of-a-resisted-sidestepping-exercise', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6333220'],
};

const PUENTE = { testId: 'mov-puente-gluteo-pausa' };
const PUENTE_ARQUEADO: ErrorRX = {
  ...LUMBAR_ARQUEADA, ...PUENTE,
  estados: [
    { ...LUMBAR_ARQUEADA.estados[0], poses: [puenteDos(181, 4, 0, 30), puenteDos(207, 4, 14, 30)] },
    { ...LUMBAR_ARQUEADA.estados[1], poses: [puenteDos(181, 0, 0, 30), puenteDos(210, -52, -26, 30)] },
  ],
};
const PUENTE_LEJOS: ErrorRX = {
  ...PIE_LEJOS, ...PUENTE, corto: 'Pies muy lejos', certeza: { nivel: 'parcial', texto: 'No es lesivo. En 26 personas, haciéndolo con una pierna, al doblar más la rodilla el isquio bajó del 75% al 23% de su máximo y el glúteo casi no cambió.' },
  estados: [
    { ...PIE_LEJOS.estados[0], poses: [puenteDos(181, 4, 0, 24), puenteDos(207, 4, 14, 24)], que: 'Talones cerca de los glúteos, con la planta entera apoyada.' },
    { ...PIE_LEJOS.estados[1], poses: [puenteDos(181, 4, 0, 62), puenteDos(203, 4, 8, 62)], que: 'Los pies quedan lejos y las rodillas casi se abren.' },
  ],
  corrige: 'Acerca los pies hasta que casi toques los talones con los dedos de las manos.',
};

const BALANCEO_ATRAS: ErrorRX = {
  testId: 'mov-balanceo-piernas', id: 'lumbar-arqueada', corto: 'Arquear la espalda', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [], props: RACK, fases: ['Pierna delante', 'Pierna atrás'], musculos: { primarios: ['flexores de cadera', 'isquiotibiales'], secundarios: ['glúteo mayor'] },
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [0, 6], r: 72 }, estructuras: LUMBAR,
  estados: [
    { ...BIEN, poses: [balancea(-42, -48), balancea(-112, -122)], que: 'La pierna va atrás hasta donde da la cadera; el tronco no se mueve.' },
    {
      ...MAL, poses: [balancea(-42, -48), balancea(-134, -146, { T: 72, R: -36, pv: -24, c: 12 })], que: 'La pierna sale lanzada, el tronco cae hacia delante y la espalda se arquea.',
      procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'El recorrido que no da la cadera lo pone la zona lumbar: los topes de atrás se juntan.' }],
    },
  ],
  corrige: 'Balancea más corto y con el abdomen firme. El recorrido crece solo con las repeticiones.',
  certeza: { nivel: 'parcial', texto: 'Que arquearse cargue más esos topes se ha medido en columnas de laboratorio. Sin peso, como aquí, la carga es poca: se evita sobre todo para que se mueva la cadera.' },
  fuentes: [FACETAS],
};

const PELVIS_RUEDA: ErrorRX = {
  testId: 'mov-isquios-banda', id: 'pelvis-rueda', corto: 'Despegar la cadera', titulo: 'Pelvis', region: 'cadera', tipo: 'resta', zona: 'el estiramiento se pierde',
  vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [], props: ISQUIOS_PROPS, fases: ['Pierna a media altura', 'Pierna arriba'], musculos: { primarios: ['isquiotibiales'], secundarios: ['gemelos'] },
  senal: ['cadera', 'rodilla.0', 'tobillo.0'], marco: { punto: 'cadera', d: [6, 38], r: 66 },
  estructuras: [
    { piezas: ['pelvis'], nombre: 'Pelvis', texto: 'El isquiotibial nace en su borde de abajo: si rueda hacia atrás, ese borde se acerca a la pierna.', color: 'hueso', d: [12, -13] },
    { piezas: ['femur'], nombre: 'Fémur', texto: 'La pierna sube más, pero el músculo no se alarga más.', color: 'hueso', d: [13, 12] },
    { piezas: ['disco-1'], nombre: 'Zona lumbar', texto: 'Se aplasta contra el suelo cuando la pelvis rueda.', color: 'menisco', d: [-13, 13] },
  ],
  estados: [
    { ...BIEN, poses: [isquios(40), isquios(76)], que: 'La pelvis queda quieta y la zona lumbar conserva su curva: el tirón va detrás del muslo.' },
    { ...MAL, poses: [isquios(40), isquios(102, { h: [2, 15], T: 185, R: 30, pv: 30 })], que: 'La pierna llega más arriba porque la cadera se despega y la pelvis rueda.' },
  ],
  corrige: 'Baja la pierna hasta que los dos glúteos toquen el suelo. Si la otra pierna tira, dóblala y apoya el pie.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo. En un estudio con 20 personas, estirar con la pelvis volcada hacia delante dio flexibilidad; con la pelvis metida, no.' },
  fuentes: ['https://scilit.com/publications/b42f510cb625c11720c2036fea135977'],
};

const PARED_RX = TESTS_RX.find((t) => t.testId === 'te-rodilla-pared')!;
const TALON_DESPEGA: ErrorRX = {
  ...PARED_RX, testId: 'mov-tobillo-pared', id: 'talon-despega', corto: 'Talón que se levanta', region: 'tobillo', tipo: 'resta', zona: 'el tobillo no gana recorrido',
  marcas: [], medida: undefined, senal: ['rodilla.0', 'tobillo.0', 'punta.0'], marco: { punto: 'tobillo.0', d: [8, 18], r: 32 },
  estados: [{ ...PARED_RX.estados[0], ...BIEN }, { ...PARED_RX.estados[1], ...MAL, poses: [PARED_RX.estados[1].poses[0], { ...PARED_RX.estados[1].poses[1], h: [-7, 88], P1: { a: [5.2, 12.7], d: 1, ta: 8 } }], que: 'La rodilla toca la pared porque el talón se despega.' }],
  corrige: 'Acerca el pie a la pared hasta que el talón no se levante. Desde ahí, aléjalo un centímetro cuando te salga fácil.',
  certeza: { nivel: 'firme', texto: 'No es lesivo. Pero si el talón sube, avanza el pie y no el tobillo, que es lo que buscas mover.' },
};

export const ERRORES_PIERNA: Record<string, PorAgarre> = {
  'ej-sentadilla-bulgara': () => [BULGARA_DENTRO, PASO_CORTO],
  'ej-peso-muerto-unilateral': () => [REDONDA],
  'ej-caminata-banda': () => [LATERAL_DENTRO, DE_PIE],
  'mov-caminata-lateral-banda': () => [LATERAL_DENTRO, DE_PIE],
  'ej-puente-gluteo': () => [PUENTE_ARQUEADO, PUENTE_LEJOS],
  'mov-puente-gluteo-pausa': () => [PUENTE_ARQUEADO, PUENTE_LEJOS],
  'mov-balanceo-piernas': () => [BALANCEO_ATRAS],
  'mov-isquios-banda': () => [PELVIS_RUEDA],
  'mov-tobillo-pared': () => [TALON_DESPEGA],
  'ej-hip-thrust': () => HIP_THRUST,
  'ej-prensa-piernas': () => PRENSA,
  'ej-prensa-trineo': () => PRENSA,
  'ej-extension-cuadriceps': () => EXTENSION,
  'ej-step-down': () => ESCALON,
  'ej-curl-femoral': () => [caderaArriba],
  'mov-flexor-cadera-arrodillada': () => FLEXOR,
};
