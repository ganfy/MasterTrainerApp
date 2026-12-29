import { TRICEPS_PROPS, triceps } from '../dibujos/superior';
import type { Pose, Vec } from '../figura';
import { JALON, JALON_BIEN, REMO, type Base } from './superior';
import { BIEN, MAL, type ErrorRX, type MunecaError, type PorAgarre } from './tipos';

/**
 * La muñeca en los ejercicios donde el peso la saca de su línea: por fuera, la mano y el antebrazo; por dentro, los huesos en
 * tres dimensiones, girados como en cada agarre, con lo que se estira y lo que se aprieta. No están los remos con las palmas
 * enfrentadas, ni colgarse o pasear con peso: ahí la carga tira en línea con el antebrazo.
 */
const AGARRAR = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6920170';
const TENDONES = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5793998/';
const LADO_MENIQUE = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7655646';

const DOBLADA = { nivel: 'parcial' as const, texto: 'Al medir a 16 personas, la mano agarró con menos fuerza doblada hacia la palma, y los músculos del dorso son los que la sostienen. No se midió en este ejercicio, ni prueba que lesione.' };
const LADEADA = { nivel: 'parcial' as const, texto: 'Que un borde se alarga y el otro se acorta al ladear la mano está medido en muñecas; que moleste en este ejercicio, no.' };

type Datos = { corto: string; bien: string; mal: string; corrige: string; zona: string; muneca: MunecaError; certeza: ErrorRX['certeza']; fuentes: string[]; tipo?: ErrorRX['tipo']; vista?: ErrorRX['vista'] };
const munecaEn = (b: Base, poses: { bien: [Pose, Pose]; mal: [Pose, Pose]; r?: number } | null, d: Datos): ErrorRX => ({
  ...b, id: 'muneca', corto: d.corto, titulo: 'Muñeca', tipo: d.tipo ?? 'cuida', zona: d.zona, vista: d.vista ?? 'lateral', foco: { punto: 'mano.0', d: [0, 0], r: 10 }, marcas: [], estructuras: [],
  senal: ['codo.0', 'mano.0', 'nudillos.0'], marco: { punto: 'mano.0', d: [0, 0], r: poses?.r ?? 21, sigue: true }, ...(poses ? {} : { soloRX: true }),
  estados: [{ ...BIEN, poses: poses?.bien ?? QUIETA, que: d.bien }, { ...MAL, poses: poses?.mal ?? QUIETA, que: d.mal }],
  muneca: d.muneca, corrige: d.corrige, certeza: d.certeza, fuentes: d.fuentes,
});
const QUIETA: [Pose, Pose] = [{ h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: 0 } }, { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: 0 } }];
/** Los codos del dibujo, escritos: así se sabe hacia dónde va el antebrazo y cuánto se aparta la mano. */
const conMano = (p: Pose, codo: Vec, aparta: number): Pose => { const m = p.B1.m as Vec; return { ...p, B1: { ...p.B1, codo, mu: (Math.atan2(m[1] - codo[1], m[0] - codo[0]) * 180) / Math.PI + aparta } }; };
const par = (ps: [Pose, Pose], codos: [Vec, Vec], a: [number, number]): [Pose, Pose] => [conMano(ps[0], codos[0], a[0]), conMano(ps[1], codos[1], a[1])];

