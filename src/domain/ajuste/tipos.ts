import type { PoseArriba } from '../cuerpo/arriba';
import type { Prop } from '../ejecucion';
import type { Pose, Segmento, Vec, Vista } from '../figura';

/**
 * Cómo se ajusta una máquina o a qué ángulo va el codo con mancuernas. Todo se dice con el propio cuerpo («el eje, a la
 * altura de la rodilla») y no con un número fijo, porque la medida buena cambia con cada persona. Cada indicación dice
 * de dónde sale: un estudio, la guía de un fabricante o la costumbre de los entrenadores.
 */
export type Respaldo = 'estudio' | 'fabricante' | 'habitual';

/** La máquina desde arriba. `par`: también al otro lado; `encima`: delante del cuerpo. */
export type PropArriba = { encima?: boolean } & (
  | { t: 'caja'; x: [number, number]; y: [number, number]; rol: 'cojin' | 'hierro'; par?: boolean }
  | { t: 'mancuerna' } | { t: 'barra'; ancho: number }
  | { t: 'asa'; pivote?: Vec; vertical?: boolean } | { t: 'cable'; a: Vec; solo?: boolean }
);

/** Encuadre: x izquierda y derecha, y altura (o distancia hacia delante, desde arriba) de abajo y de arriba. */
export type Marco = [number, number, number, number];

export interface EscenaArriba { poses: [PoseArriba, PoseArriba]; props?: PropArriba[]; marco: Marco; /** Sin el arco que mide el ángulo del brazo con la línea de los hombros. */ sinAngulo?: boolean }

/** El eje de giro de la máquina y el rodillo que empuja: si no coincide con la articulación, el rodillo resbala por la pierna. */
export interface Eje { en: Vec; junto: 'rodilla.0' | 'codo.0'; rodillo?: { seg: Segmento; lado: number; /** Largo de la palanca, del eje al rodillo. */ largo: number; r?: number } }

export interface EscenaFigura {
  vista: Vista; poses: [Pose, Pose]; media?: Pose; props?: Prop[]; espalda?: boolean; marco: Marco; eje?: Eje;
  /** Línea que se compara (articulaciones con nombre). */
  senal?: string[];
  /** Punto fijo que importa: el borde del banco, por ejemplo. */
  marca?: Vec;
}

export interface Caso {
  id: string;
  /** Nombre corto, para elegirlo. */
  corto: string;
  /** `true`, así; `false`, conviene evitarlo; sin él, otra opción igual de válida. */
  ok?: boolean;
  que: string;
  arriba?: EscenaArriba;
  figura?: EscenaFigura;
}

/** El primer caso es la referencia; los demás se comparan con él. */
export interface VistaAjuste { id: string; titulo: string; casos: [Caso, Caso, ...Caso[]] }

export interface PuntoAjuste { que: string; como: string; respaldo: Respaldo; /** Qué dice exactamente la fuente, si hace falta matizar. */ nota?: string }

export interface Fuente { nombre: string; url: string }

export interface AjusteEjercicio {
  /** «Ajuste» en las máquinas y «Ángulos» con pesas o poleas. */
  titulo: 'Ajuste' | 'Ángulos';
  vistas: VistaAjuste[];
  puntos: PuntoAjuste[];
  /** Qué cambiar si incomoda. */
  siMolesta?: string;
  fuentes: Fuente[];
}

export const F = {
  egym: { nombre: 'Guía de máquinas EGYM', url: 'https://knowledge.egym.com/en/smart-strength/work-out-on-smart-strength/exercises' },
  munson: { nombre: 'Guía de máquinas Cybex (Munson Healthcare)', url: 'https://www.munsonhealthcare.org/media/file/MHF_Weight_Machine_Guide.pdf' },
  hoistRodilla: { nombre: 'Hoist, extensión y curl de pierna', url: 'https://www.hoistfitness.com/pages/hd-3400-leg-extension-leg-curl' },
  hoistPrensa: { nombre: 'Hoist, prensa de piernas', url: 'https://hoistfitness.com/pages/hd-3403-leg-press-calf-raise' },
  life: { nombre: 'Manual Life Fitness, curl tumbado', url: 'https://www.manualsdir.com/manuals/166239/life-fitness-pro-series.html?page=31' },
  eje: { nombre: 'La rodilla se mueve respecto al eje (6 personas, radiografía)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3137545' },
  modeloPress: { nombre: 'Técnica del press y carga del hombro (modelo, 10 personas)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11224528/' },
  laterales: { nombre: 'Variantes de elevación lateral (10 culturistas)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819' },
  plano: { nombre: 'Espacio del hombro según el plano (20 hombros)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5503805' },
  estrecho: { nombre: 'Dónde pasa más justo el hombro al subir el brazo', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7112160' },
  remo: { nombre: 'Remo con agarre estrecho y ancho (14 personas)', url: 'https://jhk.termedia.pl/High-Density-Surface-Electromyography-Excitation-of-Prime-Movers-in-the-Narrow-vs,209550,0,2.html' },
  nuca: { nombre: 'Jalón por delante y tras la nuca (24 personas)', url: 'https://pubmed.ncbi.nlm.nih.gov/19855327/' },
  abductor: { nombre: 'Abductor sentado e inclinación (14 personas, sin revisar todavía)', url: 'https://www.researchsquare.com/article/rs-8523653/latest' },
  prensa: { nombre: 'Posición de los pies en la prensa (revisión, 2 estudios)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7369968' },
  empuje: { nombre: 'Guía de técnica del hip thrust (Human Kinetics)', url: 'https://us.humankinetics.com/blogs/excerpt/barbell-glute-hip-thrust' },
} satisfies Record<string, Fuente>;
