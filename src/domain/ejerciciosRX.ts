import type { Vec } from './figura';
import type { TestRX } from './testsRX';
import { PRESION_EXTENSION, flexionRodilla } from './huesos/regiones';

/**
 * Ejercicios por dentro: la forma que se recomienda y la que conviene evitar, con lo que se comprime, se estira o roza en
 * cada una. Se eligieron los que ayudan con el hombro, la rótula, la cara interna de la rodilla y la muñeca. Cada uno dice
 * qué está medido y qué se sigue discutiendo.
 */
const DE_PIE = { h: [0, 98] as Vec, T: 90, P1: { a: [9, 8] as Vec, d: 1 as const }, P2: { a: [-9, 8] as Vec, d: -1 as const } };
const suave = (k: number) => k * k * (3 - 2 * k);
const par = (u: number, f: number, es = 0) => ({ B1: { u, f, es }, B2: { u: 180 - u, f: 180 - f, es } });

const ELEVACION: TestRX = {
  testId: 'ej-elevaciones-laterales', nombre: 'Elevaciones laterales', region: 'hombro',
  vista: 'frontal', titulo: 'Hombro',
  foco: { punto: 'hombro.0', d: [0, 0], r: 13 },
  props: [{ t: 'mancuerna' }],
  fases: ['Brazos abajo', 'Brazos a la altura de los hombros'],
  marcas: [{ t: 'inclinacion', de: 'hombro.0', a: 'mano.0', rango: [80, 180], texto: 'Mano a la altura del hombro como tope' }],
  estructuras: [
    { piezas: ['tendon-supraespinoso'], nombre: 'Tendón del supraespinoso', texto: 'Pasa entre los dos huesos y ayuda a levantar el brazo.', color: 'tendon', d: [10.6, 10.4] },
    { piezas: ['acromion'], nombre: 'Acromion', texto: 'El techo del hombro; forma parte del omóplato y se inclina con él.', color: 'hueso', d: [2.4, 11.2] },
    { piezas: ['humero'], nombre: 'Húmero', texto: 'Su cabeza rueda y resbala sobre el omóplato.', color: 'hueso', d: [10.6, -10] },
    { piezas: ['escapula'], nombre: 'Omóplato', texto: 'Gira hacia arriba para acompañar al brazo.', color: 'hueso', d: [-10.8, -10.4] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Recomendada', ok: true, contexto: () => ({ pulgar: 1 }),
      poses: [{ ...DE_PIE, ...par(-82, -78) }, { ...DE_PIE, ...par(-3, 4) }],
      que: 'Pulgar algo hacia arriba, brazos un poco por delante y tope a la altura del hombro.',
      procesos: [
        { t: 'roza', efecto: 'pasa', texto: 'El tendón pasa cerca del acromion a media subida. Le ocurre a todo el mundo y es normal.' },
        { t: 'estira', efecto: 'tendon', texto: 'El tendón tira más cuanto más lejos del cuerpo está la mancuerna.' },
      ],
    },
    {
      id: 'evitar', titulo: 'A evitar', ok: false, contexto: (k) => ({ pulgar: 1 - 2 * suave(Math.min(1, k * 2)) }),
      poses: [{ ...DE_PIE, ...par(-82, -78) }, { ...DE_PIE, ...par(33, 28, 4) }],
      que: 'Pulgar hacia abajo, hombro encogido hacia la oreja y brazos por encima del hombro.',
      viola: [0],
      procesos: [
        { t: 'comprime', efecto: 'encoge', texto: 'El hombro sube hacia la oreja: el trapecio de arriba hace el trabajo y aprieta el cuello.' },
        { t: 'roza', efecto: 'pasa', texto: 'El tendón pasa igual de cerca del acromion, pero con el omóplato peor colocado.' },
        { t: 'estira', efecto: 'tendon', texto: 'El tendón sigue tirando por encima de la altura del hombro.' },
      ],
    },
  ],
  porque: 'Con el pulgar arriba el omóplato acompaña mejor y suele doler menos. Si molesta, baja el tope antes que el número de repeticiones.',
  certeza: { nivel: 'discutido', texto: 'La idea de que el tendón se daña por rozar con el hueso está en duda: el espacio mide lo mismo en hombros con y sin dolor. Lo que sí se ha visto es más molestias en quienes suben por encima del hombro.' },
  musculos: { primarios: ['deltoides medio'], secundarios: ['trapecio superior', 'manguito rotador'] },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC5503805', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7693267', 'https://core.ac.uk/display/37739470', 'https://pubmed.ncbi.nlm.nih.gov/24077379/'],
};

