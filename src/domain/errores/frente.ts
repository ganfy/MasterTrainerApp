import { hipThrustDesdePies, prensaDesdeAsiento, talonesDeFrente, vistaHipThrust, vistaPrensa, vistaTalones, type Apertura } from '../dibujos/frente';
import { dibujoPropio, type Ejecucion, type VistaControl } from '../ejecucion';
import type { Pose, Vec } from '../figura';
import { rodillaDentro } from './pierna';
import { BIEN, MAL, type ErrorRX, type PorAgarre } from './tipos';

/** Errores que solo se ven de frente: rodillas que se juntan, pelvis que cae y tobillos que se tuercen. */
const dibujo = (id: string): Ejecucion => dibujoPropio(id)!;
const pares = (f: (k: number) => Pose): [Pose, Pose] => [f(0), f(1)];
const props = (c: VistaControl) => c.props ?? [];

// ---------- Hip thrust ----------
const GLUTEO = { primarios: ['glúteo mayor'], secundarios: ['isquiotibiales', 'aductores'] };
const ABDUCTOR = 'Empuja las rodillas hacia fuera, como si separaras el suelo con los pies. Una banda corta sobre las rodillas ayuda a sentirlo; si aun así se juntan, baja el peso.';
const hipThrust = (): ErrorRX => {
  const e = dibujo('ej-hip-thrust'), a = (rodillas: [number, number]) => pares((k) => hipThrustDesdePies(e, k, { rodillas }));
  return {
    ...rodillaDentro({ testId: 'ej-hip-thrust', fases: ['Cadera abajo', 'Cadera arriba'], props: props(vistaHipThrust(e)), musculos: GLUTEO }, a([12, 12]), a([11, 2.8]), {
      marco: { punto: 'rodilla.0', d: [-12, 10], r: 50 }, bienQue: 'Las rodillas suben separadas, cada una encima de su pie.',
      que: 'Al empujar, los muslos giran hacia dentro y las rodillas se juntan.', corrige: ABDUCTOR,
    }),
    corto: 'Rodillas que se juntan',
  };
};
const UNA: Apertura = { una: true, pies: 9, rodillas: [9.5, 9.5] };
const HT_UNA = { testId: 'ej-hip-thrust-unilateral', fases: ['Cadera abajo', 'Cadera arriba'] as [string, string], musculos: { primarios: ['glúteo mayor'], secundarios: ['glúteo medio', 'isquiotibiales'] } };
const hipThrustUna = (): ErrorRX[] => {
  const e = dibujo(HT_UNA.testId), p = props(vistaHipThrust(e, UNA)), bien = pares((k) => hipThrustDesdePies(e, k, UNA));
  return [
    rodillaDentro({ ...HT_UNA, props: p }, bien, pares((k) => hipThrustDesdePies(e, k, { ...UNA, rodillas: [8, -1] })), {
      marco: { punto: 'rodilla.0', d: [-6, 10], r: 48 }, bienQue: 'La rodilla de apoyo sube encima de su pie.', que: 'La rodilla de apoyo se mete hacia la otra pierna.',
      corrige: 'Haz primero la versión con los dos pies. Con uno, empuja la rodilla hacia el dedo pequeño y sube más lento.',
    }),
    {
      ...HT_UNA, props: p, id: 'pelvis-cae', corto: 'Pelvis que cae', titulo: 'Pelvis', tipo: 'resta', zona: 'el glúteo de apoyo suelta la pelvis', vista: 'frontal', foco: { punto: 'cadera', d: [0, 0], r: 16 }, marcas: [], estructuras: [],
      senal: ['rodilla.0', 'cadera.0', 'cadera.1'], marco: { punto: 'cadera', d: [0, 6], r: 54 },
      estados: [
        { ...BIEN, poses: bien, que: 'Los dos lados de la pelvis suben a la misma altura.' },
        { ...MAL, poses: pares((k) => hipThrustDesdePies(e, k, { ...UNA, cae: 17 })), que: 'El lado de la pierna libre se queda abajo y la pelvis gira.' },
      ],
      corrige: 'Pon las manos en los huesos de delante de la cadera y sube los dos a la vez. Para la serie cuando uno se quede atrás.',
      certeza: { nivel: 'parcial', texto: 'No es lesivo en sí. En 26 personas, el puente a una pierna pidió más de la mitad de la fuerza del glúteo medio, que es quien sujeta la pelvis. Que caer avise de cansancio es la lectura habitual, no algo que midieran.' },
      fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC5534144'],
    },
  ];
};

