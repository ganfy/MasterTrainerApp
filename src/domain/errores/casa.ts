import { saltito } from '../dibujos/movilidad';
import { SENTADA_PROPS, bisagra, enUnaFrente, talonSentada } from '../dibujos/pierna';
import { BANCO_BANDERA, LUMBAR_PROPS, banderaLarga, lumbarMaquina, oso } from '../dibujos/propios';
import type { Pose, Vec } from '../figura';
import { PANTORRILLA } from './pie';
import { rodillaDentro } from './pierna';
import { espaldaRedonda, lumbarColgada } from './superior';
import { BIEN, FACETAS, LUMBAR, MAL, type ErrorRX, type PorAgarre } from './tipos';

/** Rodilla, cadera y tobillo en casa, y los ejercicios que no están en el catálogo. */
const DISCO = 'https://www.fonar.com/pdf/spine_vol_24.No.8.pdf';

// ---------- Peso muerto ----------
const RDL = { testId: 'ej-peso-muerto-rumano', fases: ['De pie', 'Abajo'] as [string, string], props: [{ t: 'kettlebell' as const, i: 0 as const }], musculos: { primarios: ['isquiotibiales', 'glúteo mayor'], secundarios: ['erectores espinales'] } };
const REDONDA: ErrorRX = {
  ...espaldaRedonda, ...RDL, marco: { punto: 'cadera', d: [26, 2], r: 64 },
  estructuras: espaldaRedonda.estructuras.map((e, i) => ({ ...e, d: ([[10, -13], [-6, 14.6], [-13, -12]] as Vec[])[i] })),
  estados: [
    { ...espaldaRedonda.estados[0], poses: [bisagra(0), bisagra(1)], que: 'La cadera va atrás y la espalda llega larga hasta abajo.' },
    {
      ...espaldaRedonda.estados[1], poses: [bisagra(0), bisagra(0.8, { h: [-14, 88], T: 32, R: 64, Rc: 0.4, pv: 26, c: -26, B1: { u: -90, f: -90, re: -2.4 } })],
      que: 'La cadera casi no va atrás: el peso baja porque la espalda se redondea.',
    },
  ],
  corrige: 'Toca con la cadera una pared que quede detrás de ti y baja solo hasta donde la espalda sigue larga. No hace falta llegar al suelo.',
  certeza: { nivel: 'discutido', texto: 'En una persona medida por dentro, la presión del disco fue mayor al levantar con la espalda redonda. Pero al revisar los estudios en conjunto, redondearse no se asoció con más dolor lumbar. Con peso, conviene tener margen.' },
};
const PESO_LEJOS: ErrorRX = {
  ...RDL, id: 'peso-lejos', corto: 'Peso lejos', titulo: 'Zona lumbar', tipo: 'cuida', zona: 'zona lumbar', vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [], estructuras: [],
  senal: ['hombro', 'codo.0', 'mano.0'], marco: { punto: 'cadera', d: [30, -4], r: 72 },
  estados: [
    { ...BIEN, poses: [bisagra(0), bisagra(1)], que: 'El peso baja pegado a las piernas.' },
    { ...MAL, poses: [bisagra(0, { B1: { u: -74, f: -70 } }), bisagra(1, { B1: { u: -56, f: -52 } })], que: 'Los brazos se van hacia delante y el peso queda lejos del cuerpo.' },
  ],
  corrige: 'Aprieta las axilas, como si guardaras algo debajo, y deja que el peso roce los muslos y las espinillas.',
  certeza: { nivel: 'parcial', texto: 'En una sola persona medida por dentro, sostener 20 kg lejos del pecho subió la presión del disco de 1,1 a 1,8 MPa. Es más carga, no una lesión.' },
  fuentes: [DISCO],
};

