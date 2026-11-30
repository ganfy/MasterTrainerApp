import type { MasterTrainerDB } from '../db/db';
import { PREFIJO_CURSOR } from '../db/repo';
import { TABLAS_CATALOGO, TABLAS_DATOS, TABLAS_PERSONALES, aLocal, aRemoto, type ConfigTabla } from './mapa';
import type { Remoto } from './remoto';

export interface ResultadoSync {
  subidos: number;
  borrados: number;
  bajados: number;
}

const LOTE_SUBIDA = 200;
const LOTE_BAJADA = 1000;

/** Sube los cambios locales pendientes. Idempotente: se puede reintentar sin riesgo. */
export async function empujar(db: MasterTrainerDB, remoto: Remoto): Promise<{ subidos: number; borrados: number }> {
  let subidos = 0;
  let borrados = 0;
  for (const cfg of [...TABLAS_PERSONALES, ...TABLAS_DATOS]) {
    const pendientes = await db.cola.where('tabla').equals(cfg.local).toArray();
    for (let i = 0; i < pendientes.length; i += LOTE_SUBIDA) {
      const lote = pendientes.slice(i, i + LOTE_SUBIDA);
      const filas = await db.table(cfg.local).bulkGet(lote.map((p) => p.registroId));
      const presentes = filas.filter((f): f is Record<string, unknown> => !!f);
      const ausentes = lote.filter((_, k) => !filas[k]).map((p) => p.registroId);
      // Existe en local → se sube su estado actual; ya no existe → se marca como borrado en la nube.
      if (presentes.length) await remoto.upsert(cfg.remota, presentes.map(aRemoto));
      if (ausentes.length) await remoto.marcarBorradas(cfg.remota, ausentes);
      subidos += presentes.length;
      borrados += ausentes.length;
      // Solo se quita de la cola lo que no volvió a cambiar mientras se subía.
      await db.transaction('rw', db.cola, async () => {
        for (const p of lote) {
          const actual = await db.cola.get([p.tabla, p.registroId]);
          if (actual && actual.t === p.t) await db.cola.delete([p.tabla, p.registroId]);
        }
      });
    }
  }
  return { subidos, borrados };
}

async function traerTabla(db: MasterTrainerDB, remoto: Remoto, cfg: ConfigTabla, esDato: boolean): Promise<number> {
  const claveCursor = `${PREFIJO_CURSOR}${cfg.remota}`;
  let cursor = ((await db.meta.get(claveCursor))?.valor as string | undefined) ?? null;
  let total = 0;
  for (;;) {
    const filas = await remoto.traer(cfg.remota, cursor, LOTE_BAJADA);
    if (!filas.length) break;
    await db.transaction('rw', [db.table(cfg.local), db.cola, db.meta], async () => {
      const pendientes = esDato
        ? new Set((await db.cola.where('tabla').equals(cfg.local).toArray()).map((p) => p.registroId))
        : new Set<string>();
      for (const f of filas) {
        const id = String(f.id);
        if (pendientes.has(id)) continue; // un cambio local sin subir manda hasta que se suba
        if (f.deleted_at) await db.table(cfg.local).delete(id);
        else await db.table(cfg.local).put(aLocal(f, cfg));
        total += 1;
      }
      cursor = String(filas[filas.length - 1].updated_at);
      await db.meta.put({ clave: claveCursor, valor: cursor });
    });
    if (filas.length < LOTE_BAJADA) break;
  }
  return total;
}

/** Baja catálogo y datos nuevos desde la nube. */
export async function traer(db: MasterTrainerDB, remoto: Remoto): Promise<number> {
  let bajados = 0;
  // En el catálogo, un criterio personal sin subir también manda sobre lo que baja.
  for (const cfg of TABLAS_CATALOGO) bajados += await traerTabla(db, remoto, cfg, TABLAS_PERSONALES.some((p) => p.local === cfg.local));
  for (const cfg of TABLAS_DATOS) bajados += await traerTabla(db, remoto, cfg, true);
  return bajados;
}

let enCurso: Promise<ResultadoSync> | null = null;

/** Sube y luego baja. Nunca corren dos sincronizaciones a la vez. */
export function sincronizar(db: MasterTrainerDB, remoto: Remoto): Promise<ResultadoSync> {
  if (enCurso) return enCurso;
  enCurso = (async () => {
    const { subidos, borrados } = await empujar(db, remoto);
    const bajados = await traer(db, remoto);
    return { subidos, borrados, bajados };
  })().finally(() => {
    enCurso = null;
  });
  return enCurso;
}

/** Olvida el progreso de bajada (se vuelve a bajar todo en la próxima sincronización). */
export async function reiniciarCursores(db: MasterTrainerDB) {
  const claves = (await db.meta.toCollection().primaryKeys()).map(String).filter((k) => k.startsWith(PREFIJO_CURSOR));
  await db.meta.bulkDelete(claves);
}
