// Extras de una serie: lo que se hace justo después de las repeticiones, con el mismo peso y sin descansar.
// Ejemplo (hip thrust): 10 repeticiones + 10 pulsos + 10 s de isométrico = una sola serie con dos extras.
// Los extras no suman al volumen (kg × reps): son medias repeticiones y tiempo bajo tensión, no repeticiones completas.

export type TipoExtra = 'pulsos' | 'isometrico';

export interface ExtraSerie {
  tipo: TipoExtra;
  /** Pulsos: cuántos. Isométrico: segundos que se sostuvo. */
  cantidad: number;
}

export const MAX_EXTRAS = 4;

export const TIPOS_EXTRA: { tipo: TipoExtra; nombre: string; unidad: string; ayuda: string }[] = [
  { tipo: 'pulsos', nombre: 'Pulsos', unidad: 'pulsos',
    ayuda: 'Rebotes cortos en la parte más difícil del recorrido, sin volver a la posición de inicio.' },
  { tipo: 'isometrico', nombre: 'Isométrico', unidad: 's',
    ayuda: 'Sostener la posición más difícil sin moverte; anota los segundos.' },
];

export function esExtraValido(e: unknown): e is ExtraSerie {
  const x = e as ExtraSerie;
  return !!x && (x.tipo === 'pulsos' || x.tipo === 'isometrico') && Number.isInteger(x.cantidad) && x.cantidad >= 1;
}

export function sonExtrasValidos(extras: unknown): extras is ExtraSerie[] {
  return Array.isArray(extras) && extras.length <= MAX_EXTRAS && extras.every(esExtraValido);
}

/** "10 pulsos", "10 s isométrico". */
export function textoExtra(e: ExtraSerie): string {
  return e.tipo === 'pulsos' ? `${e.cantidad} pulsos` : `${e.cantidad} s isométrico`;
}
