/** Cronómetro y temporizador: solo cuentas. El tiempo sale de marcas del reloj, así no se atrasa si la app queda en segundo plano. */

export type ModoReloj = 'cronometro' | 'temporizador';

export interface Reloj {
  modo: ModoReloj;
  /** Para qué es («Descanso · Prensa»). Puede ir vacía. */
  etiqueta: string;
  /** Solo en el temporizador. */
  duracionMs: number;
  /** Lo corrido antes de la última pausa. */
  acumuladoMs: number;
  /** Cuándo se puso en marcha por última vez; null = en pausa. */
  desdeMs: number | null;
}

export const DESCANSOS = [30, 60, 90, 120, 180] as const;
export const DESCANSO_INICIAL = 90;
export const DESCANSO_MAXIMO = 900;
/** Segundos para colocarte antes de que empiece a contar un aguante. */
export const PREPARACION = 5;

export const crearReloj = (modo: ModoReloj, ahora: number, segundos = 0, etiqueta = ''): Reloj =>
  ({ modo, etiqueta, duracionMs: segundos * 1000, acumuladoMs: 0, desdeMs: ahora });

export const transcurrido = (r: Reloj, ahora: number): number =>
  r.acumuladoMs + (r.desdeMs === null ? 0 : Math.max(0, ahora - r.desdeMs));

export const restante = (r: Reloj, ahora: number): number => Math.max(0, r.duracionMs - transcurrido(r, ahora));

export const terminado = (r: Reloj, ahora: number): boolean => r.modo === 'temporizador' && restante(r, ahora) === 0;

export const pausar = (r: Reloj, ahora: number): Reloj =>
  r.desdeMs === null ? r : { ...r, acumuladoMs: transcurrido(r, ahora), desdeMs: null };

export const reanudar = (r: Reloj, ahora: number): Reloj => (r.desdeMs !== null ? r : { ...r, desdeMs: ahora });

/** Alarga o acorta un temporizador. Si ya había terminado, sumar cuenta desde ahora. */
export function ajustar(r: Reloj, segundos: number, ahora: number): Reloj {
  if (terminado(r, ahora)) return segundos > 0 ? crearReloj('temporizador', ahora, segundos, r.etiqueta) : r;
  return { ...r, duracionMs: Math.max(0, r.duracionMs + segundos * 1000) };
}

/** «1:05». La cuenta atrás redondea hacia arriba (marca 0:00 solo al terminar); el cronómetro, hacia abajo. */
export function formatoTiempo(ms: number, haciaArriba = false): string {
  const s = Math.max(0, haciaArriba ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Los segundos que dice el objetivo de una línea: «3 × 20 s» → 20, «30-40 s» → 30 (el mínimo del rango), «5 min» → 300.
 * null si no es un tiempo («8 por lado»).
 */
export function segundosDeTexto(texto: string): number | null {
  const m = /(\d+)(?:\s*[-–]\s*\d+)?\s*(s|seg|segundos|min|minutos)(?![a-záéíóúñ])/i.exec(texto);
  if (!m) return null;
  const n = Number(m[1]) * (m[2].toLowerCase().startsWith('min') ? 60 : 1);
  return n > 0 ? n : null;
}

/** El descanso de una línea de la rutina: el suyo (0 = sin descanso) o el general. */
export const descansoDe = (item: { descanso?: number }, general: number): number => item.descanso ?? general;

/** En los unilaterales se descansa al terminar los dos lados, no entre uno y otro. */
export const tocaDescanso = (unilateral: boolean, seriesHechas: number): boolean => !unilateral || seriesHechas % 2 === 0;
