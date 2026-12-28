import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose } from '../figura';

/** Tren superior. Alturas en cm; la muñeca es lo que se coloca y el puño agarra 6 cm más allá. */

const espejo = (u: number, f: number) => ({ u: 180 - u, f: 180 - f });
const DE_PIE_F = { h: [0, 98] as [number, number], T: 90, P1: { a: [9, 8] as [number, number], d: 1 as const }, P2: { a: [-9, 8] as [number, number], d: -1 as const } };

/** Sentada de espaldas, con los brazos dados tal como se proyectan. */
const sentadaAtras = (codo: [number, number], mano: [number, number], esc: { es: number; re: number }): Pose => ({
  h: [0, 56], T: 90, P1: { a: [12, 8], rodilla: [12, 52] }, P2: { a: [-12, 8], rodilla: [-12, 52] },
  B1: { m: mano, codo, ...esc }, B2: { m: [-mano[0], mano[1]], codo: [-codo[0], codo[1]], ...esc },
});

const JALON_PROPS: Prop[] = [
  { t: 'torre', x: 62, polea: [16, 214], alto: 216 },
  { t: 'banco', x: [-20, 14], h: 48 },
  { t: 'linea', de: [62, 74], a: [40, 74], ancho: 4, rol: 'estructura' },
  { t: 'rodillo', seg: 'muslo', k: 0.72, lado: 12, r: 5 },
  { t: 'cable', a: [16, 210] },
  { t: 'agarre' },
];

export const SUPERIOR: Record<string, Ejecucion> = {
  'ej-jalon': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Brazos largos: los omóplatos suben y giran con ellos', 'Primero bajan los omóplatos; luego los codos llevan la barra a la parte alta del pecho'],
    props: JALON_PROPS,
    poses: [
      { h: [0, 56], T: 94, R: 7, Rc: 0.65, c: 2, P1: { t: -3, s: -92 }, B1: { m: [12, 167], e: -1, es: 1.2, re: -1 } },
      { h: [0, 56], T: 107, R: -22, Rc: 0.7, c: -4, P1: { t: -3, s: -92 }, B1: { m: [6, 107], e: -1, es: -1.8, re: 2.6 } },
    ],
    claves: ['Hombros lejos de las orejas antes de doblar los codos', 'Te inclinas un poco atrás una vez, sin balancearte'],
    ajustes: [
      { texto: 'Rodillos de los muslos: bájalos hasta que sujeten firme la parte alta de los muslos.', ancla: { seg: 'muslo', k: 0.72, lado: 12 }, d: [18, 20] },
      { texto: 'Barra con agarre prono (nudillos arriba), un poco más abierto que los hombros.', ancla: { seg: 'antebrazo', k: 1.2 }, d: [24, 4] },
      { texto: 'Pecho arriba y tronco apenas inclinado hacia atrás: la barra baja hasta la parte alta del pecho.', ancla: { seg: 'tronco', k: 0.6, lado: 9 }, d: [-24, -4] },
    ],
    agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Una vez y media el ancho de los hombros, con el pulgar rodeando la barra.' },
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'barra', en: 'mano', ancho: 52, lisa: true, detras: true }, { t: 'cable', a: [0, 214], de: 'barra', detras: true }],
      poses: [
        sentadaAtras([29, 142], [36, 167], { es: 1, re: -0.6 }),
        sentadaAtras([33, 87], [37, 108], { es: -2, re: 2.8 }),
      ],
      claves: ['Arriba los omóplatos giran hacia fuera; abajo, bajan y se juntan', 'Antebrazos casi verticales'],
    },
  },
  'ej-elevaciones-laterales': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Brazos a los lados, codos apenas doblados', 'Sube hasta la altura de los hombros, algo por delante del cuerpo'],
    props: [{ t: 'mancuerna' }],
    poses: [
      { ...DE_PIE_F, B1: { u: -82, f: -78 }, B2: espejo(-82, -78) },
      { ...DE_PIE_F, B1: { u: -4, f: 4 }, B2: espejo(-4, 4) },
    ],
    claves: ['El codo sube a la vez que la mano', 'Cuello largo: el hombro no se encoge'],
    ajustes: [
      { texto: 'Una mancuerna en cada mano, con las palmas hacia el cuerpo al empezar.', ancla: { seg: 'antebrazo', k: 1, i: 0 }, d: [20, -20] },
      { texto: 'Sube hasta la altura de los hombros, no más arriba, sin encoger el cuello.', ancla: { seg: 'brazo', k: 0.6, i: 0 }, d: [20, 20] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Mancuernas a los lados de los muslos al empezar.' },
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      props: [{ t: 'mancuerna' }],
      poses: [
        { ...DE_PIE_F, B1: { u: -82, f: -78 }, B2: espejo(-82, -78) },
        { ...DE_PIE_F, B1: { u: -4, f: 4 }, B2: espejo(-4, 4) },
      ],
      claves: ['El omóplato gira hacia arriba acompañando al brazo: es normal, no lo frenes'],
    },
  },
  'ej-curl-martillo': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Brazos largos, palmas enfrentadas', 'Dobla el codo sin que se vaya adelante y baja despacio'],
    props: [{ t: 'mancuerna', largo: true }],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -92, f: -80 } },
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -88, f: 52 } },
    ],
    guias: [{ t: 'vertical', por: 'codo.0', alto: 16 }, { t: 'angulo', vertice: 'codo.0', a: 'hombro.0', b: 'mano.0', r: 9 }],
    claves: ['Codo quieto junto a las costillas', 'Muñeca recta y pulgar arriba', 'Sin echar el tronco atrás'],
    ajustes: [
      { texto: 'Mancuerna con agarre neutro: el pulgar mira al techo durante todo el recorrido.', ancla: { seg: 'antebrazo', k: 1.2 }, d: [24, 2] },
      { texto: 'Rodillas sueltas y peso repartido en los dos pies.', ancla: { seg: 'pierna', k: 0, lado: 3 }, d: [24, 8] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Una en cada mano, palmas enfrentadas.' },
  },
};
