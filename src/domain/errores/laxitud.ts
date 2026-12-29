import { dibujoPropio } from '../ejecucion';
import { calcular, type Pose, type Vec } from '../figura';
import { ISQUIOS_PROPS, isquios } from '../dibujos/movilidad';
import { PRESS_PROPS, TRICEPS_PROPS, pressSentado, triceps } from '../dibujos/superior';
import type { EstructuraRX, TestRX } from '../testsRX';
import { BIEN, MAL, type ErrorRX, type PorAgarre } from './tipos';

/**
 * Lo que más cuidan las personas con articulaciones que ceden de más (hiperlaxitud): apoyarse en el tope de la rodilla o del
 * codo, colgar el peso de la muñeca y estirar hasta que tira la articulación y no el músculo. Es anatomía general.
 */
const LABORATORIO = 'https://pubmed.ncbi.nlm.nih.gov/21186902/';
const NINOS = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3751568/';
const SENTIDO = 'https://pubmed.ncbi.nlm.nih.gov/7704456/';
const GUIA = 'https://discovery.ucl.ac.uk/10137358/3/Simmonds_Masterclass-%20Hypermobility%20and%20hypermobility%20related%20disorders_AAM.pdf';
const ACE = 'https://acefitness.org/continuing-education/certified/march-2024/8589/hypermobility-what-it-is-and-how-to-safely-train-clients-who-may-have-it';

const dibujo = (id: string) => dibujoPropio(id)!;
type Cuerpo = Pick<TestRX, 'testId' | 'fases' | 'props' | 'musculos'>;

// ---------- Rodilla que se traba hacia atrás ----------
const RODILLA: EstructuraRX[] = [
  { piezas: ['capsula'], nombre: 'Tela de atrás de la rodilla', texto: 'Cierra la articulación por detrás y la frena cuando pasa de recta.', color: 'ligamento', d: [-9, -1] },
  { piezas: ['isquios'], nombre: 'Isquiotibiales', texto: 'Cruzan por detrás. Con la rodilla apenas suelta ayudan a sostenerla.', color: 'musculo', d: [-9, 7.6] },
  { piezas: ['cartilago-tibia'], nombre: 'Cara de arriba de la tibia', texto: 'Si la rodilla se va hacia atrás, el fémur aprieta en su parte de delante.', color: 'cartilago', d: [9, -6.4] },
];
const LAXA_RODILLA = 'En 6 rodillas de laboratorio llevadas mucho más atrás que aquí, la parte de delante se apretó y cedieron los ligamentos. Pero en 25 niños y adolescentes con hiperlaxitud, entrenar pasando de recta o parando en recta alivió igual y sin lesiones: es más un cuidado que un peligro.';
/** La misma postura con la rodilla y el tobillo cercanos escritos: así se puede mezclar con la trabada. */
const conRodilla = (p: Pose): Pose => { const { articulacion, extremo } = calcular(p, 'lateral').piernas[0]; return { ...p, P1: { ...p.P1, a: extremo, rodilla: articulacion } }; };
/** Lleva la rodilla cercana `g` grados más allá de recta, con el tobillo quieto y la cadera a la misma altura. */
const trabada = (p: Pose, cad: Vec, tob: Vec, g: number, mas: Partial<Pose> = {}): Pose => {
  const f = 46 / 90, m: Vec = [cad[0] + (tob[0] - cad[0]) * f, cad[1] + (tob[1] - cad[1]) * f], l = Math.hypot(tob[0] - cad[0], tob[1] - cad[1]) || 1;
  const s = 45 * Math.sin((g / 2) * (Math.PI / 180)), n: Vec = [(tob[1] - cad[1]) / l, -(tob[0] - cad[0]) / l];
  return { ...p, h: cad, P1: { ...p.P1, a: tob, rodilla: [m[0] + n[0] * s, m[1] + n[1] * s] }, ...mas };
};
const rodillaTrabada = (b: Cuerpo, bien: [Pose, Pose], mal: [Pose, Pose], x: Pick<ErrorRX, 'corrige'> & { que: string; bienQue: string; marco?: ErrorRX['marco']; de?: boolean }): ErrorRX => ({
  ...b, id: 'rodilla-trabada', corto: 'Rodilla trabada atrás', titulo: 'Rodilla', region: 'rodilla', tipo: 'cuida', zona: 'parte de atrás de la rodilla', laxitud: true,
  vista: 'lateral', foco: { punto: 'rodilla.0', d: [0, 0], r: 14 }, marcas: [], estructuras: RODILLA,
  senal: ['cadera', 'rodilla.0', 'tobillo.0'], marco: x.marco ?? { punto: 'rodilla.0', d: [0, 4], r: 48 },
  estados: [
    { ...BIEN, poses: bien, contexto: () => ({ bloqueo: true, cerrada: true }), que: x.bienQue },
    {
      ...MAL, poses: mal, contexto: () => ({ bloqueo: true, cerrada: true }), que: x.que,
      procesos: [
        { t: 'estira', efecto: 'detras', texto: 'El peso queda colgado de la tela de atrás, no de los músculos.' },
        { t: 'comprime', efecto: 'delante', texto: 'Los huesos se aprietan en la parte de delante.' },
      ],
    },
  ],
  corrige: x.corrige, certeza: { nivel: 'parcial', texto: LAXA_RODILLA }, fuentes: [LABORATORIO, NINOS, SENTIDO],
});
const SUELTA = 'Deja la rodilla apenas suelta, uno o dos dedos antes de trabarla, y nota el muslo firme. Un espejo de lado ayuda: cerca de recta cuesta más sentir dónde está.';

