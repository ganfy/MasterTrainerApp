/**
 * Fuerza relativa y niveles. La app NO trae tablas de niveles: el nivel lo calcula Strength Level en su web
 * (strengthlevel.com) y la usuaria anota lo que le salió. Aquí solo se estima el 1RM y se prepara la consulta.
 *
 * PENDIENTE (licencia): Strength Level no permite copiar sus estándares a otro producto. Antes de mostrar niveles
 * calculados por la app hace falta su licencia o tablas propias. Hasta entonces: enlace + registro manual.
 */
import { kgTotales, totalDe, type FormaCarga } from './carga';

export const CREDITO_SL = 'Niveles y percentiles: Strength Level (strengthlevel.com). Pendiente: licencia o tablas propias.';
export const URL_SL = 'https://strengthlevel.com/';

export const NIVELES = ['principiante', 'novato', 'intermedio', 'avanzado', 'elite'] as const;
export type Nivel = (typeof NIVELES)[number];

export const SEXOS = ['mujer', 'hombre'] as const;
export type Sexo = (typeof SEXOS)[number];

const ETIQUETAS: Record<Nivel, [string, string]> = {
  principiante: ['Principiante', 'Principiante'],
  novato: ['Novata', 'Novato'],
  intermedio: ['Intermedia', 'Intermedio'],
  avanzado: ['Avanzada', 'Avanzado'],
  elite: ['Élite', 'Élite'],
};

export function etiquetaNivel(n: Nivel, sexo: Sexo | null): string {
  return ETIQUETAS[n][sexo === 'hombre' ? 1 : 0];
}

/** Perfil de la usuaria para Social y para la consulta. Una fila; se sincroniza. */
export interface Perfil {
  id: string;
  nombre: string;
  sexo: Sexo | null;
  edad: number | null;
  /** Código que se comparte para que alguien cercano se una como amiga o amigo. */
  codigo: string;
  /** Si sus amistades ven también los kilos (si no, solo nivel y %). */
  compartirKilos: boolean;
}

/** Un resultado de Strength Level que la usuaria anotó. Se sincroniza. */
export interface NivelFuerza {
  id: string;
  ejercicioId: string;
  slug: string;
  fecha: string; // YYYY-MM-DD
  /** Kilos enviados a la calculadora (en mancuernas, el peso de una). */
  kg: number;
  repeticiones: number;
  pesoCorporal: number;
  /** 1RM estimado por la app con la fórmula que Strength Level describe en su FAQ. */
  unoRm: number;
  nivel: Nivel;
  percentil: number | null;
}

/**
 * 1RM estimado: Brzycki con menos de 8 repeticiones, Epley con más de 10 y, entre 8 y 10, una interpolación lineal
 * de ambas (como explica la FAQ de Strength Level, para que la estimación coincida con la suya).
 */
export function unoRM(kg: number, reps: number): number | null {
  if (!Number.isFinite(kg) || kg <= 0 || !Number.isInteger(reps) || reps < 1 || reps > 30) return null;
  if (reps === 1) return Math.round(kg * 10) / 10;
  const brzycki = (kg * 36) / (37 - reps);
  const epley = kg * (1 + reps / 30);
  const v = reps < 8 ? brzycki : reps > 10 ? epley : brzycki + ((epley - brzycki) * (reps - 8)) / 2;
  return Math.round(v * 10) / 10;
}

/**
 * Ejercicios del catálogo con página en Strength Level (comprobadas el 2026-12-07 y el 2026-12-08). `mancuernas`: cuántas se usan;
 * Strength Level pide el peso de UNA, así que el total se divide. Los que no están, o son ambiguos (curl femoral
 * sentado o tumbado, prensa horizontal o inclinada), quedan fuera hasta elegir su equivalente.
 */
export const EJERCICIOS_SL: Record<string, { slug: string; mancuernas: 0 | 1 | 2 }> = {
  'ej-hip-thrust': { slug: 'hip-thrust', mancuernas: 0 },
  'ej-prensa-trineo': { slug: 'sled-leg-press', mancuernas: 0 },
  'ej-sentadilla-barra': { slug: 'squat', mancuernas: 0 },
  'ej-sentadilla-bulgara': { slug: 'dumbbell-bulgarian-split-squat', mancuernas: 2 },
  'ej-sentadilla-goblet': { slug: 'goblet-squat', mancuernas: 1 },
  'ej-extension-cuadriceps': { slug: 'leg-extension', mancuernas: 0 },
  'ej-peso-muerto-rumano': { slug: 'romanian-deadlift', mancuernas: 0 },
  'ej-abduccion-maquina': { slug: 'hip-abduction', mancuernas: 0 },
  'ej-aduccion-maquina': { slug: 'hip-adduction', mancuernas: 0 },
  'ej-gemelos-sentada': { slug: 'seated-calf-raise', mancuernas: 0 },
  'ej-press-banca-mancuernas': { slug: 'dumbbell-bench-press', mancuernas: 2 },
  'ej-press-pecho-maquina': { slug: 'chest-press', mancuernas: 0 },
  'ej-press-hombro': { slug: 'dumbbell-shoulder-press', mancuernas: 2 },
  'ej-press-hombro-maquina': { slug: 'machine-shoulder-press', mancuernas: 0 },
  'ej-elevaciones-laterales': { slug: 'dumbbell-lateral-raise', mancuernas: 2 },
  'ej-elevacion-lateral-polea': { slug: 'cable-lateral-raise', mancuernas: 0 },
  'ej-triceps-polea': { slug: 'tricep-pushdown', mancuernas: 0 },
  'ej-jalon': { slug: 'lat-pulldown', mancuernas: 0 },
  // Ejecuciones alternativas del catálogo v11 (páginas comprobadas el 2026-12-08).
  'ej-curl-femoral-tumbado': { slug: 'lying-leg-curl', mancuernas: 0 },
  'ej-press-banca-barra': { slug: 'bench-press', mancuernas: 0 },
  'ej-press-banca-smith': { slug: 'smith-machine-bench-press', mancuernas: 0 },
  'ej-peso-muerto-rumano-mancuernas': { slug: 'dumbbell-romanian-deadlift', mancuernas: 2 },
  'ej-elevacion-lateral-maquina': { slug: 'machine-lateral-raise', mancuernas: 0 },
  'ej-remo-barra': { slug: 'bent-over-row', mancuernas: 0 },
  'ej-remo-polea': { slug: 'seated-cable-row', mancuernas: 0 },
  'ej-remo-mancuerna': { slug: 'dumbbell-row', mancuernas: 1 },
  'ej-face-pull': { slug: 'face-pull', mancuernas: 0 },
  'ej-curl-biceps': { slug: 'dumbbell-curl', mancuernas: 2 },
  'ej-crunch-polea': { slug: 'cable-crunch', mancuernas: 0 },
};

