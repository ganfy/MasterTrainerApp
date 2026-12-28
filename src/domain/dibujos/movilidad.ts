import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';
import { MOVILIDAD_CLASICA } from './clasicos';
import { MOVILIDAD_2 } from './movilidad2';
import { PIERNA } from './pierna';

/** Prehab con dibujo propio. */
const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });

/** Open book visto desde arriba, tumbada de lado con la cabeza a la izquierda: el brazo de arriba pasa por encima del pecho y se ve cada vez más corto hasta caer al otro lado. */
const libro = (mano: Vec, codo: Vec, R: number, c: number, re: number): Pose => ({
  h: [0, 82], T: 180, R, Rc: 0.75, c, P1: { t: 84, s: -6, fp: 20 }, P2: { t: 90, s: 0, fp: 20 },
  B1: { m: mano, codo, re }, B2: { u: 90, f: 90, re: -1 },
});
export const paredF = (u: Vec, mano: Vec, es: number, re: number): Pose => ({
  h: [0, 98], T: 90, P1: { a: [10, 8], d: 1 }, P2: { a: [-10, 8], d: -1 },
  B1: { codo: u, m: mano, es, re }, B2: { codo: [-u[0], u[1]], m: [-mano[0], mano[1]], es, re },
});
const SENTADA: Pose = { h: [0, 54], T: 91, pv: 2, P1: { a: [44, 8], d: 1 }, P2: { a: [40, 8], d: 1 }, B1: { m: [34, 60], e: -1 } };

/** Balanceo de una pierna, con una mano en el rack: solo se mueve la cadera. */
export const balancea = (t: number, s: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 98], T: 90, R: 3, Rc: 0.5, pv: 0, c: 0, P1: { t, s, fp: 10 }, P2: { a: [0, 8], d: 1 }, B1: { u: -82, f: -58 }, B2: { m: [32, 122], e: -1 }, ...mas,
});
export const RACK: Prop[] = [{ t: 'linea', de: [38, 0], a: [38, 178], ancho: 5, rol: 'estructura' }];
/** Marcha en el sitio: `k` = 1, arriba la rodilla cercana; −1, la otra. */
export const marcha = (k: 1 | -1, mas: Partial<Pose> = {}): Pose => {
  const arriba = { t: 2, s: -88, fp: -6 }, apoyo = { t: -90, s: -90, fp: 0 }, delante = { u: -52, f: 44 }, detras = { u: -122, f: -26 };
  return { h: [0, 98], T: 90, R: 5, Rc: 0.4, pv: 3, c: 0, ...(k > 0 ? { P1: arriba, P2: apoyo, B1: detras, B2: delante } : { P1: apoyo, P2: arriba, B1: delante, B2: detras }), ...mas };
};
/** Isquios boca arriba: la pierna sube estirada con la banda en la planta. */
export const isquios = (g: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 10], T: 180, R: 0, Rc: 0.25, pv: 0, c: 0, P1: { t: g, s: g + 3, fp: -8 }, P2: { t: 0, s: 0, fp: 8 }, B1: { m: [-24, 34 + g * 0.06], e: -1 }, ...mas,
});
export const ISQUIOS_PROPS: Prop[] = [{ t: 'colchoneta', x: [-86, 100] }, { t: 'banda', de: 'tobillo.0', a: 'mano.0' }];
/** Saltitos: `alto`, cm que se despegan los pies; `rod`, cuánto ceden las rodillas. */
export const saltito = (alto: number, rod: number, mas: Partial<Pose> = {}): Pose => {
  const q = Math.PI / 180, ta = alto > 0 ? 9 : 5, tob: Vec = [1 + ta * 0.4, 8 + alto + ta * 0.62], t = -90 + rod * 0.52, s = -90 - rod * 0.48;
  return { h: [tob[0] - 44 * Math.cos(s * q) - 46 * Math.cos(t * q), tob[1] - 44 * Math.sin(s * q) - 46 * Math.sin(t * q)], T: 90 - rod * 0.26, R: 4 + rod * 0.1, Rc: 0.5, pv: 0, P1: { a: tob, d: 1, ta: alto > 0 ? 0 : ta, ...(alto > 0 ? { fp: 24 } : {}) }, B1: { u: -78, f: -28 }, ...mas };
};
const paso = (k: 1 | -1): Pose => {
  const delante = { a: [27, 9] as Vec, d: 1 as const, pu: 5 }, detras = { a: [-31, 13] as Vec, d: 1 as const, ta: 9 }, bd = { u: -66, f: -26 }, ba = { u: -118, f: -66 };
  return { h: [0, 94], T: 87, R: 4, Rc: 0.6, c: 0, ...(k > 0 ? { P1: delante, P2: detras, B1: ba, B2: bd } : { P1: detras, P2: delante, B1: bd, B2: ba }) };
};

