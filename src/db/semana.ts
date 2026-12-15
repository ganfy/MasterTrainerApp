import { DESCANSO_MAXIMO } from '../domain/reloj';
import type { MasterTrainerDB } from './db';
import { sufijoKg, type Drop, type FormaCarga } from '../domain/carga';
import { textoExtra, type ExtraSerie } from '../domain/extras';
import { agregarEjercicio, fechaLocal, marcarSucio, uid } from './repo';
import type { LadoSerie, Medida } from '../domain/listas';
import type { Ejercicio, ItemPlan, PlanDia, PlanFecha, Serie, Sesion, Sustitucion } from '../domain/types';

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;
export const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

/** "los lunes", "los sábados": de lunes a viernes el plural no cambia. */
export function diaEnPlural(dia: number): string {
  const d = DIAS[dia].toLowerCase();
  return d.endsWith('s') ? d : `${d}s`;
}

export const medidaDe = (e: Pick<Ejercicio, 'medida'> | undefined | null): Medida => e?.medida ?? 'repeticiones';

// ---------- Fechas ----------

/** Lunes de la semana que contiene `d`, desplazado `offset` semanas. */
export function lunesDe(d: Date, offset = 0): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7) + offset * 7);
  return x;
}

export function fechasSemana(lunes: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lunes);
    d.setDate(d.getDate() + i);
    return fechaLocal(d);
  });
}

/** Día de la semana (0 = lunes) de una fecha YYYY-MM-DD. */
export function diaDeSemana(fecha: string): number {
  const [a, m, d] = fecha.split('-').map(Number);
  return (new Date(a, m - 1, d).getDay() + 6) % 7;
}

// ---------- Texto de objetivos ----------

/** Primer número de un texto: "12-16" → 12, "30-45 s" → 30, "7.5 kg por lado" → 7.5. */
export function primerNumero(texto: string): number | null {
  const m = /(\d+(?:[.,]\d+)?)/.exec(texto);
  return m ? Number(m[1].replace(',', '.')) : null;
}

// ---------- Filas de series de un ejercicio del plan ----------

export interface FilaPlan {
  /** Número de serie (1, 2, 3…); en un ejercicio unilateral hay dos filas con el mismo número. */
  serie: number;
  lado: LadoSerie;
}

/** Filas que se muestran para registrar un ejercicio: series × lados. */
export function filasDeItem(item: Pick<ItemPlan, 'series'>, unilateral: boolean): FilaPlan[] {
  const filas: FilaPlan[] = [];
  for (let i = 1; i <= item.series; i++) {
    if (unilateral) filas.push({ serie: i, lado: 'izquierdo' }, { serie: i, lado: 'derecho' });
    else filas.push({ serie: i, lado: 'ambos' });
  }
  return filas;
}

// ---------- Plan ----------

/** Comprueba las líneas de una rutina (de un día o guardada): ids únicos, series válidas y de qué catálogo vienen. */
export function validarItems(items: ItemPlan[]) {
  const vistos = new Set<string>();
  for (const it of items) {
    if (vistos.has(it.id)) throw new Error('Hay un ejercicio repetido en la rutina');
    vistos.add(it.id);
    if (!it.refId) throw new Error('Cada línea debe venir del catálogo');
    if (!Number.isInteger(it.series) || it.series < 0 || it.series > 12) throw new Error('Series inválidas');
    if (it.tipo === 'ejercicio' && it.series < 1) throw new Error('Un ejercicio necesita al menos una serie');
    if (it.tipo === 'movilidad' && it.series !== 0) throw new Error('Una movilidad solo se marca como hecha');
    if (it.nota !== undefined && typeof it.nota !== 'string') throw new Error('La nota de una línea debe ser texto');
    if (it.descanso !== undefined && (!Number.isInteger(it.descanso) || it.descanso < 0 || it.descanso > DESCANSO_MAXIMO)) {
      throw new Error(`El descanso va de 0 a ${DESCANSO_MAXIMO} segundos`);
    }
  }
}

function validarPlanDia(d: PlanDia) {
  if (!Number.isInteger(d.dia) || d.dia < 0 || d.dia > 6) throw new Error('Día inválido');
  if (!d.titulo.trim()) throw new Error('El día necesita un nombre');
  validarItems(d.items);
}

/** Guarda la rutina de un día y la marca para subir. */
export async function guardarPlanDia(db: MasterTrainerDB, dia: PlanDia) {
  validarPlanDia(dia);
  await db.transaction('rw', [db.planDias, db.cola], async () => {
    await db.planDias.put(dia);
    await marcarSucio(db, 'planDias', dia.id);
  });
}

