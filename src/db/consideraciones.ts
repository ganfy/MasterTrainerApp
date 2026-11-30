import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { TIPOS_CONSIDERACION, type TipoConsideracion } from '../domain/listas';
import { validarConsideracion } from '../domain/consideraciones';
import type { Consideracion } from '../domain/types';

export function nuevaConsideracion(tipo: TipoConsideracion = 'principio', ahora = new Date()): Consideracion {
  return { id: uid(), tipo, titulo: '', texto: '', condicionId: null, ejercicioIds: [], zonaIds: [], activa: true, creada: ahora.toISOString() };
}

/** Guarda (crea o cambia) una consideración y la marca para subir. */
export async function guardarConsideracion(db: MasterTrainerDB, c: Consideracion) {
  const limpia: Consideracion = {
    ...c, titulo: c.titulo.trim(), texto: c.texto.trim(),
    ejercicioIds: [...new Set(c.ejercicioIds)], zonaIds: [...new Set(c.zonaIds)],
  };
  validarConsideracion(limpia, TIPOS_CONSIDERACION);
  await db.transaction('rw', [db.consideraciones, db.cola], async () => {
    await db.consideraciones.put(limpia);
    await marcarSucio(db, 'consideraciones', limpia.id);
  });
}

/** Activa o desactiva una consideración sin borrarla (por ejemplo, cuando ya retomas un ejercicio). */
export async function activarConsideracion(db: MasterTrainerDB, id: string, activa: boolean) {
  await db.transaction('rw', [db.consideraciones, db.cola], async () => {
    if (!(await db.consideraciones.get(id))) throw new Error('Esa consideración ya no existe.');
    await db.consideraciones.update(id, { activa });
    await marcarSucio(db, 'consideraciones', id);
  });
}

export async function borrarConsideracion(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.consideraciones, db.cola], async () => {
    await db.consideraciones.delete(id);
    await marcarSucio(db, 'consideraciones', id);
  });
}