// ---------- Prensa ----------
const prensa = (id: string): ErrorRX => {
  const una = id === 'ej-prensa-unilateral', e = dibujo(id), a = (rodillas: [number, number]) => pares((k) => prensaDesdeAsiento(e, 1 - k, { una, rodillas: [rodillas[1], rodillas[0]] }));
  const cuerpo = { testId: id, fases: ['Arriba', 'Abajo'] as [string, string], props: props(vistaPrensa(e, { una })), musculos: { primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores'] } };
  return {
    ...rodillaDentro(cuerpo, a([13, 16]), a([12, 3.5]), {
      marco: { punto: 'rodilla.0', d: una ? [6, 14] : [13, 14], r: 46 }, bienQue: 'Las rodillas bajan en la línea de los pies, un poco abiertas.',
      que: 'Al frenar abajo, las rodillas se van una hacia la otra.', corrige: 'Baja el peso y para antes, donde todavía apunten al segundo dedo del pie. Empuja también con el borde de fuera del pie, sin levantar el dedo gordo.',
    }),
    ...(una ? {} : { corto: 'Rodillas que se juntan' }),
  };
};

// ---------- Sentadillas y zancadas ----------
const conRodillas = (p: Pose, kx: number, dos: boolean, T = p.T): Pose => ({
  ...p, T, P1: { ...p.P1, rodilla: [kx, (p.P1.rodilla as Vec)[1]] }, ...(dos ? { P2: { ...p.P2, rodilla: [-kx, (p.P2!.rodilla as Vec)[1]] } } : {}),
});
const PIERNA = { primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores'] };
const deControl = (id: string, dos: boolean, kx: number, x: { que: string; corrige: string; bienQue: string; de?: string; sube?: boolean }): ErrorRX => {
  const c = dibujo(x.de ?? id).control!, [de, a] = x.sube ? [c.poses[1], c.poses[0]] : c.poses;
  return {
    ...rodillaDentro({ testId: id, fases: ['Arriba', 'Abajo'], props: props(c), musculos: PIERNA }, [de, a], [de, conRodillas(a, kx, dos, dos ? a.T : a.T + 4)], { marco: { punto: 'rodilla.0', d: [dos ? -13 : -6, 12], r: 50 }, ...x }),
    ...(dos ? { corto: 'Rodillas que se juntan' } : {}),
  };
};
const SENTADILLA = { bienQue: 'Las rodillas bajan abiertas, en la línea de los pies.', que: 'Al subir desde abajo, las rodillas se van hacia dentro.', corrige: 'Baja el peso o la profundidad hasta que las dos se queden sobre el segundo dedo. Piensa en abrir el suelo con los pies.' };
const DELANTE = { bienQue: 'La rodilla de delante baja encima del pie.', que: 'La rodilla de delante se mete y el tronco compensa hacia el otro lado.', corrige: 'Separa un poco más los pies a lo ancho y apóyate con una mano hasta que la rodilla no se mueva de su línea.' };
const CAJON = { bienQue: 'La rodilla de arriba empuja en la línea del pie.', que: 'Al cargar el cajón, la rodilla se mete hacia dentro.', corrige: 'Usa un cajón más bajo y sube sin impulso de la pierna de abajo. La rodilla va hacia el dedo pequeño.', sube: true };

// ---------- Tobillo que se va hacia fuera ----------
export const TOBILLO_FUERA = (id: string): ErrorRX => {
  const una = id.endsWith('unilateral');
  return {
    testId: id, id: 'tobillo-fuera', corto: 'Tobillo hacia fuera', titulo: 'Tobillo de frente', region: 'tobillo-frente', tipo: 'cuida', zona: 'cara de fuera del tobillo', laxitud: true,
    vista: 'frontal', foco: { punto: 'tobillo.0', d: [0, 0], r: 14 }, marcas: [], fases: ['Talón bajo el borde', 'Arriba del todo'], props: props(vistaTalones({ una })), musculos: { primarios: ['gemelos'], secundarios: ['sóleo', 'estabilizadores del tobillo'] },
    senal: ['rodilla.0', 'tobillo.0', 'dedos.0'], marco: { punto: 'tobillo.0', d: una ? [-3, 6] : [-8, 6], r: 27 },
    estructuras: [
      { piezas: ['ligamento-fuera'], nombre: 'Ligamentos de fuera', texto: 'Atan el peroné al talón. Son los que se estiran cuando el pie se tuerce hacia dentro.', color: 'ligamento', d: [9, -5.4] },
      { piezas: ['peroneos'], nombre: 'Peroneos', texto: 'Bajan por detrás del peroné y tiran para enderezar el pie.', color: 'tendon', d: [9, 6.6] },
      { piezas: ['perone'], nombre: 'Peroné', texto: 'Llega más abajo que la tibia y hace de tope por fuera.', color: 'hueso', d: [8.6, 0.6] },
      { piezas: ['calcaneo'], nombre: 'Talón', texto: 'Tiene que quedar debajo de la pierna, sin volcarse.', color: 'hueso', d: [-8.6, -6.4] },
    ],
    estados: [
      { ...BIEN, poses: [talonesDeFrente(-10, { una }), talonesDeFrente(38, { una })], que: 'El talón sube derecho y el peso sigue sobre el dedo gordo.' },
      {
        ...MAL, poses: [talonesDeFrente(-10, { una, vence: 1 }), talonesDeFrente(38, { una, vence: 6 })], que: 'Arriba, el peso se va al dedo pequeño y el tobillo se vence hacia fuera.',
        procesos: [
          { t: 'estira', efecto: 'fuera', texto: 'Los ligamentos de fuera sostienen lo que el pie ya no sostiene.' },
          { t: 'tira', efecto: 'peroneos', texto: 'Los peroneos tiran para volver a enderezarlo.' },
        ],
      },
    ],
    corrige: 'Aprieta la base del dedo gordo contra el escalón durante toda la subida y agárrate con las dos manos. Sube solo hasta donde el talón no se desvíe.',
    certeza: { nivel: 'parcial', texto: 'La prueba es floja. En deporte, 18 estudios juntos no vieron más lesiones de tobillo con hiperlaxitud. En personas con el tobillo ya inestable tras un esguince, 12 semanas de equilibrio ayudaron igual con hiperlaxitud que sin ella.' },
    fuentes: ['https://www.researchgate.net/publication/45092716_Generalized_Joint_Hypermobility_and_Risk_of_Lower_Limb_Joint_Injury_During_Sport_A_Systematic_Review_With_Meta-Analysis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9881354/'],
  };
};

export const ERRORES_FRENTE: Record<string, PorAgarre> = {
  'ej-hip-thrust': () => [hipThrust()],
  'ej-hip-thrust-unilateral': hipThrustUna,
  'ej-prensa-piernas': () => [prensa('ej-prensa-piernas')],
  'ej-prensa-trineo': () => [prensa('ej-prensa-trineo')],
  'ej-prensa-unilateral': () => [prensa('ej-prensa-unilateral')],
  ...Object.fromEntries(['goblet', 'barra', 'caja', 'smith'].map((n) => [`ej-sentadilla-${n}`, () => [deControl(`ej-sentadilla-${n}`, true, 5, SENTADILLA)]])),
  'ej-sentadilla-dividida': () => [deControl('ej-sentadilla-dividida', false, 4, DELANTE)],
  'ej-zancada-atras': () => [deControl('ej-zancada-atras', false, 4, DELANTE)],
  'ej-zancada-caminando': () => [deControl('ej-zancada-caminando', false, 4, { ...DELANTE, de: 'ej-zancada-atras' })],
  'ej-subida-cajon': () => [deControl('ej-subida-cajon', false, 0, CAJON)],
  'ej-gemelos-pie': () => [TOBILLO_FUERA('ej-gemelos-pie')],
  'ej-gemelos-unilateral': () => [TOBILLO_FUERA('ej-gemelos-unilateral')],
};
