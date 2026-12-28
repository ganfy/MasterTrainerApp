import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';
import { EQUIPO } from './equipo';
import { enPrensa, enPuntas, ALTO_ESCALON, PIERNA, PRENSA_PROPS } from './pierna';
import { SUPERIOR } from './superior';

/** Los básicos del catálogo, vueltos a dibujar: la espalda, la pelvis y los omóplatos acompañan el movimiento. */
const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });

/** Sentadilla de lado: la cadera baja y va atrás, y la espalda queda larga. */
export const sentadilla = (h: Vec, T: number, B1: Pose['B1'], mas: Partial<Pose> = {}): Pose => ({ h, T, R: 2, Rc: 0.5, pv: 0, c: -(90 - T) * 0.2, P1: { a: [0, 8], d: 1 }, B1, ...mas });
const DISCO_ESPALDA: Prop = { t: 'disco', en: 'hombro', r: 9.5, d: [-9, 3] };
const zan = (h: Vec, T: number, detras: Pose['P2'], B1: Pose['B1']): Pose => ({ h, T, R: 3, Rc: 0.5, pv: 2, c: 0, P1: { a: [0, 8], d: 1 }, P2: detras, B1 });
const A_LOS_LADOS: Pose['B1'] = { u: -90, f: -88, es: -0.6 };
const enPuntasDos = (g: number): Pose => { const p = enPuntas(g); return { ...p, P2: p.P1, B2: undefined }; };

/** Lo mismo sin escalón. */
const enElSuelo = (g: number): Pose => {
  const p = enPuntasDos(g), b = (v: Vec): Vec => [v[0], v[1] - ALTO_ESCALON], P1 = { ...p.P1, a: b(p.P1.a!), sobre: 0 };
  return { ...p, h: b(p.h!), P1, P2: P1, B1: { ...p.B1, m: b(p.B1.m!) } };
};

/** Rodillas en el suelo y las manos fijas delante. */
const CUATRO: Pose = { h: [0, 54], T: 0, c: -12, P1: { a: [-44, 8], rodilla: [0, 7] }, B1: { m: [60, 2], e: 1, pa: 0 } };
const pasoLateral = (h: Vec, T: number, P1: Pose['P1'], P2: Pose['P2']): Pose => ({
  h, T, P1, P2, B1: { m: [h[0] + 3, h[1] + 42], codo: [h[0] + 22, h[1] + 34] }, B2: { m: [h[0] - 3, h[1] + 42], codo: [h[0] - 22, h[1] + 34] },
});

