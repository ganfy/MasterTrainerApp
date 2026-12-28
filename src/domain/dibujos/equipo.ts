import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';
import { bisagra, bulgara, bulgaraFrente, PIERNA } from './pierna';
import { pressSentado, SUPERIOR } from './superior';

/** El mismo movimiento con otro equipo, y los saltos: antes salían con el dibujo general de su patrón. */
const GUIA_SMITH = (x: number): Prop => ({ t: 'linea', de: [x, 0], a: [x, 206], ancho: 3, rol: 'estructura' });
const PLATO = 13;
const SENTADA_F: Pick<Pose, 'P1' | 'P2'> = { P1: { a: [14, 8], rodilla: [14, 50] }, P2: { a: [-14, 8], rodilla: [-14, 50] } };
const EN_MUSLO: Pose['B1'] = { m: [-18, 58], codo: [-30, 80] };

// ---------- Empujes ----------
/** Boca arriba en el banco: los omóplatos van juntos y abajo todo el tiempo. */
const enBanco = (codo: Vec, m: Vec, re: number): Pose => ({ h: [0, 56], T: 179, R: -7, Rc: 0.7, pv: 0, c: 0, P1: { a: [40, 8], rodilla: [43, 52] }, B1: { codo, m, es: -1, re } });
const BANCO_PLANO: Prop = { t: 'banco', x: [-82, 8], h: 45 };
const PRESS_BANCA: [Pose, Pose] = [enBanco([-38, 44], [-41, 70], 1.8), enBanco([-51, 81], [-50, 107], -0.2)];
/** El mismo press visto desde el techo. */
const desdeTecho = (codo: Vec, m: Vec): Pose => ({
  h: [0, 90], T: 90, P1: { a: [17, 40], rodilla: [15, 60] }, P2: { a: [-17, 40], rodilla: [-15, 60] }, B1: { codo, m, es: -0.6 }, B2: { codo: [-codo[0], codo[1]], m: [-m[0], m[1]], es: -0.6 },
});
const controlBanca = (prop: Prop): Ejecucion['control'] => ({
  titulo: 'Desde arriba: codos en flecha', vista: 'frontal', cerca: [[-68, 34], [68, 188]], props: [{ t: 'linea', de: [0, 92], a: [0, 158], ancho: 26 }, prop],
  poses: [desdeTecho([35, 127], [33, 136]), desdeTecho([24, 140], [22, 142])],
  claves: ['Codos a medio camino entre pegados y abiertos en T', 'Los dos lados suben igual'],
});
const inclinado = (codo: Vec, m: Vec, re: number): Pose => ({ h: [0, 52], T: 148, R: -7, Rc: 0.7, pv: 0, c: 0, P1: { a: [46, 8], rodilla: [44, 51] }, B1: { codo, m, es: -1, re } });
const pressArribaF = (codo: Vec, m: Vec, es: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, 52], T: 90, ...SENTADA_F, B1: { codo, m, es }, B2: { codo: [-codo[0], codo[1]], m: [-m[0], m[1]], es }, ...mas,
});
const RESPALDO_F: Prop[] = [{ t: 'linea', de: [0, 60], a: [0, 98], ancho: 30 }, { t: 'banco', x: [-20, 20], h: 45 }];

// ---------- Tirones ----------
const enBancoRemo = (m: Vec, codo: Vec, es: number, re: number, T: number): Pose => ({
  h: [0, 95], T, R: 2, Rc: 0.5, pv: 0, c: -4, P1: { a: [-10, 8], d: 1 }, P2: { a: [-42, 51], rodilla: [2, 52] }, B1: { m, codo, es, re }, B2: { m: [58, 50], e: -1, pa: 0 },
});
/** Pecho en un banco inclinado, puntas de los pies en el suelo. */
const enInclinado = (codo: Vec, m: Vec, es: number, re: number): Pose => ({
  h: [-6, 64], T: 36, R: 0, Rc: 0.5, pv: 0, c: 2, P1: { a: [-84, 21], d: 1, ta: 13 }, B1: { codo, m, es, re },
});
const BANCO_INCL: Prop[] = [{ t: 'linea', de: [2, 52], a: [48, 86], ancho: 8 }, { t: 'linea', de: [30, 2], a: [26, 66], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [-20, 2], a: [56, 2], ancho: 4, rol: 'estructura' }];
const ESCAPULAS_REMO = SUPERIOR['ej-remo-polea'].control;
const pull = (codo: Vec, m: Vec, T: number, re: number, es: number): Pose => ({ h: [-8, 96], T, R: 2, Rc: 0.5, pv: 2, c: 0, P1: { a: [0, 8], d: 1 }, B1: { codo, m, es, re } });
/** Dominada en máquina: las rodillas van sobre una plataforma que ayuda a subir. */
const asistida = (y: number, T: number, R: number, es: number, re: number): Pose => ({ h: [0, y], T, R, Rc: 0.7, c: 0, P1: { t: -84, s: -174 }, B1: { m: [8, 219], e: -1, es, re } });
const unBrazo = (codo: Vec, m: Vec, es: number, re: number): Pose => ({ h: [0, 56], T: 90, P1: { a: [12, 8], rodilla: [12, 52] }, P2: { a: [-12, 8], rodilla: [-12, 52] }, B1: { codo, m, es, re }, B2: { m: [-18, 62], codo: [-30, 84] } });

