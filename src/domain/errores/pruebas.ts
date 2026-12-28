import { COPENHAGUE_PROPS, copenhague, deLado } from '../dibujos/core';
import { paredF } from '../dibujos/movilidad';
import { enUnaFrente } from '../dibujos/pierna';
import type { Pose, Vec } from '../figura';
import { rodillaDentro } from './pierna';
import { encogidos } from './superior';
import { BIEN, FACETAS, LUMBAR, MAL, type ErrorRX, type PorAgarre } from './tipos';

/** Los tests que se cortan cuando se pierde la postura, y los ejercicios con los que se practican. */

// ---------- Sentadilla a una pierna ----------
const LIBRE: { a: Vec; rodilla: Vec } = { a: [-8, 22], rodilla: [-10, 52] };
const ARRIBA = enUnaFrente([2, 97], [9, 53], { a: [-8, 20], rodilla: [-9, 58] }, 90, -8);
const UNA_PIERNA = rodillaDentro({ testId: 'ej-sentadilla-una-pierna-caja', fases: ['Arriba', 'Rozas el cajón'], props: [], musculos: { primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['glúteo medio'] } },
  [ARRIBA, enUnaFrente([4, 62], [13, 49], LIBRE, 90, 30)], [ARRIBA, enUnaFrente([11, 62], [0, 48], { a: [-10, 18], rodilla: [-13, 47] }, 102, 24)], {
    marco: { punto: 'rodilla.0', d: [-4, 10], r: 56 }, bienQue: 'La rodilla baja encima del pie y la pelvis queda nivelada.',
    que: 'La rodilla se mete, el lado libre cae y el tronco se inclina: esa repetición no cuenta.',
    corrige: 'Sube el cajón hasta la altura en la que te salgan las 5 limpias. Lleva la rodilla hacia el segundo dedo.',
  });

// ---------- De lado ----------
const CAE: Omit<ErrorRX, 'testId' | 'props' | 'musculos' | 'estados' | 'corrige' | 'certeza' | 'fuentes'> = {
  id: 'cadera-cae', corto: 'Cadera que cae', titulo: 'Cuerpo', tipo: 'resta', zona: 'ahí se para el reloj', vista: 'frontal', foco: { punto: 'cadera.0', d: [0, 0], r: 16 }, marcas: [], fases: ['En línea', 'Al cansarte'],
  senal: ['hombro.0', 'cadera.0', 'rodilla.0'], marco: { punto: 'cadera', d: [2, 14], r: 98 }, estructuras: [],
};
const PLANCHA: ErrorRX = {
  ...CAE, testId: 'ej-plancha-lateral', props: [{ t: 'colchoneta', x: [-90, 112] }], musculos: { primarios: ['oblicuos', 'glúteo medio'], secundarios: ['abdominales', 'deltoides medio'] },
  estados: [
    { ...BIEN, poses: [deLado(34), deLado(34)], que: 'Hombro, cadera y pies siguen en una línea.' },
    { ...MAL, poses: [deLado(34), deLado(15)], que: 'La cadera baja poco a poco: anota los segundos de antes de caer.' },
  ],
  corrige: 'Empuja el suelo con el antebrazo y aprieta los glúteos. Para entrenar, apoya las rodillas y suma segundos.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo. En estudios con esta prueba la gente aguantó de media entre 70 y 85 segundos, y al repetirla salió parecido si se corta siempre igual.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8637266'],
};
const COPENHAGUE: ErrorRX = {
  ...CAE, testId: 'ej-plancha-copenhague', props: COPENHAGUE_PROPS, musculos: { primarios: ['aductores'], secundarios: ['oblicuos', 'abdominales'] }, senal: ['hombro', 'cadera', 'rodilla.0'],
  estados: [
    { ...BIEN, poses: [copenhague(43), copenhague(43)], que: 'El muslo empuja el banco y el cuerpo se queda en línea.' },
    { ...MAL, poses: [copenhague(43), copenhague(20)], que: 'La cadera cuelga del muslo: el aductor ya no la sostiene.' },
  ],
  corrige: 'Haz tandas más cortas y ayúdate con la pierna de abajo en el suelo. El banco siempre por encima de la rodilla.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo en sí. En cinco estudios con futbolistas, este ejercicio fue de los que más activaron el aductor y lo fortaleció en todos los que midieron la fuerza. La versión corta no se midió ahí.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8486394'],
};