export const CLASICOS: Record<string, Partial<Ejecucion>> = {
  'ej-sentadilla-goblet': {
    fases: ['Peso contra el pecho, pies al ancho de caderas', 'Baja entre los pies con el pecho alto y sube empujando el suelo'],
    props: [{ t: 'mancuerna', i: 0, hueca: true }],
    poses: [sentadilla([-1, 97.5], 90, { m: [15, 139], e: -1 }), sentadilla([-24, 47], 66, { m: [16, 85], e: -1 }, { R: 5 })],
    claves: ['El peso delante te ayuda a quedar más erguida', 'Rodillas en la línea de los pies', 'Talones en el suelo'],
  },
  'ej-sentadilla-caja': {
    fases: ['De pie delante de la caja', 'Lleva la cadera atrás hasta rozarla y levántate sin balancearte'],
    props: [{ t: 'banco', x: [-66, -28], h: 42 }],
    poses: [sentadilla([-1, 97.5], 90, { u: -70, f: -56 }), sentadilla([-36, 52], 56, { u: -8, f: 4 })],
    claves: ['Rozas la caja, no te dejas caer', 'Una caja más alta limita la profundidad', 'Espinilla casi vertical: menos carga en la rodilla'],
  },
  'ej-sentadilla-barra': {
    props: [DISCO_ESPALDA],
    poses: [sentadilla([-1, 97.5], 88, { m: [-6, 157], e: 1 }), sentadilla([-32, 52], 55, { m: [-7, 102], e: 1 }, { R: -2 })],
  },
  'ej-sentadilla-smith': {
    props: [{ t: 'linea', de: [-7, 0], a: [-7, 200], ancho: 3, rol: 'estructura' }, DISCO_ESPALDA],
    poses: [sentadilla([-1, 97], 89, { m: [-5, 156], e: 1 }, { P1: { a: [10, 8], d: 1 } }), sentadilla([-17, 50], 74, { m: [-7, 107], e: 1 }, { R: -1, P1: { a: [10, 8], d: 1 } })],
  },
  'ej-zancada-atras': {
    fases: ['De pie, peso sobre la pierna de delante', 'Paso largo atrás y baja la rodilla hacia el suelo; vuelve empujando con la de delante'],
    props: [{ t: 'mancuerna', largo: true }],
    poses: [zan([-1, 97.5], 90, { a: [-2, 8], rodilla: [0, 53] }, A_LOS_LADOS), zan([-34, 55], 82, { a: [-79, 19], rodilla: [-43, 12], ta: 14 }, A_LOS_LADOS)],
    media: zan([-14, 90], 88, { a: [-44, 22], rodilla: [-16, 46], ta: 8 }, A_LOS_LADOS),
  },
  'ej-sentadilla-dividida': {
    poses: [zan([-30, 89], 89, { a: [-72, 18], d: 1, ta: 13 }, { u: -84, f: -96 }), zan([-34, 55], 84, { a: [-79, 19], rodilla: [-43, 12], ta: 14 }, { u: -84, f: -96 })],
    claves: ['Los pies no se mueven de sitio', 'Baja en vertical, como un ascensor', 'La rodilla de atrás casi toca el suelo'],
  },
  'ej-zancada-lateral': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['De pie, pies juntos', 'Paso largo a un lado: esa rodilla se dobla y la otra pierna queda estirada'],
    poses: [
      pasoLateral([0, 97.5], 90, { a: [9, 8], rodilla: [9, 53] }, { a: [-9, 8], rodilla: [-9, 53] }),
      pasoLateral([53, 62], 82, { a: [76, 8], rodilla: [79, 48] }, { a: [-14, 8], rodilla: [15, 34] }),
    ],
    media: pasoLateral([24, 92], 88, { a: [46, 18], rodilla: [38, 58] }, { a: [-10, 8], rodilla: [2, 50] }),
    guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }],
    claves: ['La rodilla doblada sigue la línea del pie', 'La cadera va hacia atrás, no solo hacia abajo', 'Los dos pies enteros en el suelo'],
  },
  'ej-patada-gluteo': {
    fases: ['Frente a la polea baja, tobillera en la pierna de trabajo', 'Lleva el muslo atrás desde la cadera, sin arquear la espalda'],
    props: [{ t: 'torre', x: 62, polea: [48, 12], alto: 160 }, { t: 'cable', a: [48, 12], de: 'tobillo' }],
    poses: [
      { h: [0, 97.5], T: 80, R: 2, pv: 2, P1: { t: -78, s: -92 }, P2: { a: [4, 8], d: 1 }, B1: { m: [55, 125], e: -1 } },
      { h: [0, 97.5], T: 77, R: 2, pv: 2, P1: { t: -114, s: -128, fp: 8 }, P2: { a: [4, 8], d: 1 }, B1: { m: [55, 125], e: -1 } },
    ],
    claves: ['Se mueve la cadera, no la espalda', 'Recorrido corto, sin girar la pelvis', 'Vuelve en 2 o 3 segundos'],
  },
  'ej-gemelos-pie': {
    fases: ['Base de los dedos en el escalón: el talón baja y aguanta', 'Sube los dos talones todo lo que puedas y baja despacio'],
    props: [{ t: 'cajon', x: [5, 48], h: ALTO_ESCALON }, { t: 'linea', de: [41, ALTO_ESCALON], a: [41, 170], ancho: 4, rol: 'estructura' }],
    poses: [enPuntasDos(-16), enPuntasDos(32)], guias: undefined,
    claves: ['Rodillas estiradas, sin bloquear', 'El peso va sobre el dedo gordo', 'Pausa abajo, sin rebotar'],
  },
  'ej-elevacion-piernas': {
    titulo: 'Vista lateral',
    poses: [
      { s: [0, 148], T: 90, R: 2, pv: -2, c: 0, P1: { t: -90, s: -92, fp: 24 }, B1: { m: [0, 205], es: 1.4 } },
      { s: [0, 149], T: 101, R: 34, Rc: 0.3, pv: 24, c: -8, P1: { t: 26, s: -72, fp: 20 }, B1: { m: [0, 205], es: 0.4 } },
    ],
    claves: ['Al final, la pelvis se enrolla hacia las costillas', 'Sin balancearte: empieza cada vez desde quieto', 'Rodillas dobladas para hacerlo más fácil'],
  },
  'ej-prensa-unilateral': {
    fases: ['Un pie en el centro de la plataforma, rodilla doblada', 'Empuja con esa pierna sin que la pelvis gire'],
    props: PIERNA['ej-prensa-trineo'].props ?? PRENSA_PROPS,
    poses: [enPrensa(0, { P2: { a: [46, 9], d: 1 } }, -24), enPrensa(25, { P2: { a: [46, 9], d: 1 } }, 6)],
  },
};