// ---------- Rutina de una fecha concreta ----------

/** Entre varias rutinas de una misma fecha (dos dispositivos pudieron crearlas): la de menor id, igual en todos. */
export function elegirPlanFecha(delDia: readonly PlanFecha[]): PlanFecha | undefined {
  return [...delDia].sort((a, b) => a.id.localeCompare(b.id))[0];
}

/**
 * La rutina que vale en una fecha: la propia de esa fecha si la hay, con el día de la semana al que pertenece, o si no
 * la del día de la semana. Con rutina propia el `id` es el de esa rutina, así las operaciones sobre una línea saben dónde guardar.
 */
export function planDeFecha(base: PlanDia | undefined, propio: PlanFecha | undefined, fecha: string): PlanDia | undefined {
  if (!propio) return base;
  return { id: propio.id, dia: diaDeSemana(fecha), titulo: propio.titulo, items: propio.items };
}

export async function planFechaDe(db: MasterTrainerDB, fecha: string): Promise<PlanFecha | undefined> {
  return elegirPlanFecha(await db.planFechas.where('fecha').equals(fecha).toArray());
}

/** La rutina que vale en esa fecha (la propia de la fecha o la del día de la semana). */
export async function planDelDia(db: MasterTrainerDB, fecha: string): Promise<PlanDia | undefined> {
  const [base, propio] = await Promise.all([db.planDias.where('dia').equals(diaDeSemana(fecha)).first(), planFechaDe(db, fecha)]);
  return planDeFecha(base, propio, fecha);
}

/** Una rutina por su id, sea la de un día de la semana o la de una fecha; `fecha` es null en la primera. */
async function planPorId(db: MasterTrainerDB, planId: string): Promise<{ plan: PlanDia; fecha: string | null } | undefined> {
  const semanal = await db.planDias.get(planId);
  if (semanal) return { plan: semanal, fecha: null };
  const propio = await db.planFechas.get(planId);
  return propio ? { plan: planDeFecha(undefined, propio, propio.fecha)!, fecha: propio.fecha } : undefined;
}

/** Guarda las líneas de una rutina que ya existe (en su tabla) y la marca para subir. */
async function guardarLineas(db: MasterTrainerDB, ref: { plan: PlanDia; fecha: string | null }, items: ItemPlan[]) {
  const nuevo: PlanDia = { ...ref.plan, items };
  validarPlanDia(nuevo);
  await db.transaction('rw', [db.planDias, db.planFechas, db.cola], async () => {
    if (ref.fecha) {
      await db.planFechas.update(ref.plan.id, { items });
      await marcarSucio(db, 'planFechas', ref.plan.id);
    } else {
      await db.planDias.put(nuevo);
      await marcarSucio(db, 'planDias', ref.plan.id);
    }
  });
}

export function nuevoItem(tipo: ItemPlan['tipo'], refId: string, nombre: string, bloque: string): ItemPlan {
  return { id: uid(), tipo, refId, nombre, bloque, series: tipo === 'ejercicio' ? 3 : 0, repeticiones: '', carga: '' };
}

// ---------- Sesión de un día ----------

/** Entre varias sesiones de un mismo día: la abierta si hay una, o la más reciente. */
export function elegirSesion(delDia: Sesion[]): Sesion | undefined {
  return [...delDia].sort((a, b) => Number(b.fin === null) - Number(a.fin === null) || b.inicio.localeCompare(a.inicio))[0];
}

/** Sesión de esa fecha, si existe. */
export async function sesionDelDia(db: MasterTrainerDB, fecha: string): Promise<Sesion | undefined> {
  return elegirSesion(await db.sesiones.where('fecha').equals(fecha).toArray());
}

/**
 * Devuelve la sesión de esa fecha y la crea si no existe. Hoy: empieza ahora y queda abierta.
 * Otro día (registro a posteriori): se coloca a mediodía y nace cerrada, sin duración inventada.
 */
