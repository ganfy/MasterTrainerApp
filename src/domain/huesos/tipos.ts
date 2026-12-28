import type { Anclaje } from '../cuerpo/tipos';
import type { PuntoArte } from '../cuerpo/geometria';

/**
 * Una pieza de la vista de rayos X, en cm de la misma pose de referencia que los músculos (de pie, origen en la cadera,
 * y hacia arriba; de lado mira a la derecha y se ve la cara externa). Es una ilustración de la anatomía general.
 * - `menisco`: almohadilla (menisco, fibrocartílago); `bolsa`: bolsa sinovial o grasa; `mango`: lo que se agarra.
 * - `hueso`: contorno cerrado; `linea`: borde o surco dentro del hueso; `cartilago`: superficie que roza en la articulación;
 *   `ligamento`, `nervio` y `tendon`: cintas; `musculo`: vientre de un músculo profundo o que interesa en ese test.
 */
export interface PiezaHueso {
  id: string;
  t: 'hueso' | 'linea' | 'cartilago' | 'ligamento' | 'tendon' | 'nervio' | 'musculo' | 'menisco' | 'bolsa' | 'mango';
  h: Anclaje | 'rotula';
  p: readonly PuntoArte[];
  /** Tendón tenso entre dos huesos (`h` con dos): va recto del uno al otro aunque la articulación se doble. */
  recto?: boolean;
  /** De frente: se dibuja a los dos lados. */
  sim?: boolean;
  /** Grosor de cartílagos, ligamentos y tendones (cm). */
  g?: number;
  /** Hueso del lado cercano, que se dibuja encima de los demás (de lado, el peroné sobre la tibia). */
  encima?: boolean;
}
