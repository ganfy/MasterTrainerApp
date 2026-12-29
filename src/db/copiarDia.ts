import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { TITULO_DESCANSO, comprobarFecha, escribirPlanFecha, validarRutina } from './rutinas';
import { extrasDelDia, itemsEfectivos, medidaDe, planDelDia, sesionDelDia } from './semana';
import type { Ejercicio, ItemPlan, Movilidad, PlanDia, Serie, Sesion } from '../domain/types';

/**
 * Copiar lo de un día a otra fecha: la rutina de ese día tal como se hizo (con los ejercicios cambiados, el orden de ese
 * día y lo añadido con «Añadir ejercicio»). La copia es una rutina «solo esta fecha»: no toca la semanal, ni el día de
 * origen, y no lleva series registradas ni marcas de hecho.
 */

/** «hecho»: solo lo que se registró, con las series que se hicieron. «completo»: todo lo del día, hecho o no. */
export type QueCopiar = 'hecho' | 'completo';
export type ModoCopiar = 'anadir' | 'reemplazar';

export interface Copia {
  titulo: string;
  items: ItemPlan[];
}
export type ContenidoDia = Record<QueCopiar, Copia>;

const MAX_SERIES = 12;

/** Series de la rutina que representan las hechas: en un ejercicio a un lado cada vez, izquierda y derecha son una sola. */
function seriesHechas(series: readonly Serie[]): number {
  const n = (lado: Serie['lado']) => series.filter((s) => s.lado === lado).length;
  return Math.min(MAX_SERIES, Math.max(1, n('ambos') + Math.max(n('izquierdo'), n('derecho'))));
}

/** Objetivo en texto a partir de lo hecho: "12", "8-12" o "30-45 s". */
function repeticionesHechas(series: readonly Serie[], ejercicio: Ejercicio | undefined): string {
  if (series.length === 0) return '';
  const reps = series.map((s) => s.repeticiones);
  const [min, max] = [Math.min(...reps), Math.max(...reps)];
  return `${min === max ? min : `${min}-${max}`}${medidaDe(ejercicio) === 'segundos' ? ' s' : ''}`;
}

/** «Rutina del lunes 28 de dic»: el nombre de un día libre, que no tiene uno propio. */
function tituloLibre(fecha: string): string {
  const d = new Date(`${fecha}T00:00:00`);
  const mes = d.toLocaleDateString('es', { month: 'short' }).replace('.', '');
  return `Rutina del ${d.toLocaleDateString('es', { weekday: 'long' })} ${d.getDate()} de ${mes}`;
}

