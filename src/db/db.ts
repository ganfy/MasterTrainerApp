import Dexie, { type EntityTable, type Table } from 'dexie';
import type {
  Arista, Ejercicio, Hipotesis, Meta, Molestia, Movilidad, Regla, ResultadoTest,
  Serie, Sesion, Test, Zona,
} from '../domain/types';

export class MasterTrainerDB extends Dexie {
  zonas!: EntityTable<Zona, 'id'>;
  ejercicios!: EntityTable<Ejercicio, 'id'>;
  sesiones!: EntityTable<Sesion, 'id'>;
  series!: EntityTable<Serie, 'id'>;
  molestias!: EntityTable<Molestia, 'id'>;
  tests!: EntityTable<Test, 'id'>;
  resultadosTest!: EntityTable<ResultadoTest, 'id'>;
  movilidades!: EntityTable<Movilidad, 'id'>;
  reglas!: EntityTable<Regla, 'id'>;
  hipotesis!: EntityTable<Hipotesis, 'id'>;
  aristas!: EntityTable<Arista, 'id'>;
  meta!: EntityTable<Meta, 'clave'>;
  /** Cola de cambios locales pendientes de subir (un registro por tabla e id). */
  cola!: Table<Sucio, [string, string]>;

  constructor(nombre = 'master-trainer') {
    super(nombre);
    this.version(1).stores({
      zonas: 'id, region, padreId',
      ejercicios: 'id, nombre, patron, estado, aplicaA',
      sesiones: 'id, fecha',
      series: 'id, sesionId, ejercicioId, [sesionId+ejercicioId]',
      molestias: 'id, fecha, zonaId, sesionId, ejercicioId, [sesionId+ejercicioId]',
      tests: 'id, evaluaId',
      resultadosTest: 'id, testId, fecha',
      movilidades: 'id',
      reglas: 'id, tipo',
      hipotesis: 'id, zonaSintomaId, estado',
      aristas: 'id, origenId, destinoId, tipo, origenDato, [origenId+tipo], [destinoId+tipo]',
      meta: 'clave',
    });
    this.version(2).stores({ cola: '[tabla+registroId], tabla' });
  }
}

export interface Sucio {
  tabla: string;
  registroId: string;
  /** Marca de tiempo creciente: permite saber si el registro cambió mientras se subía. */
  t: number;
}

/** Tablas que se exportan, importan y borran por completo (la cola es interna). */
export const TABLAS = [
  'zonas', 'ejercicios', 'sesiones', 'series', 'molestias', 'tests', 'resultadosTest',
  'movilidades', 'reglas', 'hipotesis', 'aristas', 'meta',
] as const;
export type NombreTabla = (typeof TABLAS)[number];

export const db = new MasterTrainerDB();
