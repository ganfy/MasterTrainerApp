import { BASES, dibujoPropio, type Ejecucion, type Prop } from './ejecucion';
import type { Pose, Vec } from './figura';
import ejercicios from '../seed/ejercicios.json';

/**
 * Dibujos animados de las entradas de prehab, con el mismo muñeco que los ejercicios. Las que son igual que un
 * ejercicio reutilizan su dibujo; las de articulaciones pequeñas (cuello, muñeca, tobillo en círculos, pie) o las
 * rotaciones que no se leen de lado no tienen dibujo: la hoja muestra el texto y las zonas.
 */

const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });

// ---------- Posturas base ----------

/** Cuadrupedia: caderas sobre las rodillas y hombros sobre las manos. */
const CUAD: Pose = { h: [0, 54], T: 0, c: -12, P1: { t: -90, s: 180 }, B1: { u: -90, f: -90 } };
/** Boca arriba con las rodillas dobladas y los pies apoyados (hombros a la izquierda). */
const SUP_RODILLAS: Pose = { h: [0, 10], T: 180, c: 0, P1: { a: [44, 8], rodilla: [26, 46] }, B1: { u: -2, f: -2 } };
const IZQ = (u: number, f: number) => ({ u: 180 - u, f: 180 - f });
const PARED = (x: number, alto = 170): Prop => ({ t: 'linea', de: [x, 0], a: [x, alto], ancho: 4, rol: 'estructura' });

const MUSCULOS_EJ = new Map((ejercicios as Array<{ id: string; musculosPrimarios: string[]; musculosSecundarios: string[] }>)
  .map((e) => [e.id, { primarios: e.musculosPrimarios, secundarios: e.musculosSecundarios }]));

/** El dibujo de un ejercicio, con sus músculos (los de la semilla) para marcarlos también en prehab. */
const reusar = (id: string, cambios: Partial<Ejecucion> = {}): Ejecucion | undefined => {
  const e = dibujoPropio(id);
  return e ? { ...e, musculos: e.musculos ?? MUSCULOS_EJ.get(id), ...cambios } : undefined;
};

