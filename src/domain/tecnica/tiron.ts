import type { Prop } from '../ejecucion';
import type { GuiaTecnica } from '../alineacion';
import type { Pose, Vec } from '../figura';
import { TRAZA } from './base';

// ---------- Jalón y dominada ----------

const JALON: Prop[] = [
  { t: 'banco', x: [-26, 10], h: 48 },
  { t: 'linea', de: [-12, 50], a: [-28, 128], ancho: 6 },
  { t: 'cable', a: [14, 208] },
  { t: 'rodillo', seg: 'muslo', k: 0.78, lado: 9, r: 5 },
  { t: 'asa', r: 3.4 },
];
const jalon = (T: number, mano: Vec): Pose => ({ h: [0, 56], T, P1: { t: -5, s: -95 }, B1: { m: mano, e: -1 } });

export const JALON_GUIA: GuiaTecnica = {
  id: 'tec-jalon',
  nombre: 'Jalón y dominada',
  ejercicioIds: ['ej-jalon', 'ej-jalon-neutro', 'ej-jalon-unilateral', 'ej-dominada-asistida'],
  claves: [
    'Empieza con los hombros hacia abajo, lejos de las orejas, y tira con los codos hacia las costillas.',
    'La barra baja a la parte alta del pecho, por delante de la cara; nunca por detrás de la cabeza.',
    'Tronco casi quieto, con una ligera inclinación hacia atrás: sin balancearte para arrancar la barra.',
    'Controla la subida: los brazos se estiran despacio, sin que los hombros se eleven.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: recorrido de la barra y tronco',
      tipo: 'lateral',
      props: JALON,
      fases: ['Brazos estirados arriba, hombros abajo', 'Lleva la barra al pecho con los codos hacia abajo'],
      marcas: [
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 25], d: [-12, 0], texto: 'Tronco casi quieto, apenas inclinado atrás' },
        { t: 'angulo', vertice: 'hombro', a: 'cadera', b: 'mano.0', rango: [30, 90], k: [0.7, 1], d: [8, 6], texto: 'La barra baja por delante, al pecho' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Barra al pecho', poses: [jalon(100, [16, 158]), jalon(104, [20, 98])], que: 'La barra baja por delante de la cara hasta la parte alta del pecho, con el tronco casi quieto.' },
        {
          id: 'tras-nuca', titulo: 'Barra tras la nuca',
          poses: [jalon(100, [16, 158]), jalon(104, [-24, 124])],
          que: 'La barra baja por detrás de la cabeza.',
          riesgo: 'Bajar la barra por detrás de la nuca obliga al hombro a trabajar en una posición forzada: puede aumentar la carga sobre el hombro y el cuello.',
          correccion: 'Inclina el tronco ligeramente atrás y baja la barra por delante, a la parte alta del pecho; si tu movilidad de hombro no lo permite, usa un agarre neutro.',
          zonas: ['z-hombro', 'z-cervical'], gravedad: 'riesgo', viola: [1],
        },
        {
          id: 'balanceo', titulo: 'Balanceo',
          poses: [jalon(100, [16, 158]), jalon(128, [14, 100])],
          que: 'El tronco se lanza hacia atrás para ayudar a tirar de la barra.',
          riesgo: 'Balancear el tronco con carga convierte el ejercicio en un impulso y puede aumentar la carga sobre la zona lumbar; además la espalda alta trabaja menos.',
          correccion: 'Baja el peso, fija el tronco con el abdomen y tira solo con la espalda y los codos; el cuerpo se inclina un poco atrás, pero no se lanza.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Remo sentada ----------

const REMO: Prop[] = [
  { t: 'banco', x: [-26, 10], h: 48 },
  { t: 'cable', a: [120, 96] },
  { t: 'placa', ang: 10 },
  { t: 'asa', r: 3.4 },
];
const remo = (T: number, mano: Vec, extra: Partial<Pose> = {}): Pose => ({
  h: [0, 56], T, P1: { a: [64, 26], d: 1 }, B1: { m: mano, e: -1 }, ...extra,
});

export const REMO_GUIA: GuiaTecnica = {
  id: 'tec-remo',
  nombre: 'Remo sentada y con apoyo',
  ejercicioIds: ['ej-remo-polea', 'ej-remo-polea-unilateral', 'ej-remo-pecho-apoyado', 'ej-remo-mancuerna', 'ej-remo-barra', 'ej-remo-mancuernas-banco'],
  claves: [
    'Columna neutra de principio a fin: el pecho al frente, sin dejar caer la espalda al estirar los brazos.',
    'Tira con los codos hacia atrás y junta las escápulas; los hombros no se encogen hacia las orejas.',
    'El tronco apenas se mueve: no te balancees para arrancar el peso.',
    'Rodillas ligeramente flexionadas y pies firmes en la plataforma.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: espalda y tronco',
      tipo: 'lateral',
      props: REMO,
      fases: ['Brazos estirados, tronco apenas inclinado', 'Tira hacia el abdomen juntando las escápulas'],
      marcas: [
        { t: 'columna', max: 15, d: [-6, 8], texto: 'Espalda neutra, sin redondear' },
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 20], d: [-12, -4], texto: 'Tronco casi quieto' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Tronco firme', poses: [remo(78, [58, 106]), remo(96, [10, 90])], que: 'La espalda se mantiene neutra y el tronco apenas se mueve mientras los codos van atrás.' },
        {
          id: 'espalda', titulo: 'Espalda redondeada',
          poses: [remo(78, [58, 106], { R: 35 }), remo(96, [10, 90], { R: 0 })],
          que: 'Al estirar los brazos hacia delante la espalda se redondea.',
          riesgo: 'Dejar que la espalda se redondee con carga puede aumentar la carga sobre la zona lumbar y la espalda alta.',
          correccion: 'Estira los brazos sin soltar el abdomen y sin dejar caer el pecho; si no puedes, acorta el recorrido o baja el peso.',
          zonas: ['z-lumbar', 'z-dorsal'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'balanceo', titulo: 'Balanceo del tronco',
          poses: [remo(60, [58, 106]), remo(112, [10, 90])],
          que: 'El tronco se inclina mucho hacia delante y se lanza hacia atrás para tirar.',
          riesgo: 'Balancear el tronco con carga puede aumentar la carga sobre la zona lumbar y quita trabajo a la espalda alta.',
          correccion: 'Baja el peso, fija el tronco con el abdomen y mueve solo los brazos y las escápulas.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [1],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Press de hombro ----------

const hombroPress = (m: Vec, T = 90, extra: Partial<Pose> = {}): Pose => ({
  h: [0, 98], T, P1: { a: [0, 8], d: 1 }, B1: { m, e: -1 }, ...extra,
});

export const PRESS_HOMBRO: GuiaTecnica = {
  id: 'tec-press-hombro',
  nombre: 'Press de hombro',
  ejercicioIds: ['ej-press-hombro', 'ej-press-hombro-maquina', 'ej-press-hombro-unilateral'],
  claves: [
    'Costillas abajo y abdomen firme: el tronco queda vertical, sin arquear la zona lumbar.',
    'Empuja hacia arriba hasta que las manos queden sobre los hombros, con los codos casi estirados.',
    'Muñecas rectas sobre los antebrazos; las manos no se van por delante de la cabeza.',
    'Si necesitas arquearte para subir el peso, baja la carga.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: tronco y recorrido',
      tipo: 'lateral',
      props: [{ t: 'disco', en: 'mano', r: 4 }],
      fases: ['Manos a la altura de los hombros', 'Empuja hacia arriba sin arquear la zona lumbar'],
      marcas: [
        { t: 'columna', max: 15, d: [-6, 8], texto: 'Zona lumbar sin arquear' },
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 8], d: [-12, -6], texto: 'Tronco vertical, sin inclinarse atrás' },
        { t: 'desvio', de: 'hombro', a: 'mano.0', tol: 12, k: [0.8, 1], d: [6, 6], texto: 'Manos sobre los hombros arriba' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Tronco firme', poses: [hombroPress([14, 154]), hombroPress([8, 204])], que: 'El tronco queda vertical y las manos terminan sobre los hombros.' },
        {
          id: 'arco', titulo: 'Arco lumbar',
          poses: [hombroPress([14, 154], 90, { R: 0 }), hombroPress([-8, 204], 100, { R: -30 })],
          que: 'Para subir el peso el tronco se inclina atrás y la zona lumbar se arquea.',
          riesgo: 'Arquear la zona lumbar para empujar convierte parte del press en una extensión lumbar: puede aumentar la carga sobre la zona lumbar y el hombro.',
          correccion: 'Aprieta glúteos y abdomen, baja las costillas y empuja en vertical; reduce el peso hasta poder hacerlo con el tronco recto.',
          zonas: ['z-lumbar', 'z-hombro'], gravedad: 'riesgo', viola: [0, 1],
        },
        {
          id: 'adelante', titulo: 'Manos por delante',
          poses: [hombroPress([14, 154]), hombroPress([34, 200])],
          que: 'El recorrido se va hacia delante y las manos quedan por delante de la cabeza.',
          riesgo: 'Un recorrido hacia delante carga más la parte delantera del hombro y aleja el peso del eje del cuerpo: puede aumentar la carga sobre el hombro.',
          correccion: 'Empuja hacia arriba y ligeramente hacia atrás, de modo que arriba el peso quede sobre la línea de las orejas y los hombros.',
          zonas: ['z-hombro'], gravedad: 'riesgo', viola: [2],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Elevaciones laterales ----------

const elev = (u: number, f: number, T = 90): Pose => ({
  h: [0, 98], T, P1: { a: [7, 8], d: 1 }, P2: { a: [-7, 8], d: -1 },
  B1: { u, f }, B2: { u: 180 - u, f: 180 - f },
});

export const ELEVACIONES: GuiaTecnica = {
  id: 'tec-elevaciones',
  nombre: 'Elevaciones laterales',
  ejercicioIds: ['ej-elevaciones-laterales', 'ej-elevacion-lateral-polea', 'ej-elevacion-lateral-maquina'],
  claves: [
    'Sube los brazos hasta la altura de los hombros, no más arriba.',
    'Codos ligeramente flexionados y guiando el movimiento; la mano no pasa por encima del codo.',
    'Tronco quieto: sin inclinarte ni balancearte para subir la carga.',
    'Hombros lejos de las orejas: si se encogen, la carga es demasiado alta.',
  ],
  vistas: [
    {
      id: 'frontal',
      titulo: 'De frente: altura y tronco',
      tipo: 'frontal',
      props: [{ t: 'disco', en: 'mano', r: 4 }],
      fases: ['Brazos a los costados', 'Sube los brazos hasta la altura de los hombros'],
      marcas: [
        { t: 'desvio', de: 'hombro.0', a: 'mano.0', eje: 'y', tol: 12, k: [0.8, 1], d: [10, 0], texto: 'Las manos llegan a la altura de los hombros' },
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 5], d: [-12, 0], texto: 'Tronco quieto' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Hasta los hombros', poses: [elev(-85, -85), elev(3, 8)], que: 'Los brazos suben hasta la altura de los hombros con el tronco quieto.' },
        {
          id: 'alto', titulo: 'Demasiado alto',
          poses: [elev(-85, -85), elev(60, 65)],
          que: 'Los brazos suben por encima de los hombros.',
          riesgo: 'Pasar de la altura de los hombros con carga puede aumentar la carga sobre la parte alta del hombro y el trapecio, sin sumar trabajo al deltoides lateral.',
          correccion: 'Detén la subida a la altura de los hombros, con las manos no más altas que los codos, y baja con control.',
          zonas: ['z-hombro', 'z-cervical'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'balanceo', titulo: 'Balanceo',
          poses: [elev(-85, -85), elev(3, 8, 80)],
          que: 'El tronco se inclina hacia un lado para ayudar a subir el peso.',
          riesgo: 'Inclinarse para subir la carga mueve el trabajo a la espalda y puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Baja el peso, apoya los pies firmes y sube sin mover el tronco; puedes apoyar la otra mano en un soporte.',
          zonas: ['z-lumbar'], gravedad: 'eficacia', viola: [1],
        },
      ],
    },
  ],
  ...TRAZA,
};
