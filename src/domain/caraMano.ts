import { MANO, calcular, type Esqueleto, type Pose, type Vec, type Vista } from './figura';
import type { DibujoMano, Orientacion } from './manos';

/**
 * Qué cara de la mano enseña un agarre según desde dónde se mira. El mismo agarre supino es la palma si te la miras tú, y el
 * pulgar si te miran de lado: el muñeco tiene que enseñar la que toca, o el supino y el prono se verían iguales.
 */
export type Cara = Exclude<DibujoMano, 'apoyada'>;

/** De lado se ve la mano cercana por fuera: el pulgar si la palma va hacia arriba, el meñique si va hacia abajo, y el dorso en neutro. */
const DE_LADO: Record<Orientacion, Cara> = { supino: 'neutro', prono: 'canto', neutro: 'prono' };
/** De frente depende de si los brazos van arriba (press por encima de la cabeza), abajo (curl, laterales) o se abren en cruz. */
const DE_FRENTE: Record<'arriba' | 'abajo' | 'cruz', Record<Orientacion, Cara>> = {
  arriba: { prono: 'supino', supino: 'prono', neutro: 'canto' },
  abajo: { prono: 'prono', supino: 'supino', neutro: 'neutro' },
  cruz: { prono: 'neutro', supino: 'canto', neutro: 'supino' },
};
/** La cara opuesta: lo que se ve por detrás. */
const REVES: Record<Cara, Cara> = { prono: 'supino', supino: 'prono', neutro: 'canto', canto: 'neutro' };

/** Lo que se ve de la mano a partir de hacia dónde miran la palma y los dedos (de punta, si lo agarrado apunta a quien mira). */
export function caraDe(palmaMira: number, pulgarMira: number): Cara {
  if (Math.abs(pulgarMira) > Math.abs(palmaMira)) return pulgarMira > 0 ? 'neutro' : 'canto';
  return palmaMira > 0 ? 'supino' : 'prono';
}

const alto = (e: Esqueleto) => Math.sin((e.manos[0].dir * Math.PI) / 180);

const postura = (poses: readonly Pose[]): keyof typeof DE_FRENTE => {
  const h = alto(calcular(poses[0], 'frontal'));
  return h > 0.5 ? 'arriba' : h < -0.5 ? 'abajo' : 'cruz';
};

/** La cara de la mano en un dibujo entero: no cambia a mitad del movimiento, salvo que el brazo cruce el pecho (ver `alCruzar`). */
export function caraEnFigura(o: Orientacion, vista: Vista, espalda: boolean, poses: readonly Pose[]): Cara {
  if (vista === 'lateral') return DE_LADO[o];
  const c = DE_FRENTE[postura(poses)][o];
  return espalda ? REVES[c] : c;
}

/** Con el brazo en horizontal y cruzado por delante se ve la otra cara: el pulgar sigue arriba, o la palma sigue hacia el suelo. */
export function alCruzar(c: Cara, e: Esqueleto, i: 0 | 1, poses: readonly Pose[]): Cara {
  if (e.vista !== 'frontal' || postura(poses) !== 'cruz') return c;
  return (e.hombro[i][0] - e.base[0]) * Math.cos((e.manos[i].dir * Math.PI) / 180) < 0 ? REVES[c] : c;
}

/** Los dibujos son de una mano derecha: la izquierda, en espejo. De frente, la derecha de la figura queda a la izquierda del dibujo. */
export const enEspejo = (vista: Vista, espalda: boolean, i: 0 | 1): boolean => vista === 'frontal' && (espalda ? i === 1 : i === 0);

/** Centro de lo que rodea la mano. */
export const centroPuno = (e: Esqueleto, i: 0 | 1): Vec => {
  const g = (e.manos[i].dir * Math.PI) / 180, m = e.brazos[i].extremo;
  return [m[0] + MANO.puno * Math.cos(g), m[1] + MANO.puno * Math.sin(g)];
};
