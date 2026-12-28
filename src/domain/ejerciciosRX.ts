import type { Vec } from './figura';
import type { TestRX } from './testsRX';
import { PRENSA_PROPS } from './dibujos/pierna';
import { sinAcentos } from './prehab';
import { PRESION_EXTENSION, PRESION_SENTADILLA, flexionRodilla } from './huesos/regiones';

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
  curva: { titulo: 'Presión en la rótula según el ángulo de la rodilla', eje: 'grados de flexión', unidad: 'MPa', puntos: PRESION_EXTENSION, x: flexionRodilla, hasta: 45, nombre: 'Extensión', otra: { nombre: 'Prensa y sentadilla', puntos: PRESION_SENTADILLA } },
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

/** Colgada de frente con los pies en un banco: las manos no se mueven; el cuerpo sube o baja lo que hacen los omóplatos. */
const colgada = (cad: number, es: number) => ({
  h: [0, cad] as Vec, T: 90,
  P1: { a: [9, 46] as Vec, rodilla: [11, 78 + (cad - 108.6) * 0.5] as Vec }, P2: { a: [-9, 46] as Vec, rodilla: [-11, 78 + (cad - 108.6) * 0.5] as Vec },
  B1: { m: [24, 226] as Vec, e: -1 as const, es }, B2: { m: [-24, 226] as Vec, e: 1 as const, es },
});