// ---------- Ángel en la pared ----------
const PARED = { testId: 'te-wall-angel', musculos: { primarios: ['trapecio inferior', 'serrato'], secundarios: ['deltoides'] }, fases: ['Manos bajas', 'Manos arriba'] as [string, string] };
const contraPared = (codo: Vec, m: Vec, mas: Partial<Pose> = {}): Pose => ({ h: [0, 97], T: 91, R: 3, Rc: 0.4, pv: 4, c: 0, P1: { a: [9, 8], d: 1 }, B1: { codo, m, es: -0.6, re: 1.4 }, ...mas });
const ANGEL_LUMBAR: ErrorRX = {
  ...PARED, id: 'lumbar-arqueada', corto: 'Lumbar arqueada', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar', vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [],
  props: [{ t: 'pared', x: -13, hacia: -1, alto: 214 }], senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [6, 48], r: 72 }, estructuras: LUMBAR,
  estados: [
    { ...BIEN, poses: [contraPared([-7, 132], [-7, 156]), contraPared([-6, 172], [-7, 196])], que: 'Los brazos suben sin que las costillas se muevan ni la espalda se separe.' },
    {
      ...MAL, poses: [contraPared([-7, 132], [-7, 156]), contraPared([-6, 170], [-7, 194], { h: [5, 97], T: 96, R: -48, Rc: 0.35, pv: -26, c: -4 })], que: 'Las manos llegan arriba porque la espalda se arquea y las costillas se abren.',
      procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras se juntan: ponen el recorrido que al hombro le falta.' }],
    },
  ],
  corrige: 'Suelta el aire, baja las costillas y sube solo hasta donde la espalda no se mueve. Ese punto es tu medida de hoy.',
  certeza: { nivel: 'parcial', texto: 'Que arquearse cargue más esos topes se ha medido en columnas de laboratorio. Sin peso, como aquí, la carga es poca: se corta sobre todo porque el test deja de medir el hombro.' },
  fuentes: [FACETAS],
};
const ANGEL_ENCOGIDO: ErrorRX = {
  ...encogidos({ ...PARED, props: [] }, [paredF([39, 131], [45, 156], -1.4, 1.6), paredF([37, 170], [30, 195], 0.4, 0)], [paredF([39, 133], [45, 158], 1, 1), paredF([35, 175], [29, 200], 5, -1)], { punto: 'cuello', d: [14, 8], r: 50 }),
  corrige: 'Antes de subir, aleja los hombros de las orejas. Si se escapan, baja más despacio y sube menos.',
};
ANGEL_ENCOGIDO.estados = [
  { ...ANGEL_ENCOGIDO.estados[0], que: 'El omóplato gira hacia arriba y el cuello queda largo.' },
  { ...ANGEL_ENCOGIDO.estados[1], que: 'Los hombros suben hacia las orejas antes que las manos.' },
];

export const ERRORES_PRUEBAS: Record<string, PorAgarre> = {
  'ej-sentadilla-una-pierna-caja': () => [UNA_PIERNA],
  'te-sentadilla-una-pierna-espejo': () => [UNA_PIERNA],
  'ej-plancha-lateral': () => [PLANCHA],
  'te-plancha-lateral': () => [PLANCHA],
  'ej-plancha-copenhague': () => [COPENHAGUE],
  'te-copenhague-corta': () => [COPENHAGUE],
  'te-wall-angel': () => [ANGEL_LUMBAR, ANGEL_ENCOGIDO],
  'mov-deslizamientos-pared': () => [ANGEL_LUMBAR, ANGEL_ENCOGIDO],
};
