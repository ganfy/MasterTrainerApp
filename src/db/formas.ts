import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { esFormaValida, mismaForma, type FormaCarga, type FormaEjercicio } from '../domain/carga';
import type { Serie } from '../domain/types';

/** A qué series ya registradas se aplica una forma nueva. */
export type AlcanceForma = 'desde' | 'todo';

/** Forma elegida para un ejercicio (sin elegir: undefined, que se lee como «Total»). */
export async function formaDe(db: MasterTrainerDB, ejercicioId: string): Promise<FormaEjercicio | undefined> {
  return db.formasCarga.where('ejercicioId').equals(ejercicioId).first();
}

/** Series del ejercicio que cambiarían con la forma nueva: todas, o las de `desde` en adelante. */
export async function seriesAfectadas(db: MasterTrainerDB, ejercicioId: string, forma: FormaCarga, alcance: AlcanceForma, desde: string): Promise<Serie[]> {
  const series = await db.series.where('ejercicioId').equals(ejercicioId).toArray();
  if (!series.length) return [];
  let elegidas = series;
  if (alcance === 'desde') {
    const sesiones = await db.sesiones.bulkGet([...new Set(series.map((s) => s.sesionId))]);
    const fechas = new Map(sesiones.filter((x) => !!x).map((x) => [x!.id, x!.fecha]));
    elegidas = series.filter((s) => (fechas.get(s.sesionId) ?? '') >= desde);
  }
  return elegidas.filter((s) => !mismaForma(s.forma, forma));
}

/**
 * Guarda cómo se anota el peso de un ejercicio. Las series afectadas (todas, o desde una fecha) pasan a leerse con
 * la forma nueva: el número anotado no cambia, cambia cómo se cuenta. Devuelve cuántas series cambiaron.
 */
export async function guardarForma(db: MasterTrainerDB, ejercicioId: string, forma: FormaCarga, alcance: AlcanceForma, desde: string): Promise<number> {
  if (!esFormaValida(forma)) throw new Error('La forma de anotar no es válida.');
  const limpia: FormaCarga = { modo: forma.modo, cuantas: forma.modo === 'unidad' ? forma.cuantas : 1, base: forma.base };
  return db.transaction('rw', [db.formasCarga, db.series, db.sesiones, db.cola], async () => {
    const actual = await formaDe(db, ejercicioId);
    const fila: FormaEjercicio = { id: actual?.id ?? uid(), ejercicioId, ...limpia };
    await db.formasCarga.put(fila);
    await marcarSucio(db, 'formasCarga', fila.id);
    const cambiar = await seriesAfectadas(db, ejercicioId, limpia, alcance, desde);
    for (const s of cambiar) {
      await db.series.update(s.id, { forma: limpia });
      await marcarSucio(db, 'series', s.id);
    }
    return cambiar.length;
  });
}
