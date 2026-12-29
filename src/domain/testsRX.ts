import { leer, puntosDeEsqueleto, type Lectura, type Marca } from './alineacion';
import type { Prop } from './ejecucion';
import { REGIONES_RX, type ContextoRX, type NombreRegion, type Region } from './huesos/regiones';
import { calcular, mezclar, pie, type Esqueleto, type Pose, type Vec, type Vista } from './figura';

/**
 * Los tests, con zoom y «rayos X» en la articulación que evalúan: el mismo movimiento se ve de cuerpo entero y ampliado
 * con los huesos y lo que se mueve o se tensa, bien hecho y con la compensación que hace trampa. Es una ilustración de
 * la anatomía general: no es una imagen de quien hace el test ni un diagnóstico.
 */
export interface EstructuraRX {
  /** Piezas del dibujo que se iluminan (`huesos/`). */
  piezas: string[];
  nombre: string;
  /** Qué hace en este test, en una frase corta. */
  texto: string;
  color: 'hueso' | 'cartilago' | 'tendon' | 'ligamento' | 'nervio' | 'musculo' | 'menisco';
  /** Dónde va su número, respecto del punto de foco en el mundo (cm); la línea llega al centro de la primera pieza. */
  d: Vec;
}

/** Lo que pasa dentro, enlazado con el efecto que se dibuja: su barra sube y baja con el movimiento. */
export interface ProcesoRX { t: 'comprime' | 'estira' | 'roza' | 'tira'; efecto: string; texto: string }

export interface EstadoRX {
  id: string;
  titulo: string;
  ok: boolean;
  poses: [Pose, Pose];
  /** Escenario propio, si no es el mismo en las dos formas. */
  props?: Prop[];
  /** Qué se ve en el zoom. */
  que: string;
  /** Marcas que este estado incumple al final. */
  viola?: number[];
  procesos?: ProcesoRX[];
  /** Giros que no se ven en el esqueleto, según el momento (0–1). */
  contexto?: (k: number) => ContextoRX;
  /** A qué ritmo se mueve, si no es parejo: dejar caer el peso se ve cayendo. */
  ritmo?: (k: number) => number;
}

export interface TestRX {
  /** Test o ejercicio de la app que ilustra. */
  testId: string;
  nombre?: string;
  /** Región con sus propios huesos (hombro, rodilla, muñeca); sin ella, la pierna y el pie de lado. */
  region?: NombreRegion;
  /** Por qué conviene un cambio y hasta dónde llega la evidencia. */
  porque?: string;
  certeza?: { nivel: 'firme' | 'parcial' | 'discutido'; texto: string };
  /** Curva medida en un estudio, con el punto del momento. */
  curva?: { titulo: string; eje: string; unidad: string; puntos: Array<[number, number]>; x: (e: Esqueleto) => number; /** Tramo recomendado: del máximo de la tabla a `hasta`, o el que diga `zona`. */ hasta?: number; zona?: [number, number]; /** La misma medida en otro ejercicio, para comparar. */ otra?: { nombre: string; puntos: Array<[number, number]> }; nombre?: string };
  vista: Vista;
  /** Qué articulación se amplía. */
  titulo: string;
  foco: { punto: string; d: Vec; r: number };
  props?: Prop[];
  fases: [string, string];
  marcas: Marca[];
  fijos?: Record<string, Vec>;
  estructuras: EstructuraRX[];
  estados: EstadoRX[];
  /** Medida que se toma en el test, entre dos puntos, al final del movimiento. */
  medida?: { de: string; a: string; texto: string };
  musculos: { primarios: string[]; secundarios: string[] };
  fuentes: string[];
}

/** Rodilla a la pared. La cara de la pared queda a 10 cm de la punta del pie. */
const PARED = 29;
const caderaDe = (x: number, y: number, T: number): Pick<Pose, 'h' | 'T'> => ({ h: [x, y], T });
const MANO_PARED = (h: number): Pose['B1'] => ({ m: [PARED - 4, h], e: -1, pa: 90 });

