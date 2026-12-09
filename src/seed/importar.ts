import type { MasterTrainerDB } from '../db/db';
import { validarPrehab } from '../domain/prehab';
import { validarReglasSemaforo } from '../domain/semaforo';
import { validarTrazabilidad } from '../domain/trazabilidad';
import { CONDICIONES } from '../domain/adaptaciones';
import { UNIDADES_TEST } from '../domain/listas';
import { validarCriterios } from '../domain/tests';
import type { Arista, Ejercicio, Movilidad, PlanDia, Regla, RutinaPrehab, Test, Zona } from '../domain/types';
import zonas from './zonas.json';
import ejercicios from './ejercicios.json';
import tests from './tests.json';
import aristas from './aristas.json';
import movilidades from './movilidades.json';
import rutinasPrehab from './rutinasPrehab.json';
import reglas from './reglas.json';
import rutina from './rutina.json';

/** Súbela cuando cambie el contenido de la semilla; la app la reimporta al iniciar. */
export const VERSION_SEMILLA = 11;

export interface Semilla {
  zonas: Zona[];
  ejercicios: Ejercicio[];
  tests: Test[];
  movilidades: Movilidad[];
  rutinasPrehab: RutinaPrehab[];
  reglas: Regla[];
  aristas: Arista[];
}

export const semillaIncluida = {
  zonas, ejercicios, tests, aristas, movilidades, rutinasPrehab, reglas,
} as unknown as Semilla;

/** Aristas de "carga" derivadas de cada ejercicio, con su misma trazabilidad. */
export function aristasDeCarga(ejs: Ejercicio[]): Arista[] {
  return ejs.flatMap((e) =>
    e.zonasCargadas.map((z) => ({
      id: `carga:${e.id}:${z}`,
      origenId: e.id,
      destinoId: z,
      tipo: 'carga' as const,
      peso: 0.8,
      origenDato: 'conocimiento' as const,
      fuente: e.fuente,
      origen: e.origen,
      estado: e.estado,
      confianza: e.confianza,
      aplicaA: e.aplicaA,
      revisadoPor: e.revisadoPor,
      fechaRevision: e.fechaRevision,
      generadoPorModelo: e.generadoPorModelo,
    })),
  );
}

/** Comprueba la trazabilidad de todo el contenido; devuelve los errores con su id. */
export function validarSemilla(s: Semilla): string[] {
  const errores: string[] = [];
  const revisar = (tipo: string, lista: object[]) => {
    for (const r of lista) {
      for (const e of validarTrazabilidad(r as Record<string, unknown>)) {
        errores.push(`${tipo} ${(r as { id: string }).id}: ${e}`);
      }
    }
  };
  revisar('ejercicio', s.ejercicios);
  revisar('test', s.tests);
  revisar('movilidad', s.movilidades);
  revisar('regla', s.reglas);
  revisar('arista', s.aristas);
  // Las reglas del semáforo, además, tienen que estar bien formadas y cubrir todas las señales de alarma.
  errores.push(...validarReglasSemaforo(s.reglas));
  // El prehab: categorías y grupos de listas cerradas, zonas que existen y rutinas con entradas del catálogo.
  errores.push(...validarPrehab(s.movilidades, s.rutinasPrehab, s.zonas.map((z) => z.id)));
  errores.push(...validarTests(s));
  errores.push(...validarEjecuciones(s.ejercicios));
  return errores;
}

/** Ejecuciones alternativas: apuntan a un ejercicio que existe y que es el principal de su familia (un solo nivel). */
export function validarEjecuciones(ejercicios: readonly Ejercicio[]): string[] {
  const porId = new Map(ejercicios.map((e) => [e.id, e]));
  const errores: string[] = [];
  for (const e of ejercicios) {
    if (!e.ejecucionDe) continue;
    const principal = porId.get(e.ejecucionDe);
    if (!principal) errores.push(`ejercicio ${e.id}: es ejecución de ${e.ejecucionDe}, que no existe`);
    else if (principal.ejecucionDe) errores.push(`ejercicio ${e.id}: ${e.ejecucionDe} ya es ejecución de otro; apunta al principal`);
    else if (e.id === e.ejecucionDe) errores.push(`ejercicio ${e.id}: no puede ser ejecución de sí mismo`);
  }
  return errores;
}