const COLGADA: TestRX = {
  testId: 'colgada con retraccion escapular', nombre: 'Colgada con retracción escapular', region: 'hombro',
  vista: 'frontal', titulo: 'Hombro con el brazo arriba',
  foco: { punto: 'hombro.0', d: [0, 0], r: 13 },
  props: [{ t: 'linea', de: [-62, 232], a: [62, 232], ancho: 3.6, rol: 'estructura' }, { t: 'banco', x: [-24, 24], h: 38 }, { t: 'agarre', oculto: true }],
  fases: ['Brazos estirados, omóplatos arriba', 'Omóplatos abajo, codos estirados'],
  marcas: [],
  estructuras: [
    { piezas: ['escapula'], nombre: 'Omóplato', texto: 'Al colgarte gira hacia arriba; al activarlo baja sin que se doble el codo.', color: 'hueso', d: [-10.6, -10.2] },
    { piezas: ['capsula-baja'], nombre: 'Cápsula, parte de abajo', texto: 'La bolsa que envuelve la articulación. Con el brazo arriba queda tensa.', color: 'ligamento', d: [10.8, -7.6] },
    { piezas: ['humero'], nombre: 'Húmero', texto: 'El peso del cuerpo tira de él hacia arriba, hacia la barra.', color: 'hueso', d: [10.8, 6] },
    { piezas: ['acromion'], nombre: 'Acromion', texto: 'El techo del hombro. Gira con el omóplato y deja pasar el brazo.', color: 'hueso', d: [-10.6, 10] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Hombros activos', ok: true,
      poses: [colgada(108.6, 3), colgada(114.4, -2.8)],
      que: 'Pies en el banco. Sin doblar los codos, bajas los omóplatos y el cuerpo sube unos centímetros.',
      procesos: [
        { t: 'tira', efecto: 'baja', texto: 'El trapecio de abajo y el dorsal bajan el omóplato y sostienen parte de tu peso.' },
        { t: 'estira', efecto: 'capsula', texto: 'La cápsula se destensa en cuanto los músculos cargan.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Colgar sin control', ok: false,
      poses: [colgada(110.4, 1.2), colgada(107.2, 4.4)],
      que: 'Te dejas caer con todo el peso y los hombros se van a las orejas.',
      procesos: [
        { t: 'tira', efecto: 'baja', texto: 'Los músculos que bajan el omóplato casi no ayudan.' },
        { t: 'estira', efecto: 'capsula', texto: 'El peso queda en la cápsula y los ligamentos de abajo, que se tensan más.' },
      ],
    },
  ],
  porque: 'Es el primer gesto de la dominada: aprendes a cargar el peso con la espalda antes de doblar los codos. Los pies en el banco te dejan elegir cuánto peso cuelga.',
  certeza: { nivel: 'parcial', texto: 'El giro del omóplato con el brazo arriba está medido. No hay buenos estudios que comparen colgarse suelto y activo: colgarse suelto no es malo por sí mismo, pero con el hombro sensible conviene llegar poco a poco.' },
  musculos: { primarios: ['dorsal ancho', 'trapecio inferior'], secundarios: ['antebrazos'] },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4916995', 'https://www.physio-network.com/?p=18348'],
};

const girando = (m: Vec, codo: Vec, es = 0, T = 90) => ({ ...DE_PIE, T, B1: { m, codo, es }, B2: { u: -100, f: -92, es: 0 } });

const ROTACION: TestRX = {
  testId: 'ej-rotacion-externa-banda', nombre: 'Rotación externa', region: 'hombro-arriba',
  vista: 'frontal', titulo: 'Hombro desde arriba',
  foco: { punto: 'hombro.0', d: [0, 0], r: 13 },
  props: [{ t: 'torre', x: -62, polea: [-50, 128], alto: 170 }, { t: 'cable', a: [-50, 128] }, { t: 'agarre', i: 0 }],
  fases: ['Mano delante del abdomen', 'Antebrazo hacia fuera'],
  marcas: [],
  estructuras: [
    { piezas: ['tendon-infraespinoso'], nombre: 'Infraespinoso', texto: 'La parte del manguito que gira el brazo hacia fuera. Tira desde la espalda del omóplato.', color: 'tendon', d: [-1.6, 9.4] },
    { piezas: ['tendon-subescapular'], nombre: 'Subescapular', texto: 'Está por delante y cede al girar.', color: 'tendon', d: [-9, -8.6] },
    { piezas: ['humero'], nombre: 'Húmero', texto: 'Su cabeza gira sobre sí misma, casi sin desplazarse.', color: 'hueso', d: [9.4, 1.6] },
    { piezas: ['escapula'], nombre: 'Omóplato', texto: 'Se queda quieto: es la base desde la que tira el manguito.', color: 'hueso', d: [-9.4, 7.2] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Codo pegado, poco peso', ok: true, contexto: (k) => ({ rotacion: -42 + 84 * suave(k) }),
      poses: [girando([2, 123], [20, 127]), girando([39, 124], [20, 127])],
      que: 'El codo queda en el costado y solo gira el antebrazo, hasta donde llegas sin mover el tronco.',
      procesos: [
        { t: 'tira', efecto: 'infra', texto: 'El infraespinoso se acorta por detrás y hace girar el brazo.' },
        { t: 'estira', efecto: 'delante', texto: 'La parte de delante solo se estira un poco al final.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Codo separado, mucho peso', ok: false, contexto: (k) => ({ rotacion: -42 + 104 * suave(k), separa: suave(k) }),
      poses: [girando([2, 123], [20, 127]), girando([50, 134], [31, 131], 4, 92)],
      que: 'El codo se va del cuerpo, el hombro sube y el tronco se inclina para mover un peso de más.',
      procesos: [
        { t: 'tira', efecto: 'deltoides', texto: 'El deltoides entra a empujar y le quita trabajo al manguito, que es lo que querías entrenar.' },
        { t: 'tira', efecto: 'infra', texto: 'El infraespinoso hace una parte menor del esfuerzo.' },
        { t: 'estira', efecto: 'delante', texto: 'Al forzar el final, tira de la cápsula de delante.' },
      ],
    },
  ],
  porque: 'Aquí menos peso es más: si el codo se separa o el hombro sube, baja la carga. Vuelve despacio, que también cuenta.',
  certeza: { nivel: 'parcial', texto: 'Está medido que con cargas del 10% al 40% de tu fuerza el infraespinoso hace más parte del trabajo. Sujetar una toalla bajo el brazo no lo hace trabajar más; solo te avisa si el codo se separa.' },
  musculos: { primarios: ['manguito rotador'], secundarios: ['deltoides posterior'] },
  fuentes: ['https://web4.library.adelaide.edu.au/dspace/handle/2440/44368', 'https://scholarsarchive.byu.edu/etd/2802'],
};

const prensa = (d: number, h: Vec, pv: number, fp: number) => ({
  h, T: 135, pv, P1: { a: [44 + d * Math.SQRT1_2, 64 + d * Math.SQRT1_2] as Vec, d: 1 as const, fp }, B1: { m: [-8, 26] as Vec, e: 1 as const },
});

const PRENSA: TestRX = {
  testId: 'ej-prensa-piernas', nombre: 'Prensa de piernas', region: 'rodilla',
  vista: 'lateral', titulo: 'Rodilla de lado',
  foco: { punto: 'rodilla.0', d: [0, 0], r: 11 },
  props: [...PRENSA_PROPS, { t: 'placa', ang: 20 }, { t: 'asa', r: 3 }],
  fases: ['Rodillas casi estiradas', 'Rodillas a unos 60°'],
  marcas: [],
  estructuras: [
    { piezas: ['rotula'], nombre: 'Rótula', texto: 'Cuanto más doblas, más la aprietan contra el fémur el cuádriceps y su tendón.', color: 'hueso', d: [0.4, 9.2] },
    { piezas: ['cartilago-rotula', 'cartilago-femur'], nombre: 'Cartílago', texto: 'La capa lisa que recibe esa presión.', color: 'cartilago', d: [-9, 5] },
    { piezas: ['tendon-rotuliano'], nombre: 'Tendón rotuliano', texto: 'También tira más cuanto más doblas.', color: 'tendon', d: [9, 5.4] },
    { piezas: ['tibia'], nombre: 'Tibia', texto: 'Empuja contra la plataforma con todo el pie.', color: 'hueso', d: [9, -6.5] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Hasta unos 60°', ok: true, contexto: () => ({ cerrada: true }),
      poses: [prensa(27, [0, 22], 0, 6), prensa(12, [0, 22], 0, -8)],
      que: 'Bajas hasta donde no molesta, con la pelvis pegada al asiento, y empujas sin bloquear.',
      procesos: [
        { t: 'comprime', efecto: 'rotula', texto: 'La rótula aprieta poco al principio y sube a medida que doblas.' },
        { t: 'estira', efecto: 'rotuliano', texto: 'El tendón rotuliano se carga de forma gradual.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Muy abajo', ok: false, contexto: () => ({ cerrada: true }),
      poses: [prensa(27, [0, 22], 0, 6), prensa(-8, [1.5, 25], 24, -26)],
      que: 'Bajas hasta que la pelvis se despega y la rodilla pasa de 100°.',
      procesos: [
        { t: 'comprime', efecto: 'rotula', texto: 'La presión en la rótula llega a cerca del doble que a 60°.' },
        { t: 'estira', efecto: 'rotuliano', texto: 'El tendón rotuliano también trabaja al máximo.' },
      ],
    },
  ],
  curva: {
    titulo: 'Presión en la rótula según el ángulo de la rodilla', eje: 'grados de flexión', unidad: 'MPa', puntos: PRESION_SENTADILLA, x: flexionRodilla, zona: [0, 60],
    nombre: 'Prensa y sentadilla', otra: { nombre: 'Extensión', puntos: PRESION_EXTENSION },
  },
  porque: 'La prensa y la extensión se complementan: hasta unos 48° aprieta menos la prensa, y de ahí a 90° aprieta menos la extensión. Separar un poco más los pies también baja la fuerza en la rótula.',
  certeza: { nivel: 'firme', texto: 'El cruce cerca de los 48° se midió con estos dos ejercicios. La curva de aquí es de sentadilla, que se comporta igual. Más presión no quiere decir daño: si más abajo no duele, puedes ganar rango poco a poco.' },
  musculos: { primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores'] },
  fuentes: ['https://mayoclinic.elsevierpure.com/en/publications/biomechanical-considerations-in-patellofemoral-joint-rehabilitati', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9897005', 'https://www.jospt.org/doi/10.2519/jospt.2014.4936'],
};

const empuje = (h: number, T: number, pv: number, R: number, c: number) => ({
  s: [-66, h] as Vec, T, pv, R, Rc: 0.25, c, P1: { a: [40, 8] as Vec, d: 1 as const }, B1: { m: [-20, h + 9 + (T - 179) * 0.96] as Vec, e: -1 as const },
});

const HIP_THRUST: TestRX = {
  testId: 'ej-hip-thrust', nombre: 'Hip thrust', region: 'cadera',
  vista: 'lateral', titulo: 'Cadera y zona lumbar',
  foco: { punto: 'cadera', d: [0, 0], r: 19 },
  props: [{ t: 'banco', x: [-100, -58], h: 46 }, { t: 'rodillo', seg: 'tronco', k: 0.07, lado: -12, r: 5, placa: 11 }],
  fases: ['Cadera abajo', 'Cadera arriba'],
  marcas: [],
  estructuras: [
    { piezas: ['pelvis'], nombre: 'Pelvis', texto: 'Al final se mete: el pubis sube hacia las costillas.', color: 'hueso', d: [9, 16] },
    { piezas: ['femur'], nombre: 'Fémur', texto: 'La cadera se abre hasta quedar en línea con el tronco, no más.', color: 'hueso', d: [16, -9] },
    { piezas: ['carilla-1'], nombre: 'Carillas lumbares', texto: 'Las pequeñas articulaciones de atrás de las vértebras: se juntan al arquear.', color: 'hueso', d: [-16, -14] },
    { piezas: ['tendon-psoas'], nombre: 'Psoas', texto: 'Cruza por delante de la cadera, en la ingle, y se estira al abrirla.', color: 'tendon', d: [-3, 16.5] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Pelvis metida', ok: true,
      poses: [empuje(51, 152, 0, 0, 14), empuje(52, 179, 12, 4, -14)],
      que: 'Subes con el glúteo y terminas con las costillas abajo y el pubis hacia arriba.',
      procesos: [
        { t: 'tira', efecto: 'gluteo', texto: 'El glúteo mete la pelvis y abre la cadera: ahí está el trabajo.' },
        { t: 'comprime', efecto: 'lumbar', texto: 'Las carillas de la zona lumbar quedan casi sin apretar.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Lumbar arqueada', ok: false,
      poses: [empuje(51, 152, 0, 0, 14), empuje(57, 187, -24, -46, 10)],
      que: 'Para subir más, arqueas la espalda: la barra sube, pero la cadera ya no se abre más.',
      procesos: [
        { t: 'comprime', efecto: 'lumbar', texto: 'Las carillas de atrás se juntan y cargan más.' },
        { t: 'tira', efecto: 'gluteo', texto: 'El glúteo pierde parte del final del recorrido.' },
      ],
    },
  ],
  porque: 'Si notas el ejercicio en la lumbar, sube un poco menos y piensa en llevar el pubis a las costillas. Mirar al frente ayuda.',
  certeza: { nivel: 'parcial', texto: 'Que arquear la espalda carga más las carillas se ha visto en modelos de columna, no haciendo hip thrust. No quiere decir que un poco de arco dañe: importa más si te molesta.' },
  musculos: { primarios: ['glúteo mayor'], secundarios: ['isquiotibiales'] },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4791937', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2913991', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6544005'],
};

const rodillaEnSuelo = (h: Vec, T: number, pv: number, R: number) => ({
  h, T, pv, R, Rc: 0.25, P1: { a: [-54, 9] as Vec, rodilla: [-11, 7] as Vec }, P2: { a: [34, 8] as Vec, d: 1 as const },
  B1: { m: [h[0] + 11, 61] as Vec, codo: [h[0] - 5, 78] as Vec }, B2: { m: [h[0] + 11, 61] as Vec, codo: [h[0] - 5, 78] as Vec },
});

const FLEXOR: TestRX = {
  testId: 'mov-flexor-cadera-arrodillada', nombre: 'Flexor de cadera arrodillada', region: 'cadera',
  vista: 'lateral', titulo: 'Cadera y zona lumbar',
  foco: { punto: 'cadera', d: [0, 0], r: 19 },
  props: [{ t: 'colchoneta', x: [-66, 14] }],
  fases: ['Tronco erguido', 'Pelvis metida y un poco adelante'],
  marcas: [],
  estructuras: [
    { piezas: ['tendon-psoas'], nombre: 'Psoas ilíaco', texto: 'Va de las vértebras lumbares al fémur y cruza justo por la ingle.', color: 'tendon', d: [15, 4] },
    { piezas: ['pelvis'], nombre: 'Pelvis', texto: 'Si se mete, el psoas se estira aunque avances poco.', color: 'hueso', d: [13.5, 14] },
    { piezas: ['femur'], nombre: 'Fémur', texto: 'Queda detrás de la cadera: eso abre la ingle.', color: 'hueso', d: [12, -8] },
    { piezas: ['carilla-1'], nombre: 'Carillas lumbares', texto: 'Se juntan si arqueas la espalda para avanzar más.', color: 'hueso', d: [-16.5, 12] },
  ],
  estados: [
    {
      id: 'recomendada', titulo: 'Pelvis metida', ok: true,
      poses: [rodillaEnSuelo([-9, 52], 90, -4, 0), rodillaEnSuelo([4, 50.5], 91, 16, 0)],
      que: 'Aprietas el glúteo de atrás, metes la pelvis y avanzas unos centímetros.',
      procesos: [
        { t: 'estira', efecto: 'psoas', texto: 'El psoas se alarga por delante de la cadera, que es donde lo buscas.' },
        { t: 'tira', efecto: 'gluteo', texto: 'El glúteo sostiene la pelvis en su sitio.' },
      ],
    },
    {
      id: 'evitar', titulo: 'Lumbar arqueada', ok: false,
      poses: [rodillaEnSuelo([-9, 52], 90, -4, 0), rodillaEnSuelo([8, 48.6], 99, -24, -42)],
      que: 'Avanzas mucho pero la pelvis se vuelca hacia delante y la espalda se arquea.',
      procesos: [
        { t: 'estira', efecto: 'psoas', texto: 'Avanzas más, pero el psoas se estira menos: la espalda se lleva el movimiento.' },
        { t: 'comprime', efecto: 'lumbar', texto: 'Las carillas de la zona lumbar se juntan.' },
      ],
    },
  ],
  porque: 'Avanzar menos con la pelvis metida estira más la ingle que avanzar mucho con la espalda arqueada.',
  certeza: { nivel: 'parcial', texto: 'En un ensayo con 26 personas sanas, estirar con la pelvis metida soltó más los flexores de cadera que el estiramiento de siempre. Lo de las carillas viene de modelos de columna.' },
  musculos: { primarios: ['flexores de cadera'], secundarios: ['glúteo mayor'] },
  fuentes: ['https://doaj.org/article/51e5a0775e7e4cd1a9f6829b306d56c3', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4791937'],
};

export const EJERCICIOS_RX: TestRX[] = [ELEVACION, EXTENSION, ESCALON, MARTILLO, COLGADA, ROTACION, PRENSA, HIP_THRUST, FLEXOR];

/** Los ejercicios propios se buscan por nombre: su id es de cada persona y no se escribe en el código. */
export const ejercicioRXDe = (id: string, nombre = ''): TestRX | undefined =>
  EJERCICIOS_RX.find((t) => t.testId === (id === 'ej-prensa-trineo' ? 'ej-prensa-piernas' : id)) ?? (id.startsWith('ej-propio-') ? EJERCICIOS_RX.find((t) => t.testId === sinAcentos(nombre).trim()) : undefined);