// ---------- Talones, sentada ----------
const TALON_BAJO: ErrorRX = {
  testId: 'ej-gemelos-sentada', id: 'media-altura', corto: 'Subir a medias', titulo: 'Tobillo', region: 'tobillo', tipo: 'resta', zona: 'el sóleo se queda sin la mitad del trabajo',
  vista: 'lateral', foco: { punto: 'tobillo.0', d: [0, 0], r: 20 }, marcas: [], props: SENTADA_PROPS, fases: ['Talón abajo', 'Arriba del todo'], musculos: { primarios: ['sóleo'], secundarios: ['gemelos'] },
  senal: ['rodilla.0', 'tobillo.0', 'punta.0'], marco: { punto: 'tobillo.0', d: [0, 12], r: 34 }, estructuras: PANTORRILLA.map((e, i) => (i ? e : { ...e, texto: 'Cruza también la rodilla: con ella doblada queda flojo y casi todo lo hace el sóleo, que está debajo.' })),
  estados: [
    { ...BIEN, poses: [talonSentada(-8), talonSentada(36)], que: 'El talón baja del borde, espera 2 segundos y sube del todo.' },
    { ...MAL, poses: [talonSentada(2), talonSentada(11)], que: 'Son rebotes cortos: ni baja ni sube.', procesos: [{ t: 'tira', efecto: 'soleo', texto: 'El sóleo apenas se acorta: falta el tramo de arriba.' }] },
  ],
  corrige: 'Baja el peso y cuenta 2 segundos abajo. Si el talón ya no llega arriba, ahí termina la serie.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo. En 14 personas, 12 semanas sentada hicieron crecer el sóleo tanto como de pie, pero casi nada los gemelos: por eso haces las dos.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10753835'],
};

// ---------- Equilibrio ----------
const CADERA_CAE: ErrorRX = {
  ...rodillaDentro({ testId: 'ej-equilibrio-unipodal', fases: ['Dos pies', 'Un pie'], props: [], musculos: { primarios: ['glúteo medio'], secundarios: ['abdominales'] } },
    [enUnaFrente([0, 98], [9, 53], { a: [-9, 8], rodilla: [-9, 53] }, 90, -24), enUnaFrente([4, 97], [10, 52], { a: [-7, 36], rodilla: [-8, 64] })],
    [enUnaFrente([0, 98], [9, 53], { a: [-9, 8], rodilla: [-9, 53] }, 90, -24), enUnaFrente([12, 96], [2, 52], { a: [-3, 30], rodilla: [-4, 58] }, 100, 8)], {
      marco: { punto: 'rodilla.0', d: [-4, 14], r: 60 }, bienQue: 'Las dos caderas quedan a la misma altura y la rodilla, encima del pie.',
      que: 'La cadera se va hacia fuera, el lado libre cae y la rodilla se mete.',
      corrige: 'Empuja el suelo con el pie entero y crece hacia arriba. Roza una pared con un dedo hasta que la pelvis no se mueva.',
    }),
  id: 'cadera-cae', corto: 'Cadera que cae',
};

// ---------- Saltitos ----------
const RIGIDA: ErrorRX = {
  testId: 'mov-saltitos-suaves', id: 'caer-rigida', corto: 'Caer con las piernas rígidas', titulo: 'Pierna', tipo: 'cuida', zona: 'el golpe llega entero a tobillo y rodilla', vista: 'lateral', foco: { punto: 'rodilla.0', d: [0, 0], r: 14 }, marcas: [],
  props: [], fases: ['En el aire', 'Al caer'], musculos: { primarios: ['gemelos', 'sóleo'], secundarios: ['cuádriceps'] }, estructuras: [],
  senal: ['cadera', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [0, -4], r: 56 },
  estados: [
    { ...BIEN, poses: [saltito(7, 10), saltito(0, 42)], que: 'Caes con la parte delantera del pie y las rodillas ceden: casi no suena.' },
    { ...MAL, poses: [saltito(12, 4), saltito(0, 3)], que: 'Las rodillas no ceden y el pie golpea el suelo.' },
  ],
  corrige: 'Salta más bajo y busca no hacer ruido. Si no puedes caer suave, quédate en subir y bajar talones.',
  certeza: { nivel: 'parcial', texto: 'En 16 personas sanas que se dejaron caer desde 40 cm, caer rígido subió el golpe de 1,6 a 2,6 veces su peso. Tus saltitos son mucho más bajos.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4167636'],
};

