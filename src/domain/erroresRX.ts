import type { Vec } from './figura';
import { EJERCICIOS_RX } from './ejerciciosRX';
import type { EstadoRX, EstructuraRX, TestRX } from './testsRX';

/**
 * Errores uno al lado del otro: la forma correcta y la que conviene evitar, moviéndose a la vez, con la parte que se tuerce
 * marcada y, cuando ayuda a entenderlo, lo que pasa por dentro. El error se dibuja exagerado a propósito, para que se
 * distinga en el teléfono. No todo error lesiona: cada uno dice si carga de más o si solo resta trabajo.
 */
export interface ErrorRX extends TestRX {
  id: string;
  /** Nombre corto, para elegirlo. */
  corto: string;
  /** `cuida`: puede cargar de más una zona; `resta`: no lesiona, el músculo trabaja menos. */
  tipo: 'cuida' | 'resta';
  /** Qué zona carga de más, o qué se pierde. */
  zona: string;
  /** Línea que se compara (articulaciones con nombre; `nudillos.0` es el centro del puño). */
  senal: string[];
  /** Encuadre: centro (punto con nombre, más un desplazamiento) y medio lado, en cm. Con `sigue` acompaña a ese punto. */
  marco: { punto: string; d: Vec; r: number; sigue?: boolean };
  corrige: string;
}

const PIE1 = { a: [0, 8] as Vec, d: 1 as const };
const suave = (k: number) => k * k * (3 - 2 * k);
/** Curl de pie: ángulo del brazo, del antebrazo y cuánto se dobla la muñeca hacia abajo. */
const curl = (u: number, f: number, cae = 0, mas: object = {}) => ({ h: [0, 98] as Vec, T: 90, P1: PIE1, B1: { u, f, mu: f - cae }, ...mas });

const KEIR = 'https://stacks.cdc.gov/view/cdc/185869';
const LIEN = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5035626';
const DEDOS = 'https://pubmed.ncbi.nlm.nih.gov/9246089/';
const CODO_TRABAJO = 'https://pure.eur.nl/en/publications/associations-between-work-related-factors-and-specific-disorders-/';
const BICEPS_VIDEO = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9214967/';
const FACETAS = 'https://www.wheelessonline.com/issls/section-2-chapter-10-function-and-dysfunction-of-the-facet-joint/';

const BIEN = { id: 'recomendada', titulo: 'Así', ok: true } as const;
const MAL = { id: 'evitar', titulo: 'Así no', ok: false } as const;

const comun = (props: TestRX['props'], testId: string) => ({
  testId, vista: 'lateral' as const, foco: { punto: 'mano.0', d: [0, 0] as Vec, r: 10 }, props,
  fases: ['Brazo largo', 'Codo doblado'] as [string, string], marcas: [],
  musculos: { primarios: ['bíceps', 'braquial'], secundarios: ['antebrazo'] },
});

const TUNEL: EstructuraRX[] = [
  { piezas: ['nervio'], nombre: 'Nervio mediano', texto: 'Pasa por el túnel junto a los tendones: da sensibilidad al pulgar, el índice y el medio.', color: 'nervio', d: [-6.6, 6.9] },
  { piezas: ['retinaculo'], nombre: 'Cinta que cierra el túnel', texto: 'No cede: si la muñeca se dobla, dentro hay menos sitio.', color: 'ligamento', d: [-1.8, 7.4] },
  { piezas: ['tendon-flexor'], nombre: 'Tendones que cierran la mano', texto: 'Vienen del codo por la cara de la palma.', color: 'tendon', d: [-7.6, -5.6] },
  { piezas: ['semilunar'], nombre: 'Huesos de la muñeca', texto: 'Con la mano recta, el peso pasa por ellos al antebrazo.', color: 'hueso', d: [-1.6, -6.9] },
];

interface OpcionesCurl { testId: string; props: NonNullable<TestRX['props']>; base?: (u: number, f: number, cae?: number) => EstadoRX['poses'][0]; de?: [number, number]; a?: [number, number] }

