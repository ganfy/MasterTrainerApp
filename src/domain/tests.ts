/**
 * Tests físicos: criterio estructurado, evaluación de cada toma, simetría entre lados, molestia a las 24 h,
 * línea base y cuándo toca repetir. Todo son funciones puras y deterministas: con los mismos datos y la misma
 * hora, el mismo resultado.
 *
 * Reglas clave:
 * - «Sin datos» nunca es «cumple»: un lado sin valor, una toma sin molestia registrada o un seguimiento que falta
 *   dejan el resultado en «sin datos» o «pendiente», nunca en verde.
 * - El criterio personal (una fila `aplicaA: 'personal'` que sustituye al general) manda sobre el general.
 * - Un test que cumple los criterios pero dispara molestia al día siguiente no cuenta como superado.
 */
import { TIPOS_CRITERIO, type Lado } from './listas';
import type { Arista, Criterio, Molestia, ResultadoTest, Test, Zona } from './types';

export type Veredicto = 'cumple' | 'no cumple' | 'sin datos';
export type Valores = Partial<Record<Lado, number>>;

export const ladosDe = (t: Pick<Test, 'conLado'>): Lado[] => (t.conLado ? ['izquierdo', 'derecho'] : ['central']);
export const esSiNo = (t: Pick<Test, 'unidad'>) => t.unidad === 'sí/no';

/** En un test donde «menos es mejor» (solo criterio máximo), el lado peor es el más alto. */
export function menorEsMejor(criterios: Criterio[]): boolean {
  return criterios.some((c) => c.tipo === 'maximo') && !criterios.some((c) => c.tipo === 'minimo');
}

/**
 * Índice de simetría: lado peor / lado mejor × 100. `null` si falta un lado o el test no tiene lados.
 * Dos lados en 0 son iguales (100 %).
 */
export function simetria(v: Valores, menor = false): number | null {
  const a = v.izquierdo, b = v.derecho;
  if (a === undefined || b === undefined) return null;
  const [mejor, peor] = menor ? [Math.min(a, b), Math.max(a, b)] : [Math.max(a, b), Math.min(a, b)];
  if (menor) return peor === 0 ? 100 : (mejor / peor) * 100;
  return mejor === 0 ? 100 : (peor / mejor) * 100;
}

/** El lado más flojo de la toma (o `null` si son iguales o falta uno). */
export function ladoPeor(v: Valores, menor = false): Lado | null {
  const a = v.izquierdo, b = v.derecho;
  if (a === undefined || b === undefined || a === b) return null;
  const izqPeor = menor ? a > b : a < b;
  return izqPeor ? 'izquierdo' : 'derecho';
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));

export function textoCriterio(c: Criterio, unidad: string): string {
  const u = unidad === 'repeticiones' ? 'repeticiones' : unidad === 'segundos' ? 's' : unidad;
  switch (c.tipo) {
    case 'minimo': return `al menos ${fmt(c.valor)} ${u}`;
    case 'maximo': return `como mucho ${fmt(c.valor)} ${u}`;
    case 'simetria': return `simetría de al menos ${fmt(c.minPct)} % (lado peor / lado mejor)`;
    case 'si-no': return 'lo consigues (sí)';
  }
}

export interface EvalCriterio {
  criterio: Criterio;
  veredicto: Veredicto;
  /** Veredicto de cada lado, en los criterios que se miran lado a lado. */
  porLado: Partial<Record<Lado, Veredicto>>;
  explicacion: string;
}

export function evaluarCriterio(c: Criterio, t: Pick<Test, 'conLado' | 'unidad'>, v: Valores, criterios: Criterio[] = [c]): EvalCriterio {
  const lados = ladosDe(t);
  const texto = textoCriterio(c, t.unidad);
  if (c.tipo === 'simetria') {
    if (!t.conLado) return { criterio: c, veredicto: 'sin datos', porLado: {}, explicacion: 'Este test no tiene lados: la simetría no se puede calcular.' };
    const s = simetria(v, menorEsMejor(criterios));
    if (s === null) return { criterio: c, veredicto: 'sin datos', porLado: {}, explicacion: `${texto}: falta un lado.` };
    const ok = s >= c.minPct;
    return { criterio: c, veredicto: ok ? 'cumple' : 'no cumple', porLado: {}, explicacion: `Simetría ${fmt(Math.round(s * 10) / 10)} % (pide ${fmt(c.minPct)} %).` };
  }
  const porLado: Partial<Record<Lado, Veredicto>> = {};
  for (const l of lados) {
    const x = v[l];
    if (x === undefined || Number.isNaN(x)) { porLado[l] = 'sin datos'; continue; }
    const ok = c.tipo === 'minimo' ? x >= c.valor : c.tipo === 'maximo' ? x <= c.valor : x === 1;
    porLado[l] = ok ? 'cumple' : 'no cumple';
  }
  const vs = Object.values(porLado);
  // Un lado que no cumple ya decide; si no, cualquier lado sin datos deja el criterio sin datos.
  const veredicto: Veredicto = vs.includes('no cumple') ? 'no cumple' : vs.includes('sin datos') ? 'sin datos' : 'cumple';
  const fallan = lados.filter((l) => porLado[l] === 'no cumple');
  const faltan = lados.filter((l) => porLado[l] === 'sin datos');
  const explicacion = veredicto === 'cumple'
    ? `Cumple: ${texto}${t.conLado ? ' en los dos lados' : ''}.`
    : veredicto === 'no cumple'
      ? `No cumple ${texto}${t.conLado ? ` en el lado ${fallan.join(' y ')}` : ''}.`
      : `Sin datos del lado ${faltan.join(' y ')}.`;
  return { criterio: c, veredicto, porLado, explicacion };
}

