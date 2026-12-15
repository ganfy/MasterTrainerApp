import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { agregarSerie, actualizarSerie } from './repo';
import { TITULO_DESCANSO, moverDia, ponerDescanso, quitarPlanFecha } from './rutinas';
import { asegurarSesionDelDia, planDelDia } from './semana';
import { asegurarPlan, importarSemilla } from '../seed/importar';
import { leerAjustes, semanaDieta } from './dieta';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-descanso-${++n}`);
  await importarSemilla(db);
  await asegurarPlan(db);
});

// 2026-12-08 es martes; el viernes 11 es feriado y su rutina pasa al sábado 12.
const HOY = new Date(2026, 11, 8, 18, 0);
const VIERNES = '2026-12-11';
const SABADO = '2026-12-12';

describe('descanso y mover un día', () => {
  it('descanso solo esa fecha: la rutina de los viernes no cambia y se puede volver a ella', async () => {
    const antes = await planDelDia(db, VIERNES);
    expect(antes!.items.length).toBeGreaterThan(0);
    await ponerDescanso(db, VIERNES, HOY);
    const ahora = await planDelDia(db, VIERNES);
    expect(ahora!.titulo).toBe(TITULO_DESCANSO);
    expect(ahora!.items).toEqual([]);
    expect((await planDelDia(db, '2026-12-18'))!.titulo).toBe(antes!.titulo);
    await quitarPlanFecha(db, VIERNES);
    expect((await planDelDia(db, VIERNES))!.titulo).toBe(antes!.titulo);
  });

  it('mover el viernes al sábado: el sábado toma la rutina y el viernes queda de descanso', async () => {
    const viernes = await planDelDia(db, VIERNES);
    const r = await moverDia(db, VIERNES, SABADO, HOY);
    expect(r.reemplazado).toBeNull(); // el sábado no tenía ejercicios
    const sabado = await planDelDia(db, SABADO);
    expect(sabado!.titulo).toBe(viernes!.titulo);
    expect(sabado!.items.map((i) => i.refId)).toEqual(viernes!.items.map((i) => i.refId));
    // Líneas nuevas: no comparten id con las de la rutina semanal.
    expect(sabado!.items.some((i) => viernes!.items.some((v) => v.id === i.id))).toBe(false);
    expect((await planDelDia(db, VIERNES))!.titulo).toBe(TITULO_DESCANSO);
  });

  it('no se mueve un día pasado ni uno con series registradas', async () => {
    await expect(moverDia(db, '2026-12-05', SABADO, HOY)).rejects.toThrow(/hoy o de una fecha/);
    const s = await asegurarSesionDelDia(db, SABADO, new Date(2026, 11, 12, 10));
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-plancha', lado: 'ambos', carga: 0, repeticiones: 30, rpe: null });
    await expect(moverDia(db, VIERNES, SABADO, HOY)).rejects.toThrow(/sábado 12 ya tiene series/);
    await expect(ponerDescanso(db, SABADO, HOY)).rejects.toThrow(/series registradas/);
  });

  it('en la dieta, el viernes de descanso pasa a día bajo y el sábado con la pierna, a alto', async () => {
    const { ajustes } = await leerAjustes(db);
    const antes = await semanaDieta(db, VIERNES, ajustes);
    expect(antes[4].tipo).toBe('alto');
    await moverDia(db, VIERNES, SABADO, HOY);
    const despues = await semanaDieta(db, VIERNES, ajustes);
    expect(despues[4].tipo).toBe('bajo');
    expect(despues[5].tipo).toBe('alto');
  });

  it('los drops se guardan en la serie y se validan', async () => {
    const s = await asegurarSesionDelDia(db, '2026-12-08', HOY);
    const serie = await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-extension-cuadriceps', lado: 'ambos', carga: 40, repeticiones: 10, rpe: null });
    await actualizarSerie(db, serie.id, { drops: [{ carga: 30, repeticiones: 8 }] });
    expect((await db.series.get(serie.id))!.drops).toEqual([{ carga: 30, repeticiones: 8 }]);
    await expect(actualizarSerie(db, serie.id, { drops: [{ carga: 30, repeticiones: 0 }] })).rejects.toThrow('Drop inválido');
  });

  it('los extras (pulsos, isométrico) se guardan en la serie, conviven con drops y se validan', async () => {
    const s = await asegurarSesionDelDia(db, '2026-12-08', HOY);
    const serie = await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-extension-cuadriceps', lado: 'ambos', carga: 40, repeticiones: 10, rpe: null });
    const extras = [{ tipo: 'pulsos' as const, cantidad: 10 }, { tipo: 'isometrico' as const, cantidad: 10 }];
    await actualizarSerie(db, serie.id, { extras });
    await actualizarSerie(db, serie.id, { drops: [{ carga: 30, repeticiones: 8 }] });
    const guardada = (await db.series.get(serie.id))!;
    expect(guardada.extras).toEqual(extras);
    expect(guardada.drops).toEqual([{ carga: 30, repeticiones: 8 }]);
    await actualizarSerie(db, serie.id, { extras: [extras[1]] });
    expect((await db.series.get(serie.id))!.extras).toEqual([extras[1]]);
    await expect(actualizarSerie(db, serie.id, { extras: [{ tipo: 'pulsos', cantidad: 0 }] })).rejects.toThrow('Extra inválido');
    await expect(actualizarSerie(db, serie.id, { extras: [{ tipo: 'salto' as never, cantidad: 3 }] })).rejects.toThrow('Extra inválido');
  });
});
