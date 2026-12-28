import type { Ejecucion } from '../ejecucion';
import type { Pose, Vec } from '../figura';

/** Prehab con dibujo propio. */
const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });

/** Open book visto desde arriba, tumbada de lado con la cabeza a la izquierda: el brazo de arriba pasa por encima del pecho y se ve cada vez más corto hasta caer al otro lado. */
const libro = (mano: Vec, codo: Vec, R: number, c: number, re: number): Pose => ({
  h: [0, 82], T: 180, R, Rc: 0.75, c, P1: { t: 84, s: -6, fp: 20 }, P2: { t: 90, s: 0, fp: 20 },
  B1: { m: mano, codo, re }, B2: { u: 90, f: 90, re: -1 },
});
const paredF = (u: Vec, mano: Vec, es: number, re: number): Pose => ({
  h: [0, 98], T: 90, P1: { a: [10, 8], d: 1 }, P2: { a: [-10, 8], d: -1 },
  B1: { codo: u, m: mano, es, re }, B2: { codo: [-u[0], u[1]], m: [-mano[0], mano[1]], es, re },
});
const SENTADA: Pose = { h: [0, 54], T: 91, pv: 2, P1: { a: [44, 8], d: 1 }, P2: { a: [40, 8], d: 1 }, B1: { m: [34, 60], e: -1 } };

export const MOVILIDAD: Record<string, () => Ejecucion> = {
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
};
