import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';
import { deLado, pasoCarga } from './core';
import { bisagra, curlFemoral, sentadaMaquina } from './pierna';
import { triceps } from './superior';

/** El resto del catálogo que no tenía dibujo. */
const q = Math.PI / 180;
const MAT = (a: number, b: number): Prop => ({ t: 'colchoneta', x: [a, b] });
const PIES: Pick<Pose, 'P1' | 'P2'> = { P1: { a: [10, 8], rodilla: [9.5, 53] }, P2: { a: [-10, 8], rodilla: [-9.5, 53] } };
const SENTADA_F: Pick<Pose, 'P1' | 'P2'> = { P1: { a: [14, 8], rodilla: [14, 50] }, P2: { a: [-14, 8], rodilla: [-14, 50] } };
const DE_PIE: Pick<Pose, 'h' | 'T' | 'P1'> = { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 } };

/** Cuerpo en línea, boca abajo y con la cabeza a la derecha: `g`, inclinación del cuerpo; los pies en el origen. */
const linea = (g: number, manos: Vec, codo: Vec | null, mas: Partial<Pose> = {}): Pose => ({
  h: [-1 + 90 * Math.cos(g * q), 20 + 90 * Math.sin(g * q)], T: g, R: 3, Rc: 0.5, pv: 5, c: 6, P1: { a: [-1, 20], d: 1, ta: 13 }, B1: { m: manos, e: -1, pa: 0, ...(codo ? { codo } : {}) }, ...mas,
});
const deRodillas = (g: number, manos: Vec, codo: Vec | null, mas: Partial<Pose> = {}): Pose => ({
  h: [46 * Math.cos(g * q), 7 + 46 * Math.sin(g * q)], T: g, R: 3, Rc: 0.5, pv: 5, c: 6, P1: { a: [-43, 11], rodilla: [0, 7] }, B1: { m: manos, e: -1, pa: 0, ...(codo ? { codo } : {}) }, ...mas,
});
/** Boca arriba bajo una barra, los talones en el suelo. */
const bajoBarra = (g: number, codo: Vec | null, es: number, re: number): Pose => ({
  h: [-90 * Math.cos(g * q), 8 + 90 * Math.sin(g * q)], T: 180 - g, R: 2, pv: 4, c: -6, P1: { t: -g, s: -g }, B1: { m: [-139, 98], e: 1, es, re, ...(codo ? { codo } : {}) },
});
/** De rodillas con los pies sujetos: el cuerpo cae hacia delante como una tabla. */
const nordico = (cae: number, mas: Partial<Pose> = {}): Pose => ({ apoyo: [-44, 10], T: 90 - cae, R: 2, pv: 4, P1: { t: -90 - cae, s: 180 }, B1: { u: -58 + cae * 0.5, f: 34 }, ...mas });
/** Banco de extensión a 45°, manos en el pecho. */
const romana = (T: number, R: number, pv: number): Pose => {
  const c = Math.cos(T * q), s = Math.sin(T * q);
  return { h: [6, 84], T, R, Rc: 0.4, pv, c: 0, P1: { t: -135, s: -135, fp: 0 }, B1: { m: [6 + 43 * c + 11 * s, 84 + 43 * s - 11 * c], e: -1, mu: T + 60 } };
};
const sobreCabeza = (f: number, mas: Partial<Pose> = {}): Pose => ({ ...DE_PIE, R: 0, pv: 3, B1: { u: 82, f, es: 1 }, ...mas });
/** Puente con los talones que se alejan: `x`, dónde están. */
const desliza = (T: number, x: number, y = 9, mas: Partial<Pose> = {}): Pose => ({ s: [-56, 10], T, R: 2, Rc: 0.25, pv: 8, c: 180 - T, P1: { a: [x, y], d: 1, pu: 7 }, B1: { u: -3, f: -1 }, ...mas });
const FITBALL = 21;
const bocaAbajo = (T: number, R: number, u: number, t: number): Pose => ({ h: [0, 13], T, R, Rc: 0.45, pv: R * 0.35, c: 2, P1: { t, s: t, fp: 62 }, B1: { u, f: u, es: 1, re: 1 } });
const cuatroApoyos = (P1: Pose['P1'], mas: Partial<Pose> = {}): Pose => ({ h: [0, 54], T: 1, R: 3, pv: 4, c: -8, P1, P2: { t: -90, s: 180 }, B1: { m: [57, 2], e: -1, pa: 0, re: -0.8 }, ...mas });
const enPlancha = (P1: Pose['P1']): Pose => linea(14, [142, 3], null, { P1, P2: { a: [-1, 20], rodilla: [42, 32], ta: 13 } });
/** Boca arriba, mirando desde el techo. */
const desdeArriba = (T: number, a: Vec, b: Vec): Pose => ({
  h: [0, 90], T, P1: { rodilla: [14, 84], a: [15, 68] }, P2: { rodilla: [-14, 84], a: [-15, 68] }, B1: { m: a, e: 1 }, B2: { m: b, e: -1 },
});
const bici = (cerca: boolean): Pose => {
  const dobla = { t: 116, s: 6, fp: 20 }, larga = { t: 20, s: 12, fp: 30 }, pose: Pose = { h: [0, 12], T: 163, R: 44, Rc: 0.62, pv: 12, c: -16, P1: cerca ? dobla : larga, P2: cerca ? larga : dobla, B1: { codo: [-46, 52], m: [-58, 40] } };
  return { ...pose, B1: cerca ? { codo: [-68, 46], m: [-66, 34], re: -1 } : { codo: [-38, 48], m: [-58, 40], re: -3 } };
};
const ruso = (x: number): Pose => ({ h: [0, 15], T: 90 - x * 0.12, P1: { a: [13, 9], rodilla: [15, 42] }, P2: { a: [-13, 9], rodilla: [-15, 42] }, B1: { m: [x + 4, 40], codo: [x * 0.6 + 20, 48], re: Math.max(0, -x) * 0.16 }, B2: { m: [x - 4, 40], codo: [x * 0.6 - 20, 48], re: Math.max(0, x) * 0.16 } });
const alSuelo = (h: number, codo: Vec): Pose => ({ h: [-8, h], T: 92, R: 0, c: 0, P1: { a: [40, 8], d: 1 }, B1: { m: [-26, 50], codo, es: h < 30 ? 0.4 : -1, pa: 0 } });
const inclinada = (B1: Pose['B1']): Pose => bisagra(0.92, { R: 0, B1 });
const TOBILLERA = (x: number): Prop[] => [{ t: 'torre', x: x + Math.sign(x) * 12, polea: [x, 12], alto: 170 }, { t: 'cable', a: [x, 12], de: 'tobillo' }];

