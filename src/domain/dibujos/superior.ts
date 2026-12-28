import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';

/** Tren superior. Alturas en cm; la muñeca es lo que se coloca y el puño agarra 6 cm más allá. */

const espejo = (u: number, f: number) => ({ u: 180 - u, f: 180 - f });
const DE_PIE_F = { h: [0, 98] as [number, number], T: 90, P1: { a: [9, 8] as [number, number], d: 1 as const }, P2: { a: [-9, 8] as [number, number], d: -1 as const } };

/** Sentada de espaldas, con los brazos dados tal como se proyectan. */
const sentadaAtras = (codo: [number, number], mano: [number, number], esc: { es: number; re: number }): Pose => ({
  h: [0, 56], T: 90, P1: { a: [12, 8], rodilla: [12, 52] }, P2: { a: [-12, 8], rodilla: [-12, 52] },
  B1: { m: mano, codo, ...esc }, B2: { m: [-mano[0], mano[1]], codo: [-codo[0], codo[1]], ...esc },
});

/** Colgada de espaldas con los pies en un banco: las manos no se mueven y el cuerpo sube lo que bajan los omóplatos. */
const colgadaAtras = (cad: number, es: number): Pose => ({
  h: [0, cad], T: 90, P1: { a: [9, 46], rodilla: [11, 78 + (cad - 108.6) * 0.5] }, P2: { a: [-9, 46], rodilla: [-11, 78 + (cad - 108.6) * 0.5] },
  B1: { m: [24, 226], e: -1, es }, B2: { m: [-24, 226], e: 1, es },
});

const JALON_PROPS: Prop[] = [
  { t: 'torre', x: 62, polea: [16, 214], alto: 216 },
  { t: 'banco', x: [-20, 14], h: 48 },
  { t: 'linea', de: [62, 74], a: [40, 74], ancho: 4, rol: 'estructura' },
  { t: 'rodillo', seg: 'muslo', k: 0.72, lado: 12, r: 5 },
  { t: 'cable', a: [16, 210] },
  { t: 'agarre' },
];

/** De rodillas junto al banco, con el antebrazo apoyado: solo se mueve la mano. */
export const munecaEnBanco = (mu: number): Pose => ({
  h: [-22, 34], T: 62, R: 12, Rc: 0.6, c: -6, P1: { a: [-29, 8], rodilla: [15, 7] }, P2: { a: [-31, 8], rodilla: [13, 7] },
  B1: { codo: [20, 60], m: [46, 56], mu }, B2: { codo: [16, 60], m: [30, 55] },
});