export interface EvalToma {
  veredicto: Veredicto;
  criterios: EvalCriterio[];
  /** Si cada lado cumple todo lo que se le puede pedir (criterios por lado y los de la toma). Es lo que se guarda en `pasa`. */
  pasaPorLado: Partial<Record<Lado, boolean>>;
}

/** Evalúa una toma con sus criterios. Sin criterios no hay con qué comparar: «sin datos». */
export function evaluarToma(criterios: Criterio[], t: Pick<Test, 'conLado' | 'unidad'>, v: Valores): EvalToma {
  const evals = criterios.map((c) => evaluarCriterio(c, t, v, criterios));
  const vs = evals.map((e) => e.veredicto);
  const veredicto: Veredicto = !evals.length ? 'sin datos' : vs.includes('no cumple') ? 'no cumple' : vs.includes('sin datos') ? 'sin datos' : 'cumple';
  const deToma = evals.filter((e) => e.criterio.tipo === 'simetria').every((e) => e.veredicto === 'cumple');
  const pasaPorLado: Partial<Record<Lado, boolean>> = {};
  for (const l of ladosDe(t)) {
    if (v[l] === undefined) continue;
    const propios = evals.filter((e) => e.criterio.tipo !== 'simetria');
    pasaPorLado[l] = evals.length > 0 && deToma && propios.every((e) => e.porLado[l] === 'cumple');
  }
  return { veredicto, criterios: evals, pasaPorLado };
}

/** Problemas de una lista de criterios (vacía si está bien). Vale para la semilla y para el criterio personal. */
export function validarCriterios(cs: unknown, t?: Pick<Test, 'conLado' | 'unidad'>): string[] {
  if (!Array.isArray(cs)) return ['los criterios deben ser una lista'];
  const e: string[] = [];
  if (cs.length === 0) e.push('hace falta al menos un criterio');
  for (const c of cs as Record<string, unknown>[]) {
    if (!c || typeof c !== 'object' || !TIPOS_CRITERIO.includes(c.tipo as never)) { e.push('tipo de criterio desconocido'); continue; }
    if ((c.tipo === 'minimo' || c.tipo === 'maximo') && (typeof c.valor !== 'number' || !Number.isFinite(c.valor) || c.valor < 0)) e.push(`${c.tipo}: valor inválido`);
    if (c.tipo === 'simetria' && (typeof c.minPct !== 'number' || c.minPct <= 0 || c.minPct > 100)) e.push('simetría: el porcentaje va de 1 a 100');
    if (t && c.tipo === 'simetria' && !t.conLado) e.push('simetría: el test no tiene lados');
    if (t && c.tipo === 'si-no' && !esSiNo(t)) e.push('sí/no: el test no se mide con sí o no');
    if (t && c.tipo !== 'si-no' && c.tipo !== 'simetria' && esSiNo(t)) e.push(`${c.tipo}: un test de sí o no solo admite el criterio sí/no`);
  }
  return e;
}

export interface CriterioVigente {
  criterios: Criterio[];
  /** «personal» si manda un criterio tuyo. */
  origen: 'general' | 'personal';
  /** La fila personal que manda, si la hay. */
  personal: Test | null;
}