export const CATALOGO: Record<string, Ejecucion> = {
  'ej-flexiones': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Manos bajo los hombros y cuerpo en línea', 'Baja el pecho con los codos algo hacia atrás y empuja el suelo'],
    props: [MAT(-30, 176)], poses: [linea(13.5, [142, 3], null, { B1: { m: [142, 3], e: -1, pa: 0, re: -1.6 } }), linea(1.5, [142, 3], [121, 29], { B1: { m: [142, 3], codo: [121, 29], pa: 0, re: 1.6 } })],
    guias: [{ t: 'linea', de: 'hombro', a: 'tobillo.0', mas: 4 }],
    claves: ['La cadera no se hunde ni sube', 'Codos en flecha, no en T', 'Si no llegas abajo, sube las manos a un banco'],
  },
  'ej-flexiones-inclinadas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Manos en un banco firme y cuerpo en línea', 'Baja el pecho hacia el borde y empuja'],
    props: [{ t: 'cajon', x: [112, 160], h: 44 }], poses: [linea(31.8, [128, 47], null, { B1: { m: [128, 47], e: -1, pa: 0, re: -1.4 } }), linea(19, [128, 47], [113, 70], { B1: { m: [128, 47], codo: [113, 70], pa: 0, re: 1.6 } })],
    guias: [{ t: 'linea', de: 'hombro', a: 'tobillo.0', mas: 4 }],
    claves: ['Cuanto más alto el banco, más fácil', 'El cuerpo baja entero, como una tabla', 'Que el banco no resbale'],
  },
  'ej-flexiones-rodillas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Rodillas en el suelo y cuerpo en línea hasta la cabeza', 'Baja el pecho y empuja sin sacar la cadera'],
    props: [MAT(-56, 126)], poses: [deRodillas(28.7, [92, 3], null), deRodillas(8.5, [92, 3], [74, 27])],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }],
    claves: ['Hombro, cadera y rodilla en línea', 'Codos en flecha', 'Baja en 3 segundos para ganar fuerza'],
  },
  'ej-flexiones-pica': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Manos en el suelo y cadera alta, como una V al revés', 'Baja la cabeza entre las manos y empuja hacia atrás'],
    props: [MAT(-24, 128)], poses: [
      { h: [38, 92], T: -48, R: 2, Rc: 0.5, pv: 0, c: 0, P1: { a: [0, 15], d: 1, ta: 8 }, B1: { m: [97, 3], e: -1, pa: 0, es: 1.6 } },
      { h: [47, 84], T: -58, R: 4, Rc: 0.5, pv: 0, c: 8, P1: { a: [0, 17], d: 1, ta: 10 }, B1: { m: [97, 3], e: -1, pa: 0, es: 0.4 } },
    ],
    claves: ['Empujas hacia arriba y atrás, no hacia delante', 'El cuello queda largo', 'Dobla las rodillas si los isquios tiran'],
  },
  'ej-remo-invertido': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Bajo la barra, cuerpo en línea y brazos largos', 'Junta los omóplatos y lleva el pecho a la barra'],
    props: [{ t: 'linea', de: [-152, 0], a: [-152, 112], ancho: 4, rol: 'estructura' }, { t: 'agarre', disco: 7 }],
    poses: [bajoBarra(14.5, null, 1, -2.4), bajoBarra(29, [-131, 71], -1.4, 2.4)],
    guias: [{ t: 'linea', de: 'hombro', a: 'tobillo.0', mas: 4 }],
    claves: ['La cadera no se cae', 'Primero los omóplatos, después los codos', 'Rodillas dobladas para hacerlo más fácil'],
  },
  'ej-curl-nordico': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De rodillas, tobillos sujetos y cuerpo largo', 'Déjate caer hacia delante lo más lento que puedas; vuelve con ayuda de las manos'],
    props: [MAT(-66, 120), { t: 'rodillo', seg: 'pierna', k: 0.9, lado: -7, r: 4.5 }],
    poses: [nordico(2), nordico(52)],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }],
    claves: ['La cadera no se dobla: del hombro a la rodilla, una línea', 'Frena con los muslos hasta el final', 'Pocas repeticiones: es muy exigente'],
  },
  'ej-hiperextension': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Cadera en el cojín, tronco abajo con la espalda larga', 'Sube hasta quedar en línea, sin arquearte al final'],
    props: [{ t: 'linea', de: [-1, 62], a: [17, 80], ancho: 9 }, { t: 'linea', de: [24, 2], a: [14, 68], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [-76, 2], a: [40, 2], ancho: 4, rol: 'estructura' }, { t: 'rodillo', seg: 'pierna', k: 0.9, lado: 7, r: 4.5 }],
    poses: [romana(-38, 10, 2), romana(45, -2, -2)],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }],
    claves: ['Se dobla la cadera, no la espalda', 'Termina en línea, no más arriba', 'Aprieta los glúteos al llegar'],
  },
  'ej-pallof': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De lado a la polea, agarre en el pecho', 'Estira los brazos al frente sin dejar que la polea te gire'],
    props: [{ t: 'torre', x: -108, polea: [-96, 132], alto: 176 }, { t: 'cable', a: [-96, 132] }, { t: 'agarre', i: 0 }],
    poses: [
      { h: [0, 94], T: 90, P1: { a: [16, 8], rodilla: [15, 51] }, P2: { a: [-16, 8], rodilla: [-15, 51] }, B1: { m: [3, 126], codo: [24, 118] }, B2: { m: [-3, 126], codo: [-24, 118] } },
      { h: [0, 94], T: 90, P1: { a: [16, 8], rodilla: [15, 51] }, P2: { a: [-16, 8], rodilla: [-15, 51] }, B1: { m: [3, 137], codo: [10, 139], re: -1.6 }, B2: { m: [-3, 137], codo: [-10, 139], re: -1.6 } },
    ],
    claves: ['El tronco no gira: eso es el ejercicio', 'Costillas abajo y rodillas sueltas', 'Aguanta 2 segundos con los brazos largos'],
  },
  'ej-lenador-polea': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De lado a la polea alta, brazos casi estirados', 'Tira en diagonal hacia la cadera contraria, girando el tronco'],
    props: [{ t: 'torre', x: -92, polea: [-80, 196], alto: 200 }, { t: 'cable', a: [-80, 196] }, { t: 'agarre', i: 0 }],
    poses: [
      { h: [-3, 95], T: 92, P1: { a: [17, 8], rodilla: [15, 52] }, P2: { a: [-17, 8], rodilla: [-17, 51] }, B1: { m: [-37, 168], codo: [-13, 160], re: -2 }, B2: { m: [-41, 164], codo: [-32, 146] } },
      { h: [4, 92], T: 86, P1: { a: [17, 8], rodilla: [18, 50] }, P2: { a: [-17, 8], rodilla: [-13, 51] }, B1: { m: [36, 88], codo: [33, 113] }, B2: { m: [33, 91], codo: [8, 114], re: 3 } },
    ],
    claves: ['Gira la cadera con el tronco: el pie de atrás acompaña', 'Los brazos solo guían', 'Vuelve despacio, frenando el giro'],
  },
  'ej-aperturas-pecho-maquina': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Espalda apoyada, brazos abiertos a la altura del pecho', 'Junta los brazos al frente apretando el pecho'],
    props: [{ t: 'banco', x: [-20, 20], h: 45 }, { t: 'asa', r: 3.4 }],
    poses: [
      { h: [0, 52], T: 90, ...SENTADA_F, B1: { codo: [43, 105], m: [66, 108], re: 1.6, es: -0.6 }, B2: { codo: [-43, 105], m: [-66, 108], re: 1.6, es: -0.6 } },
      { h: [0, 52], T: 90, ...SENTADA_F, B1: { codo: [22, 103], m: [7, 107], re: -1.4, es: -0.6 }, B2: { codo: [-22, 103], m: [-7, 107], re: -1.4, es: -0.6 } },
    ],
    claves: ['Los codos no pasan por detrás del cuerpo', 'Codos apenas doblados todo el tiempo', 'Hombros abajo y atrás'],
  },
  'ej-triceps-sobre-cabeza': {
    vista: 'lateral', titulo: 'Vista lateral', cerca: [[-60, 96], [66, 232]],
    fases: ['Codos arriba, peso detrás de la cabeza', 'Estira los codos sin que se abran ni se muevan'],
    props: [{ t: 'mancuerna', hueca: true }], poses: [sobreCabeza(236), sobreCabeza(96)],
    claves: ['Los codos miran al frente', 'Costillas abajo: la lumbar no se arquea', 'Baja en 3 segundos'],
  },
  'ej-triceps-sobre-cabeza-unilateral': {
    vista: 'lateral', titulo: 'Vista lateral', cerca: [[-60, 96], [66, 232]],
    fases: ['Codo arriba, mancuerna detrás de la cabeza', 'Estira el codo; la otra mano lo sujeta'],
    props: [{ t: 'mancuerna', hueca: true, i: 0 }], poses: [sobreCabeza(236, { B2: { m: [6, 176], e: -1 } }), sobreCabeza(96, { B2: { m: [6, 176], e: -1 } })],
    claves: ['El codo no se mueve', 'El tronco no se inclina hacia el otro lado', 'Mismas repeticiones en los dos brazos'],
  },
  'ej-triceps-polea-unilateral': {
    vista: 'lateral', titulo: 'Vista lateral', cerca: [[-50, 62], [84, 196]],
    fases: ['Codo junto a las costillas y antebrazo arriba', 'Estira el codo hacia abajo y vuelve hasta 90°'],
    props: [{ t: 'torre', x: 62, polea: [36, 214], alto: 216 }, { t: 'cable', a: [36, 210], i: 0 }, { t: 'agarre', i: 0 }],
    poses: [triceps(-95, 42, { B2: { u: -92, f: -80 } }), triceps(-93, -84, { B2: { u: -92, f: -80 } })],
    guias: [{ t: 'vertical', por: 'codo.0', alto: 16 }],
    claves: ['El codo no se mueve', 'El hombro no baja para ayudar', 'Muñeca recta'],
  },
  'ej-patada-triceps': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Tronco inclinado, codo pegado al costado y doblado', 'Estira el brazo hacia atrás y vuelve despacio'],
    props: [{ t: 'mancuerna', hueca: true, i: 0 }],
    poses: [bisagra(0.8, { R: 0, B1: { u: 200, f: 272, re: 1.6 }, B2: { u: -90, f: -80 } }), bisagra(0.8, { R: 0, B1: { u: 202, f: 208, re: 1.6 }, B2: { u: -90, f: -80 } })],
    claves: ['El brazo queda paralelo al tronco', 'Solo se mueve el antebrazo', 'Poco peso: arriba es donde más cuesta'],
  },
  'ej-fondos-banco': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Manos en el borde del banco, cadera cerca', 'Baja doblando los codos hacia atrás, solo hasta donde el hombro está cómodo'],
    props: [{ t: 'banco', x: [-66, -22], h: 45 }], poses: [alSuelo(45, [-20, 75]), alSuelo(27, [-38, 72])],
    claves: ['La espalda roza el banco', 'Hombros lejos de las orejas', 'Si molesta delante del hombro, usa la polea'],
  },
  'ej-elevacion-y': {
    vista: 'frontal', titulo: 'Vista desde arriba: escápulas', espalda: true,
    fases: ['Boca abajo, brazos en Y con los pulgares arriba', 'Levanta los brazos unos centímetros desde los omóplatos y baja despacio'],
    poses: [
      { h: [0, 98], T: 90, ...PIES, B1: { u: 58, f: 60, es: 1.6, re: -1.4 }, B2: { u: 122, f: 120, es: 1.6, re: -1.4 } },
      { h: [0, 98], T: 90, ...PIES, B1: { u: 60, f: 62, es: -1.6, re: 1.8 }, B2: { u: 120, f: 118, es: -1.6, re: 1.8 } },
    ],
    claves: ['El omóplato baja antes de que suba el brazo', 'La frente sigue apoyada', 'Sin peso o con muy poco'],
    control: { titulo: 'De lado', vista: 'lateral', props: [MAT(-104, 124)], poses: [bocaAbajo(0, 0, -7, 180), bocaAbajo(0, 0, 14, 180)], claves: ['Solo se despegan los brazos: la lumbar no se arquea'] },
  },
  'ej-superman': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca abajo, brazos y piernas largos', 'Despega a la vez brazos y piernas unos centímetros y aguanta'],
    props: [MAT(-104, 124)], poses: [bocaAbajo(0, 0, -7, 180), bocaAbajo(7, -30, 18, 170)],
    claves: ['Estírate a lo largo más que hacia arriba', 'Mirada al suelo, cuello largo', 'Si molesta la lumbar, sube solo los brazos'],
  },
  'ej-curl-isquios-deslizante': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Cadera arriba y talones cerca, sobre un paño', 'Desliza los talones lejos sin que la cadera caiga, y vuelve'],
    props: [MAT(-92, 6)], poses: [desliza(205, 34), desliza(194, 82)],
    claves: ['La cadera baja lo menos posible', 'Aléjate en 3 segundos', 'Más fácil: solo la ida, y apoya la cadera para volver'],
  },
  'ej-curl-isquios-deslizante-unilateral': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Cadera arriba, un talón en el disco y la otra pierna en el aire', 'Aleja el talón sin que la cadera caiga y tráelo de vuelta'],
    props: [MAT(-92, 6)], poses: [desliza(205, 34, 9, { P2: { t: 42, s: 34, fp: 10 } }), desliza(195, 76, 9, { P2: { t: 36, s: 30, fp: 10 } })],
    claves: ['Pelvis nivelada', 'Si la cadera cae, acorta el recorrido', 'Primero domina el de dos piernas'],
  },
  'ej-curl-femoral-fitball': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Talones en el balón y cadera arriba', 'Acerca el balón doblando las rodillas, sin bajar la cadera'],
    props: [MAT(-92, 6), { t: 'disco', en: 'tobillo', r: FITBALL, d: [0, -(FITBALL + 7)], detras: true }],
    poses: [
      { s: [-56, 10], T: 199, R: 2, Rc: 0.25, pv: 8, c: -19, P1: { a: [80, 50], d: 1, fp: 4 }, B1: { u: -3, f: -1 } },
      { s: [-56, 10], T: 212, R: 2, Rc: 0.25, pv: 10, c: -32, P1: { a: [40, 50], d: 1, fp: 16 }, B1: { u: -3, f: -1 } },
    ],
    claves: ['La cadera no baja al acercar el balón', 'Brazos en el suelo para no rodar', 'Vuelve despacio'],
  },
  'ej-curl-femoral-tumbado': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca abajo, rodillas justo fuera del borde', 'Lleva los talones hacia los glúteos y baja en 3 segundos'],
    props: [
      { t: 'linea', de: [-34, 31], a: [84, 24], ancho: 7 }, { t: 'linea', de: [-20, 3], a: [-20, 30], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [64, 3], a: [64, 22], ancho: 4, rol: 'estructura' },
      { t: 'linea', de: [-60, 3], a: [80, 3], ancho: 4, rol: 'estructura' }, { t: 'rodillo', seg: 'pierna', k: 0.9, lado: -7, r: 4.5, pivote: true }, { t: 'agarre' },
    ],
    poses: [curlFemoral(176, 0), curlFemoral(80, 4)],
    claves: ['La cadera no se levanta del banco', 'Rodillo sobre los tobillos', 'La bajada es la parte que más ayuda'],
  },
  'ej-curl-femoral-unilateral': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Boca abajo, una pierna en el rodillo y la otra estirada', 'Lleva el talón hacia el glúteo y baja en 3 segundos'],
    props: [
      { t: 'linea', de: [-34, 31], a: [84, 24], ancho: 7 }, { t: 'linea', de: [-20, 3], a: [-20, 30], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [64, 3], a: [64, 22], ancho: 4, rol: 'estructura' },
      { t: 'linea', de: [-60, 3], a: [80, 3], ancho: 4, rol: 'estructura' }, { t: 'rodillo', seg: 'pierna', k: 0.9, lado: -7, r: 4.5, pivote: true, i: 0 }, { t: 'agarre' },
    ],
    poses: [{ ...curlFemoral(176, 0), P2: { t: 176, s: 178, fp: 30 } }, { ...curlFemoral(80, 4), P2: { t: 176, s: 178, fp: 30 } }],
    claves: ['Las dos caderas pegadas al banco', 'Empieza por la pierna más débil', 'Mismas repeticiones en cada lado'],
  },
  'ej-extension-cuadriceps-banda': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Sentada, banda anclada detrás a la altura del tobillo', 'Estira la rodilla sin bloquearla y vuelve despacio'],
    props: [{ t: 'banco', x: [-28, 18], h: 48 }, { t: 'linea', de: [-44, 0], a: [-44, 60], ancho: 4, rol: 'estructura' }, { t: 'banda', de: 'tobillo.0', a: [-42, 14] }],
    poses: [
      { h: [0, 56], T: 95, P1: { t: -3, s: -93, fp: -4 }, P2: { t: -3, s: -95 }, B1: { m: [2, 58], e: 1 } },
      { h: [0, 56], T: 95, P1: { t: -3, s: -22, fp: -4 }, P2: { t: -3, s: -95 }, B1: { m: [2, 58], e: 1 } },
    ],
    claves: ['La banda tira más cuanto más estiras', 'Para antes de bloquear', 'La cadera no se levanta'],
  },
  'ej-aduccion-polea': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De lado a la polea baja, tobillera en la pierna cercana', 'Cruza esa pierna por delante de la otra y vuelve con control'],
    props: TOBILLERA(78),
    poses: [
      { h: [-6, 97], T: 91, P1: { a: [36, 16], rodilla: [20, 55] }, P2: { a: [-15, 8], rodilla: [-15, 53] }, B1: { m: [42, 122], codo: [28, 130] }, B2: { m: [-22, 104], codo: [-38, 124] } },
      { h: [-6, 97], T: 91, P1: { a: [-20, 14], rodilla: [-6, 54] }, P2: { a: [-15, 8], rodilla: [-15, 53] }, B1: { m: [42, 122], codo: [28, 130] }, B2: { m: [-22, 104], codo: [-38, 124] } },
    ],
    claves: ['La pelvis no gira ni se inclina', 'Una mano en la máquina', 'Vuelve en 3 segundos'],
  },
  'ej-abduccion-polea': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De lado a la polea, tobillera en la pierna lejana', 'Separa esa pierna con la punta al frente y vuelve despacio'],
    props: TOBILLERA(-78),
    poses: [
      { h: [-4, 97], T: 90, P1: { a: [8, 13], rodilla: [8, 55] }, P2: { a: [-12, 8], rodilla: [-13, 53] }, B1: { m: [14, 104], codo: [30, 124] }, B2: { m: [-46, 122], codo: [-32, 130] } },
      { h: [-6, 97], T: 91, P1: { a: [46, 24], rodilla: [26, 59] }, P2: { a: [-12, 8], rodilla: [-14, 53] }, B1: { m: [12, 104], codo: [28, 124] }, B2: { m: [-46, 122], codo: [-32, 130] } },
    ],
    claves: ['El tronco no se inclina para subir más', 'La cadera de esa pierna no se eleva', 'Recorrido corto y limpio'],
  },
  'ej-aperturas-posteriores-unilateral': {
    vista: 'frontal', titulo: 'Vista posterior', espalda: true,
    fases: ['De lado a la polea, brazo cruzado delante del pecho', 'Ábrelo en horizontal hasta la línea del hombro y vuelve con control'],
    props: [{ t: 'torre', x: -92, polea: [-80, 150], alto: 190 }, { t: 'cable', a: [-80, 150], i: 0, detras: true }, { t: 'agarre', i: 0 }],
    poses: [
      { h: [0, 98], T: 90, ...PIES, B1: { m: [-10, 146], codo: [12, 146], re: -3 }, B2: { m: [-22, 104], codo: [-36, 124] } },
      { h: [0, 98], T: 90, ...PIES, B1: { m: [68, 151], codo: [43, 150], re: 1.6, es: -0.8 }, B2: { m: [-22, 104], codo: [-36, 124] } },
    ],
    claves: ['El tronco no gira', 'Para en la línea de los hombros', 'Hombro lejos de la oreja'],
  },
  'ej-aperturas-posteriores-polea': {
    vista: 'frontal', titulo: 'Vista posterior', espalda: true,
    fases: ['Cada mano toma el cable del lado contrario', 'Abre los brazos hasta la línea de los hombros y vuelve sin perder tensión'],
    props: [{ t: 'cable', a: [-88, 156], i: 0, detras: true }, { t: 'cable', a: [88, 156], i: 1, detras: true }, { t: 'linea', de: [-90, 0], a: [-90, 186], ancho: 5, rol: 'estructura' }, { t: 'linea', de: [90, 0], a: [90, 186], ancho: 5, rol: 'estructura' }, { t: 'agarre' }],
    poses: [
      { h: [0, 98], T: 90, ...PIES, B1: { m: [-7, 148], codo: [14, 147], re: -3 }, B2: { m: [7, 144], codo: [-14, 144], re: -3 } },
      { h: [0, 98], T: 90, ...PIES, B1: { m: [68, 151], codo: [43, 150], re: 1.6, es: -0.8 }, B2: { m: [-68, 151], codo: [-43, 150], re: 1.6, es: -0.8 } },
    ],
    claves: ['Piensa en separar las manos', 'Hombros abajo', 'Codos apenas doblados'],
  },
  'ej-aperturas-posteriores-inclinada': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Tronco inclinado con la espalda larga, brazos colgando', 'Abre los brazos a los lados hasta la altura de los hombros'],
    props: [{ t: 'mancuerna', hueca: true }],
    poses: [inclinada({ codo: [24, 84], m: [25, 60], re: -2 }), inclinada({ codo: [21, 107], m: [22, 113], re: 2 })],
    claves: ['Se mueven los brazos, no el tronco', 'Codos apenas doblados', 'Poco peso'],
  },
  'ej-elevacion-lateral-polea': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De lado a la polea baja, asa en la mano lejana', 'Sube el brazo hasta la altura del hombro y baja despacio'],
    props: [{ t: 'torre', x: -72, polea: [-60, 12], alto: 150 }, { t: 'cable', a: [-60, 12], i: 0 }, { t: 'agarre', i: 0 }],
    poses: [
      { h: [0, 98], T: 90, ...PIES, B1: { m: [8, 102], codo: [21, 126] }, B2: { m: [-22, 106], codo: [-36, 126] } },
      { h: [0, 98], T: 90, ...PIES, B1: { m: [68, 153], codo: [43, 150], es: -0.6 }, B2: { m: [-22, 106], codo: [-36, 126] } },
    ],
    claves: ['Cuello largo: el hombro no se encoge', 'El tronco no se inclina', 'Algo por delante del cuerpo'],
  },
  'ej-elevacion-lateral-maquina': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Sentada, brazos contra las almohadillas', 'Sube los codos hasta la altura de los hombros y baja despacio'],
    props: [{ t: 'banco', x: [-20, 20], h: 45 }, { t: 'rodillo', seg: 'brazo', k: 0.82, lado: 7, r: 3.6, largo: 14, i: 'ambos' }],
    poses: [
      { h: [0, 52], T: 90, ...SENTADA_F, B1: { codo: [24, 82], m: [27, 78] }, B2: { codo: [-24, 82], m: [-27, 78] } },
      { h: [0, 52], T: 90, ...SENTADA_F, B1: { codo: [45, 108], m: [49, 106] }, B2: { codo: [-45, 108], m: [-49, 106] } },
    ],
    claves: ['Empuja con los codos, no con las manos', 'Hombros lejos de las orejas', 'No pases de la horizontal'],
  },
  'ej-elevacion-frontal': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie, mancuernas delante de los muslos', 'Sube los brazos hasta la altura de los hombros y baja despacio'],
    props: [{ t: 'mancuerna', hueca: true }], poses: [{ ...DE_PIE, R: 2, B1: { u: -80, f: -72 } }, { ...DE_PIE, R: 2, pv: 3, B1: { u: -4, f: 4 } }],
    claves: ['El tronco no se balancea', 'Codos apenas doblados', 'Hasta el hombro es suficiente'],
  },
  'ej-paseo-granjero': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Un peso en cada mano, tronco alto', 'Pasos cortos, con el peso colgando quieto'],
    props: [{ t: 'mancuerna', largo: true }],
    poses: [{ ...pasoCarga(true), B2: { u: -89, f: -88 } }, { ...pasoCarga(false), B2: { u: -89, f: -88 } }],
    media: { h: [0, 97.6], T: 90, R: 0, Rc: 0.5, P1: { a: [1, 8], d: 1, pu: 0, ta: 0 }, P2: { a: [3, 19], d: 1, ta: 0, pu: 0 }, B1: { u: -91, f: -88 }, B2: { u: -89, f: -88 } },
    claves: ['Hombros atrás y abajo', 'Pasos cortos y firmes', 'Para cuando el agarre se abra'],
  },
  'ej-plancha-lateral-rodillas': {
    vista: 'frontal', titulo: 'De lado, vista de frente',
    fases: ['De lado, antebrazo bajo el hombro y rodillas dobladas', 'Sube la cadera hasta alinear hombro, cadera y rodilla, y aguanta'],
    props: [MAT(-90, 78)],
    poses: [
      deLado(17, { P1: { rodilla: [45, 15], a: [38, 14] }, P2: { rodilla: [45, 7], a: [37, 8] } }),
      deLado(32, { P1: { rodilla: [44, 17], a: [37, 15] }, P2: { rodilla: [44, 8], a: [36, 8] } }),
    ],
    claves: ['Codo debajo del hombro', 'La cadera va hacia delante y arriba', 'El pecho mira al frente'],
  },
  'ej-toques-talon': {
    vista: 'frontal', titulo: 'Vista desde arriba', cerca: [[-64, 34], [64, 182]],
    fases: ['Boca arriba, rodillas dobladas y omóplatos algo despegados', 'Inclina el tronco y toca un talón; luego, el otro'],
    props: [{ t: 'linea', de: [0, 66], a: [0, 158], ancho: 64 }],
    poses: [desdeArriba(69, [27, 86], [-26, 110]), desdeArriba(111, [26, 110], [-27, 86])], media: desdeArriba(90, [28, 95], [-28, 95]),
    claves: ['Se acortan las costillas de un lado', 'El cuello va suelto', 'Los omóplatos no bajan entre toques'],
  },
  'ej-crunch-bicicleta': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Una rodilla al pecho y la otra pierna larga', 'Cambia de pierna mientras el codo contrario busca la rodilla'],
    props: [MAT(-92, 100)], poses: [bici(true), bici(false)],
    claves: ['Gira el pecho, no solo el codo', 'La zona lumbar sigue en el suelo', 'Lento: cuenta 2 por lado'],
  },
  'ej-giro-ruso': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Sentada, tronco algo atrás y espalda larga', 'Lleva las manos a un lado y al otro girando el pecho'],
    props: [MAT(-62, 62)], poses: [ruso(-30), ruso(30)], media: ruso(0),
    claves: ['Giran los hombros, no solo los brazos', 'Talones apoyados para que sea más fácil', 'La espalda no se redondea'],
  },
  'ej-escaladores': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Plancha alta, una rodilla hacia el pecho', 'Cambia de pierna sin que la cadera suba'],
    props: [MAT(-30, 176)],
    poses: [enPlancha({ a: [80, 28], rodilla: [116, 38], ta: 13 }), linea(14, [142, 3], null, { P1: { a: [-1, 20], rodilla: [42, 32], ta: 13 }, P2: { a: [80, 28], rodilla: [116, 38], ta: 13 } })],
    claves: ['Manos bajo los hombros', 'La espalda no rebota', 'Empieza lento y gana ritmo'],
  },
  'ej-plancha-toque-hombro': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Plancha alta, pies algo separados', 'Toca un hombro con la mano contraria sin que la cadera se balancee'],
    props: [MAT(-30, 176)],
    poses: [linea(14, [142, 3], null, { B2: { m: [142, 3], e: -1, pa: 0 } }), linea(14, [142, 3], null, { B1: { codo: [136, 34], m: [141, 52], mu: 100 }, B2: { m: [142, 3], e: -1, pa: 0, re: -1 } })],
    claves: ['Pies más separados: más fácil', 'La cadera mira siempre al suelo', 'Pausa breve en cada toque'],
  },
  'ej-patada-gluteo-cuadrupedia': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['En cuatro apoyos, espalda larga', 'Empuja el talón hacia el techo hasta alinear el muslo con el tronco'],
    props: [MAT(-66, 84)], poses: [cuatroApoyos({ t: -90, s: -180 }), cuatroApoyos({ t: -182, s: -268, fp: 0 })], media: cuatroApoyos({ t: -136, s: -224 }),
    claves: ['La zona lumbar no se arquea', 'Las dos caderas miran al suelo', 'Aprieta el glúteo arriba un segundo'],
  },
  'ej-patada-gluteo-maquina': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Tronco apoyado, un pie en la plataforma', 'Empuja hacia atrás con el talón y vuelve despacio'],
    props: [{ t: 'linea', de: [22, 104], a: [50, 122], ancho: 8 }, { t: 'linea', de: [44, 0], a: [40, 112], ancho: 4, rol: 'estructura' }, { t: 'agarre' }, { t: 'placa', ang: -151 }],
    poses: [
      { h: [-4, 93], T: 44, R: 0, pv: 2, c: 10, P1: { t: -62, s: -152, fp: -6 }, P2: { a: [0, 8], d: 1 }, B1: { m: [56, 116], e: -1 } },
      { h: [-4, 93], T: 44, R: 0, pv: 4, c: 10, P1: { t: -128, s: -150, fp: -6 }, P2: { a: [0, 8], d: 1 }, B1: { m: [56, 116], e: -1 } },
    ],
    claves: ['Empujas desde la cadera, no desde la espalda', 'La zona lumbar no se arquea al final', 'Pie entero en la plataforma'],
  },
  'ej-abduccion-banda-sentada': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Sentada en el borde, banda sobre las rodillas', 'Abre las rodillas y vuelve sin que la banda te cierre'],
    props: [{ t: 'banco', x: [-22, 22], h: 45 }, { t: 'banda', de: 'rodilla.0', a: 'rodilla.1' }],
    poses: [sentadaMaquina(0.16), sentadaMaquina(0.6)],
    claves: ['Los pies no se mueven de sitio', 'Aguanta 2 segundos abierta', 'El tronco no se balancea'],
  },
  'ej-arrastre-zancada-lateral': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Zancada lateral: una pierna doblada y la otra larga, con el peso junto al pie', 'Arrastra el peso hacia ti con la cara interna del muslo y devuélvelo'],
    props: [{ t: 'disco', en: 'tobillo', i: 0, r: 7, d: [-11, 0] }],
    poses: [
      { h: [-20, 66], T: 90, P1: { a: [54, 8], rodilla: [22, 34] }, P2: { a: [-36, 8], rodilla: [-41, 48] }, B1: { m: [-12, 104], codo: [6, 100] }, B2: { m: [-18, 106], codo: [-46, 100] } },
      { h: [-20, 66], T: 90, P1: { a: [20, 8], rodilla: [6, 36] }, P2: { a: [-36, 8], rodilla: [-41, 48] }, B1: { m: [-12, 104], codo: [6, 100] }, B2: { m: [-18, 106], codo: [-46, 100] } },
    ],
    claves: ['La rodilla doblada no se cierra', 'La cadera no se mueve', 'Lento en los dos sentidos'],
  },
};