export const MOVILIDAD: Record<string, () => Ejecucion> = {
  ...MOVILIDAD_CLASICA,
  ...MOVILIDAD_2,
  'mov-open-book': () => ({
    vista: 'lateral', titulo: 'Vista desde arriba', cerca: [[-108, 6], [72, 160]],
    fases: ['De lado, rodillas dobladas y juntas, brazos al frente con las palmas unidas', 'Abre el brazo de arriba como la tapa de un libro; la mirada sigue a la mano'],
    props: [{ t: 'linea', de: [-104, 82], a: [66, 82], ancho: 92, rol: 'estructura' }],
    poses: [libro([-52, 136], [-54, 110], 10, 6, -2), libro([-56, 29], [-56, 55], -10, -8, 3)],
    media: libro([-54, 85], [-55, 84], 0, 0, 0),
    claves: ['Las rodillas no se separan: la pelvis se queda quieta', 'Gira el pecho, no solo el brazo', 'Suelta el aire al abrir y para donde el hombro no moleste'],
    ajustes: [
      { texto: 'Rodillas y caderas dobladas a 90°, una sobre otra. Una almohada entre las rodillas ayuda.', ancla: { seg: 'pierna', k: 0.4 }, d: [16, 16] },
    ],
    musculos: m(['erectores espinales', 'oblicuos'], ['pectoral', 'romboides']),
  }),
  'mov-deslizamientos-pared': () => ({
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De espaldas a la pared, codos doblados y manos arriba, como una W', 'Desliza los brazos hacia arriba sin despegar codos, muñecas ni costillas'],
    poses: [paredF([39, 131], [45, 156], -1.4, 1.6), paredF([37, 170], [30, 195], 0.4, 0)],
    media: paredF([42, 152], [40, 178], -0.6, 0.8),
    claves: ['Las costillas no se abren: la zona lumbar queda cerca de la pared', 'Sube solo hasta donde nada se despega', 'Cuello largo, hombros lejos de las orejas'],
    control: {
      titulo: 'Por detrás: omóplatos', vista: 'frontal', espalda: true,
      poses: [paredF([39, 131], [45, 156], -1.4, 1.6), paredF([37, 170], [30, 195], 0.4, 0)],
      media: paredF([42, 152], [40, 178], -0.6, 0.8),
      claves: ['El omóplato gira hacia arriba al subir y vuelve al bajar'],
    },
    musculos: m(['trapecio inferior', 'serrato'], ['deltoides', 'trapecio medio']),
  }),
  'mov-pie-corto': () => ({
    vista: 'lateral', titulo: 'Colocación', estatico: true,
    fases: ['Sentada, pie entero en el suelo y dedos relajados', 'Acerca la base del dedo gordo al talón y aguanta 5 segundos'],
    props: [{ t: 'banco', x: [-24, 16], h: 46 }],
    poses: [SENTADA, SENTADA],
    claves: ['Talón, base del dedo gordo y base del meñique siempre en el suelo', 'Los dedos quedan largos', 'Cuando te salga fácil, hazlo de pie'],
    musculos: m([], []),
  }),
  'mov-cardio-suave': () => ({
    vista: 'lateral', titulo: 'Caminar rápido', fases: ['Pasos cortos y brazos sueltos', 'Sube el ritmo poco a poco: tienes que poder hablar'],
    poses: [paso(1), paso(-1)],
    media: { h: [0, 97], T: 88, R: 4, Rc: 0.6, c: 0, P1: { a: [0, 8], d: 1 }, P2: { a: [-6, 14], d: 1, ta: 5 }, B1: { u: -90, f: -40 }, B2: { u: -90, f: -40 } },
    claves: ['También vale la bici o el remo suave', 'Respiras más rápido, pero puedes conversar'],
    musculos: m(['glúteo mayor', 'cuádriceps'], ['gemelos', 'isquiotibiales']),
  }),
  'mov-balanceo-piernas': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Una mano en el rack; la pierna libre va atrás', 'Déjala pasar adelante con control: solo gira la cadera'],
    props: RACK,
    poses: [balancea(-112, -122), balancea(-42, -48)],
    claves: ['El tronco se queda quieto', 'Empieza corto y gana recorrido poco a poco', 'Luego, de lado a lado'],
    musculos: m(['flexores de cadera', 'isquiotibiales'], ['glúteo mayor']),
  }),
  'mov-marcha-rodillas-altas': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Sube una rodilla hasta la altura de la cadera, con el brazo contrario delante', 'Cambia de pierna y gana ritmo poco a poco'],
    poses: [marcha(1), marcha(-1)],
    media: { h: [0, 98], T: 90, R: 3, Rc: 0.4, pv: 1, c: 0, P1: { t: -78, s: -100, fp: 0 }, P2: { t: -78, s: -100, fp: 0 }, B1: { u: -88, f: -6 }, B2: { u: -88, f: -6 } },
    claves: ['Creces hacia arriba: el tronco no se echa atrás', 'Apoya con suavidad'],
    musculos: m(['flexores de cadera'], ['abdominales', 'gemelos']),
  }),
  'mov-gusano': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['De pie, dóblate y apoya las manos cerca de los pies', 'Camina con las manos hasta quedar en plancha; luego acerca los pies'],
    props: [{ t: 'colchoneta', x: [-24, 178] }],
    poses: [
      { h: [-7, 94], T: -52, R: 34, Rc: 0.5, pv: 6, c: -20, P1: { a: [0, 8], d: 1, ta: 0.01 }, B1: { m: [40, 3], e: -1, pa: 0, re: -1 } },
      { h: [84, 43], T: 12, R: 2, Rc: 0.5, pv: 4, c: 8, P1: { a: [-1, 20], d: 1, ta: 13 }, B1: { m: [141, 3], e: -1, pa: 0, re: -2 } },
    ],
    media: { h: [36, 87], T: -36, R: 6, Rc: 0.5, pv: 0, c: -8, P1: { a: [0, 11], d: 1, ta: 3 }, B1: { m: [92, 3], e: -1, pa: 0, re: -1.5 } },
    claves: ['Dobla un poco las rodillas si no llegas al suelo', 'En la plancha, la cadera no se hunde', 'Si te molesta la muñeca, apoya los puños o los antebrazos'],
    musculos: m(['abdominales', 'isquiotibiales'], ['deltoides anterior', 'serrato']),
  }),
  'mov-isquios-banda': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Boca arriba, banda en la planta y la otra pierna larga en el suelo', 'Sube la pierna casi estirada hasta un estiramiento suave por detrás del muslo'],
    props: ISQUIOS_PROPS,
    poses: [isquios(40), isquios(78)],
    claves: ['La zona lumbar conserva su curva natural', 'La cadera no se despega del suelo', 'Respira: no busques dolor'],
    musculos: m(['isquiotibiales'], ['gemelos']),
  }),
  'mov-puente-gluteo-pausa': () => ({ ...(PIERNA['ej-puente-gluteo'] as Ejecucion), musculos: m(['glúteo mayor'], ['isquiotibiales']) }),
  'mov-caminata-lateral-banda': () => ({ ...(PIERNA['ej-caminata-banda'] as Ejecucion), musculos: m(['glúteo medio', 'glúteo menor'], ['tensor de la fascia lata', 'glúteo mayor']) }),
  'mov-saltitos-suaves': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Cae en la parte delantera del pie, con las rodillas blandas', 'Rebota unos centímetros, casi sin ruido'],
    poses: [saltito(0, 38), saltito(7, 10)],
    claves: ['Si suena fuerte, vas demasiado alto', 'El talón baja a rozar el suelo, sin golpear', 'Rodillas en la línea de los pies'],
    musculos: m(['gemelos', 'sóleo'], ['cuádriceps']),
  }),
  'mov-tibial-pared': () => ({ ...(PIERNA['ej-tibial'] as Ejecucion), musculos: m(['tibial anterior']) }),
};
