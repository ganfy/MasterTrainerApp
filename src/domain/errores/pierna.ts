import type { Pose, Vec } from '../figura';
import { BIEN, FACETAS, LUMBAR, MAL, deRX, type ErrorRX, type PorAgarre } from './tipos';

/** Pierna en máquina, escalón y flexores de cadera. */

const HIP_THRUST = deRX('ej-hip-thrust', {
  corto: 'Lumbar arqueada', tipo: 'cuida', zona: 'zona lumbar', senal: ['hombro', 'columna', 'cadera'], marco: { punto: 'cadera', d: [-14, 10], r: 56 },
  corrige: 'Sube un poco menos, con las costillas abajo y el pubis hacia arriba. Terminas con el glúteo, no con la espalda.',
});
const PRENSA = deRX('ej-prensa-piernas', {
  corto: 'Bajar de más', tipo: 'cuida', zona: 'rótula, y la zona lumbar si la pelvis se despega', senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [-2, -4], r: 58 },
  corrige: 'Pon el tope de seguridad donde la pelvis todavía no se despega. Gana recorrido poco a poco, si no molesta.',
});
const EXTENSION = deRX('ej-extension-cuadriceps', {
  corto: 'Bloquear arriba', tipo: 'cuida', zona: 'rótula', senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [2, -6], r: 50 },
  corrige: 'Para a unos 45° y baja despacio. Si la máquina lo permite, limita ahí el recorrido.',
});
const ESCALON = deRX('ej-step-down', {
  corto: 'Rodilla hacia dentro', tipo: 'cuida', zona: 'rótula y cara interna de la rodilla', senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [-4, 6], r: 48 },
  corrige: 'Baja el escalón y lleva la rodilla hacia el dedo pequeño del pie. Con una mano en la pared es más fácil.',
});
const FLEXOR = deRX('mov-flexor-cadera-arrodillada', {
  corto: 'Lumbar arqueada', tipo: 'resta', zona: 'el estiramiento se va a la espalda', senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [0, 26], r: 54 },
  corrige: 'Aprieta el glúteo de atrás, mete la pelvis y avanza solo unos centímetros.',
});

/** Boca abajo en la máquina: la cadera se queda en el banco. */
const tumbada = (h: Vec, T: number, R: number, pv: number, t: number, s: number): Pose => ({ h, T, R, Rc: 0.3, pv, c: 6, P1: { t, s, fp: 6 }, B1: { m: [66, 18], e: 1 } });
const caderaArriba: ErrorRX = {
  testId: 'ej-curl-femoral', id: 'cadera-arriba', corto: 'Cadera arriba', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [], fases: ['Piernas largas', 'Talones hacia el glúteo'],
  musculos: { primarios: ['isquiotibiales'], secundarios: ['gemelos'] },
  props: [{ t: 'linea', de: [-34, 31], a: [84, 24], ancho: 7 }, { t: 'rodillo', seg: 'pierna', k: 0.9, lado: -7, r: 4.5, pivote: true }, { t: 'agarre' }],
  senal: ['rodilla.0', 'cadera', 'hombro'], marco: { punto: 'cadera', d: [4, 12], r: 58 },
  estructuras: LUMBAR.map((e) => ({ ...e, d: (e.piezas[0] === 'carilla-0' ? [-8, 13.6] : e.piezas[0] === 'disco-1' ? [12, -9] : [-11, -12]) as Vec })),
  estados: [
    { ...BIEN, poses: [tumbada([0, 41], -4, 0, 0, 176, 176), tumbada([0, 41], -4, 0, 4, 176, 80)], que: 'La cadera no se despega del banco y solo se doblan las rodillas.' },
    {
      ...MAL, poses: [tumbada([0, 41], -4, 0, 0, 176, 176), tumbada([2, 53], -13, -34, -20, 194, 84)], que: 'La cadera sube y la espalda se arquea para terminar el recorrido.',
      procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras se juntan y cargan.' }],
    },
  ],
  corrige: 'Aprieta el abdomen contra el banco y baja el peso hasta que la cadera no se mueva. La bajada, en tres segundos.',
  certeza: { nivel: 'parcial', texto: 'Que arquearse cargue más esos topes se ha medido en columnas de laboratorio. Además, con la cadera arriba el isquiotibial hace menos recorrido.' },
  fuentes: [FACETAS],
};

export const ERRORES_PIERNA: Record<string, PorAgarre> = {
  'ej-hip-thrust': () => HIP_THRUST,
  'ej-prensa-piernas': () => PRENSA,
  'ej-extension-cuadriceps': () => EXTENSION,
  'ej-step-down': () => ESCALON,
  'ej-curl-femoral': () => [caderaArriba],
  'mov-flexor-cadera-arrodillada': () => FLEXOR,
};
