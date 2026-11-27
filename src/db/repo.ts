import { TABLAS, db as dbGlobal, type MasterTrainerDB } from './db';
import { CUALIDADES, MOMENTOS, LADOS, LADOS_SERIE } from '../domain/listas';
import type { Cualidad, Lado, LadoSerie, Momento } from '../domain/listas';
import type { Molestia, Serie, Sesion } from '../domain/types';

export const uid = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Fecha local en formato YYYY-MM-DD (no UTC: la sesión de las 11 pm cuenta como de ese día). */
export function fechaLocal(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// ---------- Sesiones y series ----------

export async function sesionActiva(db: MasterTrainerDB = dbGlobal): Promise<Sesion | undefined> {
  const todas = await db.sesiones.toArray();
  return todas.filter((s) => s.fin === null).sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
}

export async function iniciarSesion(db: MasterTrainerDB = dbGlobal, ahora = new Date()): Promise<Sesion> {
  const existente = await sesionActiva(db);
  if (existente) return existente;
  const s: Sesion = {
    id: uid(), fecha: fechaLocal(ahora), inicio: ahora.toISOString(),
    fin: null, duracionMin: null, rpeGlobal: null, ejercicioIds: [],
  };
  await db.sesiones.add(s);
  return s;
}

export async function agregarEjercicio(db: MasterTrainerDB, sesionId: string, ejercicioId: string) {
  const s = await db.sesiones.get(sesionId);
  if (!s) throw new Error('Sesión no encontrada');
  if (s.ejercicioIds.includes(ejercicioId)) return;
  await db.sesiones.update(sesionId, { ejercicioIds: [...s.ejercicioIds, ejercicioId] });
}

export interface DatosSerie {
  sesionId: string;
  ejercicioId: string;
  lado: LadoSerie;
  repeticiones: number;
  carga: number;
  rpe: number | null;
}

export async function agregarSerie(db: MasterTrainerDB, d: DatosSerie): Promise<Serie> {
  if (!LADOS_SERIE.includes(d.lado)) throw new Error('Lado inválido');
  if (!Number.isInteger(d.repeticiones) || d.repeticiones < 1) throw new Error('Repeticiones inválidas');
  if (!Number.isFinite(d.carga) || d.carga < 0) throw new Error('Carga inválida');
  if (d.rpe !== null && (!Number.isInteger(d.rpe) || d.rpe < 1 || d.rpe > 10)) throw new Error('RPE inválido');
  const previas = await db.series.where('[sesionId+ejercicioId]').equals([d.sesionId, d.ejercicioId]).count();
  const serie: Serie = { id: uid(), orden: previas + 1, ...d };
  await db.series.add(serie);
  return serie;
}

export const eliminarSerie = (db: MasterTrainerDB, id: string) => db.series.delete(id);

/** Última serie registrada de un ejercicio en sesiones anteriores (para prellenar). */
export async function ultimaSerie(
  db: MasterTrainerDB, ejercicioId: string, excluirSesionId?: string,
): Promise<Serie | undefined> {
  const series = await db.series.where('ejercicioId').equals(ejercicioId).toArray();
  const candidatas = series.filter((s) => s.sesionId !== excluirSesionId);
  if (!candidatas.length) return undefined;
  const sesiones = new Map((await db.sesiones.bulkGet([...new Set(candidatas.map((s) => s.sesionId))]))
    .filter((s): s is Sesion => !!s).map((s) => [s.id, s]));
  candidatas.sort((a, b) =>
    (sesiones.get(b.sesionId)?.inicio ?? '').localeCompare(sesiones.get(a.sesionId)?.inicio ?? '') || b.orden - a.orden);
  return candidatas[0];
}

export async function finalizarSesion(
  db: MasterTrainerDB, id: string, rpeGlobal: number | null, ahora = new Date(),
) {
  const s = await db.sesiones.get(id);
  if (!s) throw new Error('Sesión no encontrada');
  if (rpeGlobal !== null && (!Number.isInteger(rpeGlobal) || rpeGlobal < 1 || rpeGlobal > 10)) {
    throw new Error('RPE inválido');
  }
  const duracionMin = Math.max(0, Math.round((ahora.getTime() - new Date(s.inicio).getTime()) / 60000));
  await db.sesiones.update(id, { fin: ahora.toISOString(), duracionMin, rpeGlobal });
}

export async function eliminarSesion(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.sesiones, db.series, db.molestias], async () => {
    await db.series.where('sesionId').equals(id).delete();
    await db.molestias.where('sesionId').equals(id).delete();
    await db.sesiones.delete(id);
  });
}

// ---------- Molestias ----------

export interface DatosMolestia {
  zonaId: string;
  lado: Lado;
  intensidad: number;
  cualidad: Cualidad | null;
  momento: Momento | null;
  sesionId: string | null;
  ejercicioId: string | null;
}

