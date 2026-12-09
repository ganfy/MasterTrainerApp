import type { Prop } from '../ejecucion';
import type { GuiaTecnica } from '../alineacion';
import type { Pose, Vec } from '../figura';
import { TRAZA } from './base';

// ---------- Press de pecho ----------

const BANCO: Prop[] = [{ t: 'banco', x: [-112, 24], h: 44 }, { t: 'disco', en: 'mano', r: 7 }];
const HOMBRO: Vec = [-56, 57];
const APOYO: Vec = [0, 57];
const PIERNAS = { a: [46, 8] as Vec, d: 1 as const };

/** Tumbada en el banco con la cabeza a la izquierda: abajo = barra en el pecho; arriba = brazos estirados sobre los hombros. */
const tumbada = (arriba: boolean, extra: Partial<Pose> = {}): Pose => ({
  s: HOMBRO, T: 180, R: -6, P1: PIERNAS,
  B1: arriba ? { u: 88, f: 88 } : { u: -25, f: 90 },
  ...extra,
});

export const PRESS_PECHO: GuiaTecnica = {
  id: 'tec-press-pecho',
  nombre: 'Press de pecho',
  ejercicioIds: ['ej-press-banca-mancuernas', 'ej-press-pecho-maquina', 'ej-press-pecho-unilateral', 'ej-press-inclinado-mancuernas', 'ej-press-banca-barra', 'ej-press-banca-smith'],
  claves: [
    'Codos a unos 45–70° del tronco, como una flecha y no como una T.',
    'Con la barra o las asas en el pecho, el antebrazo queda vertical: la muñeca justo sobre el codo.',
    'Glúteos y espalda alta apoyados, escápulas atrás y abajo; un arco lumbar pequeño y natural.',
    'En la máquina sentada vale lo mismo: asas a la altura del pecho y los codos sin pasar la línea del cuerpo.',
  ],
  vistas: [
    {
      id: 'superior',
      titulo: 'Desde arriba: apertura de los codos',
      tipo: 'superior',
      estatica: true,
      fases: ['Barra en el pecho, codos a unos 45–70° del cuerpo', 'Mantén ese ángulo mientras empujas'],
      marcas: [
        { t: 'angulo', vertice: 'hombro.0', a: 'abajo.0', b: 'codo.0', rango: [35, 75], texto: 'Brazo derecho: ángulo con el tronco' },
        { t: 'angulo', vertice: 'hombro.1', a: 'abajo.1', b: 'codo.1', rango: [35, 75], texto: 'Brazo izquierdo: ángulo con el tronco' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Codos en flecha', poses: [{ abd: 55 }, { abd: 55 }], que: 'Los codos quedan a unos 45–65° del tronco y los antebrazos verticales: el pecho trabaja y el hombro tiene espacio.' },
        {
          id: 'abiertos', titulo: 'Codos en T', poses: [{ abd: 90 }, { abd: 90 }],
          que: 'Los codos se abren en línea con los hombros, a 90° del tronco.',
          riesgo: 'Con los codos tan abiertos, la barra baja hacia la clavícula y puede aumentar la carga sobre la parte delantera del hombro y sus tendones.',
          correccion: 'Junta los codos hacia las costillas hasta unos 45–70° y baja la barra a la parte baja del pecho; si hace falta, baja la carga.',
          zonas: ['z-hombro'], gravedad: 'riesgo', viola: [0, 1],
        },
        {
          id: 'pegados', titulo: 'Codos pegados', poses: [{ abd: 12 }, { abd: 12 }],
          que: 'Los codos rozan las costillas, a unos 10–15° del tronco.',
          riesgo: 'Pasa buena parte del trabajo al tríceps y quita trabajo útil al pecho; con mucha carga puede aumentar la exigencia sobre el codo.',
          correccion: 'Sepáralos hasta unos 45–60° del tronco: la barra sigue bajando al pecho y las muñecas quedan sobre los codos.',
          zonas: ['z-codo'], gravedad: 'eficacia', viola: [0, 1],
        },
      ],
    },
    {
      id: 'lateral',
      titulo: 'De lado: recorrido y apoyo',
      tipo: 'lateral',
      props: BANCO,
      fijos: { apoyo: APOYO },
      fases: ['Barra en la parte baja del pecho, antebrazos verticales', 'Empuja hacia arriba y un poco hacia los hombros'],
      marcas: [
        { t: 'inclinacion', de: 'codo.0', a: 'mano.0', rango: [0, 12], k: [0, 0.3], texto: 'Antebrazo vertical abajo (muñeca sobre el codo)' },
        { t: 'inclinacion', de: 'hombro.0', a: 'mano.0', rango: [42, 66], k: [0, 0.3], texto: 'La barra baja a la parte baja del pecho' },
        { t: 'columna', max: 15, texto: 'Arco lumbar pequeño y natural' },
        { t: 'desvio', de: 'apoyo', a: 'cadera', eje: 'y', tol: 4, texto: 'Glúteos apoyados en el banco' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Barra al pecho', poses: [tumbada(false), tumbada(true)], que: 'La barra toca la parte baja del pecho con el antebrazo vertical; glúteos y espalda alta apoyados.' },
        {
          id: 'cuello', titulo: 'Barra al cuello',
          poses: [
            { ...tumbada(false), B1: { m: [-47, 74], e: -1 } },
            { ...tumbada(true), B1: { m: [-54, 109], e: -1 } },
          ],
          que: 'La barra baja hacia el cuello o la clavícula y los antebrazos se inclinan.',
          riesgo: 'Con la barra tan alta el hombro queda más comprometido y los antebrazos pierden la vertical: puede aumentar la carga sobre el hombro y el cuello.',
          correccion: 'Baja la barra a la parte baja del pecho, a la altura de las tetillas o un poco por debajo, con las muñecas sobre los codos.',
          zonas: ['z-hombro', 'z-cervical'], gravedad: 'riesgo', viola: [0, 1],
        },
        {
          id: 'arco', titulo: 'Arco con glúteos fuera',
          poses: [tumbada(false, { T: 188, R: -40 }), tumbada(true, { T: 188, R: -40 })],
          que: 'La pelvis se despega del banco y la zona lumbar forma un arco exagerado.',
          riesgo: 'Un arco lumbar exagerado con la pelvis en el aire puede aumentar la compresión sobre la zona lumbar, y la cadera pierde su apoyo.',
          correccion: 'Apoya glúteos y espalda alta en el banco, pies firmes y costillas abajo; si necesitas arquear para subir la barra, baja la carga.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [2, 3],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Flexiones ----------

/** De lado, mirando hacia la derecha: las manos quedan fijas en el suelo y el cuerpo gira sobre las puntas de los pies. */
const MANO_FLEXION: Vec = [47, 3];
const TOBILLO_FLEXION: Vec = [-92.1, 12.7];
const LARGO_CUERPO = 146;
/** Cuerpo recto con el hombro a la altura `h`: el ángulo del tronco sale de la línea que va de los pies al hombro. */
function flexion(h: number, dT = 0): Pose {
  const a = Math.asin((h - TOBILLO_FLEXION[1]) / LARGO_CUERPO);
  const x = TOBILLO_FLEXION[0] + LARGO_CUERPO * Math.cos(a);
  return { s: [x, h], T: (a * 180) / Math.PI + dT, R: 0, P1: { a: TOBILLO_FLEXION, d: -1 }, B1: { m: MANO_FLEXION, e: -1 } };
}

export const FLEXIONES: GuiaTecnica = {
  id: 'tec-flexiones',
  nombre: 'Flexiones',
  ejercicioIds: ['ej-flexiones', 'ej-flexiones-inclinadas'],
  claves: [
    'Cuerpo en línea recta de la cabeza a los talones: abdomen y glúteos firmes, sin hundir ni subir la cadera.',
    'Manos bajo los hombros y codos a unos 45–70° del tronco, como una flecha y no como una T.',
    'Baja el pecho hacia el suelo con el cuello alineado con la espalda; no adelantes la cabeza.',
    'En las flexiones inclinadas (manos en un banco) vale lo mismo: la línea del cuerpo y los codos.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: línea del cuerpo y manos bajo los hombros',
      tipo: 'lateral',
      fases: ['Brazos estirados, cuerpo en línea recta', 'Baja el pecho hacia el suelo sin perder la línea'],
      marcas: [
        { t: 'angulo', vertice: 'cadera', a: 'hombro', b: 'tobillo.0', rango: [168, 180], texto: 'Hombro, cadera y tobillo en línea' },
        { t: 'columna', max: 12, d: [0, 14], texto: 'Zona lumbar sin hundir' },
        { t: 'desvio', de: 'hombro', a: 'mano.0', tol: 9, d: [8, 4], texto: 'Manos bajo los hombros' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Línea recta', poses: [flexion(57), flexion(26)], que: 'El cuerpo se mantiene en línea recta mientras el pecho baja; las manos quedan bajo los hombros.' },
        {
          id: 'cadera-caida', titulo: 'Cadera caída',
          poses: [flexion(57, 12), flexion(26, 12)],
          que: 'La cadera se hunde hacia el suelo antes que el pecho.',
          riesgo: 'Dejar caer la cadera hace que la zona lumbar soporte el peso en vez del abdomen: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Aprieta glúteos y abdomen, mete ligeramente la pelvis y haz menos repeticiones o usa una superficie más alta hasta mantener la línea.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'cadera-alta', titulo: 'Cadera alta',
          poses: [flexion(57, -12), flexion(26, -12)],
          que: 'La cadera sube formando una «V» invertida y el pecho baja menos.',
          riesgo: 'Con la cadera alta el pecho trabaja menos y el movimiento se acorta: resta trabajo útil al empuje.',
          correccion: 'Baja la cadera hasta alinearla con hombros y tobillos y mira al suelo, un poco por delante de las manos.',
          zonas: ['z-hombro'], gravedad: 'eficacia', viola: [0],
        },
      ],
    },
    {
      id: 'superior',
      titulo: 'Desde arriba: apertura de los codos',
      tipo: 'superior',
      suelo: true,
      estatica: true,
      fases: ['Codos a unos 45–70° del cuerpo', 'Mantén ese ángulo mientras bajas y subes'],
      marcas: [
        { t: 'angulo', vertice: 'hombro.0', a: 'abajo.0', b: 'codo.0', rango: [35, 75], texto: 'Brazo derecho: ángulo con el tronco' },
        { t: 'angulo', vertice: 'hombro.1', a: 'abajo.1', b: 'codo.1', rango: [35, 75], texto: 'Brazo izquierdo: ángulo con el tronco' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Codos en flecha', poses: [{ abd: 55 }, { abd: 55 }], que: 'Los codos quedan a unos 45–65° del tronco: el pecho trabaja y el hombro tiene espacio.' },
        {
          id: 'abiertos', titulo: 'Codos en T', poses: [{ abd: 90 }, { abd: 90 }],
          que: 'Los codos se abren en línea con los hombros, a 90° del tronco.',
          riesgo: 'Con los codos tan abiertos el hombro soporta una posición menos favorable: puede aumentar la carga sobre la parte delantera del hombro y sus tendones.',
          correccion: 'Lleva los codos hacia atrás y hacia las costillas, a unos 45–70° del tronco; si no puedes, usa una superficie más alta.',
          zonas: ['z-hombro'], gravedad: 'riesgo', viola: [0, 1],
        },
      ],
    },
  ],
  ...TRAZA,
};