// ---------- Jalón y remo ----------
const CODOS_JALON: [Vec, Vec] = [[9, 141], [-7, 85]];
const JALON_PRONO = munecaEn(JALON, { bien: par(JALON_BIEN, CODOS_JALON, [0, 0]), mal: par(JALON_BIEN, CODOS_JALON, [-6, -52]) }, {
  corto: 'Muñeca doblada', zona: 'dorso de la muñeca', bien: 'La mano cuelga de la barra: nudillos y antebrazo en línea.', mal: 'Para terminar, la mano se enrolla sobre la barra.',
  corrige: 'Tira con los codos y usa la mano como un gancho.', muneca: { giro: 180, palma: 50, va: [0.1, 1] }, certeza: DOBLADA, fuentes: [AGARRAR],
});
const JALON_NEUTRO = munecaEn(JALON, { bien: par(JALON_BIEN, CODOS_JALON, [0, 0]), mal: par(JALON_BIEN, [CODOS_JALON[0], [-13, 88]], [0, 32]) }, {
  corto: 'Mano hacia el pulgar', zona: 'borde del meñique', bien: 'El antebrazo queda debajo del asa y la mano lo sigue.', mal: 'El codo se va detrás y el asa deja la mano ladeada hacia el pulgar.',
  corrige: 'Lleva el codo al costado, no detrás: el antebrazo apunta a la polea.', muneca: { giro: 90, menique: -24 }, certeza: LADEADA, fuentes: [TENDONES],
});
const supina = (b: Base): ErrorRX => munecaEn(b, null, {
  corto: 'Mano hacia el meñique', zona: 'borde del meñique', bien: 'Nudillos en línea con el antebrazo.', mal: 'Con la palma hacia ti, el peso ladea la mano hacia el meñique.',
  corrige: 'Agarra al ancho de los hombros y tira con los codos. Si molesta, cambia al agarre neutro.', muneca: { giro: 0, menique: 28, pasos: true },
  certeza: { nivel: 'parcial', texto: 'Viene de revisiones sobre deportistas, sobre todo de tenis, golf y rugby; ninguna estudió este ejercicio. En ese lado hay varias estructuras y el dibujo no dice cuál te duele.' }, fuentes: [LADO_MENIQUE],
});
/** Para cualquier ejercicio de tirar con la palma hacia arriba que no tenga uno propio. */
export const MUNECA_SUPINA = supina({ testId: 'supino', fases: ['Inicio', 'Final'], musculos: { primarios: ['bíceps'], secundarios: [] } });

// ---------- Tríceps en polea ----------
const TRICEPS: Base = { testId: 'ej-triceps-polea', fases: ['Antebrazos arriba', 'Codos estirados'], props: TRICEPS_PROPS, musculos: { primarios: ['tríceps'], secundarios: [] } };
const empuja = (a: number, b: number): [Pose, Pose] => { const p = (f: number, x: number): Pose => { const q = triceps(-94, f); return { ...q, B1: { ...q.B1, mu: f + x } }; }; return [p(36, a), p(-84, b)]; };
const TRICEPS_CUERDA = munecaEn(TRICEPS, { bien: empuja(0, 0), mal: empuja(28, 18) }, {
  corto: 'Mano hacia el pulgar', zona: 'borde del meñique', bien: 'La mano sigue al antebrazo desde el primer momento.', mal: 'El cable tira de la mano hacia arriba y la ladea hacia el pulgar.',
  corrige: 'Aprieta la cuerda antes de bajar y no subas tanto las manos. Si se ladea igual, baja el peso.', muneca: { giro: 90, menique: -24, va: [1, 0.65] }, certeza: LADEADA, fuentes: [TENDONES],
});
const TRICEPS_BARRA = munecaEn(TRICEPS, { bien: empuja(0, 0), mal: empuja(48, 40) }, {
  corto: 'Muñeca hacia atrás', zona: 'muñeca', bien: 'Nudillos y antebrazo en línea: la barra se apoya en la base de la palma.', mal: 'La barra empuja los dedos y la mano se dobla hacia el dorso.',
  corrige: 'Apoya la barra en la base de la palma y empuja con los nudillos hacia abajo.', muneca: { giro: 180, palma: -50, va: [1, 0.8] },
  certeza: { nivel: 'parcial', texto: 'La presión del túnel de la muñeca se midió en muñecas sanas: desde unos 33° hacia atrás ya es alta en una de cada cuatro personas. No se ha medido en este ejercicio.' }, fuentes: ['https://stacks.cdc.gov/view/cdc/185869'],
});