export async function registrarMolestia(db: MasterTrainerDB, d: DatosMolestia, ahora = new Date()): Promise<Molestia> {
  if (!Number.isInteger(d.intensidad) || d.intensidad < 0 || d.intensidad > 10) throw new Error('Intensidad inválida');
  if (!LADOS.includes(d.lado)) throw new Error('Lado inválido');
  if (!(await db.zonas.get(d.zonaId))) throw new Error('Zona desconocida');
  if (d.intensidad > 0) {
    if (!d.cualidad || !CUALIDADES.includes(d.cualidad)) throw new Error('Falta la cualidad de la molestia');
    if (!d.momento || !MOMENTOS.includes(d.momento)) throw new Error('Falta el momento de la molestia');
  }
  const m: Molestia = {
    id: uid(), fecha: ahora.toISOString(), zonaId: d.zonaId, lado: d.lado, intensidad: d.intensidad,
    cualidad: d.intensidad > 0 ? d.cualidad : null, momento: d.intensidad > 0 ? d.momento : null,
    empeoraCon: [], aliviaCon: [], sesionId: d.sesionId, ejercicioId: d.ejercicioId,
  };
  await db.transaction('rw', db.molestias, async () => {
    // Una molestia real reemplaza al "sin molestia" previo de la misma zona en ese ejercicio y sesión.
    if (m.intensidad > 0 && m.sesionId && m.ejercicioId) {
      const previas = await db.molestias.where('[sesionId+ejercicioId]').equals([m.sesionId, m.ejercicioId]).toArray();
      const ceros = previas.filter((p) => p.zonaId === m.zonaId && p.intensidad === 0).map((p) => p.id);
      if (ceros.length) await db.molestias.bulkDelete(ceros);
    }
    await db.molestias.add(m);
  });
  return m;
}

/**
 * Un toque: registra 0 ("sin molestia") en cada zona que carga el ejercicio y todavía
 * no tiene registro en esta sesión. Es evidencia negativa; distinto de "sin registro".
 */
export async function registrarSinMolestia(
  db: MasterTrainerDB, sesionId: string, ejercicioId: string, ahora = new Date(),
): Promise<Molestia[]> {
  const ej = await db.ejercicios.get(ejercicioId);
  if (!ej) throw new Error('Ejercicio no encontrado');
  const existentes = await db.molestias.where('[sesionId+ejercicioId]').equals([sesionId, ejercicioId]).toArray();
  const yaRegistradas = new Set(existentes.map((m) => m.zonaId));
  const nuevas: Molestia[] = [];
  for (const zonaId of ej.zonasCargadas) {
    if (yaRegistradas.has(zonaId)) continue;
    nuevas.push(await registrarMolestia(db, {
      zonaId, lado: 'central', intensidad: 0, cualidad: null, momento: null, sesionId, ejercicioId,
    }, ahora));
  }
  return nuevas;
}

export const eliminarMolestia = (db: MasterTrainerDB, id: string) => db.molestias.delete(id);

// ---------- Exportar, importar y borrar ----------

export const FORMATO_EXPORTACION = 'master-trainer/exportacion';
export const VERSION_EXPORTACION = 1;

export interface Exportacion {
  formato: typeof FORMATO_EXPORTACION;
  version: number;
  exportadoEn: string;
  tablas: Record<string, unknown[]>;
}

export async function exportarTodo(db: MasterTrainerDB = dbGlobal): Promise<Exportacion> {
  const tablas: Record<string, unknown[]> = {};
  for (const t of TABLAS) tablas[t] = await db.table(t).toArray();
  return { formato: FORMATO_EXPORTACION, version: VERSION_EXPORTACION, exportadoEn: new Date().toISOString(), tablas };
}

function esExportacion(x: unknown): x is Exportacion {
  const e = x as Exportacion;
  return !!e && e.formato === FORMATO_EXPORTACION && typeof e.version === 'number'
    && !!e.tablas && typeof e.tablas === 'object';
}

/** Reemplaza todos los datos por los del archivo. Valida antes de borrar nada. */
export async function importarTodo(db: MasterTrainerDB, datos: unknown) {
  if (!esExportacion(datos)) throw new Error('El archivo no es una exportación de Master Trainer.');
  if (datos.version > VERSION_EXPORTACION) throw new Error('El archivo viene de una versión más nueva de la app.');
  for (const t of TABLAS) {
    if (datos.tablas[t] !== undefined && !Array.isArray(datos.tablas[t])) {
      throw new Error(`La tabla "${t}" del archivo no es válida.`);
    }
  }
  await db.transaction('rw', TABLAS.map((t) => db.table(t)), async () => {
    for (const t of TABLAS) {
      await db.table(t).clear();
      const filas = datos.tablas[t] ?? [];
      if (filas.length) await db.table(t).bulkAdd(filas);
    }
  });
}

/** Borrado completo de todos los datos, incluida la semilla (se reimporta al iniciar). */
export async function borrarTodo(db: MasterTrainerDB = dbGlobal) {
  await db.transaction('rw', TABLAS.map((t) => db.table(t)), async () => {
    for (const t of TABLAS) await db.table(t).clear();
  });
}