/** El criterio que manda: el personal más reciente que sustituye al test, si existe; si no, el general. */
export function criterioVigente(t: Test, todos: Test[]): CriterioVigente {
  const personales = todos.filter((x) => x.aplicaA === 'personal' && x.sustituyeId === t.id && (x.criterios?.length ?? 0) > 0);
  // Determinista: si hubiera varias, gana la de id mayor (los ids personales llevan la fecha).
  const p = personales.sort((a, b) => (a.id < b.id ? 1 : -1))[0];
  if (p) return { criterios: p.criterios!, origen: 'personal', personal: p };
  return { criterios: t.criterios ?? [], origen: 'general', personal: null };
}

/** Tests que se muestran en la lista: los generales y los personales nuevos (no los que solo cambian un criterio). */
export const testsVisibles = (todos: Test[]) => todos.filter((t) => !t.sustituyeId);

// ---------- Tomas ----------

export interface Toma {
  id: string;
  testId: string;
  fecha: string;
  valores: Valores;
  molestiaId: string | null;
  resultados: ResultadoTest[];
}

/** Agrupa los resultados por toma (los de antes de esta versión, sin `toma`, por test y fecha exacta). Orden: más antigua primero. */
export function agruparTomas(rs: ResultadoTest[]): Toma[] {
  const m = new Map<string, Toma>();
  for (const r of rs) {
    const id = r.toma ?? `${r.testId}@${r.fecha}`;
    let t = m.get(id);
    if (!t) { t = { id, testId: r.testId, fecha: r.fecha, valores: {}, molestiaId: null, resultados: [] }; m.set(id, t); }
    t.valores[r.lado] = r.valor;
    t.resultados.push(r);
    if (r.molestiaId) t.molestiaId = r.molestiaId;
    if (r.fecha < t.fecha) t.fecha = r.fecha;
  }
  return [...m.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.id < b.id ? -1 : 1));
}

// ---------- Molestia al hacer el test ----------

/** Horas tras el test en que una molestia de la zona cuenta como «al día siguiente». */
export const VENTANA_HORAS = 36;
/** Intensidad a partir de la cual la molestia del día siguiente invalida el test. */
export const UMBRAL_24H = 3;

export type EstadoMolestia =
  | 'sin molestia' // registraste 0 y no apareció nada después
  | 'tolerada' // hubo molestia, pero a las 24 h está por debajo de 3 y no subió
  | 'pendiente 24 h' // hubo molestia y aún no registraste cómo está al día siguiente
  | 'sin seguimiento' // hubo molestia y pasó la ventana sin saber cómo siguió
  | 'molestia al día siguiente' // a las 24 h, 3/10 o más, o más alta que durante el test
  | 'sin registro'; // no se registró si hubo molestia

export interface ResultadoMolestia {
  estado: EstadoMolestia;
  explicacion: string;
  durante: Molestia | null;
  seguimiento: Molestia | null;
}

/** Ids de las zonas del test: la principal y las de sus aristas «evalúa». */
export function zonasDelTest(t: Pick<Test, 'id' | 'evaluaId'>, aristas: Arista[]): string[] {
  const otras = aristas.filter((a) => a.origenId === t.id && a.tipo === 'evalúa').map((a) => a.destinoId);
  return [...new Set([t.evaluaId, ...otras])];
}

/** Si la zona es una de las dadas o está contenida en una de ellas. */
export function enZonas(zonaId: string, objetivo: string[], zonas: Zona[]): boolean {
  const padre = new Map(zonas.map((z) => [z.id, z.padreId]));
  let z: string | null | undefined = zonaId;
  for (let i = 0; z && i < 10; i++) {
    if (objetivo.includes(z)) return true;
    z = padre.get(z);
  }
  return false;
}

const horas = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 3_600_000;

/**
 * Qué pasó con la molestia de una toma. `molestias`: las de la usuaria (se filtran aquí por zona y ventana).
 * `ahora` decide si un seguimiento que falta está «pendiente» o ya «sin seguimiento».
 */