// ---------- Elevaciones laterales ----------
const lateral = (u: number, f: number, cae: number): Pose => ({ h: [0, 98], T: 90, P1: { a: [9, 8], d: 1 }, P2: { a: [-9, 8], d: -1 }, B1: { u, f, mu: f - cae }, B2: { u: 180 - u, f: 180 - f, mu: 180 - f + cae } });
const LATERAL = munecaEn({ testId: 'ej-elevaciones-laterales', fases: ['Abajo', 'A la altura del hombro'], props: [{ t: 'mancuerna' }], musculos: { primarios: ['deltoides medio'], secundarios: ['trapecio superior'] } },
  { bien: [lateral(-82, -78, 0), lateral(-4, 4, 0)], mal: [lateral(-82, -78, 4), lateral(-4, 4, 50)] }, {
    vista: 'frontal', corto: 'Mano caída', zona: 'dorso de la muñeca', bien: 'El dorso de la mano sigue plano con el antebrazo.', mal: 'Al subir, la mancuerna cuelga y la mano cae.',
    corrige: 'Sube guiando con el codo y el dorso de la mano a la vez. Si la mano cae, baja el peso.', muneca: { giro: 180, palma: 48, va: [0.08, 1] }, certeza: DOBLADA, fuentes: [AGARRAR],
  });

// ---------- Rotación externa y extensión de muñeca ----------
const ROTACION = munecaEn({ testId: 'ej-rotacion-externa-banda', fases: ['Mano en el abdomen', 'Mano hacia fuera'], musculos: { primarios: ['manguito rotador'], secundarios: [] } }, null, {
  corto: 'Terminar con la muñeca', tipo: 'resta', zona: 'gira la mano, no el hombro', bien: 'La mano no se mueve: el giro sale del hombro.', mal: 'Cuando el hombro ya no gira, la mano se dobla hacia fuera para llegar más lejos.',
  corrige: 'Para donde el antebrazo deja de girar, aunque parezca poco.', muneca: { giro: 90, palma: -45, va: [0, 1] },
  certeza: { nivel: 'parcial', texto: 'Que se agarra con más fuerza con la muñeca en su postura natural se midió en 16 personas. Este error, en concreto, no se ha medido.' }, fuentes: [AGARRAR],
});
const EXTENSION = munecaEn({ testId: 'ej-extension-muneca', fases: ['Mano abajo', 'Mano arriba'], musculos: { primarios: ['antebrazo'], secundarios: [] } }, null, {
  corto: 'Subir ladeada', zona: 'borde del meñique', bien: 'Los nudillos suben rectos, en el mismo plano que el antebrazo.', mal: 'La mano sube torcida, con el meñique por delante.',
  corrige: 'Mira el nudillo del medio: sube recto. Con 1 o 2 kg y bajada lenta basta.', muneca: { giro: 180, menique: 26, va: [0.6, 1], mueve: [38, -28] }, certeza: LADEADA, fuentes: [TENDONES],
});

export const ERRORES_MUNECA: Record<string, PorAgarre> = {
  'ej-jalon': (e = 'prono-ancho') => [e === 'supino' ? supina(JALON) : e === 'neutro' ? JALON_NEUTRO : JALON_PRONO],
  'ej-remo-polea': (e) => (e === 'supino' ? [supina(REMO)] : []),
  'ej-triceps-polea': (e = 'barra') => (e === 'supino' ? [] : [e === 'cuerda' ? TRICEPS_CUERDA : TRICEPS_BARRA]),
  'ej-elevaciones-laterales': () => [LATERAL],
  'ej-rotacion-externa-banda': () => [ROTACION],
  'ej-extension-muneca': () => [EXTENSION],
};

/** Los errores de muñeca que ya se comparaban de lado se ven ahora con los mismos huesos en tres dimensiones. */
export const MUNECA_DE: Record<string, MunecaError> = {
  'rx-ej-curl-martillo': { giro: 90, menique: 28, va: [0.55, 1] },
  'muneca-atras': { giro: 0, palma: -50, va: [0.5, 1], espejo: true },
  'muneca-enrollada': { giro: 0, palma: 50, va: [0.25, 1], espejo: true, pasos: true },
  'muneca-caida': { giro: 180, palma: 50, va: [0.25, 1] },
  'muneca-vencida': { giro: 90, palma: -50, va: [0.75, 1] },
};