export async function asegurarSesionDelDia(db: MasterTrainerDB, fecha: string, ahora = new Date()): Promise<Sesion> {
  const existente = await sesionDelDia(db, fecha);
  if (existente) return existente;
  const esHoy = fecha === fechaLocal(ahora);
  const [a, m, d] = fecha.split('-').map(Number);
  const inicio = (esHoy ? ahora : new Date(a, m - 1, d, 12, 0, 0)).toISOString();
  const s: Sesion = {
    id: uid(), fecha, inicio, fin: esHoy ? null : inicio, duracionMin: null, rpeGlobal: null,
    ejercicioIds: [], movilidadIds: [], sustituciones: {},
  };
  await db.transaction('rw', [db.sesiones, db.cola], async () => {
    // Otra pestaña o dispositivo pudo crearla mientras tanto.
    const otra = await sesionDelDia(db, fecha);
    if (otra) return;
    await db.sesiones.add(s);
    await marcarSucio(db, 'sesiones', s.id);
  });
  return (await sesionDelDia(db, fecha)) ?? s;
}

/** Deja lista la sesión del día con ese ejercicio dentro (la crea si hace falta). */
export async function prepararEjercicio(db: MasterTrainerDB, fecha: string, ejercicioId: string, ahora = new Date()): Promise<Sesion> {
  const s = await asegurarSesionDelDia(db, fecha, ahora);
  await agregarEjercicio(db, s.id, ejercicioId);
  return (await db.sesiones.get(s.id)) ?? s;
}

/**
 * "22.5 kg × 10", "40 kg/lado × 10" (lo anotado, con cómo se anotó), "12 reps" (sin carga) o "30 s".
 * Los extras se suman con «+»: "60 kg × 10 + 10 pulsos + 10 s isométrico". Un dropset sigue con sus tramos: "40 kg × 10 ↘ 30 × 8 ↘ 20 × 6".
 */
export function textoSerie(s: Pick<Serie, 'carga' | 'repeticiones'> & { forma?: FormaCarga | null; drops?: Drop[] | null; extras?: ExtraSerie[] | null }, medida: Medida): string {
  const valor = medida === 'segundos' ? `${s.repeticiones} s` : String(s.repeticiones);
  const base = s.carga > 0 ? `${s.carga} ${sufijoKg(s.forma)} × ${valor}` : medida === 'segundos' ? valor : `${s.repeticiones} reps`;
  const conExtras = [base, ...(s.extras ?? []).map(textoExtra)].join(' + ');
  return [conExtras, ...(s.drops ?? []).map((d) => `${d.carga} × ${d.repeticiones}`)].join(' ↘ ');
}

export async function marcarMovilidad(db: MasterTrainerDB, sesionId: string, movilidadId: string, hecha: boolean) {
  await db.transaction('rw', [db.sesiones, db.cola], async () => {
    const s = await db.sesiones.get(sesionId);
    if (!s) throw new Error('Sesión no encontrada');
    const actuales = s.movilidadIds ?? [];
    const nuevas = hecha ? (actuales.includes(movilidadId) ? actuales : [...actuales, movilidadId]) : actuales.filter((x) => x !== movilidadId);
    await db.sesiones.update(sesionId, { movilidadIds: nuevas });
    await marcarSucio(db, 'sesiones', sesionId);
  });
}

/** Series de la sesión más reciente (distinta de `excluirSesionId`) en la que se hizo ese ejercicio, en orden. */
export async function seriesAnteriores(
  db: MasterTrainerDB, ejercicioId: string, excluirSesionId?: string,
): Promise<{ fecha: string; series: Serie[] } | undefined> {
  const todas = (await db.series.where('ejercicioId').equals(ejercicioId).toArray()).filter((s) => s.sesionId !== excluirSesionId);
  if (!todas.length) return undefined;
  const sesiones = (await db.sesiones.bulkGet([...new Set(todas.map((s) => s.sesionId))])).filter((s): s is Sesion => !!s);
  sesiones.sort((a, b) => b.inicio.localeCompare(a.inicio));
  const ultima = sesiones[0];
  if (!ultima) return undefined;
  return { fecha: ultima.fecha, series: todas.filter((s) => s.sesionId === ultima.id).sort((a, b) => a.orden - b.orden) };
}

// ---------- Reemplazar un ejercicio ----------

/** Una línea de la rutina tal como se hace ese día: si se reemplazó, trae el ejercicio nuevo y guarda la línea original. */
export interface ItemEfectivo extends ItemPlan {
  sustituidoDe?: ItemPlan;
}

/** La nota de una línea es del ejercicio que había: al poner otro no se arrastra. */
export const sinNota = { nota: undefined } as const;

