import Dexie, { type EntityTable } from 'dexie';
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
  }
}

/** Tablas que se exportan, importan y borran por completo. */
export const TABLAS = [
  'zonas', 'ejercicios', 'sesiones', 'series', 'molestias', 'tests', 'resultadosTest',
  'movilidades', 'reglas', 'hipotesis', 'aristas', 'meta',
] as const;
export type NombreTabla = (typeof TABLAS)[number];

export const db = new MasterTrainerDB();