export interface SerieFuerza { carga: number; repeticiones: number; forma?: FormaCarga | null }

/** Kilos como los pide Strength Level: total movido o, en mancuernas, el peso de una. null si falta la base. */
export function kgParaSL(s: SerieFuerza, mancuernas: 0 | 1 | 2): number | null {
  if (s.carga <= 0) return null;
  if (s.forma && totalDe(s.carga, s.forma).faltaBase) return null;
  const total = kgTotales(s);
  return Math.round((mancuernas === 2 ? total / 2 : total) * 10) / 10;
}

export interface Mejor<S extends SerieFuerza> { serie: S; kg: number; unoRm: number }

/** La serie con el 1RM estimado más alto (las que no tienen el total completo no cuentan). */
export function mejorSerie<S extends SerieFuerza>(series: S[], mancuernas: 0 | 1 | 2): { mejor: Mejor<S> | null; sinBase: number } {
  let mejor: Mejor<S> | null = null;
  let sinBase = 0;
  for (const s of series) {
    if (s.carga <= 0) continue;
    const kg = kgParaSL(s, mancuernas);
    if (kg === null) { sinBase++; continue; }
    const rm = unoRM(kg, s.repeticiones);
    if (rm !== null && (!mejor || rm > mejor.unoRm)) mejor = { serie: s, kg, unoRm: rm };
  }
  return { mejor, sinBase };
}

/** Campos del formulario de la calculadora de Strength Level (el mismo que tienen sus páginas de estándares). */
export function camposConsultaSL(d: { slug: string; sexo: Sexo; edad: number | null; pesoCorporal: number; kg: number; repeticiones: number }): Record<string, string> {
  const campos: Record<string, string> = {
    source: 'standards',
    exercise: d.slug,
    gender: d.sexo === 'hombre' ? 'male' : 'female',
    bodymass: String(d.pesoCorporal),
    bodymassunit: 'kg',
    liftmass: String(d.kg),
    liftmassunit: 'kg',
    repetitions: String(d.repeticiones),
    timezone: '1',
  };
  if (d.edad) campos.ageyears = String(d.edad);
  return campos;
}

const PALABRAS: [RegExp, Nivel][] = [
  [/\b(elite|élite)\b/i, 'elite'],
  [/\b(advanced|avanzad[ao])\b/i, 'avanzado'],
  [/\b(intermediate|intermedi[ao])\b/i, 'intermedio'],
  [/\b(novice|novat[ao])\b/i, 'novato'],
  [/\b(beginner|principiante)\b/i, 'principiante'],
];

/** Lee el nivel y el % de un texto copiado del resultado («Your level is Intermediate… stronger than 62%…»). */
export function leerResultadoPegado(texto: string): { nivel: Nivel | null; percentil: number | null } {
  // El nivel que aparece primero en el texto; la escala completa (Beginner … Elite) también suele copiarse.
  let nivel: Nivel | null = null;
  let posicion = Infinity;
  for (const [re, n] of PALABRAS) {
    const m = re.exec(texto);
    if (m && m.index < posicion) { posicion = m.index; nivel = n; }
  }
  const p = /(?:stronger than|más fuerte que(?: el)?)\s*(\d{1,3})\s*%/i.exec(texto) ?? /(\d{1,3})\s*%/.exec(texto);
  const percentil = p ? Number(p[1]) : null;
  return { nivel, percentil: percentil !== null && percentil >= 0 && percentil <= 100 ? percentil : null };
}

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Código de 6 caracteres sin letras que se confunden (O/0, I/1). */
export function nuevoCodigo(azar: () => number = Math.random): string {
  return Array.from({ length: 6 }, () => ALFABETO[Math.floor(azar() * ALFABETO.length)]).join('');
}

export function normalizarCodigo(t: string): string {
  return t.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