/** Las líneas de la rutina de un día aplicando los reemplazos que hay en su sesión. Se puede aplicar dos veces sin cambiar nada. */
export function itemsEfectivos(plan: PlanDia | undefined, sesion: Sesion | undefined): ItemEfectivo[] {
  const reemplazos = sesion?.sustituciones ?? {};
  const lineas = (plan?.items ?? []).map((it: ItemEfectivo) => {
    const r = it.tipo === 'ejercicio' && !it.sustituidoDe ? reemplazos[it.id] : undefined;
    return r ? { ...it, ...r, ...sinNota, sustituidoDe: it } : it;
  });
  return ordenarLineas(lineas, sesion?.orden);
}

/** Pone las líneas en el orden de la lista de ids; las que no estén en la lista (agregadas después) van al final, como estaban. */
export function ordenarLineas<T extends { id: string }>(items: readonly T[], orden: readonly string[] | undefined): T[] {
  if (!orden || orden.length === 0) return [...items];
  const pos = new Map(orden.map((id, i) => [id, i]));
  return [...items.filter((i) => pos.has(i.id)).sort((a, b) => pos.get(a.id)! - pos.get(b.id)!), ...items.filter((i) => !pos.has(i.id))];
}

/**
 * Cambia el orden de las líneas de un día. `ids` es el orden nuevo y debe traer exactamente las líneas de la rutina.
 * «hoy»: solo esa fecha (la rutina no cambia; si queda igual que la rutina, se quita el orden propio de la sesión).
 * «rutina»: el día de la semana, todas las semanas (o la rutina de esa fecha, si tiene una propia); esa fecha deja de llevar un orden propio porque se ve el que se acaba de elegir.
 */
export async function ordenarDia(db: MasterTrainerDB, planId: string, ids: readonly string[], alcance: 'hoy' | 'rutina', fecha: string, ahora = new Date()) {
  const ref = await planPorId(db, planId);
  if (!ref) throw new Error('Ese día ya no tiene rutina.');
  const plan = ref.plan;
  const actuales = new Set(plan.items.map((i) => i.id));
  if (ids.length !== actuales.size || new Set(ids).size !== ids.length || ids.some((id) => !actuales.has(id))) {
    throw new Error('La rutina de este día cambió mientras reordenabas. Vuelve a abrirla.');
  }
  if (alcance === 'rutina') {
    const porId = new Map(plan.items.map((i) => [i.id, i]));
    await guardarLineas(db, ref, ids.map((id) => porId.get(id)!));
    const s = await sesionDelDia(db, fecha);
    if (s?.orden?.length) {
      await db.sesiones.update(s.id, { orden: [] });
      await marcarSucio(db, 'sesiones', s.id);
    }
    return;
  }
  const igualAlaRutina = ids.every((id, i) => plan.items[i].id === id);
  const existente = await sesionDelDia(db, fecha);
  // Dejar el orden de la rutina no debe crear una sesión.
  if (igualAlaRutina && !existente?.orden?.length) return;
  const s = existente ?? await asegurarSesionDelDia(db, fecha, ahora);
  await db.sesiones.update(s.id, { orden: igualAlaRutina ? [] : [...ids] });
  await marcarSucio(db, 'sesiones', s.id);
}

export interface PlanEfectivo extends Omit<PlanDia, 'items'> {
  items: ItemEfectivo[];
}

export function planEfectivo(plan: PlanDia, sesion: Sesion | undefined): PlanEfectivo {
  return { ...plan, items: itemsEfectivos(plan, sesion) };
}

/**
 * Lo que cambia en una línea de la rutina al poner otro ejercicio: el nombre y, como la carga de referencia es
 * de cada ejercicio, se borra (la nota de la línea también: ver `sinNota`); las repeticiones se conservan salvo que cambie la unidad (repeticiones ↔ segundos).
 */
export function lineaConEjercicio(item: Pick<ItemPlan, 'repeticiones'>, anterior: Ejercicio | undefined, nuevo: Ejercicio): Sustitucion {
  const mismaMedida = medidaDe(anterior) === medidaDe(nuevo);
  return { refId: nuevo.id, nombre: nuevo.nombre, repeticiones: mismaMedida ? item.repeticiones : '', carga: '' };
}

/**
 * Hace otro ejercicio en una línea de la rutina solo en esa fecha. Si el nuevo es el de la rutina, quita el reemplazo.
 * Solo se puede mientras esa línea no tenga series: lo ya registrado no cambia de ejercicio.
 */
