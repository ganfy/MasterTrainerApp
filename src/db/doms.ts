import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { GRUPOS_DOMS, type GrupoDoms } from '../domain/listas';
import type { Doms } from '../domain/types';

/** Anota el DOMS de un grupo en una fecha: una fila por fecha y grupo (se reemplaza). 0 = ese día no hubo. */
export async function guardarDoms(db: MasterTrainerDB, fecha: string, grupo: GrupoDoms, intensidad: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Fecha inválida');
  if (!GRUPOS_DOMS.includes(grupo)) throw new Error('Grupo muscular inválido');
  if (!Number.isInteger(intensidad) || intensidad < 0 || intensidad > 10) throw new Error('Intensidad inválida');
  await db.transaction('rw', [db.doms, db.cola], async () => {
    const actual = (await db.doms.where('fecha').equals(fecha).toArray()).find((d) => d.grupo === grupo);
    const fila: Doms = { id: actual?.id ?? uid(), fecha, grupo, intensidad };
    await db.doms.put(fila);
    await marcarSucio(db, 'doms', fila.id);
  });
}

/** Un toque: 0 en los grupos que todavía no tienen registro en esa fecha. Lo ya anotado no se toca. */
export async function sinDomsEnElResto(db: MasterTrainerDB, fecha: string) {
  await db.transaction('rw', [db.doms, db.cola], async () => {
    const anotados = new Set((await db.doms.where('fecha').equals(fecha).toArray()).map((d) => d.grupo));
    for (const g of GRUPOS_DOMS) if (!anotados.has(g)) await guardarDoms(db, fecha, g, 0);
  });
}

export async function quitarDoms(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.doms, db.cola], async () => {
    await db.doms.delete(id);
    await marcarSucio(db, 'doms', id);
  });
}