/** Press sentado: los omóplatos van juntos con las asas en el pecho y ceden apenas al estirar. */
export const pressSentado = (m: Vec, codo: Vec | null, re: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 56], T: 94, R: -6, Rc: 0.7, pv: 0, c: 0, P1: { t: -5, s: -90 }, B1: { m, e: -1, es: -0.8, re, ...(codo ? { codo } : {}) }, ...mas,
});
export const PRESS_PROPS: Prop[] = [{ t: 'banco', x: [-26, 12], h: 48 }, { t: 'linea', de: [-16, 52], a: [-24, 134], ancho: 6 }, { t: 'asa', pivote: [-36, 110], r: 3.4 }];
/** De frente, sentada: las asas vienen hacia quien mira, así que el antebrazo se ve corto. */
const pressFrente = (codo: Vec, m: Vec): Pose => ({
  h: [0, 56], T: 90, P1: { a: [14, 8], rodilla: [14, 50] }, P2: { a: [-14, 8], rodilla: [-14, 50] },
  B1: { codo, m, es: -0.6 }, B2: { codo: [-codo[0], codo[1]], m: [-m[0], m[1]], es: -0.6 },
});
/** Remo con el pecho apoyado: el tronco no se mueve de la almohadilla. */
export const remoApoyado = (m: Vec, es: number, re: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 56], T: 84, R: 3, Rc: 0.7, pv: 0, c: 0, P1: { a: [46, 20], d: 1, fp: -8 }, B1: { m, e: -1, es, re }, ...mas,
});
export const APOYO_PROPS: Prop[] = [
  { t: 'banco', x: [-20, 14], h: 48 }, { t: 'linea', de: [62, 8], a: [27, 92], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [19, 78], a: [23, 112], ancho: 8 },
  { t: 'placa', ang: 12 }, { t: 'asa', pivote: [84, 30], r: 3.4 },
];
/** Tríceps en polea alta: el brazo queda quieto y solo gira el antebrazo. */
export const triceps = (u: number, f: number, mas: Partial<Pose> = {}): Pose => ({ h: [-4, 97.5], T: 84, R: 4, Rc: 0.5, pv: 2, c: 0, P1: { a: [0, 8], d: 1 }, B1: { u, f, es: -0.8 }, ...mas });
export const TRICEPS_PROPS: Prop[] = [{ t: 'torre', x: 62, polea: [36, 214], alto: 216 }, { t: 'cable', a: [36, 210] }, { t: 'agarre' }];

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
    vista: 'lateral', titulo: 'Vista lateral', cerca: [[-46, 72], [80, 190]],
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
      { texto: 'De pie, rodillas sueltas y abdomen firme: el tronco no se mueve.', ancla: { seg: 'tronco', k: 0.4, lado: -8 }, d: [-20, 4] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Una en cada mano, palmas enfrentadas.' },
  },
  'ej-curl-biceps': {
    vista: 'lateral', titulo: 'Vista lateral', cerca: [[-46, 72], [80, 190]],
    fases: ['Brazos largos, palmas hacia delante', 'Dobla el codo sin que se vaya adelante y baja despacio'],
    props: [{ t: 'mancuerna', hueca: true }],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -92, f: -78 } },
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -88, f: 52 } },
    ],
    guias: [{ t: 'vertical', por: 'codo.0', alto: 16 }, { t: 'angulo', vertice: 'codo.0', a: 'hombro.0', b: 'mano.0', r: 9 }],
    claves: ['Codo quieto junto a las costillas', 'Los nudillos siguen la línea del antebrazo', 'Baja despacio, sin soltar el peso al final'],
    ajustes: [
      { texto: 'Mancuernas con la palma hacia arriba; agárralas por el centro.', ancla: { seg: 'antebrazo', k: 1.2 }, d: [24, 2] },
      { texto: 'De pie, rodillas sueltas y abdomen firme: el tronco no se mueve.', ancla: { seg: 'tronco', k: 0.4, lado: -8 }, d: [-20, 4] },
    ],
    agarre: { orientacion: 'supino', ancho: 'hombros', con: 'mancuernas', texto: 'Una en cada mano, palmas hacia arriba.' },
  },
  'ej-curl-biceps-polea': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Brazos largos, el cable tira hacia abajo y adelante', 'Dobla el codo sin que se vaya adelante y baja despacio'],
    props: [{ t: 'torre', x: 74, polea: [60, 12], alto: 150 }, { t: 'cable', a: [60, 12] }, { t: 'agarre' }],
    poses: [
      { h: [0, 98], T: 92, P1: { a: [0, 8], d: 1 }, B1: { u: -92, f: -72 } },
      { h: [0, 98], T: 93, P1: { a: [0, 8], d: 1 }, B1: { u: -88, f: 48 } },
    ],
    guias: [{ t: 'vertical', por: 'codo.0', alto: 16 }, { t: 'angulo', vertice: 'codo.0', a: 'hombro.0', b: 'mano.0', r: 9 }],
    claves: ['Codo quieto junto a las costillas', 'Los nudillos siguen la línea del antebrazo', 'El cable tira también arriba: no sueltes la tensión'],
    ajustes: [
      { texto: 'Un paso atrás de la polea, para que el cable tire desde abajo y desde delante.', ancla: { seg: 'pierna', k: 0.6, lado: 3 }, d: [20, 8] },
    ],
    agarre: { orientacion: 'supino', ancho: 'hombros', con: 'barra', texto: 'Palmas hacia arriba, al ancho de los hombros.' },
  },
  'ej-curl-concentrado': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Brazo largo, con el codo apoyado en la cara interna del muslo', 'Dobla el codo sin despegarlo del muslo y baja despacio'],
    props: [{ t: 'banco', x: [-24, 14], h: 46 }, { t: 'mancuerna', hueca: true, i: 0 }],
    poses: [
      { h: [0, 54], T: 52, R: 10, Rc: 0.6, c: -10, P1: { a: [44, 8], d: 1 }, P2: { a: [36, 8], d: 1 }, B1: { u: -93, f: -80 }, B2: { m: [46, 60], e: -1 } },
      { h: [0, 54], T: 52, R: 10, Rc: 0.6, c: -10, P1: { a: [44, 8], d: 1 }, P2: { a: [36, 8], d: 1 }, B1: { u: -93, f: 58 }, B2: { m: [46, 60], e: -1 } },
    ],
    guias: [{ t: 'angulo', vertice: 'codo.0', a: 'hombro.0', b: 'mano.0', r: 9 }],
    claves: ['El codo no se despega del muslo', 'Los nudillos siguen la línea del antebrazo', 'El tronco se queda quieto'],
    agarre: { orientacion: 'supino', ancho: 'estrecho', con: 'mancuernas', una: true, texto: 'Palma hacia arriba.' },
  },
  'ej-remo-polea': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Brazos largos: los omóplatos se separan y van hacia delante', 'Junta los omóplatos y lleva los codos atrás, hasta el costado'],
    props: [
      { t: 'torre', x: 132, polea: [118, 82], alto: 150 },
      { t: 'banco', x: [-24, 14], h: 48 }, { t: 'placa', ang: -28 },
      { t: 'cable', a: [118, 82] }, { t: 'agarre' },
    ],
    poses: [
      { h: [0, 56], T: 83, R: 16, Rc: 0.75, c: 4, P1: { a: [80, 36], d: 1, fp: -12 }, B1: { m: [60, 97], e: -1, es: 0.6, re: -3 } },
      { h: [0, 56], T: 95, R: -14, Rc: 0.72, c: -3, P1: { a: [80, 36], d: 1, fp: -12 }, B1: { m: [17, 88], e: -1, es: -1.4, re: 2.6 } },
    ],
    claves: ['El codo para al llegar al costado: no lo lleves mucho más atrás', 'La cadera no se mueve; solo se abre el pecho', 'Muñeca recta, en línea con el antebrazo'],
    ajustes: [
      { texto: 'Pies en la plataforma, con las rodillas apenas flexionadas (nunca bloqueadas).', ancla: { seg: 'pierna', k: 1 }, d: [10, 24] },
      { texto: 'Agarre neutro (triángulo): palmas enfrentadas y codos cerca del cuerpo.', ancla: { seg: 'antebrazo', k: 1.2 }, d: [4, -22] },
      { texto: 'Aguanta 1 segundo con los omóplatos juntos antes de volver.', ancla: { seg: 'tronco', k: 0.8, lado: 9 }, d: [-22, -8] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'triangulo', texto: 'Las dos manos en el triángulo, con los pulgares hacia arriba.' },
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'agarre', oculto: true }],
      poses: [
        sentadaAtras([17, 99], [8, 96], { es: 0.6, re: -2.8 }),
        sentadaAtras([25, 86], [13, 85], { es: -1.4, re: 3 }),
      ],
      claves: ['Al estirar, los omóplatos se separan; al tirar, se juntan', 'Hombros abajo, sin encogerlos'],
    },
  },
  'ej-face-pull': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Brazos largos a la altura de la cara', 'Abre los codos y lleva la cuerda hacia las orejas, con las manos hacia arriba'],
    props: [{ t: 'torre', x: 112, polea: [100, 168], alto: 190 }, { t: 'cable', a: [100, 168] }, { t: 'agarre' }],
    poses: [
      { h: [-4, 97], T: 91, R: 8, Rc: 0.75, P1: { a: [6, 8], d: 1 }, P2: { a: [-14, 8], d: 1 }, B1: { m: [47, 161], codo: [23, 154], re: -2.4 } },
      { h: [-6, 97], T: 94, R: -9, Rc: 0.72, P1: { a: [6, 8], d: 1 }, P2: { a: [-14, 8], d: 1 }, B1: { m: [7, 171], codo: [-9, 153], re: 2.2, es: -1.2 } },
    ],
    claves: ['Codos a la altura del hombro, no más arriba', 'Al final, las manos quedan más altas que los codos', 'Costillas abajo: no te eches atrás'],
    ajustes: [
      { texto: 'Polea a la altura de la cara, con la cuerda.', ancla: { seg: 'antebrazo', k: 1.25 }, d: [26, -14] },
      { texto: 'Un pie algo adelante para no perder el equilibrio.', ancla: { seg: 'pierna', k: 0.9 }, d: [24, 0] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'cuerda', texto: 'Una punta de la cuerda en cada mano, con los pulgares hacia ti.' },
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      props: [{ t: 'cable', a: [0, 168], i: 0, detras: true }, { t: 'cable', a: [0, 168], i: 1, detras: true }, { t: 'agarre', oculto: true }],
      poses: [
        { ...DE_PIE_F, B1: { m: [9, 161], codo: [21, 154], re: -2.4 }, B2: { m: [-9, 161], codo: [-21, 154], re: -2.4 } },
        { ...DE_PIE_F, B1: { m: [34, 176], codo: [42, 153], re: 2.6, es: -1.4 }, B2: { m: [-34, 176], codo: [-42, 153], re: 2.6, es: -1.4 } },
      ],
      claves: ['Primero se juntan los omóplatos, luego giran los brazos', 'Cuello largo'],
    },
  },
  'ej-rotacion-externa-banda': {
    vista: 'frontal', titulo: 'De pie, en polea',
    fases: ['Codo al costado y doblado a 90°, mano delante del abdomen', 'Gira el antebrazo hacia fuera, sin mover el codo, y vuelve despacio'],
    props: [{ t: 'torre', x: -62, polea: [-50, 128], alto: 170 }, { t: 'cable', a: [-50, 128] }, { t: 'agarre', i: 0 }],
    poses: [
      { ...DE_PIE_F, B1: { m: [2, 123], codo: [20, 127], re: 0 }, B2: { u: -100, f: -92 } },
      { ...DE_PIE_F, B1: { m: [39, 124], codo: [20, 127], re: 0.8 }, B2: { u: -100, f: -92 } },
    ],
    media: { ...DE_PIE_F, B1: { m: [21, 117], codo: [20, 127], re: 0.4 }, B2: { u: -100, f: -92 } },
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'banda', una: true, texto: 'Pulgar hacia arriba y muñeca recta, en línea con el antebrazo. Con mancuerna, el mismo agarre.' },
    guias: [{ t: 'vertical', por: 'codo.0', alto: 14 }],
    claves: ['El codo no se separa del costado: puedes sujetar ahí una toalla doblada', 'Muñeca recta: gira el hombro, no la mano', 'Poco peso y vuelta lenta'],
    ajustes: [
      { texto: 'Polea a la altura del codo, al otro lado del cuerpo.', ancla: { seg: 'antebrazo', k: 1.2, i: 0 }, d: [16, 22] },
    ],
    control: {
      titulo: 'En casa: tumbada de lado, con mancuerna', vista: 'frontal',
      props: [{ t: 'colchoneta', x: [-112, 100] }, { t: 'mancuerna', i: 0 }],
      poses: [
        { h: [0, 19], T: 175, P1: { a: [84, 15], rodilla: [44, 26] }, P2: { a: [84, 5], rodilla: [44, 9] }, B1: { m: [-22, 22], codo: [-28, 40], re: 0 }, B2: { u: 178, f: 180 } },
        { h: [0, 19], T: 175, P1: { a: [84, 15], rodilla: [44, 26] }, P2: { a: [84, 5], rodilla: [44, 9] }, B1: { m: [-23, 57], codo: [-28, 40], re: 0.8 }, B2: { u: 178, f: 180 } },
      ],
      media: { h: [0, 19], T: 175, P1: { a: [84, 15], rodilla: [44, 26] }, P2: { a: [84, 5], rodilla: [44, 9] }, B1: { m: [-18, 40], codo: [-28, 40], re: 0.4 }, B2: { u: 178, f: 180 } },
      claves: ['Codo apoyado en el costado, cabeza sobre el brazo de abajo', 'Sube hasta que el antebrazo pase la horizontal'],
    },
  },
  'colgada con retraccion escapular': {
    vista: 'frontal', titulo: 'Vista posterior: escápulas', espalda: true,
    fases: ['Brazos estirados: los omóplatos suben con ellos', 'Sin doblar los codos, baja los omóplatos: el cuerpo sube unos centímetros'],
    props: [{ t: 'linea', de: [-62, 232], a: [62, 232], ancho: 3.6, rol: 'estructura' }, { t: 'banco', x: [-24, 24], h: 38 }, { t: 'agarre', oculto: true }],
    agarre: { orientacion: 'prono', ancho: 'hombros', con: 'barra', texto: 'Algo más abiertas que los hombros, con el pulgar rodeando la barra.' },
    poses: [colgadaAtras(108.6, 3), colgadaAtras(114.4, -2.8)],
    claves: ['Los codos no se doblan: solo se mueven los omóplatos', 'Las orejas se alejan de los hombros', 'Los pies ayudan todo lo que haga falta'],
    control: {
      titulo: 'Vista lateral', vista: 'lateral',
      props: [{ t: 'banco', x: [-8, 44], h: 38 }, { t: 'agarre' }],
      poses: [
        { h: [-2, 108.6], T: 90, R: 4, c: 6, P1: { a: [12, 46], d: 1, fp: -38 }, B1: { m: [1, 226], e: -1, es: 3 } },
        { h: [-3, 114.4], T: 92, R: -10, Rc: 0.75, c: -2, P1: { a: [12, 46], d: 1, fp: -38 }, B1: { m: [1, 226], e: -1, es: -2.8, re: 1 } },
      ],
      claves: ['Pies en el banco para descargar peso', 'El pecho se abre un poco, sin arquear la lumbar'],
    },
  },
  'ej-extension-muneca': {
    vista: 'lateral', titulo: 'De cerca', cerca: [[4, 28], [76, 86]],
    fases: ['Antebrazo apoyado, palma hacia abajo: la mano cuelga fuera del banco', 'Sube los nudillos sin despegar el antebrazo y baja en 3 segundos'],
    props: [{ t: 'banco', x: [12, 45], h: 50 }, { t: 'mancuerna', hueca: true, i: 0, r: 3.6 }],
    poses: [munecaEnBanco(-62), munecaEnBanco(38)],
    media: munecaEnBanco(-8),
    claves: ['Solo se mueve la muñeca', 'Peso ligero: la bajada lenta es lo que cuenta', 'Los nudillos suben rectos, sin irse hacia el pulgar ni hacia el meñique'],
    control: {
      titulo: 'Colocación', vista: 'lateral',
      props: [{ t: 'banco', x: [12, 45], h: 50 }, { t: 'mancuerna', hueca: true, i: 0, r: 3.6 }],
      poses: [munecaEnBanco(-62), munecaEnBanco(38)],
      claves: ['La muñeca queda justo fuera del borde', 'También vale con el antebrazo sobre tu muslo'],
    },
    agarre: { orientacion: 'prono', ancho: 'hombros', con: 'mancuernas', una: true, texto: 'Palma hacia abajo, mango en el centro de la mano.' },
  },
  'ej-press-pecho-maquina': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Asas a la altura del pecho, codos a la línea del cuerpo y omóplatos juntos', 'Empuja al frente sin bloquear los codos ni despegar los hombros'],
    props: PRESS_PROPS,
    poses: [pressSentado([22, 105], [-1, 97], 2), pressSentado([50, 107], [27, 102], -0.4)],
    claves: ['Los codos no pasan por detrás del cuerpo', 'Muñeca recta, encima de la línea del antebrazo', 'Vuelve en 2 o 3 segundos'],
    ajustes: [
      { texto: 'Sube o baja el asiento hasta que las asas queden a la altura del pecho (línea de las axilas).', ancla: { seg: 'antebrazo', k: 1 }, d: [14, 22] },
      { texto: 'Espalda pegada al respaldo, con los omóplatos hacia atrás y abajo.', ancla: { seg: 'tronco', k: 0.65, lado: 9 }, d: [-20, 14] },
      { texto: 'Si la máquina tiene tope de inicio, ponlo donde los codos queden a la línea del cuerpo.', ancla: { seg: 'brazo', k: 0.9 }, d: [4, -24] },
    ],
    agarre: { orientacion: 'prono', ancho: 'ancho', con: 'asas', texto: 'Asas a la anchura del pecho, con las muñecas alineadas con los antebrazos.' },
    control: {
      titulo: 'De frente: codos en flecha', vista: 'frontal', props: [{ t: 'banco', x: [-18, 18], h: 48 }, { t: 'asa', r: 3.4 }],
      poses: [pressFrente([34, 92], [31, 105]), pressFrente([25, 105], [20, 107])],
      claves: ['Codos a medio camino entre pegados y abiertos en T', 'Los dos lados empujan igual'],
    },
  },
  'ej-remo-pecho-apoyado': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Pecho en el apoyo y brazos largos: los omóplatos se separan', 'Junta los omóplatos y lleva los codos atrás, sin soltar el apoyo'],
    props: APOYO_PROPS,
    poses: [remoApoyado([57, 98], 0.6, -3), remoApoyado([22, 90], -1.4, 2.6)],
    claves: ['El pecho no se despega: así descansa la zona lumbar', 'Primero los omóplatos, luego los codos', 'Cuello largo'],
    ajustes: [
      { texto: 'Altura del asiento: el apoyo queda en el pecho, por debajo de las clavículas.', ancla: { seg: 'tronco', k: 0.75, lado: -12 }, d: [26, 20] },
      { texto: 'Acerca o aleja el apoyo hasta que llegues a las asas con los brazos estirados.', ancla: { seg: 'antebrazo', k: 1.1 }, d: [18, -20] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'asas', texto: 'Palmas enfrentadas, codos cerca del cuerpo.' },
    control: {
      titulo: 'Por detrás: omóplatos', vista: 'frontal', espalda: true, props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'agarre', oculto: true }],
      poses: [sentadaAtras([18, 100], [11, 97], { es: 0.6, re: -2.8 }), sentadaAtras([26, 88], [15, 88], { es: -1.4, re: 3 })],
      claves: ['Al estirar se separan; al tirar se juntan y bajan'],
    },
  },
  'ej-aperturas-posteriores': {
    vista: 'frontal', titulo: 'Vista posterior', espalda: true,
    fases: ['Pecho apoyado, brazos al frente a la altura de los hombros', 'Abre hasta la línea de los hombros, con los codos apenas doblados'],
    props: [{ t: 'banco', x: [-20, 20], h: 45 }, { t: 'asa', r: 3.4 }],
    poses: [
      { h: [0, 52], T: 90, P1: { a: [16, 8], rodilla: [17, 50] }, P2: { a: [-16, 8], rodilla: [-17, 50] }, B1: { codo: [20, 108], m: [15, 109], es: 0, re: -2.8 }, B2: { codo: [-20, 108], m: [-15, 109], es: 0, re: -2.8 } },
      { h: [0, 52], T: 90, P1: { a: [16, 8], rodilla: [17, 50] }, P2: { a: [-16, 8], rodilla: [-17, 50] }, B1: { codo: [43, 107], m: [67, 108], es: -1, re: 1.6 }, B2: { codo: [-43, 107], m: [-67, 108], es: -1, re: 1.6 } },
    ],
    claves: ['Piensa en separar las manos, no en juntar la espalda', 'Hombros lejos de las orejas', 'Para en la línea de los hombros'],
    ajustes: [
      { texto: 'Asiento a la altura en que las asas quedan frente a los hombros.', ancla: { seg: 'tronco', k: 0.6 }, d: [-34, 20] },
      { texto: 'Palmas enfrentadas o hacia abajo, y codos apenas doblados.', ancla: { seg: 'antebrazo', k: 1, i: 0 }, d: [14, -24] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'ancho', con: 'asas', texto: 'Asas a la altura de los hombros; empuja con los codos, no con las manos.' },
  },
  'ej-triceps-polea': {
    vista: 'lateral', titulo: 'Vista lateral', cerca: [[-50, 62], [84, 196]],
    fases: ['Codos junto a las costillas y antebrazos arriba', 'Estira los codos hacia abajo; con cuerda, separa las manos al final'],
    props: TRICEPS_PROPS,
    poses: [triceps(-95, 42), triceps(-93, -84)],
    guias: [{ t: 'vertical', por: 'codo.0', alto: 16 }],
    claves: ['El codo no se mueve: solo gira el antebrazo', 'Tronco apenas inclinado y quieto', 'Sube despacio hasta un poco más de 90°'],
    ajustes: [
      { texto: 'Un paso atrás de la polea, con el cable cerca de la cara.', ancla: { seg: 'tronco', k: 0.9, lado: -8 }, d: [-26, 10] },
    ],
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'cuerda', texto: 'Palmas enfrentadas en la cuerda, muñecas rectas.' },
  },
};