export function molestiaDeToma(
  toma: Pick<Toma, 'fecha' | 'molestiaId'>, zonasTest: string[], molestias: Molestia[], zonas: Zona[], ahora: Date,
): ResultadoMolestia {
  const durante = toma.molestiaId ? molestias.find((m) => m.id === toma.molestiaId) ?? null : null;
  if (!durante) return { estado: 'sin registro', explicacion: 'No registraste si el test te dio molestia: no se puede dar por superado.', durante: null, seguimiento: null };
  const despues = molestias.filter((m) => m.id !== durante.id && enZonas(m.zonaId, zonasTest, zonas)
    && horas(toma.fecha, m.fecha) > 0 && horas(toma.fecha, m.fecha) <= VENTANA_HORAS);
  const seguimiento = despues.filter((m) => m.previaId === durante.id).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0] ?? null;
  const alta = despues.filter((m) => m.intensidad >= UMBRAL_24H).sort((a, b) => (a.fecha < b.fecha ? -1 : 1))[0];
  if (seguimiento && (seguimiento.intensidad >= UMBRAL_24H || seguimiento.intensidad > durante.intensidad)) {
    return { estado: 'molestia al día siguiente', explicacion: `Al día siguiente: ${seguimiento.intensidad}/10 (durante el test, ${durante.intensidad}/10). No cuenta como superado.`, durante, seguimiento };
  }
  if (alta) {
    return { estado: 'molestia al día siguiente', explicacion: `Registraste ${alta.intensidad}/10 en la zona en las ${VENTANA_HORAS} h siguientes. No cuenta como superado.`, durante, seguimiento };
  }
  if (durante.intensidad === 0) return { estado: 'sin molestia', explicacion: 'Sin molestia al hacerlo ni después.', durante, seguimiento };
  if (seguimiento) return { estado: 'tolerada', explicacion: `Molestia de ${durante.intensidad}/10 al hacerlo y ${seguimiento.intensidad}/10 al día siguiente: no subió.`, durante, seguimiento };
  if (horas(toma.fecha, ahora.toISOString()) <= VENTANA_HORAS) {
    return { estado: 'pendiente 24 h', explicacion: `Molestia de ${durante.intensidad}/10 al hacerlo: registra cómo está a las 24 h.`, durante, seguimiento };
  }
  return { estado: 'sin seguimiento', explicacion: `Molestia de ${durante.intensidad}/10 al hacerlo y no registraste cómo siguió: no se puede dar por superado.`, durante, seguimiento };
}

// ---------- Resultado final de la toma ----------

export type Resultado = 'superado' | 'no superado' | 'pendiente' | 'sin datos';

/** Símbolo y texto de cada resultado: el color nunca va solo. */
export const SIMBOLO: Record<Resultado, string> = { superado: '✓', 'no superado': '✗', pendiente: '◷', 'sin datos': '○' };

export function resultadoDeToma(ev: EvalToma, mol: ResultadoMolestia): Resultado {
  if (ev.veredicto === 'no cumple' || mol.estado === 'molestia al día siguiente') return 'no superado';
  if (ev.veredicto === 'sin datos') return 'sin datos';
  if (mol.estado === 'sin molestia' || mol.estado === 'tolerada') return 'superado';
  if (mol.estado === 'pendiente 24 h') return 'pendiente';
  return 'sin datos';
}

// ---------- Cuándo toca repetir ----------

export type Repeticion = { estado: 'sin registro' } | { estado: 'toca'; diasDesde: number } | { estado: 'al día'; faltan: number };

/** Días de calendario (local) entre dos fechas. */
function diasEntre(a: Date, b: Date): number {
  const d = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((d(b) - d(a)) / 86_400_000);
}

export function tocaRepetir(ultima: string | null, frecuenciaDias: number, ahora: Date): Repeticion {
  if (!ultima) return { estado: 'sin registro' };
  const dias = diasEntre(new Date(ultima), ahora);
  return dias >= frecuenciaDias ? { estado: 'toca', diasDesde: dias } : { estado: 'al día', faltan: frecuenciaDias - dias };
}

// ---------- Línea base ----------

export interface Comparacion {
  lado: Lado;
  base: number;
  ultimo: number;
  diferencia: number;
  /** Cambio respecto de la base en %, o `null` si la base es 0. */
  pct: number | null;
  /** Si el cambio va en la dirección buena (según el criterio). */
  mejora: boolean | null;
}

/** Cada lado frente a su primer registro (la línea base). Necesita al menos dos tomas con ese lado. */
export function frenteABase(tomas: Toma[], lados: Lado[], criterios: Criterio[]): Comparacion[] {
  const menor = menorEsMejor(criterios);
  const out: Comparacion[] = [];
  for (const l of lados) {
    const con = tomas.filter((t) => t.valores[l] !== undefined);
    if (con.length < 2) continue;
    const base = con[0].valores[l]!, ultimo = con[con.length - 1].valores[l]!;
    const diferencia = ultimo - base;
    out.push({
      lado: l, base, ultimo, diferencia,
      pct: base === 0 ? null : (diferencia / base) * 100,
      mejora: diferencia === 0 ? null : menor ? diferencia < 0 : diferencia > 0,
    });
  }
  return out;
}

/** Id de una fila personal: lleva la fecha para que, si hubiera varias, gane la más reciente de forma determinista. */
export const idPersonal = (testId: string, ahora: Date, sufijo: string) => `pers-${testId}-${ahora.getTime().toString(36)}-${sufijo}`;