const munecaAtras = ({ testId, props, base = curl, de = [-92, -76], a = [-88, 44] }: OpcionesCurl): ErrorRX => ({
  ...comun(props, testId), id: 'muneca-atras', corto: 'Muñeca hacia atrás', titulo: 'Muñeca', region: 'muneca-lado', tipo: 'cuida', zona: 'muñeca',
  senal: ['codo.0', 'mano.0', 'nudillos.0'], marco: { punto: 'mano.0', d: [0, 0], r: 19, sigue: true },
  estructuras: TUNEL,
  estados: [
    { ...BIEN, poses: [base(...de), base(...a)], que: 'Nudillos y antebrazo en una sola línea.' },
    {
      ...MAL, poses: [base(...de, 26), base(...a, 58)], que: 'El peso vence a la mano y la muñeca se dobla hacia el dorso.',
      procesos: [
        { t: 'comprime', efecto: 'tunel', texto: 'El túnel de la muñeca se aprieta alrededor del nervio.' },
        { t: 'estira', efecto: 'flexores', texto: 'Los tendones de la palma aguantan el peso estirados.' },
        { t: 'comprime', efecto: 'dorso', texto: 'Los huesos se pellizcan por el dorso.' },
      ],
    },
  ],
  corrige: 'Aprieta el mango por el centro de la palma y lleva los nudillos al techo. Si la mano se vence igual, baja el peso.',
  certeza: { nivel: 'parcial', texto: 'La presión del túnel se midió en muñecas sanas: sube al doblarlas, y desde unos 33° hacia atrás ya es alta en una de cada cuatro personas. Que eso cause una lesión haciendo curl no está demostrado.' },
  fuentes: [KEIR, DEDOS],
});

const munecaEnrollada = ({ testId, props, base = curl, de = [-92, -76], a = [-88, 44] }: OpcionesCurl): ErrorRX => ({
  ...comun(props, testId), id: 'muneca-enrollada', corto: 'Muñeca enrollada', titulo: 'Muñeca', region: 'muneca-lado', tipo: 'cuida', zona: 'muñeca y cara interna del codo',
  senal: ['codo.0', 'mano.0', 'nudillos.0'], marco: { punto: 'mano.0', d: [0, 0], r: 19, sigue: true },
  estructuras: TUNEL,
  estados: [
    { ...BIEN, poses: [base(...de), base(...a)], que: 'La muñeca no se mueve: solo se dobla el codo.' },
    {
      ...MAL, poses: [base(...de, -14), base(...a, -56)], que: 'La mano se enrolla hacia ti para terminar de subir.',
      procesos: [
        { t: 'tira', efecto: 'antebrazo', texto: 'El antebrazo hace fuerza de más, y tira de donde nace: la cara interna del codo.' },
        { t: 'roza', efecto: 'roce', texto: 'Los tendones se apoyan contra la cinta del túnel.' },
        { t: 'comprime', efecto: 'tunel', texto: 'Al nervio le queda menos sitio.' },
      ],
    },
  ],
  corrige: 'Piensa en acercar el antebrazo al brazo, no la mano al hombro. Los nudillos no pasan de la línea del antebrazo.',
  certeza: { nivel: 'parcial', texto: 'Con ecografía se ve que los tendones van hacia la cinta al doblar la muñeca. El codo de golfista se ha relacionado con agarrar fuerte y levantar peso muchas veces en el trabajo, no con el curl en sí.' },
  fuentes: [LIEN, KEIR, CODO_TRABAJO],
});

