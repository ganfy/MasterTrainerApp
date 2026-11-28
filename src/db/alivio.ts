import { analizarAlivio, parametrosAlivio, type ResumenAlivio } from '../domain/alivio';
import { DIA_MS } from '../domain/semaforo';
import type { MasterTrainerDB } from './db';

/** Lee los registros de la ventana de la regla y calcula qué te alivia. */
export async function leerAlivio(db: MasterTrainerDB, ahora = new Date()): Promise<ResumenAlivio> {
  const reglas = await db.reglas.toArray();
  const par = parametrosAlivio(reglas);
  const desde = new Date(ahora.getTime() - (par.ventanaDias + 2) * DIA_MS).toISOString();
  const [molestias, movilidades, ejercicios, zonas] = await Promise.all([
    db.molestias.where('fecha').above(desde).toArray(), db.movilidades.toArray(), db.ejercicios.toArray(), db.zonas.toArray(),
  ]);
  return analizarAlivio({ molestias, movilidades, ejercicios, zonas, reglas, ahora });
}