// ---------- Bisagras y sentadillas ----------
const hack = (d: number): Pose => ({ h: [-4 + 0.5 * d, 88 - 0.866 * d], T: 118, R: 0, pv: 0, c: -10, P1: { a: [38, 17], d: 1, fp: -8 }, B1: { u: -36, f: 62, es: -0.6 } });
const zancada = (h: Vec, delante: Pose['P1'], detras: Pose['P2'], mas: Partial<Pose> = {}): Pose => ({ h, T: 87, R: 3, Rc: 0.5, pv: 2, P1: delante, P2: detras, B1: { u: -92, f: -86 }, ...mas });

// ---------- Saltos ----------
const cuarto = (x: number, suelo = 0, mas: Partial<Pose> = {}): Pose => ({ h: [x - 22, 70 + suelo], T: 60, R: 5, Rc: 0.5, pv: 0, c: -6, P1: { a: [x, 8 + suelo], d: 1 }, B1: { u: -132, f: -118 }, ...mas });
const aterriza = (x: number, suelo = 0, mas: Partial<Pose> = {}): Pose => cuarto(x, suelo, { B1: { u: -52, f: -20 }, ...mas });
const rodillasF = (h: number, rx: number, mas: Partial<Pose> = {}): Pose => ({
  h: [0, h], T: 90, P1: { a: [12, 8], rodilla: [rx, 8 + (h - 8) * 0.5] }, P2: { a: [-12, 8], rodilla: [-rx, 8 + (h - 8) * 0.5] }, B1: { u: -62, f: -40 }, B2: { u: -118, f: -140 }, ...mas,
});
const RODILLAS_F: Ejecucion['control'] = {
  titulo: 'De frente: rodillas al caer', vista: 'frontal', poses: [rodillasF(97, 11.5), rodillasF(70, 15)],
  guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'linea', de: 'rodilla.1', a: 'tobillo.1', mas: 8 }],
  claves: ['Las rodillas caen sobre los pies, no hacia dentro', 'Los dos pies llegan a la vez'],
};
const deLadoALado = (s: 1 | -1): Pose => {
  const apoyo = { a: [s * 40, 8] as Vec, rodilla: [s * 36, 49] as Vec }, libre = { a: [s * 8, 30] as Vec, rodilla: [s * 14, 62] as Vec };
  return { h: [s * 27, 88], T: 90 - s * 9, P1: s === 1 ? apoyo : libre, P2: s === 1 ? libre : apoyo, B1: { u: -40 - s * 12, f: -24 }, B2: { u: -140 - s * 12, f: -156 } };
};
const salta = (y: number): Pose => ({
  h: [0, 97 + y], T: 90, P1: { a: [8, 8 + y], rodilla: [9, 53 + y] }, P2: { a: [-8, 8 + y], rodilla: [-9, 53 + y] },
  B1: { codo: [25, 126 + y], m: [44, 112 + y] }, B2: { codo: [-25, 126 + y], m: [-44, 112 + y] },
});

const JALON = SUPERIOR['ej-jalon'], REMO = SUPERIOR['ej-remo-polea'], PRESS = SUPERIOR['ej-press-pecho-maquina'];
const HT = PIERNA['ej-hip-thrust'], BANCO_HT: Prop = { t: 'banco', x: [-100, -58], h: 46 };
const hipThrust = (props: Prop[], abajo: string, claves: string[], manos: [Vec, Vec]): Ejecucion => ({
  vista: 'lateral', titulo: 'Vista lateral', fases: [abajo, 'Empuja con los talones hasta alinear tronco y muslos'], props,
  poses: [{ ...HT.poses![0], B1: { m: manos[0], e: -1 } }, { ...HT.poses![1], B1: { m: manos[1], e: -1 } }],
  guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 4 }], claves,
});