const sentada = (s: number) => ({ h: [0, 56] as Vec, T: 96, P1: { t: -4, s }, B1: { u: -90, f: -60 } });

const EXTENSION: TestRX = {
  testId: 'ej-extension-cuadriceps', nombre: 'Extensión de cuádriceps', region: 'rodilla',
  vista: 'lateral', titulo: 'Rodilla de lado',
  foco: { punto: 'rodilla.0', d: [0, 0], r: 11 },
  props: [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'linea', de: [-16, 52], a: [-30, 130], ancho: 6 }, { t: 'rodillo', seg: 'pierna', k: 0.85, lado: 7, r: 4.5 }],
  fases: ['Rodilla doblada a 90°', 'Rodilla a unos 45°'],
  marcas: [],
  estructuras: [
    { piezas: ['rotula'], nombre: 'Rótula', texto: 'Resbala por el canal del fémur como una polea.', color: 'hueso', d: [8.6, 5.8] },
    { piezas: ['cartilago-rotula', 'cartilago-femur'], nombre: 'Cartílago', texto: 'La capa lisa que recibe la presión: es la que se irrita en la condromalacia.', color: 'cartilago', d: [0.4, 9] },
    { piezas: ['tendon-rotuliano'], nombre: 'Tendón rotuliano', texto: 'Une la rótula con la tibia y lleva la fuerza del cuádriceps.', color: 'tendon', d: [9.2, -5.5] },
    { piezas: ['femur'], nombre: 'Fémur', texto: 'Queda quieto: el muslo no se levanta del asiento.', color: 'hueso', d: [-8.6, 8.6] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'De 90° a 45°', ok: true,
      poses: [sentada(-94), sentada(-49)],
      que: 'Subes hasta que la rodilla queda a unos 45° y bajas despacio.',
      procesos: [
        { t: 'comprime', efecto: 'rotula', texto: 'La rótula aprieta en una zona ancha, que reparte la presión.' },
        { t: 'estira', efecto: 'rotuliano', texto: 'El tendón rotuliano se tensa poco a poco.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Hasta bloquear', ok: false,
      poses: [sentada(-94), sentada(-3)],
      que: 'Subes hasta estirar y bloquear la rodilla: el último tramo es el que más carga la rótula.',
      procesos: [
        { t: 'comprime', efecto: 'rotula', texto: 'Aprieta el doble y en una zona pequeña, solo con el borde de abajo de la rótula.' },
        { t: 'estira', efecto: 'rotuliano', texto: 'El tendón rotuliano llega a su máxima tensión.' },
      ],
    },
  ],
  curva: { titulo: 'Presión en la rótula según el ángulo de la rodilla', eje: 'grados de flexión', unidad: 'MPa', puntos: PRESION_EXTENSION, x: flexionRodilla, hasta: 45 },
  porque: 'Quedarte entre 90° y 45° deja fuera el tramo de más presión y sigue trabajando el cuádriceps. En la prensa pasa al revés: la presión sube al bajar más.',
  certeza: { nivel: 'firme', texto: 'La presión se calculó con mediciones en personas sanas. Que apriete más no quiere decir que dañe: si no duele, recuperar el rango poco a poco también es válido.' },
  musculos: { primarios: ['cuádriceps'], secundarios: [] },
  fuentes: ['https://www.jospt.org/doi/10.2519/jospt.2014.4936', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10403927'],
};

const escalon = (cad: Vec, T: number, rod: Vec, libre: { a: Vec; rodilla: Vec }, b: number) => ({
  h: cad, T, P1: { a: [10, 30] as Vec, rodilla: rod }, P2: libre, B1: { u: -60 + b, f: -20 + b }, B2: { u: -120 - b, f: -160 - b },
});
const ARRIBA = escalon([3, 120], 90, [10, 75], { a: [-9, 36], rodilla: [-9, 76] }, 0);

const ESCALON: TestRX = {
  testId: 'ej-step-down', nombre: 'Descenso de escalón', region: 'rodilla-frente',
  vista: 'frontal', titulo: 'Rodilla de frente',
  foco: { punto: 'rodilla.0', d: [0, 0], r: 13.5 },
  props: [{ t: 'cajon', x: [-1, 26], h: 22 }],
  fases: ['De pie sobre el escalón', 'El talón libre roza el suelo'],
  marcas: [
    { t: 'nivel', de: 'cadera.1', a: 'cadera.0', tol: 3, texto: 'Pelvis nivelada' },
  ],
  estructuras: [
    { piezas: ['pata-1'], nombre: 'Pata de ganso', texto: 'Tres tendones que rodean la rodilla por dentro y se clavan unos 5 cm más abajo.', color: 'tendon', d: [-10.6, -8.6] },
    { piezas: ['ligamento-medial'], nombre: 'Ligamento medial', texto: 'Impide que la rodilla se abra por dentro.', color: 'ligamento', d: [-11.2, 1] },
    { piezas: ['rotula'], nombre: 'Rótula', texto: 'Tiene que resbalar centrada en su canal.', color: 'hueso', d: [8.8, 8.6] },
    { piezas: ['menisco-externo'], nombre: 'Menisco externo', texto: 'Recibe más peso cuando la rodilla se va hacia dentro.', color: 'menisco', d: [11, -5.4] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Rodilla sobre el pie', ok: true, contexto: (k) => ({ flexionada: suave(k) }),
      poses: [ARRIBA, escalon([4.5, 97], 90, [11.5, 62], { a: [-9, 9], rodilla: [-8, 52] }, 10)],
      que: 'La rodilla baja en la línea del pie y la pelvis queda recta.',
      procesos: [
        { t: 'comprime', efecto: 'medial', texto: 'El peso se reparte entre los dos lados de la rodilla.' },
        { t: 'estira', efecto: 'pata', texto: 'Los tendones de la pata de ganso acompañan sin tirones.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Rodilla hacia dentro', ok: false, contexto: (k) => ({ flexionada: suave(k), cierre: suave(k) }),
      poses: [ARRIBA, escalon([8.5, 97], 96, [2.5, 62], { a: [-11, 9], rodilla: [-11, 51] }, 14)],
      que: 'La cadera del lado libre cae y el muslo gira: la rodilla se mete hacia dentro.',
      viola: [0],
      procesos: [
        { t: 'estira', efecto: 'pata', texto: 'La pata de ganso se estira para frenar ese cierre.' },
        { t: 'estira', efecto: 'ligamento', texto: 'El ligamento medial se tensa un poco.' },
        { t: 'comprime', efecto: 'rotula', texto: 'El fémur gira por debajo y la rótula aprieta en su borde de fuera.' },
        { t: 'comprime', efecto: 'lateral', texto: 'El peso se va al lado de fuera de la rodilla.' },
      ],
    },
  ],
  porque: 'Si se te cierra, usa un escalón más bajo y empuja la rodilla hacia el dedo pequeño del pie. Quien la sujeta es el glúteo medio, desde la cadera.',
  certeza: { nivel: 'parcial', texto: 'Con dolor en la rótula se ha visto más giro del fémur y la rótula más hacia fuera. Que cerrar la rodilla sea la causa de una lesión sigue en discusión, y el ligamento medial se estira poco con este gesto.' },
  musculos: { primarios: ['cuádriceps', 'glúteo medio'], secundarios: ['aductores'] },
  fuentes: ['https://pubmed.ncbi.nlm.nih.gov/20436239', 'https://ncbi.nlm.nih.gov/books/NBK532941', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7664395', 'https://healthscholars.usf.edu/neubac-lab/publications/frontal-plane-loading-characteristics-medial-collateral-ligament-strain-concurrent'],
};

const curl = (u: number, f: number, cae: number) => ({ h: [0, 98] as Vec, T: 90, P1: { a: [0, 8] as Vec, d: 1 as const }, B1: { u, f, mu: f - cae } });

const MARTILLO: TestRX = {
  testId: 'ej-curl-martillo', nombre: 'Curl martillo', region: 'muneca',
  vista: 'lateral', titulo: 'Muñeca',
  foco: { punto: 'mano.0', d: [0, 0], r: 9.5 },
  props: [{ t: 'mancuerna', largo: true }],
  fases: ['Brazo largo', 'Codo doblado'],
  marcas: [],
  estructuras: [
    { piezas: ['radio'], nombre: 'Radio', texto: 'El hueso del lado del pulgar: con la muñeca recta lleva casi toda la carga.', color: 'hueso', d: [-7.2, 5.6] },
    { piezas: ['fibrocartilago'], nombre: 'Fibrocartílago', texto: 'La almohadilla del lado del meñique, junto al cúbito.', color: 'menisco', d: [-6, -6.6] },
    { piezas: ['tendon-pulgar'], nombre: 'Tendones del pulgar', texto: 'Pasan por una polea estrecha en el borde del radio.', color: 'tendon', d: [-1, 7.6] },
    { piezas: ['semilunar'], nombre: 'Huesos de la muñeca', texto: 'Ocho piezas pequeñas que se acomodan al mover la mano.', color: 'hueso', d: [0.4, -7.8] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Muñeca recta', ok: true,
      poses: [curl(-92, -80, 0), curl(-88, 48, 0)],
      que: 'Los nudillos siguen la línea del antebrazo de principio a fin.',
      procesos: [
        { t: 'comprime', efecto: 'radial', texto: 'El peso pasa de la mano al radio, que está hecho para eso.' },
        { t: 'comprime', efecto: 'cubital', texto: 'A la almohadilla del lado del meñique le llega poco.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Muñeca caída', ok: false,
      poses: [curl(-92, -80, 16), curl(-88, 48, 27)],
      que: 'La mancuerna vence a la mano y la muñeca cae hacia el lado del meñique.',
      procesos: [
        { t: 'comprime', efecto: 'cubital', texto: 'La almohadilla del lado del meñique queda pellizcada entre los huesos.' },
        { t: 'estira', efecto: 'pulgar', texto: 'Los tendones del pulgar se estiran por encima del borde del radio.' },
        { t: 'roza', efecto: 'polea', texto: 'Y rozan más dentro de su polea.' },
      ],
    },
  ],
  porque: 'Agarra la mancuerna por el centro o un poco más cerca del pulgar y baja el peso si la muñeca se vence. Con la muñeca irritada, prueba primero sin peso.',
  certeza: { nivel: 'firme', texto: 'Por el lado del meñique pasa entre un 16% y un 40% de la carga, según cuánto se incline la mano. El roce de los tendones se midió en muñecas de laboratorio, no haciendo curl.' },
  musculos: { primarios: ['braquial', 'bíceps'], secundarios: ['antebrazo'] },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC7655646', 'https://read.qxmd.com/read/15680568/finkelstein-s-test-a-biomechanical-analysis'],
};

export const EJERCICIOS_RX: TestRX[] = [ELEVACION, EXTENSION, ESCALON, MARTILLO];

export const ejercicioRXDe = (id: string): TestRX | undefined => EJERCICIOS_RX.find((t) => t.testId === id);