const DIBUJOS: Record<string, () => Ejecucion | undefined> = {
  'mov-gato-camello': () => ({
    vista: 'lateral', fases: ['Camello: deja caer la espalda con suavidad', 'Gato: redondea la espalda empujando el suelo'],
    poses: [{ ...CUAD, R: -28, c: 6 }, { ...CUAD, R: 36, c: -38 }],
    musculos: m(['erectores espinales'], ['abdominales']),
  }),
  'mov-cuadrupedia-balanceo': () => ({
    vista: 'lateral', fases: ['En cuadrupedia, espalda larga', 'Lleva la cadera hacia los talones sin redondear la espalda'],
    poses: [
      { ...CUAD, P1: { a: [-44, 8], rodilla: [0, 7] }, B1: { m: [56, 1], e: -1 } },
      { h: [-40, 30], T: -12.5, c: -4, P1: { a: [-44, 8], rodilla: [0, 7] }, B1: { m: [56, 1], e: -1 } },
    ],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    musculos: m(['glúteo mayor', 'dorsal ancho'], ['erectores espinales']),
  }),
  'mov-postura-nino': () => ({
    vista: 'lateral', estatico: true, fases: ['Sentada sobre los talones, brazos largos al frente y pecho hacia el suelo', 'Respira hacia las costillas'],
    poses: [
      { h: [-42, 22], T: -8, c: -6, P1: { a: [-44, 8], rodilla: [0, 7] }, B1: { m: [66, 2], e: -1 } },
      { h: [-42, 22], T: -8, c: -6, P1: { a: [-44, 8], rodilla: [0, 7] }, B1: { m: [66, 2], e: -1 } },
    ],
    musculos: m(['dorsal ancho'], ['erectores espinales', 'glúteo mayor']),
  }),
  'mov-bird-dog': () => reusar('ej-bird-dog'),
  'mov-dead-bug-suave': () => ({
    vista: 'lateral', fases: ['Boca arriba, caderas y rodillas a 90°, brazos al techo', 'Baja un talón hacia el suelo con la zona lumbar pegada'],
    poses: [
      { h: [0, 10], T: 180, c: 0, P1: { t: 90, s: 0 }, P2: { t: 90, s: 0 }, B1: { u: 90, f: 90 } },
      { h: [0, 10], T: 180, c: 0, P1: { t: 40, s: -50 }, P2: { t: 90, s: 0 }, B1: { u: 90, f: 90 } },
    ],
    claves: ['Zona lumbar pegada al suelo'],
    musculos: m(['abdominales'], ['flexores de cadera']),
  }),
  'mov-rodillas-pecho': () => ({
    vista: 'lateral', fases: ['Boca arriba, rodillas dobladas', 'Abraza las rodillas hacia el pecho y respira lento'],
    poses: [
      { ...SUP_RODILLAS, B1: { m: [-22, 6], e: 1 } },
      { ...SUP_RODILLAS, P1: { a: [8, 27], rodilla: [-30, 40] }, B1: { m: [-16, 36], e: 1 } },
    ],
    musculos: m(['erectores espinales'], ['glúteo mayor']),
  }),
  'mov-respiracion-diafragmatica': () => ({
    vista: 'lateral', estatico: true, fases: ['Boca arriba, rodillas dobladas y una mano en el abdomen', 'Inhala por la nariz y exhala lento llevando las costillas hacia la pelvis'],
    poses: [{ ...SUP_RODILLAS, B1: { m: [-26, 20], e: 1 } }, { ...SUP_RODILLAS, B1: { m: [-26, 20], e: 1 } }],
    musculos: m(['abdominales']),
  }),
  'mov-isquios-banda': () => ({
    vista: 'lateral', fases: ['Boca arriba, banda en el pie y la otra pierna en el suelo', 'Sube la pierna estirada hasta notar el estiramiento, sin forzar'],
    props: [{ t: 'banda', de: 'tobillo.0', a: 'mano.0' }],
    poses: [
      { h: [0, 10], T: 180, c: 0, P1: { t: 42, s: 42 }, P2: { t: 0, s: 0 }, B1: { m: [-30, 34], e: 1 } },
      { h: [0, 10], T: 180, c: 0, P1: { t: 80, s: 80 }, P2: { t: 0, s: 0 }, B1: { m: [-34, 38], e: 1 } },
    ],
    musculos: m(['isquiotibiales'], ['gemelos']),
  }),
  'mov-isometrico-isquios': () => ({
    vista: 'lateral', estatico: true, fases: ['Boca arriba, una rodilla doblada con el talón apoyado', 'Empuja el talón contra el suelo hacia ti, sin moverlo'],
    poses: [SUP_RODILLAS, SUP_RODILLAS].map((p) => ({ ...p, P2: { t: 0, s: 0 } })) as [Pose, Pose],
    musculos: m(['isquiotibiales']),
  }),
  'mov-aduccion-isometrica': () => ({
    vista: 'lateral', estatico: true, fases: ['Boca arriba, rodillas dobladas y un balón entre ellas', 'Aprieta el balón con esfuerzo moderado y mantén'],
    props: [{ t: 'disco', en: 'rodilla', r: 6, d: [0, -6] }],
    poses: [SUP_RODILLAS, SUP_RODILLAS],
    musculos: m(['aductores']),
  }),
  'mov-puente-gluteo-pausa': () => reusar('ej-puente-gluteo'),
  'mov-puente-banda-clamshell': () => reusar('ej-puente-gluteo', { props: [{ t: 'disco', en: 'rodilla', r: 2.4 }] }),
  'mov-isometrico-gluteo-medio': () => {
    const e = reusar('ej-abduccion-tumbada');
    return e && { ...e, estatico: true, poses: [e.poses[1], e.poses[1]], fases: ['De lado, sube la pierna de arriba unos 20-30 cm', 'Mantén sin rotar la pelvis'] };
  },
  'mov-flexor-cadera-arrodillada': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['En media rodilla, tronco erguido', 'Mete la pelvis apretando el glúteo de atrás y avanza unos centímetros'],
    props: [{ t: 'colchoneta', x: [-66, 14] }],
    poses: [
      { h: [-9, 52], T: 90, pv: -4, P1: { a: [-54, 9], rodilla: [-11, 7] }, P2: { a: [34, 8], d: 1 }, B1: { m: [2, 62], codo: [-14, 78] }, B2: { m: [2, 62], codo: [-14, 78] } },
      { h: [4, 50.5], T: 91, pv: 16, P1: { a: [-54, 9], rodilla: [-11, 7] }, P2: { a: [34, 8], d: 1 }, B1: { m: [15, 60], codo: [-1, 77] }, B2: { m: [15, 60], codo: [-1, 77] } },
    ],
    claves: ['Primero se mete la pelvis; luego avanzas', 'El estiramiento se nota delante de la cadera de atrás, no en la lumbar', 'Rodilla de atrás sobre algo blando'],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    musculos: m(['flexores de cadera'], ['glúteo mayor']),
  }),
  'mov-90-90-rotacion': () => {
    // Los pies casi no se mueven: las rodillas caen a un lado, pasan por arriba y caen al otro. De frente, los muslos se ven acortados.
    const lado = (s: 1 | -1): Pose => {
      const fuera = { a: [20 * s, 7] as Vec, rodilla: [51 * s, 11] as Vec }, dentro = { a: [-41 * s, 8] as Vec, rodilla: [1 * s, 15] as Vec };
      return {
        h: [-2 * s, 13], T: 90 - 3 * s, c: 2 * s, P1: s === 1 ? fuera : dentro, P2: s === 1 ? dentro : fuera,
        B1: { m: [40, 15], codo: [34, 42] }, B2: { m: [-40, 15], codo: [-34, 42] },
      };
    };
    return {
      vista: 'frontal', titulo: 'Vista frontal', fases: ['Las dos rodillas dobladas a 90° y caídas hacia un lado', 'Levántalas, pásalas por el centro y déjalas caer al otro lado'],
      poses: [lado(1), lado(-1)],
      media: { h: [0, 13], T: 90, c: 0, P1: { a: [27, 8], rodilla: [22, 47] }, P2: { a: [-27, 8], rodilla: [-22, 47] }, B1: { m: [40, 15], codo: [34, 42] }, B2: { m: [-40, 15], codo: [-34, 42] } },
      claves: ['Una cadera gira hacia fuera y la otra hacia dentro', 'Manos atrás para sostener el tronco alto', 'Si la ingle o la rodilla molestan, baja menos las rodillas'],
      musculos: m(['rotadores externos de cadera', 'glúteo medio'], ['aductores']),
    };
  },
  'mov-sentadilla-aire': () => {
    const S = BASES.SENTADILLA;
    const brazos = { B1: { u: 0, f: 0 } };
    return {
      ...S, titulo: 'Vista lateral', poses: [{ ...S.poses[0], ...brazos }, { ...S.poses[1], ...brazos }],
      guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
      musculos: m(['cuádriceps', 'glúteo mayor'], ['aductores']),
      control: {
        titulo: 'Vista frontal: rodillas y pies', vista: 'frontal',
        poses: [BASES.sentF(98, 10.4, 53, BASES.MANOS_PECHO), BASES.sentF(60, 15, 45, BASES.MANOS_PECHO)],
        guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'linea', de: 'rodilla.1', a: 'tobillo.1', mas: 8 }],
        claves: ['Rodillas en la dirección de los pies'],
      },
    };
  },
  'mov-sentadilla-profunda-pausa': () => ({
    vista: 'lateral', fases: ['De pie, pies algo más abiertos que la cadera', 'Baja a la sentadilla profunda con los talones apoyados y mantén'],
    poses: [
      { h: [-2, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -80, f: -60 } },
      { h: [-22, 38], T: 64, P1: { a: [0, 8], d: 1 }, B1: { u: -30, f: 50 } },
    ],
    guias: [{ t: 'vertical', por: 'tobillo.0', alto: 20 }],
    musculos: m(['cuádriceps', 'glúteo mayor'], ['aductores', 'sóleo']),
  }),
  'mov-zancada-caminando': () => reusar('ej-zancada-atras'),
  'mov-tobillo-pared': () => ({
    vista: 'lateral', fases: ['Pie a pocos centímetros de la pared, talón apoyado', 'Lleva la rodilla hacia la pared sin levantar el talón'],
    // La pared queda a 10 cm de la punta: la rodilla llega con el tobillo flexionado unos 33°.
    props: [{ t: 'pared', x: 29, hacia: 1, alto: 176 }],
    poses: [
      { h: [-14, 91.9], T: 87, P1: { a: [0, 8], d: 1 }, P2: { a: [-52, 12], d: 1, ta: 5 }, B1: { m: [25, 128], e: -1, pa: 90 } },
      { h: [-8, 78], T: 85, P1: { a: [0, 8], d: 1 }, P2: { a: [-52, 12], d: 1, ta: 5 }, B1: { m: [25, 122], e: -1, pa: 90 } },
    ],
    guias: [{ t: 'linea', de: 'tobillo.0', a: 'rodilla.0', mas: 6 }, { t: 'vertical', por: 'tobillo.0' }],
    musculos: m(['sóleo'], ['gemelos']),
  }),
  'mov-gemelos-pared': () => ({
    vista: 'lateral', fases: ['Manos en la pared, pierna de atrás estirada y talón apoyado', 'Inclínate hacia delante hasta notar el estiramiento en la pantorrilla'],
    props: [PARED(34)],
    poses: [
      { h: [-12, 96], T: 80, P1: { a: [-36, 8], d: 1 }, P2: { a: [14, 8], d: 1 }, B1: { m: [32, 128], e: -1 } },
      { h: [-4, 90], T: 74, P1: { a: [-36, 8], d: 1 }, P2: { a: [14, 8], d: 1 }, B1: { m: [32, 122], e: -1 } },
    ],
    guias: [{ t: 'linea', de: 'cadera', a: 'tobillo.0', mas: 4 }],
    musculos: m(['gemelos'], ['sóleo']),
  }),
  'mov-cuadriceps-de-pie': () => ({
    vista: 'lateral', estatico: true, fases: ['De pie, sujeta el tobillo detrás llevando el talón al glúteo', 'Rodillas juntas y pelvis neutra; respira'],
    props: [PARED(32)],
    poses: [0, 1].map(() => ({ h: [0, 98], T: 90, P1: { t: -95, s: 95 }, P2: { a: [0, 8], d: 1 }, B1: { m: [-9, 93], e: 1 } })) as [Pose, Pose],
    guias: [{ t: 'linea', de: 'cadera', a: 'rodilla.0', mas: 4 }],
    musculos: m(['cuádriceps'], ['flexores de cadera']),
  }),
  'mov-balanceo-piernas': () => ({
    vista: 'lateral', fases: ['De pie, apoyada; la pierna libre atrás', 'Balancéala adelante con control, sin arquear la espalda'],
    poses: [
      { h: [0, 98], T: 90, P1: { t: -122, s: -126 }, P2: { a: [0, 8], d: 1 }, B1: { u: -60, f: -20 } },
      { h: [0, 98], T: 90, P1: { t: -48, s: -56 }, P2: { a: [0, 8], d: 1 }, B1: { u: -60, f: -20 } },
    ],
    musculos: m(['flexores de cadera', 'isquiotibiales'], ['glúteo mayor']),
  }),
  'mov-marcha-rodillas-altas': () => ({
    vista: 'lateral', fases: ['De pie, tronco erguido', 'Sube la rodilla hacia el pecho con el brazo contrario adelante'],
    poses: [
      { h: [0, 98], T: 90, P1: { t: -90, s: -90 }, P2: { a: [0, 8], d: 1 }, B1: { u: -95, f: -80 }, B2: { u: -85, f: -100 } },
      { h: [0, 100], T: 90, P1: { t: 6, s: -84 }, P2: { a: [0, 8], d: 1, ta: 4 }, B1: { u: -125, f: -100 }, B2: { u: -40, f: 30 } },
    ],
    musculos: m(['flexores de cadera'], ['abdominales']),
  }),
  'mov-saltitos-suaves': () => ({
    vista: 'lateral', fases: ['Rodillas blandas, peso en la parte delantera del pie', 'Rebota suave y aterriza en silencio'],
    poses: [
      { h: [-2, 95], T: 88, P1: { a: [0, 8], d: 1, ta: 3 }, B1: { u: -80, f: -50 } },
      { h: [0, 103], T: 90, P1: { a: [0, 15], d: 1, ta: 7 }, B1: { u: -80, f: -50 } },
    ],
    musculos: m(['gemelos'], ['sóleo', 'cuádriceps']),
  }),
  'mov-elevacion-talones': () => reusar('ej-gemelos-pie'),
  'mov-elevacion-talones-excentrica': () => reusar('ej-gemelos-unilateral', { fases: ['Sube de puntillas con las dos piernas', 'Baja despacio (unos 3 s) con una sola'] }),
  'mov-tibial-pared': () => reusar('ej-tibial'),
  'mov-caminata-lateral-banda': () => reusar('ej-caminata-banda'),
  'mov-isometrico-cuadriceps': () => ({
    vista: 'lateral', estatico: true, fases: ['Sentada, rodilla doblada a unos 60°, banda anclada detrás', 'Empuja la pierna hacia delante sin moverla, con esfuerzo moderado'],
    props: [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'banda', de: 'tobillo.0', a: [-30, 14] }],
    poses: [0, 1].map(() => ({ h: [0, 56], T: 96, P1: { t: -4, s: -64 }, P2: { t: -4, s: -92 }, B1: { u: -90, f: -60 } })) as [Pose, Pose],
    musculos: m(['cuádriceps']),
  }),
  'mov-plancha-rodillas': () => ({
    vista: 'lateral', estatico: true, fases: ['Antebrazos y rodillas en el suelo, cuerpo en línea de rodillas a cabeza', 'Abdomen firme, respira y mantén'],
    poses: [0, 1].map(() => ({ s: [50, 34], T: 16.5, c: -6, P1: { a: [-88, 8], rodilla: [-44, 6] }, B1: { u: -90, f: 0 } })) as [Pose, Pose],
    guias: [{ t: 'linea', de: 'rodilla.0', a: 'hombro', mas: 6 }],
    musculos: m(['abdominales'], ['glúteo mayor', 'deltoides anterior']),
  }),
  'mov-dorsal-rack': () => ({
    vista: 'lateral', fases: ['Manos en un rack a la altura de la cadera', 'Lleva la cadera atrás con los brazos estirados y deja caer el pecho'],
    props: [PARED(80, 140)],
    poses: [
      { h: [-8, 94], T: 40, P1: { a: [0, 8], d: 1 }, B1: { m: [76, 98], e: -1 } },
      { h: [-26, 88], T: 5, c: -8, P1: { a: [0, 8], d: 1 }, B1: { m: [76, 98], e: -1 } },
    ],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    musculos: m(['dorsal ancho'], ['redondo mayor']),
  }),
  'mov-mariposa': () => ({
    vista: 'frontal', fases: ['Sentada, plantas de los pies juntas y tronco erguido', 'Deja que las rodillas bajen con su propio peso'],
    poses: [
      { h: [0, 12], T: 90, P1: { a: [4, 6], rodilla: [29, 24] }, P2: { a: [-4, 6], rodilla: [-29, 24] }, B1: { m: [5, 10], codo: [17, 38] }, B2: { m: [-5, 10], codo: [-17, 38] } },
      { h: [0, 12], T: 90, P1: { a: [4, 6], rodilla: [35, 14] }, P2: { a: [-4, 6], rodilla: [-35, 14] }, B1: { m: [5, 10], codo: [17, 38] }, B2: { m: [-5, 10], codo: [-17, 38] } },
    ],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 8 }],
    musculos: m(['aductores']),
  }),
  'mov-circulos-brazos': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Brazos abajo: súbelos por delante hasta arriba del todo', 'Sigue el círculo por detrás, abriendo los brazos, hasta volver abajo; luego, al revés'],
    poses: [
      { h: [0, 98], T: 90, R: 0, c: 0, P1: { a: [0, 8], d: 1 }, B1: { u: -88, f: -84, re: 0 } },
      { h: [0, 98], T: 90, R: 0, c: 0, P1: { a: [0, 8], d: 1 }, B1: { u: 272, f: 276, re: 0 } },
    ],
    media: { h: [0, 98], T: 91, R: -8, c: -2, P1: { a: [0, 8], d: 1 }, B1: { u: 88, f: 92, re: 0 } },
    claves: ['Círculo grande y lento, sin dolor', 'Costillas abajo: el brazo sube sin arquear la espalda', 'Si arriba molesta, haz el círculo más pequeño'],
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      poses: [
        { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: -84, f: -82 }, B2: IZQ(-84, -82) },
        { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: -84, f: -82 }, B2: IZQ(-84, -82) },
      ],
      media: { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: 80, f: 86 }, B2: IZQ(80, 86) },
      claves: ['El omóplato gira hacia arriba con el brazo y vuelve con él'],
    },
    musculos: m(['deltoides'], ['trapecio superior', 'trapecio inferior', 'serrato']),
  }),
  'mov-deslizamientos-pared': () => ({
    vista: 'frontal', fases: ['De espaldas a la pared, brazos en «W»', 'Desliza los brazos hacia arriba sin despegarlos de la pared'],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: -30, f: 88 }, B2: IZQ(-30, 88) },
      { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: 52, f: 70 }, B2: IZQ(52, 70) },
    ],
    musculos: m(['trapecio inferior'], ['deltoides', 'trapecio medio']),
  }),
  'mov-retraccion-escapular-banda': () => ({
    vista: 'frontal', fases: ['Brazos al frente sujetando la banda', 'Lleva las manos hacia la cara abriendo los codos y juntando los omóplatos'],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: -6, f: -6, z: 0.14 }, B2: { u: 186, f: 186, z: 0.14 } },
      { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: 2, f: 148 }, B2: IZQ(2, 148) },
    ],
    musculos: m(['romboides', 'trapecio medio'], ['deltoides posterior']),
  }),
  'mov-rotacion-externa-banda': () => reusar('ej-rotacion-externa-banda'),
};

/** Dibujo de una entrada de prehab, o null si no tiene. */
export function ejecucionDeMovilidad(id: string): Ejecucion | null {
  return DIBUJOS[id]?.() ?? null;
}

export const IDS_PREHAB_CON_DIBUJO = Object.keys(DIBUJOS);