export async function sustituirEjercicioDelDia(db: MasterTrainerDB, fecha: string, itemId: string, nuevoId: string, ahora = new Date()) {
  const nuevo = await db.ejercicios.get(nuevoId);
  if (!nuevo) throw new Error('Ese ejercicio no está en el catálogo.');
  const plan = await planDelDia(db, fecha);
  const item = plan?.items.find((i) => i.id === itemId && i.tipo === 'ejercicio');
  if (!plan || !item) throw new Error('Esa línea ya no está en la rutina de este día.');
  // Quitar un reemplazo que no existe no debe crear una sesión.
  if (nuevo.id === item.refId && !(await sesionDelDia(db, fecha))) return;
  const sesion = await asegurarSesionDelDia(db, fecha, ahora);
  await db.transaction('rw', [db.sesiones, db.series, db.ejercicios, db.cola], async () => {
    const s = await db.sesiones.get(sesion.id);
    if (!s) throw new Error('Sesión no encontrada');
    const lineas = itemsEfectivos(plan, s);
    const actual = lineas.find((i) => i.id === itemId)!;
    if (actual.refId === nuevo.id) return;
    if (lineas.some((i) => i.tipo === 'ejercicio' && i.id !== itemId && i.refId === nuevo.id)) throw new Error('Ese ejercicio ya está en este día.');
    if ((await db.series.where('[sesionId+ejercicioId]').equals([s.id, actual.refId]).count()) > 0) {
      throw new Error('Ya registraste series de este ejercicio ese día. Quítalas para poder reemplazarlo.');
    }
    const sustituciones = { ...(s.sustituciones ?? {}) };
    if (nuevo.id === item.refId) delete sustituciones[itemId];
    else sustituciones[itemId] = lineaConEjercicio(item, await db.ejercicios.get(item.refId), nuevo);
    // Si el ejercicio anterior solo estaba en la sesión por haberlo abierto, sale de la lista.
    await db.sesiones.update(s.id, { sustituciones, ejercicioIds: s.ejercicioIds.filter((id) => id !== actual.refId) });
    await marcarSucio(db, 'sesiones', s.id);
  });
}

/**
 * Cambia el ejercicio de una línea en la rutina del día de la semana (vale para todas las semanas) o, si esa fecha tiene
 * rutina propia, en la de esa fecha.
 * Con `fecha`, esa sesión deja de llevar un reemplazo propio de la línea: lo que se ve ese día es lo que se acaba de elegir.
 */
export async function reemplazarEnRutina(db: MasterTrainerDB, planId: string, itemId: string, nuevoId: string, fecha?: string) {
  await db.transaction('rw', [db.planDias, db.planFechas, db.sesiones, db.ejercicios, db.cola], async () => {
    const nuevo = await db.ejercicios.get(nuevoId);
    if (!nuevo) throw new Error('Ese ejercicio no está en el catálogo.');
    const ref = await planPorId(db, planId);
    const plan = ref?.plan;
    const item = plan?.items.find((i) => i.id === itemId && i.tipo === 'ejercicio');
    if (!ref || !plan || !item) throw new Error('Esa línea ya no está en la rutina de este día.');
    if (plan.items.some((i) => i.tipo === 'ejercicio' && i.id !== itemId && i.refId === nuevo.id)) throw new Error('Ese ejercicio ya está en la rutina de este día.');
    const linea = lineaConEjercicio(item, await db.ejercicios.get(item.refId), nuevo);
    await guardarLineas(db, ref, plan.items.map((i) => (i.id === itemId ? { ...i, ...linea, ...sinNota } : i)));
    const s = fecha ? await sesionDelDia(db, fecha) : undefined;
    if (s?.sustituciones?.[itemId]) {
      const { [itemId]: _quitada, ...resto } = s.sustituciones;
      await db.sesiones.update(s.id, { sustituciones: resto });
      await marcarSucio(db, 'sesiones', s.id);
    }
  });
}

// ---------- Resumen de la semana (funciones puras) ----------

export interface ResumenDia {
  fecha: string;
  dia: number;
  planificadas: number; // series planificadas + movilidades
  hechas: number;
  /** ¿Se registró algo ese día? */
  conActividad: boolean;
}

