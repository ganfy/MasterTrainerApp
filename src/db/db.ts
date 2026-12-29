import Dexie, { type EntityTable, type Table } from 'dexie';
import type {
  Arista, Consideracion, Ejercicio, Hipotesis, Meta, Molestia, Movilidad, PlanDia, PlanFecha, Regla, ResultadoTest,
  Rutina, RutinaPrehab, Serie, Sesion, Test, Zona, Doms,
} from '../domain/types';
import type { FormaEjercicio } from '../domain/carga';
import type { AjustesDieta, PesoCorporal, RegistroDieta } from '../domain/dieta';
import type { NivelFuerza, Perfil } from '../domain/fuerza';

export class MasterTrainerDB extends Dexie {
  zonas!: EntityTable<Zona, 'id'>;
  ejercicios!: EntityTable<Ejercicio, 'id'>;
  sesiones!: EntityTable<Sesion, 'id'>;
  series!: EntityTable<Serie, 'id'>;
  molestias!: EntityTable<Molestia, 'id'>;
  tests!: EntityTable<Test, 'id'>;
  resultadosTest!: EntityTable<ResultadoTest, 'id'>;
  movilidades!: EntityTable<Movilidad, 'id'>;
  rutinasPrehab!: EntityTable<RutinaPrehab, 'id'>;
  reglas!: EntityTable<Regla, 'id'>;
  hipotesis!: EntityTable<Hipotesis, 'id'>;
  planDias!: EntityTable<PlanDia, 'id'>;
  planFechas!: EntityTable<PlanFecha, 'id'>;
  rutinas!: EntityTable<Rutina, 'id'>;
  consideraciones!: EntityTable<Consideracion, 'id'>;
  aristas!: EntityTable<Arista, 'id'>;
  formasCarga!: EntityTable<FormaEjercicio, 'id'>;
  ajustesDieta!: EntityTable<AjustesDieta, 'id'>;
  registrosDieta!: EntityTable<RegistroDieta, 'id'>;
  pesosCorporales!: EntityTable<PesoCorporal, 'id'>;
  doms!: EntityTable<Doms, 'id'>;
  perfiles!: EntityTable<Perfil, 'id'>;
  nivelesFuerza!: EntityTable<NivelFuerza, 'id'>;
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
    this.version(3).stores({ planDias: 'id, dia' }).upgrade(async (tx) => {
      await tx.table('sesiones').toCollection().modify((s: { movilidadIds?: string[] }) => { s.movilidadIds ??= []; });
    });
    // Sin cambios de índices: solo se añade a cada sesión el campo de reemplazos del día.
    this.version(4).stores({}).upgrade(async (tx) => {
      await tx.table('sesiones').toCollection().modify((s: { sustituciones?: Record<string, unknown> }) => { s.sustituciones ??= {}; });
    });
    // Rutinas de prehab por grupo (catálogo, solo lectura). Las molestias ganan `senales` y las movilidades `categoria`
    // sin cambiar índices: lo que falta se lee con su valor por defecto (sin señales; categoría «movilidad»).
    this.version(5).stores({ rutinasPrehab: 'id, grupo' }).upgrade(async (tx) => {
      await tx.table('molestias').toCollection().modify((m: { senales?: string[] }) => { m.senales ??= []; });
    });
    // Rutinas guardadas (plantillas de día) y consideraciones especiales: datos de la usuaria, se sincronizan.
    this.version(6).stores({ rutinas: 'id, nombre', consideraciones: 'id, tipo' });
    // Tests: criterio personal que sustituye al general (fila personal del catálogo) y tomas que agrupan los lados.
    this.version(7).stores({ tests: 'id, evaluaId, sustituyeId', resultadosTest: 'id, testId, fecha, toma' });
    // Rutina de una fecha concreta («solo esta fecha»): tabla nueva y aditiva, datos de la usuaria que se sincronizan.
    this.version(8).stores({ planFechas: 'id, fecha' });
    // Cómo se anota el peso de cada ejercicio; la dieta (ajustes del zigzag, lo comido y el peso corporal); y Social
    // (el perfil y los niveles que la usuaria anota de Strength Level). Tablas nuevas y aditivas.
    this.version(9).stores({
      formasCarga: 'id, ejercicioId', ajustesDieta: 'id', registrosDieta: 'id, fecha', pesosCorporales: 'id, fecha',
      perfiles: 'id', nivelesFuerza: 'id, ejercicioId, fecha',
    });
    // DOMS (agujetas) por grupo muscular: tabla nueva y aditiva, aparte de las molestias.
    this.version(10).stores({ doms: 'id, fecha' });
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
  'movilidades', 'rutinasPrehab', 'reglas', 'hipotesis', 'aristas', 'planDias', 'planFechas', 'rutinas', 'consideraciones',
  'formasCarga', 'ajustesDieta', 'registrosDieta', 'pesosCorporales', 'perfiles', 'nivelesFuerza', 'doms', 'meta',
] as const;
export type NombreTabla = (typeof TABLAS)[number];

export const db = new MasterTrainerDB();
