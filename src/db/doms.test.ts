import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { guardarDoms, quitarDoms, sinDomsEnElResto } from './doms';
import { leerSemaforos } from './semaforo';
import { registrarMolestia } from './repo';
import { importarSemilla } from '../seed/importar';
import { GRUPOS_DOMS } from '../domain/listas';

let db: MasterTrainerDB;
const F = '2026-12-29';
beforeEach(async () => { db = new MasterTrainerDB(`doms-${Math.random()}`); await db.open(); });

describe('DOMS', () => {
  it('una fila por fecha y grupo, y queda en la cola para subir', async () => {
    await guardarDoms(db, F, 'glúteos', 6);
    await guardarDoms(db, F, 'glúteos', 4);
    const [fila] = await db.doms.toArray();
    expect(await db.doms.count()).toBe(1);
    expect(fila).toMatchObject({ fecha: F, grupo: 'glúteos', intensidad: 4 });
    expect(await db.cola.where('tabla').equals('doms').count()).toBe(1);
    await quitarDoms(db, fila.id);
    expect(await db.doms.count()).toBe(0);
  });

  it('«sin DOMS en el resto» pone 0 solo donde faltaba', async () => {
    await guardarDoms(db, F, 'pecho', 5);
    await sinDomsEnElResto(db, F);
    const filas = await db.doms.toArray();
    expect(filas).toHaveLength(GRUPOS_DOMS.length);
    expect(filas.filter((d) => d.intensidad > 0)).toMatchObject([{ grupo: 'pecho', intensidad: 5 }]);
  });

  it('rechaza valores fuera de la lista', async () => {
    await expect(guardarDoms(db, F, 'glúteos', 11)).rejects.toThrow();
    await expect(guardarDoms(db, F, 'oreja' as never, 2)).rejects.toThrow();
  });

  it('un DOMS de 10 no cambia el semáforo; un dolor sordo sí es una molestia', async () => {
    await importarSemilla(db);
    const antes = [...(await leerSemaforos(db)).semaforos.values()].map((r) => r.estado);
    for (const g of GRUPOS_DOMS) await guardarDoms(db, F, g, 10);
    expect([...(await leerSemaforos(db)).semaforos.values()].map((r) => r.estado)).toEqual(antes);
    await registrarMolestia(db, { zonaId: 'z-muneca', lado: 'izquierdo', intensidad: 1, cualidad: 'dolor sordo', momento: 'a la mañana siguiente', sesionId: null, ejercicioId: null });
    expect((await leerSemaforos(db)).semaforos.get('z-muneca')!.registros).toBe(1);
  });
});
