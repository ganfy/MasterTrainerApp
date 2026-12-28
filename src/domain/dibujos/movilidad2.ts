import type { Ejecucion, Prop } from '../ejecucion';
import type { Brazo, Pose, Vec } from '../figura';
import { munecaEnBanco } from './superior';

/** Movilidad y prehab que antes no tenían dibujo. */
const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });
const PIES: Pick<Pose, 'P1' | 'P2'> = { P1: { a: [10, 8], rodilla: [9.5, 53] }, P2: { a: [-10, 8], rodilla: [-9.5, 53] } };
const SENTADA: Pose = { h: [0, 54], T: 91, R: 3, pv: 2, P1: { a: [44, 8], d: 1 }, P2: { a: [40, 8], d: 1 }, B1: { m: [32, 62], e: -1 } };
const ASIENTO: Prop = { t: 'banco', x: [-24, 16], h: 46 };

/** De frente, brazos cruzados: al girar, los hombros se ven más juntos y los codos se van a un lado. */
const giro = (g: number): Pose => {
  const x = g * 11, junta = Math.abs(g) * 4.4;
  return { h: [0, 98], T: 90, ...PIES, B1: { codo: [x + 19 - junta, 127], m: [x - 7, 137], re: junta, es: -0.5 }, B2: { codo: [x - 19 + junta, 126], m: [x + 7, 131], re: junta, es: -0.5 } };
};
/** Brazo al frente y la otra mano llevando los dedos hacia abajo. */
const estiraMuneca = (mu: number): Pose => ({
  h: [0, 98], T: 90, R: 4, c: -8, P1: { a: [3, 8], d: 1 }, P2: { a: [-4, 8], d: 1 },
  B1: { u: -8, f: -4, mu }, B2: mu < -40 ? { m: [57, 134], e: -1, mu: 60 } : { m: [48, 126], e: -1, mu: 40 },
});
/** Boca arriba, visto desde arriba: las rodillas apuntan a quien mira y caen a un lado. */
const caen = (k: number): Pose => ({
  h: [0, 90], T: 90, P1: { rodilla: [9 + 33 * k, 84 - 4 * k], a: [9 + 40 * k, 62 - 14 * k] }, P2: { rodilla: [-9 + 40 * k, 84 - 7 * k], a: [-9 + 46 * k, 62 - 17 * k] },
  B1: { u: 0, f: 0 }, B2: { u: 180, f: 180 },
});
const figura4 = (t: number, R: number): Pose => {
  const q = (t * Math.PI) / 180, r: Vec = [46 * Math.cos(q), 10 + 46 * Math.sin(q)];
  return { h: [0, 10], T: 180, R, Rc: 0.25, pv: R * 0.6, c: 0, P2: { t, s: t - 88, fp: 4 }, P1: { a: [r[0] + 1, r[1] + 5], rodilla: [r[0] * 0.5 + 21, 34 + (r[1] - 50) * 0.3], fp: -4 }, B1: { m: [r[0] * 0.55 - 3, r[1] * 0.62], e: 1 } };
};
const sobreRodillo = (T: number, R: number): Pose => {
  const g = (T * Math.PI) / 180, s: Vec = [4 + 56 * Math.cos(g), 11 + 56 * Math.sin(g)];
  return { h: [4, 11], T, R, Rc: 0.68, pv: 4, c: R < 0 ? 16 : -14, P1: { a: [40, 8], d: 1 }, B1: { codo: [s[0] - 8, s[1] + 25], m: [s[0] - 17, s[1] + 5], re: 1 } };
};
const marcoPuerta = (x: number, re: number, R: number): Pose => ({
  h: [x, 96], T: 90, R, Rc: 0.75, c: 0, P1: { a: [-18, 11], d: 1, ta: 6 }, P2: { a: [26, 8], d: 1 }, B1: { codo: [1, 146], m: [3, 172], re }, B2: { u: -86, f: -74 },
});
const BANCO_MUNECA: Prop[] = [{ t: 'banco', x: [12, 45], h: 50 }, { t: 'mancuerna', hueca: true, i: 0, r: 3.6 }];
const excentrico = (palma: string, musculos: ReturnType<typeof m>): Ejecucion => ({
  vista: 'lateral', titulo: 'De cerca', cerca: [[4, 28], [76, 86]],
  fases: [`Antebrazo apoyado, palma hacia ${palma}: sube la muñeca con ayuda de la otra mano`, 'Suelta la ayuda y baja en 3 segundos, frenando el peso'],
  props: BANCO_MUNECA, poses: [munecaEnBanco(38), munecaEnBanco(-60)], media: munecaEnBanco(-8),
  claves: ['Solo trabaja la bajada', 'El antebrazo no se despega del apoyo', 'Peso ligero: tienes que poder frenarlo'],
  musculos,
});
const brazoBanda: Brazo = { m: [17, 121], e: -1, re: 2.6, es: -1.2 };