/** Movilidades que se rehacen con las mismas piezas. */
const nino = (k: number): Pose => ({ ...CUATRO, h: [-39 + 5 * k, 22 + 4 * k], T: 2 + 14 * k, R: 10, Rc: 0.6, c: -16, B1: { m: [63, 3], e: 1, pa: 0, es: 1.4 - k } });
const RETRAIDA = SUPERIOR['ej-face-pull'];
const BANDA_PECHO: Prop[] = [{ t: 'linea', de: [104, 0], a: [104, 186], ancho: 5, rol: 'estructura' }, { t: 'banda', de: 'mano.0', a: [102, 160] }, { t: 'agarre', oculto: true }];

export const MOVILIDAD_CLASICA: Record<string, () => Ejecucion> = {
  'mov-gato-camello': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Camello: el pecho y la barriga caen con suavidad', 'Gato: empuja el suelo y redondea toda la espalda'],
    poses: [{ ...CUATRO, h: [0, 54], T: 1, R: -36, Rc: 0.45, pv: -12, c: 18, B1: { m: [55, 2], e: 1, pa: 0, re: 1.6 } }, { ...CUATRO, h: [0, 55], T: 0, R: 50, Rc: 0.55, pv: 16, c: -46, B1: { m: [55, 2], e: 1, pa: 0, re: -2.6 } }],
    claves: ['Mueve toda la columna, también la parte alta', 'Suelta el aire al redondear', 'Sin llegar al límite: es para mover, no para estirar fuerte'],
    musculos: m(['erectores espinales'], ['abdominales']),
  }),
  'mov-cuadrupedia-balanceo': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['En cuadrupedia, espalda larga', 'Lleva la cadera hacia los talones sin redondear la espalda'],
    poses: [CUATRO, { ...CUATRO, h: [-33, 38], T: -7, c: -6, pv: -2, B1: { m: [60, 2], e: 1, pa: 0, es: 1.2 } }],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    claves: ['Paras cuando la zona lumbar empieza a redondearse', 'Las manos no se mueven'],
    musculos: m(['glúteo mayor', 'dorsal ancho'], ['erectores espinales']),
  }),
  'mov-postura-nino': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Sentada sobre los talones, brazos largos al frente', 'Deja caer el pecho y respira hacia las costillas'],
    poses: [nino(1), nino(0)],
    claves: ['Los brazos se alargan desde los omóplatos', 'Un cojín entre muslos y pantorrillas si molestan las rodillas'],
    musculos: m(['dorsal ancho'], ['erectores espinales', 'glúteo mayor']),
  }),
  'mov-sentadilla-profunda-pausa': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['De pie, pies algo más abiertos que la cadera', 'Baja con los talones apoyados, codos por dentro de las rodillas, y respira'],
    poses: [sentadilla([-1, 97.5], 90, { codo: [6, 128], m: [16, 146] }), sentadilla([-21, 34], 70, { codo: [14, 64], m: [16, 88] }, { R: 9 })],
    guias: [{ t: 'vertical', por: 'tobillo.0', alto: 20 }],
    claves: ['Pecho abierto', 'Los codos empujan las rodillas hacia fuera con suavidad', 'Si el talón se levanta, ponle una cuña'],
    musculos: m(['cuádriceps', 'glúteo mayor'], ['aductores', 'sóleo']),
  }),
  'mov-zancada-caminando': () => ({ ...EQUIPO['ej-zancada-caminando'], musculos: m(['cuádriceps', 'glúteo mayor'], ['aductores']) }),
  'mov-elevacion-talones': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['De pie en el suelo, con una mano apoyada', 'Sube de puntillas en 2 segundos y baja en otros 2'],
    props: [{ t: 'linea', de: [41, 0], a: [41, 152], ancho: 4, rol: 'estructura' }], poses: [enElSuelo(0), enElSuelo(34)],
    claves: ['El peso va sobre el dedo gordo', 'Rodillas estiradas, sin bloquear', 'Sube derecho, sin irte hacia fuera'],
    musculos: m(['gemelos'], ['sóleo']),
  }),
  'mov-cuadriceps-de-pie': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['De pie, con una mano apoyada', 'Agarra el empeine y acerca el talón al glúteo, rodillas juntas'],
    props: [{ t: 'linea', de: [40, 0], a: [40, 170], ancho: 5, rol: 'estructura' }],
    poses: [
      { h: [0, 97.5], T: 90, R: 2, pv: 2, P1: { t: -88, s: -100, fp: 0 }, P2: { a: [0, 8], d: 1 }, B1: { m: [-6, 101], e: 1 }, B2: { m: [34, 124], e: -1 } },
      { h: [0, 97.5], T: 91, R: 2, pv: 6, P1: { t: -94, s: -236, fp: 52 }, P2: { a: [0, 8], d: 1 }, B1: { m: [-22, 106], e: 1 }, B2: { m: [34, 124], e: -1 } },
    ],
    guias: [{ t: 'linea', de: 'cadera', a: 'rodilla.0', mas: 4 }],
    claves: ['Aprieta el glúteo: así la pelvis no se va hacia delante', 'La rodilla apunta al suelo', 'Si la rodilla molesta, dobla menos'],
    musculos: m(['cuádriceps'], ['flexores de cadera']),
  }),
  'mov-dorsal-rack': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Manos en el rack a la altura de la cadera, brazos largos', 'Lleva la cadera atrás y deja caer el pecho entre los brazos'],
    props: [{ t: 'linea', de: [57, 0], a: [57, 178], ancho: 5, rol: 'estructura' }, { t: 'agarre', oculto: true }],
    poses: [
      { h: [-32, 97], T: 40, R: 4, Rc: 0.5, P1: { a: [-30, 8], d: 1 }, B1: { m: [51, 101], e: 1, es: 0.4 } },
      { h: [-60, 91], T: 5, R: -12, Rc: 0.7, c: 2, P1: { a: [-30, 8], d: 1 }, B1: { m: [51, 101], e: 1, es: 1.8 } },
    ],
    claves: ['El estiramiento se nota en el costado, no en el hombro', 'Rodillas sueltas', 'Respira hacia las costillas'],
    musculos: m(['dorsal ancho'], ['redondo mayor']),
  }),
  'mov-retraccion-escapular-banda': () => ({
    ...RETRAIDA, props: BANDA_PECHO, ajustes: undefined, agarre: undefined,
    fases: ['Banda a la altura del pecho o la cara, brazos largos', 'Junta los omóplatos y lleva las manos hacia la cara, codos abiertos'],
    control: { ...RETRAIDA.control!, props: [{ t: 'agarre', oculto: true }] },
    musculos: m(['romboides', 'trapecio medio'], ['deltoides posterior']),
  }),
};
