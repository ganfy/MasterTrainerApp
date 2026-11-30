import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { eliminarToma, guardarCriterioPersonal, quitarCriterioPersonal, registrarSeguimientoTest, registrarToma } from './tests';
import { importarSemilla } from '../seed/importar';
import { agruparTomas, criterioVigente, molestiaDeToma, zonasDelTest } from '../domain/tests';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-tests-${++n}`);
  await importarSemilla(db);
});

const T0 = new Date('2026-11-30T10:00:00.000Z');

describe('registrar una toma', () => {
  it('guarda una fila por lado con «pasa» calculado (no tecleado) y la molestia enlazada', async () => {
    const filas = await registrarToma(db, 'te-rodilla-pared', { izquierdo: 11, derecho: 12 }, { intensidad: 0 }, T0);
    expect(filas).toHaveLength(2);
    expect(filas.every((f) => f.pasa)).toBe(true);
    expect(new Set(filas.map((f) => f.toma)).size).toBe(1);
    const m = await db.molestias.get(filas[0].molestiaId!);
    expect(m).toMatchObject({ intensidad: 0, zonaId: 'z-tobillo' });
    expect(await db.cola.where('tabla').equals('resultadosTest').count()).toBe(2);
  });

  it('la simetría decide para los dos lados', async () => {
    const filas = await registrarToma(db, 'te-rodilla-pared', { izquierdo: 10, derecho: 14 }, { intensidad: 0 }, T0);
    expect(filas.map((f) => f.pasa)).toEqual([false, false]);
  });

  it('rechaza valores imposibles y el sí/no fuera de 0 o 1', async () => {
    await expect(registrarToma(db, 'te-rodilla-pared', {}, { intensidad: 0 }, T0)).rejects.toThrow();
    await expect(registrarToma(db, 'te-rodilla-pared', { izquierdo: -1 }, { intensidad: 0 }, T0)).rejects.toThrow();
    await expect(registrarToma(db, 'te-wall-angel', { central: 2 }, { intensidad: 0 }, T0)).rejects.toThrow();
  });

  it('molestia durante el test → pendiente; el seguimiento alto la invalida', async () => {
    const filas = await registrarToma(db, 'te-step-down-lateral', { izquierdo: 13, derecho: 13 },
      { intensidad: 2, zonaId: 'z-rotula', lado: 'derecho', cualidad: 'tensión' }, T0);
    const test = (await db.tests.get('te-step-down-lateral'))!;
    const zt = zonasDelTest(test, await db.aristas.toArray());
    const zonas = await db.zonas.toArray();
    const [toma] = agruparTomas(await db.resultadosTest.toArray());
    expect(molestiaDeToma(toma, zt, await db.molestias.toArray(), zonas, T0).estado).toBe('pendiente 24 h');
    const s = await registrarSeguimientoTest(db, filas[0].molestiaId!, 4, new Date('2026-12-01T09:00:00.000Z'));
    expect(s).toMatchObject({ previaId: filas[0].molestiaId, momento: 'a la mañana siguiente', lado: 'derecho' });
    expect(molestiaDeToma(toma, zt, await db.molestias.toArray(), zonas, new Date('2026-12-02T09:00:00.000Z')).estado).toBe('molestia al día siguiente');
  });

  it('borrar una toma es reversible para el historial y no borra la molestia', async () => {
    const filas = await registrarToma(db, 'te-rodilla-pared', { izquierdo: 11 }, { intensidad: 0 }, T0);
    await eliminarToma(db, filas[0].toma!);
    expect(await db.resultadosTest.count()).toBe(0);
    expect(await db.molestias.count()).toBe(1);
  });
});

describe('criterio personal', () => {
  it('manda sobre el general, se marca para subir y se puede quitar', async () => {
    const p = await guardarCriterioPersonal(db, 'te-rodilla-pared', [{ tipo: 'minimo', valor: 13 }], true, T0);
    expect(p).toMatchObject({ aplicaA: 'personal', sustituyeId: 'te-rodilla-pared', origen: 'terapia personal', generadoPorModelo: false });
    const general = (await db.tests.get('te-rodilla-pared'))!;
    expect(criterioVigente(general, await db.tests.toArray()).criterios).toEqual([{ tipo: 'minimo', valor: 13 }]);
    const filas = await registrarToma(db, 'te-rodilla-pared', { izquierdo: 12, derecho: 12 }, { intensidad: 0 }, T0);
    expect(filas.every((f) => !f.pasa)).toBe(true);
    expect(await db.cola.get(['tests', p.id])).toBeTruthy();

    await quitarCriterioPersonal(db, 'te-rodilla-pared');
    expect(criterioVigente(general, await db.tests.toArray()).origen).toBe('general');
    expect(await db.cola.get(['tests', p.id])).toBeTruthy(); // el borrado también viaja
  });

  it('guardar otro reemplaza al anterior (solo hay uno vigente)', async () => {
    await guardarCriterioPersonal(db, 'te-rodilla-pared', [{ tipo: 'minimo', valor: 13 }], false, T0);
    await guardarCriterioPersonal(db, 'te-rodilla-pared', [{ tipo: 'minimo', valor: 9 }], false, new Date('2026-12-01T10:00:00Z'));
    expect(await db.tests.where('sustituyeId').equals('te-rodilla-pared').count()).toBe(1);
  });

  it('valida el criterio contra el test y sobrevive a reimportar la semilla', async () => {
    await expect(guardarCriterioPersonal(db, 'te-wall-angel', [{ tipo: 'simetria', minPct: 90 }], false, T0)).rejects.toThrow();
    await guardarCriterioPersonal(db, 'te-rodilla-pared', [{ tipo: 'minimo', valor: 13 }], false, T0);
    await importarSemilla(db);
    expect(await db.tests.where('sustituyeId').equals('te-rodilla-pared').count()).toBe(1);
  });
});
