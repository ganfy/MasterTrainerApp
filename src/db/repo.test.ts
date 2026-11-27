import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import {
  agregarEjercicio, agregarSerie, borrarTodo, eliminarSesion, exportarTodo, fechaLocal, finalizarSesion,
  importarTodo, iniciarSesion, registrarMolestia, registrarSinMolestia, sesionActiva, ultimaSerie,
} from './repo';
import { importarSemilla } from '../seed/importar';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-repo-${++n}`);
  await importarSemilla(db);
});

describe('sesiones y series', () => {
  it('registra una sesión completa y calcula la duración', async () => {
    const t0 = new Date('2026-11-27T15:00:00');
    const s = await iniciarSesion(db, t0);
    await agregarEjercicio(db, s.id, 'ej-hip-thrust');
    for (let i = 0; i < 3; i++) {
      await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos', repeticiones: 10, carga: 60, rpe: 8 });
    }
    await finalizarSesion(db, s.id, 7, new Date('2026-11-27T15:50:00'));
    const g = (await db.sesiones.get(s.id))!;
    expect(g.duracionMin).toBe(50);
    expect(g.rpeGlobal).toBe(7);
    expect(g.fin).not.toBeNull();
    const series = await db.series.where('sesionId').equals(s.id).sortBy('orden');
    expect(series.map((x) => x.orden)).toEqual([1, 2, 3]);
    expect(await sesionActiva(db)).toBeUndefined();
  });

  it('no abre dos sesiones a la vez', async () => {
    const a = await iniciarSesion(db);
    const b = await iniciarSesion(db);
    expect(b.id).toBe(a.id);
  });

  it('rechaza series inválidas', async () => {
    const s = await iniciarSesion(db);
    const base = { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos' as const, repeticiones: 10, carga: 20, rpe: null };
    await expect(agregarSerie(db, { ...base, repeticiones: 0 })).rejects.toThrow();
    await expect(agregarSerie(db, { ...base, carga: -1 })).rejects.toThrow();
    await expect(agregarSerie(db, { ...base, rpe: 11 })).rejects.toThrow();
  });

  it('devuelve la última serie de sesiones anteriores', async () => {
    const s1 = await iniciarSesion(db, new Date('2026-11-24T10:00:00'));
    await agregarSerie(db, { sesionId: s1.id, ejercicioId: 'ej-prensa-trineo', lado: 'ambos', repeticiones: 12, carga: 80, rpe: null });
    await finalizarSesion(db, s1.id, 6, new Date('2026-11-24T11:00:00'));
    const s2 = await iniciarSesion(db, new Date('2026-11-27T10:00:00'));
    const u = await ultimaSerie(db, 'ej-prensa-trineo', s2.id);
    expect(u?.carga).toBe(80);
    expect(await ultimaSerie(db, 'ej-prensa-trineo', s1.id)).toBeUndefined();
  });

  it('usa la fecha local, no la UTC', () => {
    expect(fechaLocal(new Date(2026, 10, 27, 23, 30))).toBe('2026-11-27');
  });
});

describe('molestias', () => {
  it('"sin molestia" guarda un 0 por cada zona que carga el ejercicio, una sola vez', async () => {
    const s = await iniciarSesion(db);
    const a = await registrarSinMolestia(db, s.id, 'ej-sentadilla-bulgara');
    expect(a).toHaveLength(3);
    expect(a.every((m) => m.intensidad === 0 && m.cualidad === null && m.momento === null)).toBe(true);
    expect(await registrarSinMolestia(db, s.id, 'ej-sentadilla-bulgara')).toHaveLength(0);
    expect(await db.molestias.count()).toBe(3);
  });

  it('una molestia real en una zona no se pisa con el 0 de esa zona', async () => {
    const s = await iniciarSesion(db);
    await registrarMolestia(db, {
      zonaId: 'z-rodilla', lado: 'derecho', intensidad: 4, cualidad: 'punzada', momento: 'durante el ejercicio',
      sesionId: s.id, ejercicioId: 'ej-sentadilla-bulgara',
    });
    const nuevas = await registrarSinMolestia(db, s.id, 'ej-sentadilla-bulgara');
    expect(nuevas.map((m) => m.zonaId).sort()).toEqual(['z-cadera', 'z-tobillo']);
    const rodilla = await db.molestias.where('zonaId').equals('z-rodilla').toArray();
    expect(rodilla).toHaveLength(1);
    expect(rodilla[0].intensidad).toBe(4);
  });

  it('una molestia real posterior reemplaza al "sin molestia" de esa zona', async () => {
    const s = await iniciarSesion(db);
    await registrarSinMolestia(db, s.id, 'ej-sentadilla-bulgara');
    await registrarMolestia(db, {
      zonaId: 'z-rodilla', lado: 'derecho', intensidad: 5, cualidad: 'ardor', momento: 'después',
      sesionId: s.id, ejercicioId: 'ej-sentadilla-bulgara',
    });
    const rodilla = await db.molestias.where('zonaId').equals('z-rodilla').toArray();
    expect(rodilla.map((m) => m.intensidad)).toEqual([5]);
    expect(await db.molestias.count()).toBe(3); // cadera 0, tobillo 0, rodilla 5
  });

  it('exige cualidad y momento cuando hay molestia, pero no con 0', async () => {
    const base = { zonaId: 'z-rodilla', lado: 'izquierdo' as const, sesionId: null, ejercicioId: null };
    await expect(registrarMolestia(db, { ...base, intensidad: 3, cualidad: null, momento: null })).rejects.toThrow(/cualidad/);
    await expect(registrarMolestia(db, { ...base, intensidad: 3, cualidad: 'tensión', momento: null })).rejects.toThrow(/momento/);
    await expect(registrarMolestia(db, { ...base, intensidad: 11, cualidad: null, momento: null })).rejects.toThrow(/Intensidad/);
    await expect(registrarMolestia(db, { ...base, zonaId: 'z-inexistente', intensidad: 0, cualidad: null, momento: null })).rejects.toThrow(/Zona/);
    const cero = await registrarMolestia(db, { ...base, intensidad: 0, cualidad: 'tensión', momento: 'después' });
    expect(cero.cualidad).toBeNull();
  });
});

describe('exportar, importar y borrar', () => {
  it('ida y vuelta conserva los datos y el borrado deja todo vacío', async () => {
    const s = await iniciarSesion(db);
    await agregarEjercicio(db, s.id, 'ej-hip-thrust');
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos', repeticiones: 8, carga: 70, rpe: 9 });
    await registrarSinMolestia(db, s.id, 'ej-hip-thrust');
    const antes = JSON.parse(JSON.stringify(await exportarTodo(db)));

    await borrarTodo(db);
    for (const t of Object.keys(antes.tablas)) expect(await db.table(t).count(), t).toBe(0);

    await importarTodo(db, antes);
    const despues = JSON.parse(JSON.stringify(await exportarTodo(db)));
    expect(despues.tablas).toEqual(antes.tablas);
  });

  it('rechaza archivos ajenos sin borrar nada', async () => {
    const s = await iniciarSesion(db);
    await expect(importarTodo(db, { hola: 1 })).rejects.toThrow(/exportación/);
    await expect(importarTodo(db, { formato: 'master-trainer/exportacion', version: 99, tablas: {} })).rejects.toThrow(/nueva/);
    expect(await db.sesiones.get(s.id)).toBeDefined();
  });

  it('eliminar una sesión borra sus series y molestias', async () => {
    const s = await iniciarSesion(db);
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos', repeticiones: 8, carga: 70, rpe: null });
    await registrarSinMolestia(db, s.id, 'ej-hip-thrust');
    await eliminarSesion(db, s.id);
    expect(await db.series.count()).toBe(0);
    expect(await db.molestias.count()).toBe(0);
  });
});