export function resumenDia(
  fecha: string, plan: PlanDia | undefined, ejercicios: Map<string, Ejercicio>,
  sesion: Sesion | undefined, series: Serie[],
): ResumenDia {
  const dia = diaDeSemana(fecha);
  let planificadas = 0;
  let hechas = 0;
  const idsDelDia = new Set<string>();
  for (const it of itemsEfectivos(plan, sesion)) {
    if (it.tipo === 'movilidad') {
      planificadas += 1;
      if (sesion?.movilidadIds?.includes(it.refId)) hechas += 1;
    } else {
      const filas = filasDeItem(it, !!ejercicios.get(it.refId)?.unilateral).length;
      planificadas += filas;
      idsDelDia.add(it.refId);
      hechas += Math.min(filas, series.filter((s) => s.ejercicioId === it.refId).length);
    }
  }
  const extra = series.filter((s) => !idsDelDia.has(s.ejercicioId)).length;
  return { fecha, dia, planificadas, hechas: hechas + extra, conActividad: series.length > 0 || (sesion?.movilidadIds?.length ?? 0) > 0 };
}

/** Series hechas por zona (cada serie cuenta una vez en cada zona que carga su ejercicio). */
export function cargaPorZona(series: Serie[], ejercicios: Map<string, Ejercicio>): Map<string, number> {
  const r = new Map<string, number>();
  for (const s of series) {
    for (const z of ejercicios.get(s.ejercicioId)?.zonasCargadas ?? []) r.set(z, (r.get(z) ?? 0) + 1);
  }
  return r;
}

/** Series planificadas por zona para un conjunto de días de la rutina. */
export function planPorZona(dias: PlanDia[], ejercicios: Map<string, Ejercicio>): Map<string, number> {
  const r = new Map<string, number>();
  for (const d of dias) {
    for (const it of d.items) {
      if (it.tipo !== 'ejercicio') continue;
      const e = ejercicios.get(it.refId);
      const n = filasDeItem(it, !!e?.unilateral).length;
      for (const z of e?.zonasCargadas ?? []) r.set(z, (r.get(z) ?? 0) + n);
    }
  }
  return r;
}

// ---------- Ejercicios añadidos a un día (fuera de su rutina) ----------

/**
 * Ejercicios que se hicieron ese día y no están en su rutina (ni como reemplazo): los que se añadieron con
 * «Añadir ejercicio», o uno que salió de la rutina después de registrarlo. Así lo registrado siempre se ve.
 */
export function extrasDelDia(plan: PlanDia | undefined, sesion: Sesion | undefined, series: readonly Serie[] = []): string[] {
  if (!sesion) return [];
  const enRutina = new Set(itemsEfectivos(plan, sesion).filter((i) => i.tipo === 'ejercicio').map((i) => i.refId));
  const ids = [...sesion.ejercicioIds, ...series.filter((s) => s.sesionId === sesion.id).map((s) => s.ejercicioId)];
  return [...new Set(ids)].filter((id) => !enRutina.has(id));
}

/** Añade un ejercicio solo a ese día (hoy o un día pasado). La rutina no cambia. */
export async function añadirEjercicioAlDia(db: MasterTrainerDB, fecha: string, ejercicioId: string, ahora = new Date()): Promise<Sesion> {
  if (fecha > fechaLocal(ahora)) throw new Error('Ese día todavía no llega: para planearlo, edita la rutina.');
  if (!(await db.ejercicios.get(ejercicioId))) throw new Error('Ese ejercicio no está en el catálogo.');
  const plan = await planDelDia(db, fecha);
  const s = await sesionDelDia(db, fecha);
  if (itemsEfectivos(plan, s).some((i) => i.tipo === 'ejercicio' && i.refId === ejercicioId)) throw new Error('Ese ejercicio ya está en este día.');
  return prepararEjercicio(db, fecha, ejercicioId, ahora);
}

/** Quita de ese día un ejercicio añadido. Solo si no tiene series ni molestias: lo registrado no se borra por aquí. */
export async function quitarEjercicioDelDia(db: MasterTrainerDB, sesionId: string, ejercicioId: string) {
  await db.transaction('rw', [db.sesiones, db.series, db.molestias, db.cola], async () => {
    const s = await db.sesiones.get(sesionId);
    if (!s) throw new Error('Sesión no encontrada');
    const clave: [string, string] = [sesionId, ejercicioId];
    if ((await db.series.where('[sesionId+ejercicioId]').equals(clave).count()) > 0) throw new Error('Quita primero sus series.');
    if ((await db.molestias.where('[sesionId+ejercicioId]').equals(clave).count()) > 0) throw new Error('Quita primero lo que registraste de molestias.');
    await db.sesiones.update(sesionId, { ejercicioIds: s.ejercicioIds.filter((id) => id !== ejercicioId) });
    await marcarSucio(db, 'sesiones', sesionId);
  });
}
