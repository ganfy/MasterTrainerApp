import type { Trazabilidad } from '../types';

/**
 * Las guías de técnica las redactó un modelo de lenguaje a partir de conocimiento general de biomecánica y
 * entrenamiento, sin una fuente concreta por cada cifra: entran como borrador, a la espera de contrastarlas con fuentes
 * y de una revisión profesional. Las cifras son referencias orientativas, no umbrales clínicos.
 */
export const TRAZA: Trazabilidad = {
  fuente: 'por completar',
  origen: 'investigación',
  estado: 'borrador',
  confianza: 'bajo',
  aplicaA: 'general',
  revisadoPor: null,
  fechaRevision: null,
  generadoPorModelo: true,
};
