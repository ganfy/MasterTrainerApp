import type { PuntoArte } from './geometria';
import type { Hueso } from './rig';

/**
 * Una pieza dibujada del muñeco vectorial. `h`: el hueso al que sigue; con una mezcla `[hueso, otro, alto, bajo]`
 * los vértices de la referencia por encima de `alto` (cm) siguen al primero, los de debajo de `bajo` al segundo y los
 * de en medio se reparten (así un glúteo o la banda iliotibial se doblan con la articulación y no se cortan).
 */
export type Anclaje = Hueso | readonly [Hueso, Hueso, number, number] | AnclajeZona;

/**
 * La pieza sigue a `h` y, donde se cumplen a la vez los dos tramos (cm de la referencia), pasa poco a poco a `a`: `x` es
 * la distancia al eje del cuerpo (0 en el primer número, todo en el segundo) e `y` la altura, igual. Sirve para lo que
 * va del tronco a la escápula (pectoral, dorsal, trapecio), que se estira al levantar el brazo.
 */
export interface AnclajeZona {
  h: Hueso; a: Hueso; x?: readonly [number, number]; y?: readonly [number, number];
  /** Del brazo a la escápula: en vez de mezclar posiciones se reparte el giro alrededor del hombro, así el deltoides se abulta y no se arruga. */
  gira?: boolean;
}

/**
 * Cómo se leen los puntos de `p`:
 * - `tile` (por defecto en los huesos largos y el tronco): `(u, s)`. `u` va a lo largo del hueso (0 = articulación
 *   de arriba, 1 = la de abajo; en el tronco, de la cadera al hombro) y `s` de lado a lado (+1 = el borde delantero o
 *   externo del perfil, −1 = el trasero o interno). Así los músculos encajan en el perfil del cuerpo y comparten bordes.
 * - `cm`: `(x, y)` en cm de la pose de referencia (para lo pequeño: pie, rótula, glúteo).
 */
export type Sistema = 'tile' | 'cm';

export interface Pieza {
  id: string;
  /** Músculo de la app (de `REGIONES` en silueta.ts) que se marca cuando el ejercicio lo trabaja. */
  m?: string;
  /** Músculo (con relieve), tendón, fascia o hueso (claros), línea suelta (fibras, pliegues) o rasgo de la cara (línea gris). */
  t: 'm' | 't' | 'l' | 'r';
  h: Anclaje;
  p: readonly PuntoArte[];
  /** Queda debajo de otros músculos: al trabajar se marca encima de ellos, en transparencia, para que se vea. */
  profundo?: boolean;
  sis?: Sistema;
  /** Las líneas sueltas son trazos abiertos. */
  abierta?: boolean;
  /** De frente o de espaldas el cuerpo es simétrico: se dibuja también la pieza espejada con el otro lado. */
  sim?: boolean;
}
