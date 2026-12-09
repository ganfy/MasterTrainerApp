/**
 * Cómo se anota el peso de un ejercicio y cuánto se movió en total.
 *
 * La usuaria escribe lo que lee en el equipo (los discos de un lado, el número del pin, una mancuerna) y la app hace la
 * cuenta: total = base + factor × lo anotado. Cada serie guarda la forma con la que se anotó, así cambiar la forma de
 * un ejercicio no reinterpreta en silencio lo ya registrado.
 */

export const MODOS_CARGA = ['total', 'lado', 'unidad'] as const;
export type ModoCarga = (typeof MODOS_CARGA)[number];

/** En qué se lee el peso en el equipo. Las cuentas (volumen, 1RM, progresión) siempre van en kilos. */
export const UNIDADES_PESO = ['kg', 'lb'] as const;
export type UnidadPeso = (typeof UNIDADES_PESO)[number];

/** Kilos de una libra (definición internacional). */
export const KG_POR_LB = 0.45359237;

export interface FormaCarga {
  modo: ModoCarga;
  /** Cuántas mancuernas o pesas rusas a la vez (solo en «unidad»). */
  cuantas: 1 | 2;
  /** Peso que se suma una vez (barra, trineo vacío), en la misma unidad que lo anotado. null: todavía no se sabe. */
  base: number | null;
  /** Unidad de lo anotado y de la base. Ausente en las formas y series anteriores = kilos. */
  unidad?: UnidadPeso;
}

/** Forma de cada ejercicio, elegida por la usuaria. Se sincroniza. */
export interface FormaEjercicio extends FormaCarga {
  id: string;
  ejercicioId: string;
}

/** Lo que valía para todo antes de existir las formas: el número anotado es el total. */
export const FORMA_TOTAL: FormaCarga = { modo: 'total', cuantas: 1, base: 0 };

export const ETIQUETA_MODO: Record<ModoCarga, string> = {
  total: 'Total',
  lado: 'Discos por lado',
  unidad: 'Por mancuerna',
};

export const AYUDA_MODO: Record<ModoCarga, string> = {
  total: 'Lo que marca la máquina o la suma de todo',
  lado: 'Barras y trineos: base + 2 × lo anotado',
  unidad: 'El peso de una: base + cuántas × lo anotado',
};

/** Pesos base frecuentes, para elegir con un toque (en la unidad de la forma). */
export const BASES_FRECUENTES: { texto: string; kg: number }[] = [
  { texto: 'Sin base', kg: 0 },
  { texto: 'Barra 20', kg: 20 },
  { texto: 'Barra 15', kg: 15 },
  { texto: 'Barra corta 10', kg: 10 },
];

/** Las mismas, en un gimnasio en libras. */
export const BASES_FRECUENTES_LB: { texto: string; kg: number }[] = [
  { texto: 'Sin base', kg: 0 },
  { texto: 'Barra 45', kg: 45 },
  { texto: 'Barra 35', kg: 35 },
  { texto: 'Barra corta 25', kg: 25 },
];

export const unidadDe = (f: FormaCarga | null | undefined): UnidadPeso => f?.unidad ?? 'kg';

export function esFormaValida(f: unknown): f is FormaCarga {
  const x = f as FormaCarga;
  return !!x && MODOS_CARGA.includes(x.modo) && (x.cuantas === 1 || x.cuantas === 2)
    && (x.base === null || (typeof x.base === 'number' && Number.isFinite(x.base) && x.base >= 0))
    && (x.unidad === undefined || UNIDADES_PESO.includes(x.unidad));
}