/** Lo que se puede copiar de un día. Lo que ya no está en el catálogo queda fuera (ese día tampoco se puede registrar). */
export function contenidoDelDia(
  fecha: string, plan: PlanDia | undefined, sesion: Sesion | undefined, series: readonly Serie[],
  ejercicios: ReadonlyMap<string, Ejercicio>, movilidades: ReadonlyMap<string, Movilidad>,
): ContenidoDia {
  const seriesDe = (id: string) => (sesion ? series.filter((s) => s.sesionId === sesion.id && s.ejercicioId === id) : []);
  const marcadas = sesion?.movilidadIds ?? [];
  // Una entrada, una línea: las series y las marcas se guardan por ejercicio y día, no por línea.
  const vistos = new Set<string>();
  const lineas = itemsEfectivos(plan, sesion).filter((i) => {
    const clave = `${i.tipo}:${i.refId}`;
    if (vistos.has(clave) || !(i.tipo === 'ejercicio' ? ejercicios : movilidades).has(i.refId)) return false;
    vistos.add(clave);
    return true;
  });
  const conBloques = lineas.some((i) => i.bloque.trim());

  const completo: ItemPlan[] = [];
  const hecho: ItemPlan[] = [];
  let hechoDeRutina = 0;

  // Movilidades marcadas que ya no salen en la rutina de ese día (la semanal cambió después): van primero, como el calentamiento.
  const enRutina = new Set(lineas.filter((i) => i.tipo === 'movilidad').map((i) => i.refId));
  for (const id of new Set(marcadas)) {
    const m = movilidades.get(id);
    if (!m || enRutina.has(id)) continue;
    const it: ItemPlan = { id: uid(), tipo: 'movilidad', refId: id, nombre: m.nombre, bloque: conBloques ? 'Movilidad' : '', series: 0, repeticiones: m.duracion, carga: '' };
    completo.push(it);
    hecho.push(it);
  }

  for (const { sustituidoDe: _original, ...linea } of lineas) {
    if (linea.tipo === 'movilidad') {
      completo.push(linea);
      if (marcadas.includes(linea.refId)) { hecho.push(linea); hechoDeRutina += 1; }
      continue;
    }
    const ss = seriesDe(linea.refId);
    const it = linea.repeticiones.trim() ? linea : { ...linea, repeticiones: repeticionesHechas(ss, ejercicios.get(linea.refId)) };
    completo.push(it);
    if (ss.length) { hecho.push({ ...it, series: seriesHechas(ss) }); hechoDeRutina += 1; }
  }

  for (const id of extrasDelDia(plan, sesion, series)) {
    const e = ejercicios.get(id);
    if (!e) continue;
    const ss = seriesDe(id);
    const it: ItemPlan = {
      id: uid(), tipo: 'ejercicio', refId: id, nombre: e.nombre, bloque: conBloques ? 'Añadido' : '',
      series: ss.length ? seriesHechas(ss) : 3, repeticiones: repeticionesHechas(ss, e), carga: '',
    };
    completo.push(it);
    if (ss.length) hecho.push(it);
  }

  // El nombre de la rutina solo vale si se copia algo de ella; un día de descanso en el que se entrenó es un día libre.
  const titulo = (deRutina: number) => (plan && deRutina > 0 && plan.titulo !== TITULO_DESCANSO ? plan.titulo : tituloLibre(fecha));
  return { hecho: { titulo: titulo(hechoDeRutina), items: hecho }, completo: { titulo: titulo(lineas.length), items: completo } };
}

/** ¿Hay que preguntar qué copiar? Solo si se registró algo y no es exactamente el día completo. */
export function hayQueElegir(c: ContenidoDia): boolean {
  const huella = (x: Copia) => x.items.map((i) => `${i.refId}:${i.series}`).join('|');
  return c.hecho.items.length > 0 && huella(c.hecho) !== huella(c.completo);
}

export async function leerContenido(db: MasterTrainerDB, fecha: string): Promise<ContenidoDia> {
  const [plan, sesion] = await Promise.all([planDelDia(db, fecha), sesionDelDia(db, fecha)]);
  const series = sesion ? (await db.series.where('sesionId').equals(sesion.id).toArray()).sort((a, b) => a.orden - b.orden) : [];
  const [ejercicios, movilidades] = await Promise.all([db.ejercicios.toArray(), db.movilidades.toArray()]);
  return contenidoDelDia(fecha, plan, sesion, series, new Map(ejercicios.map((e) => [e.id, e])), new Map(movilidades.map((m) => [m.id, m])));
}

/** Lo que ya hay en la fecha de destino. */
export interface Destino {
  fecha: string;
  /** Nombre de la rutina que se ve ese día; null si no tiene nada previsto. */
  titulo: string | null;
  /** Dejado a propósito como descanso. */
  descanso: boolean;
  /** La rutina de ese día es propia de la fecha: al reemplazarla no se recupera. */
  propia: boolean;
  /** Ya hay algo registrado (series, movilidades marcadas o ejercicios añadidos): solo se puede añadir. */
  registrado: boolean;
}

export async function estadoDestino(db: MasterTrainerDB, fecha: string): Promise<Destino> {
  const [plan, propias, sesion] = await Promise.all([
    planDelDia(db, fecha), db.planFechas.where('fecha').equals(fecha).toArray(), sesionDelDia(db, fecha),
  ]);
  const conSeries = sesion ? (await db.series.where('sesionId').equals(sesion.id).count()) > 0 : false;
  const conLineas = !!plan && plan.items.length > 0;
  return {
    fecha, titulo: conLineas ? plan.titulo : null, descanso: propias.length > 0 && !conLineas, propia: propias.length > 0 && conLineas,
    registrado: conSeries || (sesion?.movilidadIds?.length ?? 0) > 0 || extrasDelDia(plan, sesion).length > 0,
  };
}