export const EQUIPO: Record<string, Ejecucion> = {
  'ej-press-banca-mancuernas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Mancuernas a los lados del pecho, omóplatos juntos', 'Empuja hacia arriba sin despegar los hombros del banco'],
    props: [BANCO_PLANO, { t: 'mancuerna', hueca: true }], poses: PRESS_BANCA,
    claves: ['Antebrazos verticales', 'Pies firmes en el suelo', 'Baja en 2 o 3 segundos'], control: controlBanca({ t: 'mancuerna', largo: true }),
  },
  'ej-press-banca-barra': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Baja la barra hasta la mitad del pecho', 'Empuja hasta que quede encima de los hombros'],
    props: [BANCO_PLANO, { t: 'agarre', disco: PLATO }], poses: PRESS_BANCA,
    claves: ['Omóplatos juntos contra el banco', 'Muñeca recta: la barra encima del antebrazo', 'Con peso, usa topes o pide ayuda'], control: controlBanca({ t: 'barra', en: 'mano', ancho: 58 }),
  },
  'ej-press-banca-smith': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['La barra baja por la guía hasta la mitad del pecho', 'Empuja en línea recta sin bloquear los codos'],
    props: [GUIA_SMITH(-46), BANCO_PLANO, { t: 'agarre', disco: PLATO }], poses: [enBanco([-40, 44], [-46, 69], 1.8), enBanco([-49, 81], [-46, 106], -0.2)],
    claves: ['Mueve el banco, no la espalda, para que la barra caiga en el pecho', 'Pon los seguros un poco por encima del pecho', 'Omóplatos juntos'], control: controlBanca({ t: 'barra', en: 'mano', ancho: 58 }),
  },
  'ej-press-inclinado-mancuernas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Banco a unos 30°, mancuernas a la altura del pecho', 'Empuja hacia el techo sin chocar las mancuernas'],
    props: [{ t: 'linea', de: [-9, 42], a: [-66, 78], ancho: 8 }, { t: 'linea', de: [-48, 2], a: [-44, 60], ancho: 4, rol: 'estructura' }, { t: 'banco', x: [-12, 16], h: 41 }, { t: 'mancuerna', hueca: true }],
    poses: [inclinado([-28, 66], [-30, 92], 1.8), inclinado([-42, 107], [-41, 133], -0.2)],
    claves: ['Más inclinación trabaja más el hombro que el pecho', 'Antebrazos verticales', 'La zona lumbar no se despega de más'],
  },
  'ej-press-pecho-unilateral': {
    ...PRESS,
    fases: ['Un asa a la altura del pecho; la otra mano, en el muslo', 'Empuja con un brazo sin que el tronco gire'],
    poses: [pressSentado([22, 105], [-1, 97], 2, { B2: { m: [30, 68], e: -1 } }), pressSentado([50, 107], [27, 102], -0.4, { B2: { m: [30, 68], e: -1 } })],
    claves: ['Los dos omóplatos siguen apoyados', 'El abdomen evita el giro', 'Mismas repeticiones en cada lado'], control: undefined,
  },
  'ej-press-hombro': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Mancuernas a la altura de los hombros, codos debajo', 'Empuja hacia arriba hasta casi estirar los codos'],
    props: [...RESPALDO_F, { t: 'mancuerna', largo: true }], poses: [pressArribaF([37, 88], [36, 114], -0.8), pressArribaF([27, 131], [21, 157], 1.6)],
    claves: ['Antebrazos verticales, como columnas', 'La zona lumbar no se arquea', 'Los omóplatos suben con los brazos'],
    control: { titulo: 'De lado', vista: 'lateral', props: [{ t: 'banco', x: [-26, 12], h: 48 }, { t: 'linea', de: [-15, 52], a: [-17, 118], ancho: 6 }, { t: 'mancuerna' }], poses: [pressSentado([15, 118], [11, 92], 0, { T: 91, R: 0 }), pressSentado([4, 164], [7, 138], 0, { T: 91, R: 0 })], claves: ['Codos un poco por delante del cuerpo'] },
  },
  'ej-press-hombro-maquina': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Asas a la altura de los hombros y espalda en el respaldo', 'Empuja hacia arriba hasta casi estirar los brazos'],
    props: [{ t: 'banco', x: [-26, 12], h: 48 }, { t: 'linea', de: [-15, 52], a: [-17, 128], ancho: 6 }, { t: 'asa', pivote: [-56, 126], r: 3.4 }],
    poses: [pressSentado([15, 118], [11, 92], 0, { T: 91, R: 0 }), pressSentado([5, 163], [8, 137], 0, { T: 91, R: 0 })],
    claves: ['Codos un poco por delante del cuerpo', 'La zona lumbar sigue apoyada', 'Baja en 2 o 3 segundos'],
    control: { titulo: 'De frente', vista: 'frontal', props: [...RESPALDO_F, { t: 'asa', r: 3.4 }], poses: [pressArribaF([37, 88], [36, 114], -0.8), pressArribaF([29, 131], [26, 157], 1.6)], claves: ['Cuello largo: los hombros no se encogen'] },
  },
  'ej-press-hombro-unilateral': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Una mancuerna a la altura del hombro; la otra mano, en el muslo', 'Empuja hacia arriba sin inclinarte'],
    props: [...RESPALDO_F, { t: 'mancuerna', largo: true, i: 0 }], poses: [pressArribaF([37, 88], [36, 114], -0.8, { B2: EN_MUSLO }), pressArribaF([27, 131], [21, 157], 1.6, { B2: EN_MUSLO })],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    claves: ['El tronco no se va hacia el otro lado', 'Antebrazo vertical', 'Mismas repeticiones en cada brazo'],
  },
  'ej-jalon-neutro': {
    ...JALON,
    fases: ['Palmas enfrentadas y brazos largos: los omóplatos suben', 'Baja los omóplatos y lleva los codos hacia las costillas'],
    claves: ['Hombros lejos de las orejas antes de doblar los codos', 'Los codos bajan por delante, cerca del cuerpo', 'Sin balancearte'],
    ajustes: JALON.ajustes?.map((a, i) => (i === 1 ? { ...a, texto: 'Agarre neutro: palmas enfrentadas, con las manos al ancho de los hombros o más juntas.' } : a)),
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'triangulo', texto: 'Palmas enfrentadas, con el pulgar rodeando el asa.' },
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true, props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'cable', a: [0, 214], i: 0, detras: true }, { t: 'cable', a: [0, 214], i: 1, detras: true }, { t: 'agarre' }],
      poses: [
        { ...unBrazo([18, 145], [8, 169], 1.2, -1), B2: { codo: [-18, 145], m: [-8, 169], es: 1.2, re: -1 } },
        { ...unBrazo([26, 88], [9, 106], -2, 2.6), B2: { codo: [-26, 88], m: [-9, 106], es: -2, re: 2.6 } },
      ],
      claves: ['Al bajar, los omóplatos se juntan y descienden'],
    },
  },
  'ej-jalon-unilateral': {
    vista: 'frontal', titulo: 'Vista posterior: escápula', espalda: true,
    fases: ['Un brazo largo arriba: el omóplato sube y gira con él', 'Baja el omóplato y lleva el codo al costado'],
    props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'cable', a: [20, 214], i: 0, detras: true }, { t: 'agarre', i: 0 }],
    poses: [unBrazo([22, 145], [20, 170], 1.6, -1), unBrazo([26, 84], [25, 107], -2, 2.4)],
    claves: ['El tronco no gira ni se inclina', 'Hombro lejos de la oreja', 'Codo hacia la cadera'],
    control: { titulo: 'De lado', vista: 'lateral', props: JALON.props, poses: [{ ...JALON.poses[0], B2: { m: [34, 66], e: -1 } }, { ...JALON.poses[1], T: 100, R: -12, B2: { m: [34, 66], e: -1 } }], claves: ['Pecho alto, sin balancearte'] },
  },
  'ej-pullover-polea': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Tronco algo inclinado y brazos casi estirados arriba', 'Lleva la barra a los muslos en un arco amplio'],
    props: [{ t: 'torre', x: 92, polea: [70, 212], alto: 216 }, { t: 'cable', a: [70, 208] }, { t: 'agarre' }],
    poses: [pull([28, 164], [51, 175], 68, -2, 1.4), pull([4, 119], [14, 96], 76, 2, -1.4)],
    media: pull([36, 137], [61, 134], 72, 0, 0),
    claves: ['Los codos no se doblan más por el camino', 'Costillas abajo: la lumbar no se arquea', 'Empieza bajando los omóplatos'],
  },
  'ej-dominada-asistida': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Rodillas en la plataforma y brazos largos', 'Baja los omóplatos y sube hasta pasar la barbilla'],
    props: [{ t: 'linea', de: [58, 0], a: [58, 228], ancho: 5, rol: 'estructura' }, { t: 'linea', de: [58, 225], a: [8, 225], ancho: 4, rol: 'estructura' }, { t: 'rodillo', seg: 'pierna', k: 0.32, lado: -8, r: 3.4, largo: 40 }, { t: 'agarre' }],
    poses: [asistida(112, 92, 6, 1.4, -1), asistida(158, 97, -14, -1.6, 2.4)],
    claves: ['Primero los omóplatos, luego los codos', 'Sin balancearte', 'Cada semana, un poco menos de ayuda'],
    agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Palmas hacia delante, un poco más abiertas que los hombros.' },
    control: {
      titulo: 'Por detrás: escápulas', vista: 'frontal', espalda: true, props: [{ t: 'linea', de: [-62, 232], a: [62, 232], ancho: 3.6, rol: 'estructura' }, { t: 'agarre', oculto: true }],
      poses: [
        { h: [0, 118], T: 90, P1: { t: -86, s: -92, fp: 30 }, P2: { t: -94, s: -88, fp: 30 }, B1: { m: [34, 224], codo: [28, 200], es: 1.6, re: -1 }, B2: { m: [-34, 224], codo: [-28, 200], es: 1.6, re: -1 } },
        { h: [0, 162], T: 90, P1: { t: -86, s: -92, fp: 30 }, P2: { t: -94, s: -88, fp: 30 }, B1: { m: [34, 224], codo: [36, 199], es: -2.2, re: 2.4 }, B2: { m: [-34, 224], codo: [-36, 199], es: -2.2, re: 2.4 } },
      ],
      claves: ['Colgada, los omóplatos suben; al tirar, bajan'],
    },
  },
  'ej-remo-polea-unilateral': {
    ...REMO,
    fases: ['Un brazo largo: el omóplato va hacia delante sin que el tronco gire', 'Lleva el codo atrás hasta el costado'],
    poses: [{ ...REMO.poses[0], T: 88, R: 6, B1: { m: [55, 97], e: -1, es: 0.6, re: -3 }, B2: { m: [32, 68], e: -1 } }, { ...REMO.poses[1], T: 93, R: -10, B2: { m: [32, 68], e: -1 } }],
    claves: ['El tronco no gira', 'El hombro no se adelanta al soltar', 'Empieza por el lado más débil'], ajustes: undefined,
    agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'asas', texto: 'Una mano en el asa, con el pulgar hacia arriba.' },
    control: { titulo: 'Vista posterior: escápula', vista: 'frontal', espalda: true, props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'agarre', i: 0, oculto: true }], poses: [unBrazo([17, 99], [8, 96], 0.6, -2.8), unBrazo([25, 86], [13, 85], -1.4, 3)], claves: ['Trabaja un solo omóplato; el otro lado queda quieto'] },
  },
  'ej-remo-mancuerna': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Mano y rodilla en el banco, brazo largo', 'Lleva el codo hacia la cadera sin girar el tronco'],
    props: [{ t: 'banco', x: [-46, 80], h: 45 }, { t: 'mancuerna', i: 0, hueca: true }],
    poses: [enBancoRemo([50, 47], [52, 72], 0.6, -2.4, 5), enBancoRemo([24, 78], [25, 104], -1.2, 2.4, 7)],
    claves: ['La espalda queda larga, como una mesa', 'Los dos hombros a la misma altura', 'Piensa en el codo, no en la mano'], control: ESCAPULAS_REMO,
  },
  'ej-remo-barra': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Tronco inclinado con la espalda larga, brazos colgando', 'Lleva la barra al ombligo juntando los omóplatos'],
    props: [{ t: 'agarre', disco: PLATO }],
    poses: [bisagra(0.76, { B1: { codo: [16, 97], m: [17, 71], re: -2.4 } }), bisagra(0.74, { R: -4, B1: { codo: [-19, 123], m: [2, 108], re: 2.4 } })],
    claves: ['El tronco no sube para ayudar', 'Barra cerca de los muslos', 'Si la lumbar se cansa antes, usa el banco inclinado'], control: ESCAPULAS_REMO,
  },
  'ej-remo-mancuernas-banco': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Pecho en el banco inclinado, brazos colgando', 'Lleva los codos atrás juntando los omóplatos'],
    props: [...BANCO_INCL, { t: 'mancuerna', hueca: true }], poses: [enInclinado([40, 70], [40, 44], 0.6, -2.4), enInclinado([12, 97], [20, 73], -1.2, 2.4)],
    claves: ['El pecho no se despega del banco', 'Codos cerca del cuerpo', 'Cuello largo, mirada al suelo'], control: ESCAPULAS_REMO,
  },
  'ej-aperturas-posteriores-banco': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Pecho en el banco inclinado, brazos colgando', 'Abre los brazos a los lados hasta la línea de los hombros'],
    props: [...BANCO_INCL, { t: 'mancuerna', hueca: true }], poses: [enInclinado([40, 70], [40, 45], 0.4, -2), enInclinado([36, 101], [37, 106], -0.6, 2)],
    claves: ['Codos apenas doblados', 'Piensa en separar las manos', 'Poco peso y sin impulso'], control: {
      titulo: 'Por detrás: escápulas', vista: 'frontal', espalda: true, props: [{ t: 'banco', x: [-20, 20], h: 45 }, { t: 'mancuerna' }],
      poses: SUPERIOR['ej-aperturas-posteriores'].poses, claves: ['Para en la línea de los hombros'],
    },
  },

  'ej-hip-thrust-smith': hipThrust([GUIA_SMITH(-9), BANCO_HT, { t: 'rodillo', seg: 'tronco', k: 0.07, lado: -12, r: 5, placa: 13 }], 'Espalda alta en el banco y la barra de la guía sobre la cadera', ['La barra cae justo en el pliegue de la cadera', 'Arriba, espinillas verticales', 'Costillas abajo: no arquees la lumbar'], [[-20, 34], [-20, 61]]),
  'ej-hip-thrust-maquina': hipThrust([{ t: 'linea', de: [-70, 8], a: [-70, 44], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [-80, 38], a: [-62, 46], ancho: 9 }, { t: 'linea', de: [-90, 3], a: [70, 3], ancho: 4, rol: 'estructura' }, { t: 'rodillo', seg: 'tronco', k: 0.07, lado: -12, r: 6 }], 'Espalda en el respaldo y rodillo sobre la cadera', ['El rodillo va en el pliegue de la cadera, no en el abdomen', 'Aguanta 1 segundo arriba', 'Costillas abajo'], [[-20, 34], [-20, 61]]),
  'ej-hip-thrust-mancuerna': hipThrust([BANCO_HT, { t: 'mancuerna', i: 0, hueca: true }], 'Espalda alta en el banco y una mancuerna sobre la cadera', ['Sujeta la mancuerna con las dos manos', 'Arriba, espinillas verticales', 'Costillas abajo'], [[-26, 37], [-22, 64]]),

  'ej-peso-muerto-rumano-mancuernas': {
    ...(PIERNA['ej-peso-muerto-rumano'] as Ejecucion),
    fases: ['Una mancuerna en cada mano, delante de los muslos', 'La cadera va atrás y las mancuernas bajan rozando las piernas'], props: [{ t: 'mancuerna' }], ajustes: undefined,
  },
  'ej-peso-muerto-rumano-smith': {
    ...(PIERNA['ej-peso-muerto-rumano'] as Ejecucion),
    fases: ['Barra de la guía a la altura de los muslos', 'La cadera va atrás mientras la barra baja en vertical'], props: [GUIA_SMITH(9), { t: 'agarre', disco: PLATO }], ajustes: undefined, media: undefined,
    poses: [bisagra(0.04, { B1: { m: [9, 101], e: -1, re: 0.6 } }), bisagra(1, { B1: { m: [9, 53], e: -1, re: 0.6 } })],
    claves: ['Colócate para que la barra caiga sobre la mitad del pie', 'Empuja la cadera hacia atrás', 'Paras cuando la espalda deja de estar larga'],
  },
  'ej-peso-muerto-trap': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Dentro de la barra, manos a los lados y espalda larga', 'Empuja el suelo hasta quedar de pie'],
    props: [{ t: 'disco', en: 'mano', r: 20, d: [0, -10], detras: true }, { t: 'agarre' }],
    poses: [
      { h: [-32, 56], T: 42, R: 0, pv: 0, c: -10, P1: { a: [0, 8], d: 1 }, B1: { m: [8, 40], e: -1 } },
      { h: [-1, 97.5], T: 90, R: 2, pv: 2, c: 0, P1: { a: [0, 8], d: 1 }, B1: { m: [3, 101], e: -1 } },
    ],
    claves: ['Las rodillas se doblan más que en el rumano', 'El peso queda a los lados, no delante', 'Baja por el mismo camino'],
  },
  'ej-swing-kettlebell': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['La cadera va atrás y el peso pasa entre las piernas', 'La cadera empuja y el peso sube solo hasta el pecho'],
    props: [{ t: 'kettlebell', i: 0 }],
    poses: [bisagra(0.82, { B1: { u: -116, f: -122, re: -0.6 } }), { h: [0, 98], T: 91, R: 0, pv: 5, c: 0, P1: { a: [0, 8], d: 1 }, B1: { u: -8, f: -4 } }],
    claves: ['Es una bisagra, no una sentadilla', 'Los brazos solo guían: no levantan', 'Arriba, glúteos firmes y sin echarte atrás'],
  },
  'ej-sentadilla-hack': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Espalda y hombros en el respaldo, pies en la plataforma', 'Baja por la guía y empuja con toda la planta'],
    props: [{ t: 'linea', de: [30, 6], a: [-84, 204], ancho: 3.4, rol: 'estructura' }, { t: 'linea', de: [22, 3], a: [62, 15], ancho: 6 }, { t: 'linea', de: [-84, 2], a: [64, 2], ancho: 4, rol: 'estructura' }, { t: 'rodillo', seg: 'tronco', k: 0.55, lado: 13, r: 3.4, largo: 62 }, { t: 'agarre' }],
    poses: [hack(4), hack(44)],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['La cadera no se despega del respaldo', 'Rodillas en la línea de los pies', 'Arriba no bloquees las rodillas'],
  },
  'ej-sentadilla-bulgara-smith': {
    ...(PIERNA['ej-sentadilla-bulgara'] as Ejecucion), vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Barra de la guía en la espalda alta, empeine de atrás en el banco', 'Baja en vertical y empuja el suelo'],
    props: [GUIA_SMITH(-26), { t: 'banco', x: [-106, -74], h: 40 }, { t: 'disco', en: 'hombro', r: PLATO, d: [-7, 5], detras: true }], ajustes: undefined, agarre: undefined,
    poses: [bulgara([-20, 93.5], 88, { B1: { m: [-10, 152], e: 1 } }), bulgara([-27, 52], 83, { B1: { m: [-14, 109], e: 1 } })],
    claves: ['La guía da estabilidad: busca bajar recto', 'Pie entero en el suelo', 'La pierna de atrás solo equilibra'],
    control: { titulo: 'De frente: rodilla y pelvis', vista: 'frontal', props: [{ t: 'barra', en: 'hombro', ancho: 56, dh: 4, detras: true }], poses: [{ ...bulgaraFrente([2, 95], 12, 52), B1: { m: [29, 152], codo: [31, 134] }, B2: { m: [-25, 152], codo: [-27, 134] } }, { ...bulgaraFrente([2, 58], 14, 45), B1: { m: [29, 115], codo: [31, 97] }, B2: { m: [-25, 115], codo: [-27, 97] } }], claves: ['Pies separados a los lados, no en fila', 'Pelvis nivelada'] },
  },
  'ej-sentadilla-talones-elevados': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Talones en una cuña baja, peso al pecho', 'Baja con el tronco erguido, dejando que las rodillas avancen'],
    props: [{ t: 'cajon', x: [-12, 4], h: 5 }, { t: 'mancuerna', i: 0, hueca: true }],
    poses: [
      { h: [2, 102], T: 90, R: 3, pv: 2, P1: { a: [1, 13], d: 1, ta: 5 }, B1: { m: [17, 140], e: -1 } },
      { h: [-16, 46], T: 74, R: 6, pv: 0, c: -4, P1: { a: [1, 13], d: 1, ta: 5 }, B1: { m: [18, 87], e: -1 } },
    ],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
    claves: ['El talón alto deja bajar más erguida', 'Trabaja más el cuádriceps', 'Si la rodilla protesta, baja menos'],
  },
  'ej-zancada-caminando': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['De pie, da un paso largo al frente', 'Baja hasta que la rodilla de atrás casi toque; empuja con la de delante para seguir'],
    poses: [
      zancada([-2, 97], { a: [0, 8], rodilla: [2, 53] }, { a: [-6, 9], rodilla: [-2, 53] }),
      zancada([40, 55], { a: [80, 8], rodilla: [83, 52] }, { a: [-4, 19], rodilla: [32, 11], ta: 14 }, { B1: { u: -84, f: -70 }, B2: { u: -102, f: -92 } }),
    ],
    media: zancada([20, 94], { a: [44, 30], rodilla: [54, 70] }, { a: [-6, 12], rodilla: [8, 52] }),
    claves: ['Paso largo: la espinilla de delante queda casi vertical', 'Tronco alto', 'Pies separados a los lados, no en fila'],
  },
  'ej-isometrico-pared': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Espalda en la pared y pies a un paso', 'Baja hasta un ángulo cómodo y aguanta respirando'],
    props: [{ t: 'pared', x: -11, hacia: -1 }],
    poses: [{ h: [0, 82], T: 90, R: 0, pv: 2, P1: { a: [40, 8], d: 1 }, B1: { u: -92, f: -84 } }, { h: [0, 58], T: 90, R: 0, pv: 2, P1: { a: [44, 8], d: 1 }, B1: { u: -88, f: -40 } }],
    guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }, { t: 'vertical', por: 'tobillo.0', alto: 40 }],
    claves: ['Rodillas encima de los tobillos', 'Más arriba es más fácil', 'Espalda y cadera pegadas a la pared'],
  },

  'ej-salto-vertical': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Baja a un cuarto de sentadilla con los brazos atrás', 'Salta estirando cadera, rodillas y tobillos; cae en silencio'],
    poses: [cuarto(0), { h: [0, 126], T: 89, R: 0, pv: 2, c: 0, P1: { a: [-3, 37], d: 1, fp: 42 }, B1: { u: 62, f: 74 } }],
    claves: ['Las caderas son las que lanzan', 'Al caer, vuelve a doblar todo a la vez', 'Descansa entre saltos: importa la calidad'], control: RODILLAS_F,
  },
  'ej-aterrizaje': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Desde un escalón bajo, da un paso al vacío', 'Cae en silencio con los dos pies y aguanta 2 segundos'],
    props: [{ t: 'cajon', x: [-88, -44], h: 24 }],
    poses: [{ h: [-54, 121], T: 88, R: 0, c: 0, P1: { a: [-54, 32], d: 1 }, P2: { a: [-38, 36], d: 1 }, B1: { u: -88, f: -74 } }, aterriza(0, 0, { P2: { a: [0, 8], d: 1 } })],
    media: { h: [-30, 110], T: 82, R: 2, c: 0, P1: { a: [-24, 26], d: 1, fp: 24 }, P2: { a: [-18, 26], d: 1, fp: 24 }, B1: { u: -66, f: -46 } },
    claves: ['Primero la punta, luego el talón', 'Cadera, rodillas y tobillos doblan a la vez', 'Que no se oiga'], control: RODILLAS_F,
  },
  'ej-salto-cajon': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Frente al cajón, carga con los brazos atrás', 'Salta y cae suave sobre el cajón con las rodillas dobladas; baja caminando'],
    props: [{ t: 'cajon', x: [36, 92], h: 36 }],
    poses: [cuarto(0), aterriza(60, 36)], media: { h: [22, 122], T: 72, R: 6, c: 0, P1: { a: [32, 58], d: 1, fp: 8 }, B1: { u: 10, f: 30 } },
    claves: ['Cae con el pie entero sobre el cajón', 'Cajón más bajo si caes muy doblada', 'Se baja caminando, no saltando'], control: RODILLAS_F,
  },
  'ej-aterrizaje-unipodal': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Desde un escalón bajo, da un paso al vacío', 'Cae sobre una pierna y aguanta 2 segundos'],
    props: [{ t: 'cajon', x: [-88, -44], h: 18 }],
    poses: [{ h: [-54, 115], T: 88, R: 0, c: 0, P1: { a: [-34, 32], d: 1 }, P2: { a: [-54, 26], d: 1 }, B1: { u: -88, f: -74 }, B2: { u: -96, f: -80 } }, { ...aterriza(0), h: [-16, 80], T: 70, P2: { t: -78, s: -162, fp: 20 }, B2: { u: -80, f: -40 } }],
    claves: ['La cadera absorbe tanto como la rodilla', 'Primero domina el de dos pies', 'Si tambaleas, baja el escalón'],
    control: {
      titulo: 'De frente: rodilla y pelvis', vista: 'frontal',
      poses: [
        { h: [3, 98], T: 90, P1: { a: [9, 14], rodilla: [10, 57] }, P2: { a: [-9, 32], rodilla: [-9, 64] }, B1: { u: -54, f: -40 }, B2: { u: -126, f: -140 } },
        { h: [4, 78], T: 90, P1: { a: [9, 8], rodilla: [13, 44] }, P2: { a: [-9, 24], rodilla: [-10, 50] }, B1: { u: -40, f: -20 }, B2: { u: -140, f: -160 } },
      ],
      guias: [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
      claves: ['Rodilla sobre el pie, no hacia dentro', 'Pelvis nivelada'],
    },
  },
  'ej-zancada-salto': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['En zancada, baja unos centímetros', 'Salta, cambia de pierna en el aire y amortigua'],
    poses: [
      zancada([0, 66], { a: [34, 8], rodilla: [40, 52] }, { a: [-46, 20], rodilla: [-10, 25], ta: 14 }, { B1: { u: -116, f: -60 }, B2: { u: -60, f: 10 } }),
      zancada([0, 66], { a: [-46, 20], rodilla: [-10, 25], ta: 14 }, { a: [34, 8], rodilla: [40, 52] }, { B1: { u: -60, f: 10 }, B2: { u: -116, f: -60 } }),
    ],
    media: zancada([0, 118], { a: [-4, 34], rodilla: [6, 74], ta: 0 }, { a: [0, 34], rodilla: [8, 74], ta: 0 }, { B1: { u: -88, f: -30 }, B2: { u: -88, f: -30 } }),
    claves: ['Cae con la rodilla sobre el pie', 'Tronco alto', 'Pocas y limpias mejor que muchas'],
  },
  'ej-salto-lateral': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['Sobre una pierna, rodilla suelta', 'Salta de lado, cae sobre la otra y aguanta un instante'],
    poses: [deLadoALado(-1), deLadoALado(1)],
    media: { h: [0, 104], T: 90, P1: { a: [26, 24], rodilla: [22, 64] }, P2: { a: [-26, 24], rodilla: [-22, 64] }, B1: { u: -36, f: -20 }, B2: { u: -144, f: -160 } },
    guias: [{ t: 'nivel', de: 'cadera.1', a: 'cadera.0' }],
    claves: ['La rodilla cae sobre el pie, no hacia dentro', 'La cadera frena el salto', 'Pausa en cada lado antes de volver'],
  },
  'ej-comba': {
    vista: 'frontal', titulo: 'Vista frontal',
    fases: ['La cuerda pasa por encima: apenas tocas el suelo', 'Salto bajo sobre la parte delantera del pie: la cuerda pasa por debajo'],
    props: [{ t: 'comba' }, { t: 'agarre' }], poses: [salta(0), salta(9)],
    claves: ['Saltos de 2 o 3 centímetros bastan', 'Giran las muñecas, no los hombros', 'Codos cerca del cuerpo'],
  },
};