const gemelos = (id: string): ErrorRX => {
  const e = dibujo(id), [a, b] = e.poses, h = (p: Pose): Vec => p.h as Vec, t = (p: Pose): Vec => p.P1.a as Vec;
  return rodillaTrabada({ testId: id, fases: ['Talón bajo el borde', 'Arriba del todo'], props: e.props, musculos: { primarios: ['gemelos'], secundarios: ['sóleo'] } }, [a, b], [trabada(a, h(a), t(a), 20), trabada(b, h(b), t(b), 32)], {
    bienQue: 'La pierna sube larga, sin empujar la rodilla hacia atrás.', que: 'La rodilla se traba hacia atrás y el cuerpo descansa en ella.', corrige: SUELTA,
  });
};
const unaPierna = (): ErrorRX => {
  const e = dibujo('ej-peso-muerto-unilateral'), [a, b] = e.poses;
  return rodillaTrabada({ testId: 'ej-peso-muerto-unilateral', fases: ['De pie', 'Abajo'], props: e.props, musculos: { primarios: ['glúteo mayor', 'isquiotibiales'], secundarios: ['glúteo medio'] } }, [a, b], [conRodilla(a), trabada(b, b.h as Vec, b.P1.a as Vec, 20)], {
    bienQue: 'La rodilla de apoyo se queda apenas doblada, siempre igual.', que: 'Al bajar el tronco, la rodilla de apoyo se va hacia atrás y se traba.',
    corrige: 'Dobla la rodilla de apoyo unos 15 o 20 grados antes de bajar y no cambies ese ángulo. El movimiento es de la cadera.',
  });
};
const equilibrio = (): ErrorRX => {
  const e = dibujo('ej-equilibrio-unipodal'), [a, b] = e.poses;
  return rodillaTrabada({ testId: 'ej-equilibrio-unipodal', fases: ['Dos pies', 'Un pie'], props: e.props, musculos: { primarios: ['glúteo medio'], secundarios: ['estabilizadores del tobillo'] } }, [a, b], [conRodilla(a), trabada(b, b.h as Vec, b.P1.a as Vec, 18)], {
    bienQue: 'La rodilla de apoyo queda suelta y los músculos trabajan.', que: 'Te quedas de pie sobre la rodilla trabada: aguantas más, pero descansando en ella.', corrige: SUELTA,
  });
};
const prensa = (id: string): ErrorRX => {
  const e = dibujo(id), [abajo, arriba] = e.poses, h = arriba.h as Vec;
  // Con la rodilla trabada la pierna mide casi lo mismo que estirada del todo.
  const a = arriba.P1.a as Vec, l = Math.hypot(a[0] - h[0], a[1] - h[1]), u: Vec = [(a[0] - h[0]) / l, (a[1] - h[1]) / l], tob: Vec = [h[0] + u[0] * 89, h[1] + u[1] * 89];
  return rodillaTrabada({ testId: id, fases: ['Abajo', 'Arriba'], props: e.props, musculos: { primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores'] } }, [abajo, arriba], [conRodilla(abajo), trabada(arriba, h, tob, 16)], {
    bienQue: 'Arriba queda un poco de flexión y el muslo sigue empujando.', que: 'Terminas de golpe y la rodilla se traba hacia atrás con todo el peso encima.', marco: { punto: 'rodilla.0', d: [0, 0], r: 52 },
    corrige: 'Para un poco antes de estirar del todo y vuelve a bajar sin descansar arriba. Si se te escapa, baja el peso.',
  });
};

// ---------- Codo que se pasa de recto ----------
const CODO: EstructuraRX[] = [
  { piezas: ['capsula-codo'], nombre: 'Tela de delante del codo', texto: 'Se tensa cuando el codo pasa de recto.', color: 'ligamento', d: [10, -1.4] },
  { piezas: ['cubito'], nombre: 'Punta del codo', texto: 'Encaja en el hueso del brazo y hace de tope por detrás.', color: 'hueso', d: [-9.6, -4] },
  { piezas: ['triceps'], nombre: 'Tríceps', texto: 'Estira el codo. Si te apoyas en el tope, descansa.', color: 'musculo', d: [-9.6, 9.6] },
];
const codoPasado = (b: Cuerpo, bien: [Pose, Pose], mal: [Pose, Pose], x: { bienQue: string; que: string; corrige: string; marco: ErrorRX['marco'] }): ErrorRX => ({
  ...b, id: 'codo-pasado', corto: 'Codo pasado de recto', titulo: 'Codo', region: 'codo', tipo: 'cuida', zona: 'parte de delante del codo', laxitud: true,
  vista: 'lateral', foco: { punto: 'codo.0', d: [0, 0], r: 14 }, marcas: [], estructuras: CODO, senal: ['hombro.0', 'codo.0', 'mano.0'], marco: x.marco,
  estados: [
    { ...BIEN, poses: bien, que: x.bienQue },
    {
      ...MAL, poses: mal, que: x.que,
      procesos: [
        { t: 'estira', efecto: 'delante', texto: 'La tela de delante se tensa.' },
        { t: 'comprime', efecto: 'tope', texto: 'La punta del codo aprieta contra el hueso del brazo.' },
      ],
    },
  ],
  corrige: x.corrige,
  certeza: { nivel: 'parcial', texto: 'En 9 codos de laboratorio, forzarlos hacia atrás rompió primero la tela de delante, con fuerzas de golpe y no de gimnasio. No trabarlos con hiperlaxitud es consejo de profesionales; no hay un estudio que lo mida al entrenar.' },
  fuentes: ['https://pubmed.ncbi.nlm.nih.gov/9658353/', ACE],
});
const PRESS: Cuerpo = { testId: 'ej-press-pecho-maquina', fases: ['Asas al pecho', 'Brazos largos'], props: PRESS_PROPS, musculos: { primarios: ['pectoral mayor', 'tríceps'], secundarios: ['deltoides anterior'] } };
const PRESS_CODO = codoPasado(PRESS, [pressSentado([22, 105], [-1, 97], 2), pressSentado([49.5, 106.6], [23.5, 105.7], -0.4)], [pressSentado([22, 105], [-1, 97], 2), pressSentado([49, 104.6], [24, 112], -1.6)], {
  marco: { punto: 'codo.0', d: [8, 4], r: 38 }, bienQue: 'Terminas con los codos casi rectos y el pecho todavía empujando.', que: 'Empujas hasta que el codo se dobla al revés y descansas ahí.',
  corrige: 'Para uno o dos dedos antes de estirar del todo. Si te cuesta notarlo, baja el peso y mírate de lado.',
});
const TRICEPS_CODO = codoPasado({ testId: 'ej-triceps-polea', fases: ['Antebrazos arriba', 'Codos estirados'], props: TRICEPS_PROPS, musculos: { primarios: ['tríceps'], secundarios: [] } }, [triceps(-95, 42), triceps(-93, -84)], [triceps(-95, 42), triceps(-86, -106)], {
  marco: { punto: 'codo.0', d: [6, -2], r: 38 }, bienQue: 'El tríceps aprieta al final con el codo apenas suelto.', que: 'El codo se pasa de recto y el peso queda colgado de la articulación.',
  corrige: 'Aprieta el tríceps al llegar abajo, sin empujar el codo hacia atrás. Menos peso y una pausa de un segundo.',
});

// ---------- Muñeca que se vence ----------
const FLEXORES: EstructuraRX[] = [
  { piezas: ['semilunar'], nombre: 'Huesos de la muñeca', texto: 'Con la mano recta, el peso pasa por ellos al antebrazo.', color: 'hueso', d: [-1.6, 7.2] },
  { piezas: ['tendon-flexor'], nombre: 'Tendones que cierran la mano', texto: 'Van por la cara de la palma.', color: 'tendon', d: [-7.4, -6] },
  { piezas: ['nervio'], nombre: 'Nervio mediano', texto: 'Pasa por el túnel, junto a esos tendones.', color: 'nervio', d: [-1.8, -7.4] },
];
const VENCIDA = [
  { t: 'comprime' as const, efecto: 'dorso', texto: 'Los huesos se pellizcan por el dorso.' },
  { t: 'estira' as const, efecto: 'flexores', texto: 'La cara de la palma queda estirada bajo el peso.' },
  { t: 'comprime' as const, efecto: 'tunel', texto: 'El túnel de la muñeca se aprieta.' },
];
const munecaVencida = (b: Cuerpo, bien: [Pose, Pose], mal: [Pose, Pose], x: { bienQue: string; que: string; corrige: string; marco: ErrorRX['marco']; abierta?: boolean; propsBien?: TestRX['props'] } & Pick<ErrorRX, 'certeza' | 'fuentes'>): ErrorRX => ({
  ...b, id: 'muneca-vencida', corto: 'Muñeca vencida', titulo: 'Muñeca', region: 'muneca-lado', tipo: 'cuida', zona: 'muñeca', laxitud: true, vista: 'lateral', foco: { punto: 'mano.0', d: [0, 0], r: 10 }, marcas: [], estructuras: FLEXORES,
  senal: ['codo.0', 'mano.0', 'nudillos.0'], marco: x.marco,
  estados: [
    { ...BIEN, poses: bien, props: x.propsBien, contexto: () => ({ palma: -1 }), que: x.bienQue },
    { ...MAL, poses: mal, contexto: () => ({ palma: -1, abierta: x.abierta }), que: x.que, procesos: VENCIDA },
  ],
  corrige: x.corrige, certeza: x.certeza, fuentes: x.fuentes,
});
const asa = (m: Vec, codo: Vec, re: number, cae = 0): Pose => { const p = pressSentado(m, codo, re), f = (Math.atan2(m[1] - codo[1], m[0] - codo[0]) * 180) / Math.PI; return { ...p, B1: { ...p.B1, mu: f + cae } }; };
const PRESS_MUNECA = munecaVencida(PRESS, [asa([22, 105], [-1, 97], 2), asa([50, 107], [27, 102], -0.4)], [asa([22, 105], [-1, 97], 2, 40), asa([50, 107], [27, 102], -0.4, 58)], {
  marco: { punto: 'mano.0', d: [0, 0], r: 19, sigue: true }, bienQue: 'Nudillos, muñeca y codo en una línea: el asa descansa en la base de la palma.', que: 'El asa sube hacia los dedos y la mano se dobla hacia atrás.',
  corrige: 'Apoya el asa en la parte baja de la palma, encima del antebrazo, y cierra bien el pulgar. Si la mano se vence igual, baja el peso.',
  certeza: { nivel: 'parcial', texto: 'La presión del túnel se midió en muñecas sanas: desde unos 33° hacia atrás ya es alta en una de cada cuatro personas. No se ha medido en el press ni con hiperlaxitud.' },
  fuentes: ['https://stacks.cdc.gov/view/cdc/185869', GUIA],
});
const apoyada = (id: string): ErrorRX => {
  const e = dibujo(id), [arriba, abajo] = e.poses;
  const conCodo = (p: Pose): Pose => { const b = calcular(p, 'lateral').brazos[0]; return { ...p, B1: { ...p.B1, m: b.extremo, codo: b.articulacion } }; };
  // En la correcta, la muñeca va recta sobre un mango: la mano sigue al antebrazo.
  const recta = (p: Pose): Pose => {
    const q = conCodo(p), [cx, ch] = q.B1.codo as Vec, m: Vec = [(q.B1.m as Vec)[0], 9], codo: Vec = [cx, ch + 4];
    return { ...q, B1: { ...q.B1, m, codo, pa: undefined, mu: (Math.atan2(m[1] - codo[1], m[0] - codo[0]) * 180) / Math.PI } };
  };
  return munecaVencida({ testId: id, fases: ['Abajo', 'Arriba'], props: e.props, musculos: { primarios: ['pectoral mayor', 'tríceps'], secundarios: ['abdominales'] } }, [recta(abajo), recta(arriba)], [conCodo(abajo), conCodo(arriba)], {
    marco: { punto: 'mano.0', d: [-4, 12], r: 24 }, abierta: true, propsBien: [...(e.props ?? []), { t: 'mancuerna', i: 0 }], bienQue: 'Las manos cierran un mango o una mancuerna y la muñeca queda recta.', que: 'Con la palma plana, la muñeca se dobla casi 90 grados y el cuerpo cuelga de ella.',
    corrige: 'Usa agarres de flexiones o mancuernas que no rueden, o sube las manos a un banco. Si apoyas la palma, reparte el peso también en los dedos.',
    certeza: { nivel: 'parcial', texto: 'Con 14 personas, las flexiones con la muñeca recta repartieron la fuerza de forma más pareja. Quienes lo midieron creen que doblada carga más los ligamentos, y piden más estudios.' },
    fuentes: ['https://cris.iucc.ac.il/en/publications/force-transmission-through-the-wrist-during-performance-of-push-u/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3557539'],
  });
};

// ---------- Estirar hasta que tira la articulación ----------
const HASTA_EL_TOPE: ErrorRX = {
  ...rodillaTrabada({ testId: 'mov-isquios-banda', fases: ['Pierna a media altura', 'Pierna arriba'], props: ISQUIOS_PROPS, musculos: { primarios: ['isquiotibiales'], secundarios: ['gemelos'] } },
    [isquios(40, { P1: { t: 40, s: 36, fp: -8 } }), isquios(76, { P1: { t: 76, s: 71, fp: -8 } })], [isquios(40, { P1: { t: 40, s: 42, fp: -8 } }), isquios(82, { P1: { t: 82, s: 103, fp: -8 } })], {
      bienQue: 'La rodilla queda apenas suelta y el tirón se nota en medio del muslo.', que: 'La banda empuja la rodilla hacia atrás: el tirón se va detrás de la articulación.', marco: { punto: 'rodilla.0', d: [0, 6], r: 50 },
      corrige: 'Dobla un poco la rodilla y baja la pierna hasta notar el tirón en el músculo. Busca una tensión suave, no llegar más lejos.',
    }),
  id: 'hasta-el-tope', corto: 'Estirar hasta el tope', zona: 'se estira la articulación, no el músculo',
  certeza: { nivel: 'parcial', texto: 'Es consejo de especialistas, no de un ensayo: con hiperlaxitud, estirar solo los músculos tensos, a rangos moderados, y no las articulaciones que ya ceden.' },
  fuentes: [GUIA, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10457547/'],
};

export const ERRORES_LAXITUD: Record<string, PorAgarre> = {
  'ej-gemelos-pie': () => [gemelos('ej-gemelos-pie')],
  'ej-gemelos-unilateral': () => [gemelos('ej-gemelos-unilateral')],
  'ej-peso-muerto-unilateral': () => [unaPierna()],
  'ej-equilibrio-unipodal': () => [equilibrio()],
  'ej-prensa-piernas': () => [prensa('ej-prensa-piernas')],
  'ej-prensa-trineo': () => [prensa('ej-prensa-trineo')],
  'ej-prensa-unilateral': () => [prensa('ej-prensa-unilateral')],
  'ej-press-pecho-maquina': () => [PRESS_MUNECA, PRESS_CODO],
  'ej-triceps-polea': () => [TRICEPS_CODO],
  'ej-flexiones': () => [apoyada('ej-flexiones')],
  'ej-flexiones-rodillas': () => [apoyada('ej-flexiones-rodillas')],
  'mov-isquios-banda': () => [HASTA_EL_TOPE],
};