const munecaCaida = ({ testId, props, base = curl }: OpcionesCurl): ErrorRX => ({
  ...comun(props, testId), id: 'muneca-caida', corto: 'Mano caída', titulo: 'Muñeca', region: 'muneca-lado', tipo: 'cuida', zona: 'muñeca y cara externa del codo',
  senal: ['codo.0', 'mano.0', 'nudillos.0'], marco: { punto: 'mano.0', d: [0, 0], r: 19, sigue: true },
  estructuras: [
    { piezas: ['tendon-extensor'], nombre: 'Tendones del dorso', texto: 'Sostienen la mano para que no caiga. Nacen en la cara externa del codo.', color: 'tendon', d: [-6.4, 6.4] },
    { piezas: ['nervio'], nombre: 'Nervio mediano', texto: 'Pasa por debajo, por el lado de la palma.', color: 'nervio', d: [-6.8, -6.6] },
    { piezas: ['retinaculo'], nombre: 'Cinta que cierra el túnel', texto: 'No cede cuando la muñeca se dobla.', color: 'ligamento', d: [-1.4, -7.4] },
    { piezas: ['semilunar'], nombre: 'Huesos de la muñeca', texto: 'Con la mano recta, el peso pasa por ellos al antebrazo.', color: 'hueso', d: [-1, 7] },
  ],
  estados: [
    { ...BIEN, poses: [base(-92, -80), base(-88, 40)], contexto: () => ({ palma: -1 }), que: 'El dorso de la mano sigue plano con el antebrazo.' },
    {
      ...MAL, poses: [base(-92, -80, 14), base(-88, 40, 56)], contexto: () => ({ palma: -1 }), que: 'Con la palma hacia abajo, el peso hace colgar la mano.',
      procesos: [
        { t: 'estira', efecto: 'extensores', texto: 'Los tendones del dorso cargan estirados.' },
        { t: 'roza', efecto: 'roce', texto: 'Los de la palma se apoyan contra la cinta del túnel.' },
        { t: 'comprime', efecto: 'tunel', texto: 'Al nervio le queda menos sitio.' },
      ],
    },
  ],
  corrige: 'Este agarre pide bastante menos peso. Empieza ligero y para la serie cuando la mano ya no se sostenga plana.',
  certeza: { nivel: 'parcial', texto: 'El movimiento de los tendones y la presión se midieron en muñecas sanas, no haciendo curl.' },
  fuentes: [LIEN, KEIR],
});

const BRAZO: EstructuraRX[] = [
  { piezas: ['biceps'], nombre: 'Bíceps', texto: 'Dobla el codo y gira la palma hacia arriba.', color: 'musculo', d: [10.2, 9.6] },
  { piezas: ['tendon-biceps'], nombre: 'Tendón del bíceps', texto: 'Se clava en el radio, justo pasado el codo.', color: 'tendon', d: [10.2, 1] },
  { piezas: ['humero'], nombre: 'Húmero', texto: 'El hueso del brazo: en el curl se queda quieto.', color: 'hueso', d: [-9.6, 9.6] },
  { piezas: ['cubito'], nombre: 'Cúbito', texto: 'Hace de bisagra. Su punta encaja en el húmero al estirar del todo.', color: 'hueso', d: [-9.6, -4.6] },
];

const codoAdelante = ({ testId, props }: OpcionesCurl): ErrorRX => ({
  ...comun(props, testId), id: 'codo-adelante', corto: 'Codo adelante', titulo: 'Codo', region: 'codo', tipo: 'resta', zona: 'los músculos del codo descansan arriba',
  senal: ['hombro.0', 'codo.0', 'mano.0'], marco: { punto: 'hombro.0', d: [18, -14], r: 46 },
  estructuras: BRAZO,
  estados: [
    { ...BIEN, poses: [curl(-92, -76), curl(-88, 40)], que: 'El codo se queda junto a las costillas y el peso, por delante de él.' },
    {
      ...MAL, poses: [curl(-90, -76), curl(-22, 88)], que: 'El codo se va adelante y el antebrazo termina de pie.',
      procesos: [{ t: 'tira', efecto: 'biceps', texto: 'Con el antebrazo de pie, el peso descansa sobre el codo y los músculos que lo doblan casi no trabajan arriba.' }],
    },
  ],
  corrige: 'Sube solo hasta donde el codo no se mueve. Si se escapa, prueba con la espalda en la pared.',
  certeza: { nivel: 'firme', texto: 'Con el brazo por delante, el esfuerzo del bíceps baja hacia el final del recorrido; con el codo al costado, sube. No es una postura lesiva.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/'],
});