// ---------- Fuera del catálogo ----------
const BANDERA: ErrorRX = {
  ...lumbarColgada, testId: 'dragon flag', props: BANCO_BANDERA, senal: ['hombro', 'cadera', 'rodilla.0'], marco: { punto: 'cadera', d: [4, -6], r: 78 },
  estados: [
    { ...lumbarColgada.estados[0], poses: [banderaLarga(64, 40, 18, [-36, 56], 12), banderaLarga(9, 9, 7, [-40, 53.5], -1)] },
    { ...lumbarColgada.estados[1], poses: [banderaLarga(64, 40, 18, [-36, 56], 12), banderaLarga(20, -46, -26, [-40, 53.5], -34)], que: 'El abdomen se suelta: las piernas caen y la espalda hace un arco.' },
  ],
  corrige: 'Baja solo hasta donde la pelvis sigue metida. Si se va, dobla las rodillas o apoya los pies antes.',
};
const lumbar = (testId: string, corto: string, x: Pick<ErrorRX, 'fases' | 'props' | 'musculos' | 'marco' | 'corrige'> & { estructuras?: ErrorRX['estructuras'] }, bien: [Pose, Pose], mal: [Pose, Pose], bienQue: string, malQue: string): ErrorRX => ({
  testId, id: 'lumbar-arqueada', corto, titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar', vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [], senal: ['cadera', 'columna', 'hombro'], estructuras: LUMBAR, ...x,
  estados: [
    { ...BIEN, poses: bien, que: bienQue },
    { ...MAL, poses: mal, que: malQue, procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras se juntan y cargan con parte del peso.' }] },
  ],
  certeza: { nivel: 'parcial', texto: 'En columnas de laboratorio, arquearse unos pocos grados pasa a esos topes entre un 10% y un 40% de la carga. Una vez suelta no lesiona: cuenta cuando se repite con peso.' },
  fuentes: [FACETAS],
});
const PASARTE = lumbar('extension lumbar en maquina', 'Pasarte hacia atrás', {
  fases: ['Inclinada', 'En línea'], props: LUMBAR_PROPS, musculos: { primarios: ['erectores espinales'], secundarios: ['glúteo mayor'] }, marco: { punto: 'cadera', d: [4, 32], r: 60 },
  corrige: 'Termina cuando el tronco sigue la línea de la cadera. Pon el tope de la máquina ahí y aprieta el abdomen al llegar.',
}, [lumbarMaquina(58, 40, 10), lumbarMaquina(98, 0, 0)], [lumbarMaquina(58, 40, 10), lumbarMaquina(124, -46, -22)], 'El recorrido acaba con el tronco en línea.', 'El tronco sigue hacia atrás y la espalda se arquea al final.');
const HUNDIDA = lumbar('cuadrupedia con rodillas elevadas', 'Espalda hundida', {
  fases: ['Rodillas en el suelo', 'Rodillas arriba'], props: [{ t: 'colchoneta', x: [-62, 78] }], musculos: { primarios: ['abdominales'], secundarios: ['serrato'] }, marco: { punto: 'cadera', d: [24, -6], r: 60 },
  estructuras: LUMBAR.map((e) => ({ ...e, d: (e.piezas[0] === 'carilla-0' ? [-4, 14.4] : e.piezas[0] === 'disco-1' ? [10, -13] : [-13, -11]) as Vec })),
  corrige: 'Empuja el suelo hasta que la espalda alta se redondee un poco y mete apenas la pelvis. Aguanta menos segundos, pero así.',
}, [oso(0), oso(6, { R: 22, B1: { m: [57, 3], e: -1, pa: 0, re: -3.4 } })], [oso(0, { R: -10, pv: -4 }), oso(6, { R: -46, Rc: 0.35, pv: -26, B1: { m: [57, 3], e: -1, pa: 0, re: 2 } })], 'El abdomen sostiene el tronco y la espalda alta empuja.', 'La barriga cae, la lumbar se arquea y los omóplatos se juntan.');

export const ERRORES_CASA: Record<string, PorAgarre> = {
  'ej-peso-muerto-rumano': () => [REDONDA, PESO_LEJOS],
  'ej-gemelos-sentada': () => [TALON_BAJO],
  'ej-equilibrio-unipodal': () => [CADERA_CAE],
  'mov-saltitos-suaves': () => [RIGIDA],
  'dragon flag': () => [BANDERA],
  'extension lumbar en maquina': () => [PASARTE],
  'cuadrupedia con rodillas elevadas': () => [HUNDIDA],
};