export const estaOcupado = (d: Destino): boolean => d.titulo !== null || d.registrado;

export interface ResultadoCopiar {
  titulo: string;
  puestas: number;
  /** Nombres de lo que no se añadió porque ese día ya lo tenía. */
  omitidas: string[];
}

/**
 * Copia lo de `desde` a `hasta` (hoy o una fecha que todavía no llega). Si el destino ya tiene algo hay que decir qué
 * hacer: «añadir» deja lo que hay como está y suma al final lo que falte; «reemplazar» cambia la rutina solo de esa
 * fecha, y no se puede si ese día ya tiene algo registrado.
 */
export async function copiarDia(
  db: MasterTrainerDB, desde: string, hasta: string, que: QueCopiar, modo?: ModoCopiar, ahora = new Date(),
): Promise<ResultadoCopiar> {
  comprobarFecha(hasta, ahora);
  if (desde === hasta) throw new Error('Elige otro día.');
  const copia = (await leerContenido(db, desde))[que];
  if (copia.items.length === 0) throw new Error('Ese día no tiene nada que copiar.');
  const nuevas = copia.items.map((i) => ({ ...i, id: uid() }));

  return db.transaction('rw', [db.planDias, db.planFechas, db.sesiones, db.series, db.cola], async () => {
    const destino = await estadoDestino(db, hasta);
    if (estaOcupado(destino) && !modo) throw new Error('Ese día ya tiene algo: elige si lo añades o lo reemplazas.');

    if (!estaOcupado(destino) || modo === 'reemplazar') {
      if (destino.registrado) throw new Error('Ese día ya tiene algo registrado: solo se puede añadir.');
      validarRutina({ id: uid(), nombre: copia.titulo, enfoque: '', items: nuevas, creada: ahora.toISOString() });
      await escribirPlanFecha(db, hasta, copia.titulo, nuevas);
      return { titulo: copia.titulo, puestas: nuevas.length, omitidas: [] };
    }

    // Añadir: las líneas que ya había conservan su id, porque los cambios y el orden de ese día se guardan por id de línea.
    const plan = await planDelDia(db, hasta);
    const sesion = await sesionDelDia(db, hasta);
    const series = sesion ? await db.series.where('sesionId').equals(sesion.id).toArray() : [];
    const existentes = plan?.items ?? [];
    const usados = new Set([
      ...[...existentes, ...itemsEfectivos(plan, sesion)].map((i) => `${i.tipo}:${i.refId}`),
      ...extrasDelDia(plan, sesion, series).map((id) => `ejercicio:${id}`),
      ...(sesion?.movilidadIds ?? []).map((id) => `movilidad:${id}`),
    ]);
    const suma = nuevas.filter((i) => !usados.has(`${i.tipo}:${i.refId}`)).map((i) => (i.bloque.trim() ? i : { ...i, bloque: copia.titulo }));
    const omitidas = nuevas.filter((i) => usados.has(`${i.tipo}:${i.refId}`)).map((i) => i.nombre);
    if (suma.length === 0) throw new Error('Ese día ya tiene todo lo que ibas a copiar.');
    const titulo = existentes.length > 0 ? plan!.titulo : copia.titulo;
    const items = [...existentes, ...suma];
    validarRutina({ id: uid(), nombre: titulo, enfoque: '', items, creada: ahora.toISOString() });
    const propias = (await db.planFechas.where('fecha').equals(hasta).toArray()).sort((a, b) => a.id.localeCompare(b.id));
    for (const repetida of propias.slice(1)) {
      await db.planFechas.delete(repetida.id);
      await marcarSucio(db, 'planFechas', repetida.id);
    }
    const id = propias[0]?.id ?? uid();
    await db.planFechas.put({ id, fecha: hasta, titulo, items });
    await marcarSucio(db, 'planFechas', id);
    return { titulo, puestas: suma.length, omitidas };
  });
}
