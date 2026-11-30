import type { TipoConsideracion } from './listas';
import type { Consideracion, Ejercicio } from './types';

/**
 * Consideraciones especiales: lo que ella misma registra para que el entrenamiento lo tenga en cuenta (una condición,
 * algo que no hace por ahora, un rango de movimiento, un principio de progresión). Son notas personales: no
 * diagnostican y no cambian el semáforo, que sale solo de las molestias registradas.
 */

export const ETIQUETA_TIPO_CONSIDERACION: Record<TipoConsideracion, string> = {
  condicion: 'Condición',
  restriccion: 'No por ahora',
  rango: 'Rango',
  principio: 'Principio',
};

export const AYUDA_TIPO_CONSIDERACION: Record<TipoConsideracion, string> = {
  condicion: 'Algo que ya tienes y conviene tener presente al entrenar.',
  restriccion: 'Un ejercicio que no haces por ahora.',
  rango: 'Hasta dónde mover un ejercicio, o cómo hacerlo.',
  principio: 'Una regla de progresión o de organización de la semana.',
};

/**
 * Consideraciones activas que afectan a un ejercicio: las que lo nombran, o las que nombran una zona que carga
 * cuando no nombran ejercicios. Las que no nombran ni ejercicios ni zonas son generales: se ven en su pantalla.
 */
export function aplicanA(ejercicio: Pick<Ejercicio, 'id' | 'zonasCargadas'>, lista: readonly Consideracion[]): Consideracion[] {
  return lista.filter((c) => c.activa && (
    c.ejercicioIds.includes(ejercicio.id)
    || (c.ejercicioIds.length === 0 && c.zonaIds.some((z) => ejercicio.zonasCargadas.includes(z)))
  ));
}

/** «No por ahora» primero: son las que deben verse antes de elegir o hacer el ejercicio. */
export function ordenarPorUrgencia(lista: readonly Consideracion[]): Consideracion[] {
  const peso = (c: Consideracion) => (c.tipo === 'restriccion' ? 0 : c.tipo === 'rango' ? 1 : c.tipo === 'condicion' ? 2 : 3);
  return [...lista].sort((a, b) => peso(a) - peso(b) || a.titulo.localeCompare(b.titulo, 'es'));
}

export function validarConsideracion(c: Consideracion, tipos: readonly string[]): void {
  if (!c.titulo.trim()) throw new Error('La consideración necesita un título.');
  if (!tipos.includes(c.tipo)) throw new Error('Tipo de consideración inválido.');
  if (typeof c.texto !== 'string') throw new Error('El texto de la consideración debe ser texto.');
  if (!Array.isArray(c.ejercicioIds) || !Array.isArray(c.zonaIds)) throw new Error('Ejercicios y zonas deben ser listas.');
  if (c.tipo === 'restriccion' && c.ejercicioIds.length === 0) throw new Error('«No por ahora» necesita al menos un ejercicio.');
}