/** Por cuánto se multiplica lo anotado. */
export function factorDe(f: FormaCarga): number {
  return f.modo === 'lado' ? 2 : f.modo === 'unidad' ? f.cuantas : 1;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export interface Total {
  /** Kilos movidos; sin la base cuando falta. */
  kg: number;
  /** El total en la unidad de lo anotado (igual a `kg` cuando se anota en kilos). */
  enUnidad: number;
  /** La forma pide una base (barra, trineo) que todavía no se anotó: el total se queda corto. */
  faltaBase: boolean;
}

export function totalDe(anotado: number, f: FormaCarga = FORMA_TOTAL): Total {
  const enUnidad = (f.base ?? 0) + factorDe(f) * anotado;
  return {
    kg: r1(unidadDe(f) === 'lb' ? enUnidad * KG_POR_LB : enUnidad),
    enUnidad: r1(enUnidad),
    faltaBase: f.base === null && f.modo === 'lado',
  };
}

/** Kilos totales de una serie (la base que falta cuenta como 0: sirve para comparar series del mismo ejercicio). */
export function kgTotales(s: { carga: number; forma?: FormaCarga | null }): number {
  return totalDe(s.carga, s.forma ?? FORMA_TOTAL).kg;
}

/** «20 + 2 × 40»: de dónde sale el total. */
export function cuentaDe(anotado: number, f: FormaCarga): string {
  const factor = factorDe(f);
  const partes: string[] = [];
  if (f.base) partes.push(String(r1(f.base)));
  partes.push(factor === 1 ? String(anotado) : `${factor} × ${anotado}`);
  if (f.base === null && f.modo === 'lado') partes.push('base');
  return partes.join(' + ');
}

/** «100 kg», «80 kg + base» o, en libras, «100 lb (45.4 kg)». */
export function textoTotal(anotado: number, f: FormaCarga): string {
  const t = totalDe(anotado, f);
  const mas = t.faltaBase ? ' + base' : '';
  return unidadDe(f) === 'lb' ? `${t.enUnidad} lb${mas} (${t.kg} kg${mas})` : `${t.kg} kg${mas}`;
}

/** Cabecera de la columna de kilos: qué número se escribe ahí. */
export function encabezadoKg(f: FormaCarga): string {
  const u = unidadDe(f);
  if (f.modo === 'lado') return `${u}/lado`;
  if (f.modo === 'unidad' && f.cuantas === 2) return `${u} c/u`;
  return u;
}

/** Unidad junto al número anotado en los resúmenes («40 kg/lado × 10», «50 lb × 12»). */
export function sufijoKg(f: FormaCarga | null | undefined): string {
  if (!f) return 'kg';
  if (f.modo === 'total') return unidadDe(f);
  return encabezadoKg(f);
}

/** Resumen de la forma para el botón del ejercicio. */
export function etiquetaForma(f: FormaCarga): string {
  const lb = unidadDe(f) === 'lb' ? ' · lb' : '';
  if (f.modo === 'total') return (f.base ? `Total · base ${r1(f.base)}` : 'Total') + lb;
  const cabeza = f.modo === 'lado' ? 'Por lado' : f.cuantas === 2 ? '2 mancuernas' : '1 mancuerna';
  if (f.base === null) return (f.modo === 'lado' ? `${cabeza} · falta la base` : cabeza) + lb;
  return (f.base ? `${cabeza} · base ${r1(f.base)}` : cabeza) + lb;
}

export function mismaForma(a: FormaCarga | null | undefined, b: FormaCarga | null | undefined): boolean {
  const x = a ?? FORMA_TOTAL, y = b ?? FORMA_TOTAL;
  return x.modo === y.modo && x.cuantas === y.cuantas && x.base === y.base && unidadDe(x) === unidadDe(y);
}

/** Una forma tal como se guarda: «cuantas» solo cuenta por mancuerna y la unidad va siempre escrita. */
export function formaLimpia(f: FormaCarga): FormaCarga {
  return { modo: f.modo, cuantas: f.modo === 'unidad' ? f.cuantas : 1, base: f.base, unidad: unidadDe(f) };
}

// ---------- Dropsets ----------

/** Un tramo de un dropset: se baja el peso sin descanso y se sigue. Se anota igual que la serie (misma forma). */
export interface Drop {
  carga: number;
  repeticiones: number;
}

export function esDropValido(d: unknown): d is Drop {
  const x = d as Drop;
  return !!x && typeof x.carga === 'number' && Number.isFinite(x.carga) && x.carga >= 0
    && Number.isInteger(x.repeticiones) && x.repeticiones >= 1;
}

/** Volumen de una serie (kg × reps), sumando sus drops con la misma forma. */
export function volumenSerie(s: { carga: number; repeticiones: number; forma?: FormaCarga | null; drops?: Drop[] | null }): number {
  const forma = s.forma ?? FORMA_TOTAL;
  return [s, ...(s.drops ?? [])].reduce((t, x) => t + totalDe(x.carga, forma).kg * x.repeticiones, 0);
}

/** Repeticiones de una serie con sus drops. */
export function repsConDrops(s: { repeticiones: number; drops?: Drop[] | null }): number {
  return s.repeticiones + (s.drops ?? []).reduce((t, d) => t + d.repeticiones, 0);
}