/** Tests: criterio estructurado válido, unidad de la lista, zona, condiciones y demostración que existen. */
export function validarTests(s: Pick<Semilla, 'tests' | 'zonas' | 'ejercicios' | 'movilidades'>): string[] {
  const e: string[] = [];
  const zonas = new Set(s.zonas.map((z) => z.id));
  const conds = new Set<string>(CONDICIONES.map((c) => c.id));
  const demos = new Set([...s.ejercicios.map((x) => x.id), ...s.movilidades.map((x) => x.id)]);
  for (const t of s.tests) {
    for (const p of validarCriterios(t.criterios, t)) e.push(`test ${t.id}: ${p}`);
    if (!UNIDADES_TEST.includes(t.unidad as never)) e.push(`test ${t.id}: unidad «${t.unidad}» fuera de la lista`);
    if (!zonas.has(t.evaluaId)) e.push(`test ${t.id}: zona desconocida ${t.evaluaId}`);
    for (const c of t.condicionIds ?? []) if (!conds.has(c)) e.push(`test ${t.id}: condición desconocida ${c}`);
    if (t.demoId && !demos.has(t.demoId)) e.push(`test ${t.id}: demostración desconocida ${t.demoId}`);
    if (t.sustituyeId || t.aplicaA !== 'general') e.push(`test ${t.id}: la semilla solo lleva tests generales`);
  }
  return e;
}

/**
 * Importa la semilla. Solo toca contenido de conocimiento (zonas, ejercicios, tests,
 * movilidades, rutinas de prehab, reglas y aristas de conocimiento); nunca datos de la usuaria.
 * Falla sin escribir nada si algún registro no tiene trazabilidad completa.
 */
export async function importarSemilla(db: MasterTrainerDB, s: Semilla = semillaIncluida) {
  const errores = validarSemilla(s);
  if (errores.length) throw new Error('Semilla inválida:\n' + errores.join('\n'));
  const todasAristas = [...s.aristas, ...aristasDeCarga(s.ejercicios)];
  await db.transaction(
    'rw',
    [db.zonas, db.ejercicios, db.tests, db.movilidades, db.rutinasPrehab, db.reglas, db.aristas, db.meta],
    async () => {
      await db.zonas.bulkPut(s.zonas);
      await db.ejercicios.bulkPut(s.ejercicios);
      await db.tests.bulkPut(s.tests);
      await db.movilidades.bulkPut(s.movilidades);
      await db.rutinasPrehab.bulkPut(s.rutinasPrehab);
      await db.reglas.bulkPut(s.reglas);
      await db.aristas.bulkPut(todasAristas);
      await db.meta.put({ clave: 'versionSemilla', valor: VERSION_SEMILLA });
    },
  );
}

/** Rutina semanal inicial (lunes a domingo). Los ids son fijos para que todos los dispositivos arranquen igual. */
export const rutinaInicial = rutina.dias as unknown as PlanDia[];

/**
 * Crea la rutina inicial si todavía no hay ninguna. No se marca para subir: es la misma en todos
 * los dispositivos, y solo sus cambios (lo que edites) viajan a la nube.
 */
export async function asegurarPlan(db: MasterTrainerDB) {
  if ((await db.planDias.count()) === 0) await db.planDias.bulkPut(rutinaInicial);
}

/** Importa la semilla solo si la versión guardada es anterior, y deja lista la rutina semanal. */
export async function asegurarSemilla(db: MasterTrainerDB) {
  const actual = await db.meta.get('versionSemilla');
  if (!actual || (actual.valor as number) < VERSION_SEMILLA) await importarSemilla(db);
  await asegurarPlan(db);
}