const RODILLA_PARED: TestRX = {
  testId: 'te-rodilla-pared',
  vista: 'lateral',
  titulo: 'Tobillo',
  foco: { punto: 'tobillo.0', d: [9.5, 6], r: 21 },
  props: [{ t: 'pared', x: PARED, hacia: 1, alto: 176 }],
  fases: ['Pie apoyado entero, dedo gordo a la distancia que mides', 'Lleva la rodilla a la pared sin que el talón se despegue'],
  fijos: { _suelo: [0, 0] },
  marcas: [
    { t: 'desvio', de: '_suelo', a: 'talon.0', eje: 'y', tol: 0.6, texto: 'Talón apoyado' },
    { t: 'desvio', de: '_pared', a: 'rotula.0', tol: 1.5, k: [0.98, 1], texto: 'La rodilla llega a la pared' },
  ],
  estructuras: [
    { piezas: ['astragalo', 'cartilago-astragalo'], nombre: 'Astrágalo', texto: 'Rueda hacia delante y se desliza hacia atrás dentro de la pinza de tibia y peroné.', color: 'cartilago', d: [16, 6] },
    { piezas: ['tibia', 'perone'], nombre: 'Tibia y peroné', texto: 'Avanzan sobre el pie quieto: esa inclinación es lo que mide el test.', color: 'hueso', d: [17, 13] },
    { piezas: ['aquiles'], nombre: 'Tendón de Aquiles', texto: 'Se estira con el sóleo; notar tirantez aquí es normal.', color: 'tendon', d: [-9, 12] },
    { piezas: ['calcaneo'], nombre: 'Calcáneo (talón)', texto: 'Tiene que seguir en el suelo: si se despega, la medida ya no vale.', color: 'hueso', d: [-9.4, -1] },
  ],
  estados: [
    {
      id: 'correcto', titulo: 'Bien hecho', ok: true,
      poses: [
        { ...caderaDe(-14, 91.9, 87), P1: { a: [0, 8], d: 1 }, P2: { a: [-52, 12], d: 1, ta: 5 }, B1: MANO_PARED(128) },
        { ...caderaDe(-8, 78, 85), P1: { a: [0, 8], d: 1 }, P2: { a: [-52, 12], d: 1, ta: 5 }, B1: MANO_PARED(122) },
      ],
      que: 'El talón no se mueve y todo el avance sale del tobillo.',
    },
    {
      id: 'talon', titulo: 'Compensado', ok: false,
      poses: [
        { ...caderaDe(-14, 91.9, 87), P1: { a: [0, 8], d: 1, ta: 0.01 }, P2: { a: [-52, 12], d: 1, ta: 5 }, B1: MANO_PARED(128) },
        { ...caderaDe(-7, 83.4, 85), P1: { a: [2.45, 11.1], d: 1, ta: 4 }, P2: { a: [-52, 12], d: 1, ta: 5 }, B1: MANO_PARED(124) },
      ],
      que: 'La rodilla llega, pero porque el talón se despega: el tobillo se ha doblado bastante menos.',
      viola: [0],
    },
  ],
  medida: { de: 'punta.0', a: '_pared', texto: 'lo que mides' },
  musculos: { primarios: ['sóleo'], secundarios: ['gemelos'] },
  fuentes: ['https://pubmed.ncbi.nlm.nih.gov/11676731/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3484905', 'https://www.physio-pedia.com/Foot_and_Ankle_Structure_and_Function'],
};

export const TESTS_RX: TestRX[] = [RODILLA_PARED];

export const testRXDe = (testId: string): TestRX | undefined => TESTS_RX.find((t) => t.testId === testId);

/** Puntos con nombre del test: los del esqueleto, la cara delantera de la rodilla y los fijos del escenario. */
export function puntosRX(t: TestRX, e: Esqueleto): Record<string, Vec> {
  const p: Record<string, Vec> = { ...puntosDeEsqueleto(e), ...t.fijos };
  for (const i of [0, 1]) p[`rotula.${i}`] = [p[`rodilla.${i}`][0] + 5, p[`rodilla.${i}`][1]];
  const pared = t.props?.find((x) => x.t === 'pared');
  if (pared?.t === 'pared') p._pared = [pared.x, 0];
  return p;
}

export const esqueletoRX = (t: TestRX, estado: EstadoRX, k: number): Esqueleto => calcular(mezclar(estado.poses[0], estado.poses[1], k), t.vista);

export function leerRX(t: TestRX, estado: EstadoRX, k: number): Lectura[] {
  const e = esqueletoRX(t, estado, k);
  return t.marcas.map((m) => leer(m, { puntos: puntosRX(t, e), curva: e.curva, esqueleto: e }, k));
}

/** Flexión dorsal real del tobillo (grados): cuánto se inclina la pierna respecto de la perpendicular a la planta. */
export function flexionDorsal(e: Esqueleto, i: 0 | 1): number {
  const { talon, bola } = pie(e, i);
  const rod = e.piernas[i].articulacion, tob = e.piernas[i].extremo;
  const pierna = Math.atan2(rod[1] - tob[1], rod[0] - tob[0]);
  const planta = Math.atan2(bola[1] - talon[1], bola[0] - talon[0]);
  return 90 - ((pierna - planta) * 180) / Math.PI;
}

/** La región ampliada en un momento, con sus efectos. */
export const regionRX = (t: TestRX, estado: EstadoRX, k: number): Region | null =>
  t.region ? REGIONES_RX[t.region](esqueletoRX(t, estado, k), estado.contexto?.(k) ?? {}) : null;

/** Recuadro que ocupa la lupa sobre el cuerpo entero. */
export function lupaRX(t: TestRX, estado: EstadoRX, k: number): { x: number; y: number; w: number; h: number } {
  const r = regionRX(t, estado, k);
  if (!r) return encuadreRX(t);
  const c = r.camara.en ?? r.camara.c, m = r.camara.r;
  return { x: c[0] - m, y: -c[1] - m, w: 2 * m, h: 2 * m };
}

/** Encuadre del zoom: fijo para los dos estados, así se comparan. */
export function encuadreRX(t: TestRX): { x: number; y: number; w: number; h: number } {
  const c = [0, 1].map((k) => puntosRX(t, esqueletoRX(t, t.estados[0], k))[t.foco.punto]);
  const cx = (c[0][0] + c[1][0]) / 2 + t.foco.d[0], cy = (c[0][1] + c[1][1]) / 2 + t.foco.d[1];
  return { x: cx - t.foco.r, y: -cy - t.foco.r, w: 2 * t.foco.r, h: 2 * t.foco.r };
}
