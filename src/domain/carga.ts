/**
 * Cómo se anota el peso de un ejercicio y cuánto se movió en total.
 *
 * La usuaria escribe lo que lee en el equipo (los discos de un lado, el número del pin, una mancuerna) y la app hace la
 * cuenta: total = base + factor × lo anotado. Cada serie guarda la forma con la que se anotó, así cambiar la forma de
 * un ejercicio no reinterpreta en silencio lo ya registrado.
 */

export const MODOS_CARGA = ['total', 'lado', 'unidad'] as const;
export type ModoCarga = (typeof MODOS_CARGA)[number];

export interface FormaCarga {
  modo: ModoCarga;
  /** Cuántas mancuernas o pesas rusas a la vez (solo en «unidad»). */
  cuantas: 1 | 2;
  /** Peso que se suma una vez (barra, trineo vacío). null: todavía no se sabe. */
  base: number | null;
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

/** Pesos base frecuentes, para elegir con un toque. */
export const BASES_FRECUENTES: { texto: string; kg: number }[] = [
  { texto: 'Sin base', kg: 0 },
  { texto: 'Barra 20', kg: 20 },
  { texto: 'Barra 15', kg: 15 },
  { texto: 'Barra corta 10', kg: 10 },
];

export function esFormaValida(f: unknown): f is FormaCarga {
  const x = f as FormaCarga;
  return !!x && MODOS_CARGA.includes(x.modo) && (x.cuantas === 1 || x.cuantas === 2)
    && (x.base === null || (typeof x.base === 'number' && Number.isFinite(x.base) && x.base >= 0));
}

/** Por cuánto se multiplica lo anotado. */
export function factorDe(f: FormaCarga): number {
  return f.modo === 'lado' ? 2 : f.modo === 'unidad' ? f.cuantas : 1;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export interface Total {
  /** Kilos movidos; sin la base cuando falta. */
  kg: number;
  /** La forma pide una base (barra, trineo) que todavía no se anotó: el total se queda corto. */
  faltaBase: boolean;
}

export function totalDe(anotado: number, f: FormaCarga = FORMA_TOTAL): Total {
  return { kg: r1((f.base ?? 0) + factorDe(f) * anotado), faltaBase: f.base === null && f.modo === 'lado' };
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

/** «100 kg» o «80 kg + base». */
export function textoTotal(anotado: number, f: FormaCarga): string {
  const t = totalDe(anotado, f);
  return t.faltaBase ? `${t.kg} kg + base` : `${t.kg} kg`;
}

/** Cabecera de la columna de kilos: qué número se escribe ahí. */
export function encabezadoKg(f: FormaCarga): string {
  if (f.modo === 'lado') return 'kg/lado';
  if (f.modo === 'unidad' && f.cuantas === 2) return 'kg c/u';
  return 'kg';
}

/** Unidad junto al número anotado en los resúmenes («40 kg/lado × 10»). */
export function sufijoKg(f: FormaCarga | null | undefined): string {
  if (!f || f.modo === 'total') return 'kg';
  return encabezadoKg(f);
}

/** Resumen de la forma para el botón del ejercicio. */
export function etiquetaForma(f: FormaCarga): string {
  if (f.modo === 'total') return f.base ? `Total · base ${r1(f.base)}` : 'Total';
  const cabeza = f.modo === 'lado' ? 'Por lado' : f.cuantas === 2 ? '2 mancuernas' : '1 mancuerna';
  if (f.base === null) return f.modo === 'lado' ? `${cabeza} · falta la base` : cabeza;
  return f.base ? `${cabeza} · base ${r1(f.base)}` : cabeza;
}

export function mismaForma(a: FormaCarga | null | undefined, b: FormaCarga | null | undefined): boolean {
  const x = a ?? FORMA_TOTAL, y = b ?? FORMA_TOTAL;
  return x.modo === y.modo && x.cuantas === y.cuantas && x.base === y.base;
}
