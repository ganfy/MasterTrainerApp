/**
 * Dieta en «zigzag»: la media semanal de calorías se mantiene y los días cambian según el entrenamiento.
 * Días de pierna = días altos; días sin entrenamiento = días bajos; el resto absorbe la diferencia para que la semana
 * sume siete veces la media. Proteína y grasa fijas; los carbohidratos suben y bajan. Solo cuentas, sin consejo médico.
 */

export const TIPOS_DIA = ['alto', 'normal', 'bajo'] as const;
export type TipoDia = (typeof TIPOS_DIA)[number];

export const ETIQUETA_TIPO: Record<TipoDia, string> = { alto: 'Alto', normal: 'Normal', bajo: 'Bajo' };

/** Ajustes de la usuaria (una sola fila). Se sincroniza. */
export interface AjustesDieta {
  id: string;
  mediaKcal: number;
  /** kcal que se suman en un día alto. */
  extraAlto: number;
  /** kcal que se restan en un día bajo. */
  menosBajo: number;
  proteina: number; // g/día
  grasa: number; // g/día
  /** Tipo fijado a mano por día de la semana ("0" = lunes). Sin entrada: se deduce de la rutina. */
  tipos: Partial<Record<string, TipoDia>>;
}

/** Lo comido: una o varias entradas por fecha. Se sincroniza. */
export interface RegistroDieta {
  id: string;
  fecha: string; // YYYY-MM-DD
  kcal: number;
  proteina: number | null;
  creada: string; // ISO
}

/** Peso corporal de una mañana. Una fila por fecha. Se sincroniza. */
export interface PesoCorporal {
  id: string;
  fecha: string;
  kg: number;
}

/** Valores de partida (editables): solo para que la pantalla no salga vacía. */
export const AJUSTES_INICIALES: Omit<AjustesDieta, 'id'> = {
  mediaKcal: 1800, extraAlto: 200, menosBajo: 150, proteina: 110, grasa: 60, tipos: {},
};

/** Qué tipo de día sugiere la rutina: pierna → alto; sin ejercicios → bajo; lo demás, normal. */
export function tipoPorRutina(rutina: { titulo: string; ejercicios: number } | undefined): TipoDia {
  if (!rutina) return 'bajo';
  if (/pierna|gl[uú]teo|tren inferior/i.test(rutina.titulo)) return 'alto';
  if (rutina.ejercicios === 0 || /descanso/i.test(rutina.titulo)) return 'bajo';
  return 'normal';
}

const redondear10 = (n: number) => Math.round(n / 10) * 10;

/**
 * kcal de cada día de la semana (7 valores, lunes primero) a partir de su tipo.
 * Altos y bajos se fijan respecto a la media; los normales se reparten lo que falta. Sin días normales, la diferencia
 * se reparte entre todos para que la media se mantenga.
 */
export function kcalSemana(tipos: TipoDia[], a: Pick<AjustesDieta, 'mediaKcal' | 'extraAlto' | 'menosBajo'>): number[] {
  const m = a.mediaKcal;
  const fijo = (t: TipoDia) => (t === 'alto' ? m + a.extraAlto : m - a.menosBajo);
  const normales = tipos.filter((t) => t === 'normal').length;
  const sumaFijos = tipos.reduce((s, t) => s + (t === 'normal' ? 0 : fijo(t)), 0);
  const resto = 7 * m - sumaFijos;
  if (normales > 0) {
    const cadaNormal = resto / normales;
    return tipos.map((t) => redondear10(t === 'normal' ? cadaNormal : fijo(t)));
  }
  const ajuste = resto / 7;
  return tipos.map((t) => redondear10(fijo(t) + ajuste));
}

export interface Macros { proteina: number; carbohidratos: number; grasa: number }

/** Proteína y grasa fijas; los carbohidratos completan las kcal (4 kcal/g; grasa 9 kcal/g). */
export function macrosDe(kcal: number, a: Pick<AjustesDieta, 'proteina' | 'grasa'>): Macros {
  const carbohidratos = Math.max(0, Math.round((kcal - 4 * a.proteina - 9 * a.grasa) / 4));
  return { proteina: a.proteina, carbohidratos, grasa: a.grasa };
}

export interface Consumo { kcal: number; proteina: number | null; entradas: number }

/** Suma de lo anotado en una fecha; proteína null si ninguna entrada la trae. */
export function consumoDe(registros: Pick<RegistroDieta, 'kcal' | 'proteina'>[]): Consumo {
  const conProteina = registros.filter((r) => r.proteina !== null);
  return {
    kcal: registros.reduce((s, r) => s + r.kcal, 0),
    proteina: conProteina.length ? conProteina.reduce((s, r) => s + (r.proteina ?? 0), 0) : null,
    entradas: registros.length,
  };
}

/** Media de los días con algo anotado (los días sin registro no cuentan como 0). */
export function mediaAnotada(porFecha: Map<string, number>, fechas: string[]): { media: number | null; dias: number } {
  const valores = fechas.filter((f) => porFecha.has(f)).map((f) => porFecha.get(f)!);
  return { media: valores.length ? Math.round(valores.reduce((s, v) => s + v, 0) / valores.length) : null, dias: valores.length };
}

/** Media del peso corporal de los últimos días con dato. */
export function mediaPeso(pesos: Pick<PesoCorporal, 'fecha' | 'kg'>[], hasta: string, dias = 7): { kg: number | null; n: number } {
  const desde = new Date(`${hasta}T00:00:00`);
  desde.setDate(desde.getDate() - (dias - 1));
  const p = (n: number) => String(n).padStart(2, '0');
  const limite = `${desde.getFullYear()}-${p(desde.getMonth() + 1)}-${p(desde.getDate())}`;
  const dentro = pesos.filter((x) => x.fecha >= limite && x.fecha <= hasta);
  if (!dentro.length) return { kg: null, n: 0 };
  return { kg: Math.round((dentro.reduce((s, x) => s + x.kg, 0) / dentro.length) * 10) / 10, n: dentro.length };
}

export function validarAjustes(a: Omit<AjustesDieta, 'id'>): string | null {
  const entero = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max;
  if (!entero(a.mediaKcal, 800, 6000)) return 'La media debe estar entre 800 y 6000 kcal.';
  if (!entero(a.extraAlto, 0, 1500) || !entero(a.menosBajo, 0, 1500)) return 'Las diferencias van de 0 a 1500 kcal.';
  if (!entero(a.proteina, 0, 400) || !entero(a.grasa, 0, 300)) return 'Revisa la proteína y la grasa.';
  if (4 * a.proteina + 9 * a.grasa > a.mediaKcal) return 'La proteína y la grasa ya superan la media de kcal.';
  return null;
}