export const MOVILIDAD_2: Record<string, () => Ejecucion> = {
  'mov-rotacion-tronco-pie': () => ({
    vista: 'frontal', titulo: 'Vista frontal', fases: ['Pies firmes y brazos cruzados sobre el pecho', 'Gira el pecho a un lado y al otro; la mirada acompaña'],
    poses: [giro(-1), giro(1)], media: giro(0),
    claves: ['La cadera casi no se mueve', 'Gira el pecho, no solo los brazos', 'Suave: sin tomar impulso'],
    musculos: m(['oblicuos'], ['erectores espinales']),
  }),
  'mov-circulos-tobillo': () => ({
    vista: 'lateral', titulo: 'De cerca', cerca: [[14, 4], [92, 70]], fases: ['Pie en el aire: lleva la punta hacia ti', 'Sigue el círculo hasta estirar la punta, por dentro y por fuera'],
    props: [ASIENTO],
    poses: [{ ...SENTADA, P1: { t: 2, s: -58, fp: -18 } }, { ...SENTADA, P1: { t: 2, s: -58, fp: 38 } }],
    claves: ['La pierna no se mueve: solo el pie', 'Círculos amplios y lentos, en los dos sentidos'],
    musculos: m(['tibial anterior', 'gemelos'], ['estabilizadores del tobillo']),
  }),
  'mov-circulos-muneca': () => ({
    vista: 'lateral', titulo: 'De cerca', cerca: [[-14, 96], [66, 160]], fases: ['Codos doblados, muñecas arriba', 'Dibuja un círculo amplio hasta llevarlas abajo, despacio'],
    poses: [
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -80, f: 14, mu: 62 } },
      { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -80, f: 14, mu: -42 } },
    ],
    claves: ['El antebrazo se queda quieto', 'Si algo pincha, haz el círculo más pequeño'],
    musculos: m(['antebrazo']),
  }),
  'mov-rana': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['En cuadrupedia, rodillas separadas y pies hacia fuera', 'Lleva la cadera hacia atrás hasta un estiramiento suave por dentro del muslo'],
    props: [{ t: 'colchoneta', x: [-66, 90] }],
    poses: [
      { h: [4, 48], T: 2, R: 2, pv: -4, c: -10, P1: { a: [-36, 8], rodilla: [2, 6] }, B1: { m: [60, 2], e: -1, pa: 0 } },
      { h: [-24, 36], T: 4, R: 4, pv: -6, c: -8, P1: { a: [-36, 8], rodilla: [2, 6] }, B1: { m: [60, 2], e: -1, pa: 0 } },
    ],
    claves: ['La espalda va larga: no se redondea al ir atrás', 'Ancho cómodo: manda la ingle', 'Balancéate despacio, sin rebotar'],
    musculos: m(['aductores'], ['glúteo mayor']),
  }),
  'mov-pecho-marco': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Antebrazo en el marco, codo a la altura del hombro', 'Avanza un poco el cuerpo hasta notar el pecho'],
    props: [{ t: 'linea', de: [5, 0], a: [5, 196], ancho: 5, rol: 'estructura' }],
    poses: [marcoPuerta(-4, 0, 4), marcoPuerta(13, 3, -6)],
    claves: ['Avanza el cuerpo entero, no solo el pecho', 'La espalda baja no se arquea', 'Si molesta delante del hombro, baja el codo'],
    musculos: m(['pectoral mayor'], ['deltoides anterior', 'bíceps']),
  }),
  'mov-cuello-lateral': () => ({
    vista: 'frontal', titulo: 'De cerca', cerca: [[-42, 112], [42, 190]], fases: ['Hombros sueltos y mirada al frente', 'Lleva la oreja hacia el hombro y respira ahí'],
    poses: [
      { h: [0, 98], T: 90, c: 0, ...PIES, B1: { u: -82, f: -88 }, B2: { u: -98, f: -92 } },
      { h: [0, 98], T: 90, c: 30, ...PIES, B1: { u: -82, f: -88, es: -1.6 }, B2: { u: -98, f: -92, es: 0 } },
    ],
    claves: ['El hombro contrario baja: ahí nace el estiramiento', 'Sin tirar con la mano', 'Si baja hormigueo por el brazo, para'],
    musculos: m(['trapecio superior']),
  }),
  'mov-flexores-muneca': () => ({
    vista: 'lateral', titulo: 'De cerca', cerca: [[-22, 96], [84, 176]], fases: ['Brazo estirado al frente, palma hacia arriba', 'La otra mano lleva los dedos hacia abajo hasta estirar el antebrazo por dentro'],
    poses: [estiraMuneca(-6), estiraMuneca(-78)],
    claves: ['Codo estirado, sin bloquearlo', 'Tira de la palma, no solo de los dedos', 'Suave: 20 o 30 segundos'],
    musculos: m(['antebrazo']),
  }),
  'mov-extensores-muneca': () => ({
    vista: 'lateral', titulo: 'De cerca', cerca: [[-22, 96], [84, 176]], fases: ['Brazo estirado al frente, palma hacia abajo', 'La otra mano lleva el dorso hacia ti hasta estirar la parte de arriba del antebrazo'],
    poses: [estiraMuneca(-6), estiraMuneca(-74)],
    claves: ['Codo estirado, sin bloquearlo', 'Empuja desde el dorso, no desde los dedos', 'Suave: 20 o 30 segundos'],
    musculos: m(['antebrazo']),
  }),
  'mov-rotacion-lumbar-supina': () => ({
    vista: 'frontal', titulo: 'Vista desde arriba', cerca: [[-76, 26], [76, 186]], fases: ['Boca arriba, rodillas dobladas y brazos en cruz', 'Deja caer las rodillas juntas a un lado, vuelve y cambia'],
    props: [{ t: 'linea', de: [0, 66], a: [0, 158], ancho: 64 }],
    poses: [caen(0), caen(1)], media: caen(0.5),
    claves: ['Los dos hombros siguen en el suelo', 'Baja solo hasta donde el hombro no se despega', 'Suelta el aire al caer'],
    musculos: m(['oblicuos', 'erectores espinales'], ['glúteo medio']),
  }),
  'mov-figura-4': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Boca arriba, un tobillo sobre la rodilla contraria', 'Tira del muslo de abajo hacia el pecho hasta notar el glúteo'],
    props: [{ t: 'colchoneta', x: [-86, 60] }],
    poses: [figura4(74, 0), figura4(108, 8)],
    claves: ['Cabeza y hombros sueltos en el suelo', 'El tobillo se apoya en el muslo, justo antes de la rodilla', 'La rodilla cruzada se abre sola: no la empujes'],
    musculos: m(['glúteo mayor', 'glúteo medio'], ['rotadores externos de cadera']),
  }),
  'mov-pie-pelota': () => ({
    vista: 'lateral', titulo: 'De cerca', cerca: [[-6, -4], [80, 64]], fases: ['Pelota bajo el talón', 'Rueda despacio hasta la base de los dedos y vuelve'],
    props: [ASIENTO, { t: 'linea', de: [44, 4], a: [44.1, 4], ancho: 8 }],
    poses: [{ ...SENTADA, P1: { a: [48, 16], d: 1, fp: 2 }, P2: { a: [12, 8], d: 1 } }, { ...SENTADA, P1: { a: [34, 16], d: 1, fp: 4 }, P2: { a: [12, 8], d: 1 } }],
    claves: ['Presión suave y constante', 'Evita los puntos que duelen de forma aguda'],
    musculos: m(['estabilizadores del tobillo']),
  }),
  'mov-toracica-rodillo': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Rodillo bajo la mitad de la espalda y manos sosteniendo la cabeza', 'Abre el pecho sobre el rodillo y vuelve'],
    props: [{ t: 'linea', de: [-32, 7], a: [-31.9, 7], ancho: 14 }],
    poses: [sobreRodillo(158, 26), sobreRodillo(170, -30)],
    claves: ['Las costillas de abajo no se abren: el arco es arriba', 'Las manos sostienen el cuello, no tiran', 'Nunca sobre la zona lumbar'],
    musculos: m(['erectores espinales'], ['pectoral mayor', 'abdominales']),
  }),
  'mov-serrato-pared': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Manos en la pared a la altura del pecho, codos estirados', 'Empuja la pared: los omóplatos se separan y la espalda alta se redondea'],
    props: [{ t: 'pared', x: 57, hacia: 1, alto: 190 }],
    poses: [
      { h: [-6, 97], T: 85, R: -6, Rc: 0.8, c: 0, P1: { a: [-14, 8], d: 1 }, B1: { m: [53, 146], e: -1, pa: 90, re: 2.6, es: -0.8 } },
      { h: [-6, 97], T: 86, R: 24, Rc: 0.8, c: -4, P1: { a: [-14, 8], d: 1 }, B1: { m: [53, 146], e: -1, pa: 90, re: -4, es: -0.8 } },
    ],
    claves: ['Los codos no se doblan: solo se mueven los omóplatos', 'Hombros lejos de las orejas', 'Vuelve despacio, sin dejar caer el pecho'],
    musculos: m(['serrato'], ['pectoral menor', 'trapecio inferior']),
  }),
  'mov-retraccion-cervical': () => ({
    vista: 'lateral', titulo: 'De cerca', cerca: [[-34, 118], [46, 190]], fases: ['Mirada al frente, cabeza adelantada', 'Llévala hacia atrás en línea recta, como haciendo doble mentón, y aguanta 5 segundos'],
    poses: [
      { h: [0, 98], T: 90, R: 16, Rc: 0.85, c: -34, P1: { a: [0, 8], d: 1 }, B1: { u: -88, f: -82, re: -2 } },
      { h: [0, 98], T: 90, R: 4, Rc: 0.85, c: 3, P1: { a: [0, 8], d: 1 }, B1: { u: -92, f: -84, re: 0.8 } },
    ],
    claves: ['La barbilla va hacia atrás, no hacia abajo', 'La nuca se alarga', 'Si baja hormigueo por el brazo, para'],
    musculos: m(['trapecio superior']),
  }),
  'mov-excentrico-extensores-muneca': () => excentrico('abajo', m(['antebrazo'])),
  'mov-excentrico-flexores-muneca': () => excentrico('arriba', m(['antebrazo'])),
  'mov-isometrico-hombro-pared': () => ({
    vista: 'frontal', titulo: 'Vista frontal', estatico: true, fases: ['Codo pegado al costado y doblado a 90°, dorso de la mano en la pared', 'Empuja hacia fuera sin que el brazo se mueva; luego, con la palma, hacia dentro'],
    props: [{ t: 'pared', x: 37, hacia: 1, alto: 190 }],
    poses: [0, 1].map(() => ({ h: [0, 98], T: 90, ...PIES, B1: { codo: [20, 124], m: [31, 121], es: -0.8 }, B2: { u: -99, f: -92, es: -0.8 } })) as [Pose, Pose],
    claves: ['Empuja a la mitad de tu fuerza', 'El codo no se separa del cuerpo', 'Cuello suelto y respira'],
    musculos: m(['manguito rotador'], ['deltoides posterior']),
  }),
  'mov-remo-isometrico-banda': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Banda anclada enfrente, brazos largos', 'Lleva los codos al costado, junta los omóplatos y mantén 20 segundos'],
    props: [{ t: 'linea', de: [96, 0], a: [96, 170], ancho: 5, rol: 'estructura' }, { t: 'banda', de: 'mano.0', a: [94, 124] }, { t: 'agarre' }],
    poses: [
      { h: [-4, 97], T: 90, R: 8, Rc: 0.75, P1: { a: [4, 8], d: 1 }, P2: { a: [-14, 8], d: 1 }, B1: { m: [47, 128], e: -1, re: -2.6 } },
      { h: [-5, 97], T: 92, R: -6, Rc: 0.75, P1: { a: [4, 8], d: 1 }, P2: { a: [-14, 8], d: 1 }, B1: brazoBanda },
    ],
    claves: ['Hombros lejos de las orejas', 'Esfuerzo moderado: puedes respirar', 'El tronco no se echa atrás'],
    musculos: m(['romboides', 'trapecio medio'], ['dorsal ancho', 'deltoides posterior']),
  }),
};
