import type { Ejercicio } from './types';

/**
 * Ejecuciones alternativas: el mismo ejercicio con otro equipo (máquina, mancuernas, barra, Smith, polea). Sirven
 * cuando en un gimnasio no está la máquina, o al revés, cuando hay una máquina para lo que se hace con barra.
 * Forman una familia: el principal y los que apuntan a él con `ejecucionDe`. Cada una lleva su historial.
 */

type ConFamilia = Pick<Ejercicio, 'id' | 'ejecucionDe'>;

/** Id del principal de la familia (el propio id si no es ejecución de otro). */
export const familiaDe = (e: ConFamilia): string => e.ejecucionDe || e.id;

export const mismaFamilia = (a: ConFamilia, b: ConFamilia): boolean => familiaDe(a) === familiaDe(b);

/** Las otras ejecuciones de un ejercicio: el principal primero y luego el resto por nombre. */
export function otrasEjecuciones<E extends Ejercicio>(e: ConFamilia, catalogo: readonly E[]): E[] {
  const fam = familiaDe(e);
  return catalogo
    .filter((x) => x.id !== e.id && familiaDe(x) === fam)
    .sort((a, b) => Number(!!a.ejecucionDe) - Number(!!b.ejecucionDe) || a.nombre.localeCompare(b.nombre, 'es'));
}