const BALANCEO_LUMBAR: EstructuraRX[] = [
  { piezas: ['carilla-0'], nombre: 'Carillas de las vértebras', texto: 'Los topes de atrás: se juntan al arquear la espalda.', color: 'cartilago', d: [-14.6, 8] },
  { piezas: ['disco-1'], nombre: 'Discos', texto: 'Las almohadillas que reparten el peso entre vértebras.', color: 'menisco', d: [12.6, 8] },
  { piezas: ['pelvis'], nombre: 'Pelvis', texto: 'Si se adelanta, la espalda se arquea por encima.', color: 'hueso', d: [12.6, -12] },
];

const balanceo = ({ testId, props }: OpcionesCurl): ErrorRX => ({
  ...comun(props, testId), id: 'balanceo', corto: 'Balanceo', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [8, 24], r: 56 },
  estructuras: BALANCEO_LUMBAR,
  estados: [
    { ...BIEN, poses: [curl(-92, -76), curl(-88, 44)], que: 'El tronco no se mueve; el peso sube solo con el codo.' },
    {
      ...MAL, poses: [curl(-88, -76, 0, { T: 84, h: [-3, 97.9], R: 0, Rc: 0.3, pv: 0, c: 0 }), curl(-72, 58, 0, { T: 112, h: [9, 97.5], R: -26, Rc: 0.3, pv: -14, c: 10 })], que: 'La cadera se adelanta y la espalda se echa atrás para lanzar el peso.',
      procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras se juntan y cargan con parte del peso.' }],
    },
  ],
  corrige: 'Aprieta el abdomen y los glúteos antes de subir. Si no sale sin impulso, baja el peso.',
  certeza: { nivel: 'parcial', texto: 'En columnas de laboratorio, arquearse unos pocos grados pasa a esos topes entre un 10% y un 40% de la carga. Un balanceo suelto no lesiona: importa cuando se repite con mucho peso o si la espalda ya molesta.' },
  fuentes: [FACETAS],
});

const soltar = ({ testId, props, base = curl, a = [-88, 44] }: OpcionesCurl): ErrorRX => ({
  ...comun(props, testId), id: 'soltar', corto: 'Soltar abajo', titulo: 'Codo', region: 'codo', tipo: 'cuida', zona: 'tendón del bíceps, en el codo',
  fases: ['Arriba', 'Baja'],
  senal: ['hombro.0', 'codo.0', 'mano.0'], marco: { punto: 'codo.0', d: [10, -3], r: 40 },
  estructuras: BRAZO,
  estados: [
    { ...BIEN, poses: [base(...a), base(-92, -74)], que: 'Bajas en dos o tres segundos y paras con el codo casi estirado.' },
    {
      ...MAL, poses: [base(...a), base(-92, -93)], que: 'El peso cae de golpe y el codo frena estirado del todo.',
      contexto: (k) => ({ tiron: suave(Math.max(0, (k - 0.55) / 0.45)) }), ritmo: (k) => Math.max(0, (k - 0.35) / 0.65) ** 3,
      procesos: [
        { t: 'estira', efecto: 'tendon', texto: 'El tendón del bíceps recibe el tirón cuando más estirado está.' },
        { t: 'comprime', efecto: 'tope', texto: 'La punta del cúbito llega a su tope de golpe.' },
      ],
    },
  ],
  corrige: 'Estirar el brazo está bien; lo que se evita es la caída. Controla sobre todo el último tramo.',
  certeza: { nivel: 'parcial', texto: 'La rotura de este tendón es rara. En 56 vídeos de roturas, 6 fueron haciendo curl: todas con la palma arriba y el codo casi estirado. Casi todas eran de hombres y con mucho peso.' },
  fuentes: [BICEPS_VIDEO],
});

