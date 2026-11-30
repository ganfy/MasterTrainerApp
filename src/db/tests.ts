/**
 * Persistencia de los tests: tomas (una fila por lado), molestia al hacerlo y su seguimiento a las 24 h, y el criterio
 * personal que sustituye al general. La evaluación es la de `src/domain/tests.ts`; aquí solo se guarda.
 */
import type { MasterTrainerDB } from './db';
import { marcarSucio, registrarMolestia, uid } from './repo';
import { CUALIDADES, type Cualidad, type Lado } from '../domain/listas';
import { criterioVigente, esSiNo, evaluarToma, idPersonal, ladosDe, textoCriterio, validarCriterios, type Valores } from '../domain/tests';
import type { Criterio, Molestia, ResultadoTest, Test } from '../domain/types';

/** Lo que se registra de la molestia al hacer el test: «sin molestia» (0) o una intensidad con zona, lado y tipo. */
export type MolestiaTest =
  | { intensidad: 0 }
  | { intensidad: number; zonaId: string; lado: Lado; cualidad: Cualidad };

export async function registrarToma(
  db: MasterTrainerDB, testId: string, valores: Valores, molestia: MolestiaTest, ahora = new Date(),
): Promise<ResultadoTest[]> {
  const test = await db.tests.get(testId);
  if (!test) throw new Error('Test desconocido');
  const lados = ladosDe(test).filter((l) => valores[l] !== undefined);
  if (!lados.length) throw new Error('Falta el valor de al menos un lado');
  for (const l of lados) {
    const v = valores[l]!;
    if (!Number.isFinite(v) || v < 0) throw new Error(`Valor inválido en el lado ${l}`);
    if (esSiNo(test) && v !== 0 && v !== 1) throw new Error('En un test de sí o no el valor es 1 (sí) o 0 (no)');
  }
  if (!Number.isInteger(molestia.intensidad) || molestia.intensidad < 0 || molestia.intensidad > 10) throw new Error('Intensidad inválida');
  if (molestia.intensidad > 0 && 'cualidad' in molestia && !CUALIDADES.includes(molestia.cualidad)) throw new Error('Cualidad inválida');

  const todos = await db.tests.toArray();
  const ev = evaluarToma(criterioVigente(test, todos).criterios, test, valores);
  const toma = uid();
  const fecha = ahora.toISOString();
  const m = await registrarMolestia(db, 'zonaId' in molestia
    ? { zonaId: molestia.zonaId, lado: molestia.lado, intensidad: molestia.intensidad, cualidad: molestia.cualidad, momento: 'durante el ejercicio', sesionId: null, ejercicioId: null }
    : { zonaId: test.evaluaId, lado: 'central', intensidad: 0, cualidad: null, momento: null, sesionId: null, ejercicioId: null }, ahora);

  const filas: ResultadoTest[] = lados.map((l) => ({
    id: uid(), testId, fecha, lado: l, valor: valores[l]!, pasa: ev.pasaPorLado[l] ?? false, toma, molestiaId: m.id,
  }));
  await db.transaction('rw', [db.resultadosTest, db.cola], async () => {
    await db.resultadosTest.bulkAdd(filas);
    for (const f of filas) await marcarSucio(db, 'resultadosTest', f.id);
  });
  return filas;
}

/** Cómo está la zona a las 24 h de un test que dio molestia. Continúa ese registro (misma zona y lado). */
export async function registrarSeguimientoTest(db: MasterTrainerDB, duranteId: string, intensidad: number, ahora = new Date()): Promise<Molestia> {
  const previa = await db.molestias.get(duranteId);
  if (!previa) throw new Error('No encuentro la molestia del test');
  if (!Number.isInteger(intensidad) || intensidad < 0 || intensidad > 10) throw new Error('Intensidad inválida');
  const m: Molestia = {
    id: uid(), fecha: ahora.toISOString(), zonaId: previa.zonaId, lado: previa.lado, intensidad,
    cualidad: intensidad > 0 ? previa.cualidad ?? 'tensión' : null, momento: intensidad > 0 ? 'a la mañana siguiente' : null,
    empeoraCon: [], aliviaCon: [], sesionId: null, ejercicioId: null, senales: [], previaId: previa.id, trasHacer: [],
  };
  await db.transaction('rw', [db.molestias, db.cola], async () => {
    await db.molestias.add(m);
    await marcarSucio(db, 'molestias', m.id);
  });
  return m;
}

/** Borra una toma (todos sus lados). La molestia registrada se conserva: es un dato de molestias como cualquier otro. */
export async function eliminarToma(db: MasterTrainerDB, tomaId: string) {
  await db.transaction('rw', [db.resultadosTest, db.cola], async () => {
    const filas = await db.resultadosTest.where('toma').equals(tomaId).toArray();
    await db.resultadosTest.bulkDelete(filas.map((f) => f.id));
    for (const f of filas) await marcarSucio(db, 'resultadosTest', f.id);
  });
}

/**
 * Guarda tu criterio para un test: una fila personal (`aplicaA: 'personal'`) que sustituye al general y manda sobre él.
 * Si ya tenías uno, lo reemplaza. Nunca va a la semilla ni al repositorio: vive en este dispositivo y en tu nube.
 */
export async function guardarCriterioPersonal(
  db: MasterTrainerDB, testId: string, criterios: Criterio[], deFisio: boolean, ahora = new Date(),
): Promise<Test> {
  const general = await db.tests.get(testId);
  if (!general || general.aplicaA !== 'general') throw new Error('Solo se puede sustituir el criterio de un test general');
  const errores = validarCriterios(criterios, general);
  if (errores.length) throw new Error(errores.join('; '));
  const fila: Test = {
    ...general,
    id: idPersonal(testId, ahora, uid().slice(0, 4)),
    criterios: criterios.map((c) => ({ ...c })),
    criterioReferencia: `${deFisio ? 'Criterio de tu fisio' : 'Tu criterio'}: ${criterios.map((c) => textoCriterio(c, general.unidad)).join('; ')}.`,
    sustituyeId: testId,
    aplicaA: 'personal',
    origen: deFisio ? 'terapia personal' : 'investigación',
    fuente: deFisio ? 'terapia personal' : 'por completar',
    estado: deFisio ? 'validado' : 'borrador',
    confianza: deFisio ? 'alto' : 'bajo',
    revisadoPor: null,
    fechaRevision: null,
    generadoPorModelo: false,
  };
  await db.transaction('rw', [db.tests, db.cola], async () => {
    await borrarPersonales(db, testId);
    await db.tests.add(fila);
    await marcarSucio(db, 'tests', fila.id);
  });
  return fila;
}

/** Vuelve al criterio general (borra tu criterio para ese test). */
export async function quitarCriterioPersonal(db: MasterTrainerDB, testId: string) {
  await db.transaction('rw', [db.tests, db.cola], async () => { await borrarPersonales(db, testId); });
}

async function borrarPersonales(db: MasterTrainerDB, testId: string) {
  const viejas = await db.tests.where('sustituyeId').equals(testId).filter((t) => t.aplicaA === 'personal').toArray();
  await db.tests.bulkDelete(viejas.map((t) => t.id));
  for (const t of viejas) await marcarSucio(db, 'tests', t.id);
}

