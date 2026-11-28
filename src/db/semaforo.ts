import type { MasterTrainerDB } from './db';
import { DIA_MS, evaluarZonas, type ResultadoZona } from '../domain/semaforo';
import type { Arista, Ejercicio, Molestia, Movilidad, Regla, Zona } from '../domain/types';

/** Cuánto atrás se leen los registros: de sobra para las ventanas de las reglas y para el historial limpio de un ejercicio. */
export const DIAS_LEIDOS = 120;

export interface LecturaSemaforo {
  ahora: Date;
  zonas: Zona[];
  reglas: Regla[];
  molestias: Molestia[];
  ejercicios: Ejercicio[];
  movilidades: Movilidad[];
  aristas: Arista[];
  semaforos: Map<string, ResultadoZona>;
}

/** Lee lo necesario y evalúa el semáforo de todas las zonas. Lanza si las reglas del catálogo están mal formadas. */
export async function leerSemaforos(db: MasterTrainerDB, ahora = new Date()): Promise<LecturaSemaforo> {
  const [zonas, reglas, molestias, ejercicios, movilidades, aristas] = await Promise.all([
    db.zonas.toArray(),
    db.reglas.toArray(),
    db.molestias.where('fecha').above(new Date(ahora.getTime() - DIAS_LEIDOS * DIA_MS).toISOString()).toArray(),
    db.ejercicios.toArray(),
    db.movilidades.toArray(),
    db.aristas.where('tipo').equals('contribuye a').toArray(),
  ]);
  return { ahora, zonas, reglas, molestias, ejercicios, movilidades, aristas, semaforos: evaluarZonas(zonas, molestias, reglas, ahora) };
}