const MANCUERNA: OpcionesCurl['props'] = [{ t: 'mancuerna', hueca: true }];
const LARGA: OpcionesCurl['props'] = [{ t: 'mancuerna', largo: true }];
const POLEA: OpcionesCurl['props'] = [{ t: 'cable', a: [60, 12] }, { t: 'agarre' }];
const SENTADO: OpcionesCurl['props'] = [{ t: 'banco', x: [-24, 14], h: 46 }, { t: 'mancuerna', hueca: true, i: 0 }];
const sentado = (u: number, f: number, cae = 0) => ({
  h: [0, 54] as Vec, T: 52, R: 10, Rc: 0.6, c: -10, P1: { a: [44, 8] as Vec, d: 1 as const }, P2: { a: [36, 8] as Vec, d: 1 as const },
  B1: { u, f, mu: f - cae }, B2: { m: [46, 60] as Vec, e: -1 as const },
});

/** Los de un ejercicio que ya tiene rayos X: la misma pareja de posturas, lado a lado. */
const DE_RX: Record<string, Pick<ErrorRX, 'corto' | 'tipo' | 'zona' | 'senal' | 'marco' | 'corrige'>> = {
  'ej-curl-martillo': {
    corto: 'Muñeca caída', tipo: 'cuida', zona: 'muñeca, por el lado del meñique', senal: ['codo.0', 'mano.0', 'nudillos.0'], marco: { punto: 'mano.0', d: [0, 0], r: 21, sigue: true },
    corrige: 'Agarra la mancuerna por el centro o un poco más cerca del pulgar, y baja el peso si la mano se vence.',
  },
};
const deRX = (testId: string): ErrorRX[] => {
  const t = EJERCICIOS_RX.find((x) => x.testId === testId), m = DE_RX[testId];
  return t && m ? [{ ...t, ...m, id: `rx-${testId}` }] : [];
};

const CURL_SUPINO = (testId: string, props: OpcionesCurl['props']): ErrorRX[] =>
  [munecaAtras, munecaEnrollada, soltar, balanceo, codoAdelante].map((f) => f({ testId, props }));
const CURL_PRONO = (testId: string): ErrorRX[] => [munecaCaida, balanceo, codoAdelante].map((f) => f({ testId, props: MANCUERNA }));
const CURL_NEUTRO = (testId: string): ErrorRX[] => [...deRX('ej-curl-martillo'), ...[balanceo, codoAdelante].map((f) => f({ testId, props: LARGA }))];

type PorAgarre = (enfoque?: string) => ErrorRX[];
const curlDePie = (testId: string, base: string): PorAgarre => (enfoque = base) =>
  enfoque === 'neutro' ? CURL_NEUTRO(testId) : enfoque === 'prono' ? CURL_PRONO(testId) : CURL_SUPINO(testId, MANCUERNA);

const ERRORES: Record<string, PorAgarre> = {
  'ej-curl-biceps': curlDePie('ej-curl-biceps', 'supino'),
  'ej-curl-martillo': curlDePie('ej-curl-martillo', 'neutro'),
  // Con el cable, que tira desde delante, el bíceps sigue trabajando aunque el codo se adelante.
  'ej-curl-biceps-polea': () => CURL_SUPINO('ej-curl-biceps-polea', POLEA).filter((x) => x.id !== 'codo-adelante'),
  'ej-curl-concentrado': () => [munecaAtras, munecaEnrollada, soltar].map((f) =>
    f({ testId: 'ej-curl-concentrado', props: SENTADO, base: sentado, de: [-93, -78], a: [-93, 50] })),
};

export const IDS_CON_ERRORES = Object.keys(ERRORES);

/** Errores comparados de un ejercicio, según el agarre elegido. */
export const erroresRXDe = (ejercicioId: string, enfoque?: string): ErrorRX[] => ERRORES[ejercicioId]?.(enfoque) ?? [];
