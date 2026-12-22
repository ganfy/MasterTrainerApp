import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { MasterTrainerDB } from './db';
import {
  agregarEjercicio, agregarSerie, borrarTodo, eliminarSesion, eliminarSerie, exportarTodo, fechaLocal, finalizarSesion,
  importarTodo, iniciarSesion, registrarMolestia, registrarSinMolestia, reemplazarEjercicioDeSesion, sesionActiva, ultimaSerie,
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

  it('registra una molestia fuera del entrenamiento con su contexto, y el 0 no lo guarda', async () => {
    const m = await registrarMolestia(db, {
      zonaId: 'z-rodilla', lado: 'izquierdo', intensidad: 3, cualidad: 'tensión', momento: 'fuera del entrenamiento',
      sesionId: null, ejercicioId: null, contexto: '  en el auto  ',
    });
    expect((await db.molestias.get(m.id))!.contexto).toBe('en el auto');
    const cero = await registrarMolestia(db, {
      zonaId: 'z-rodilla', lado: 'izquierdo', intensidad: 0, cualidad: null, momento: null, sesionId: null, ejercicioId: null, contexto: 'de pie',
    });
    expect((await db.molestias.get(cero.id))!.contexto).toBeNull();
    await expect(registrarMolestia(db, {
      zonaId: 'z-rodilla', lado: 'izquierdo', intensidad: 2, cualidad: 'tensión', momento: 'después', sesionId: null, ejercicioId: null, contexto: 'x'.repeat(121),
    })).rejects.toThrow(/120/);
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

describe('reemplazar un ejercicio en la sesión libre', () => {
  it('lo cambia en el mismo lugar de la lista y queda para subir', async () => {
    const s = await iniciarSesion(db);
    for (const id of ['ej-hip-thrust', 'ej-curl-femoral', 'ej-plancha']) await agregarEjercicio(db, s.id, id);
    await db.cola.clear();
    await reemplazarEjercicioDeSesion(db, s.id, 'ej-curl-femoral', 'ej-curl-nordico');
    expect((await db.sesiones.get(s.id))!.ejercicioIds).toEqual(['ej-hip-thrust', 'ej-curl-nordico', 'ej-plancha']);
    expect(await db.cola.get(['sesiones', s.id])).toBeDefined();
  });

  it('si el nuevo ya estaba en la sesión, solo quita el anterior', async () => {
    const s = await iniciarSesion(db);
    for (const id of ['ej-hip-thrust', 'ej-puente-gluteo']) await agregarEjercicio(db, s.id, id);
    await reemplazarEjercicioDeSesion(db, s.id, 'ej-hip-thrust', 'ej-puente-gluteo');
    expect((await db.sesiones.get(s.id))!.ejercicioIds).toEqual(['ej-puente-gluteo']);
  });

  it('no cambia un ejercicio con series ni uno que no está; con las series quitadas sí', async () => {
    const s = await iniciarSesion(db);
    await agregarEjercicio(db, s.id, 'ej-hip-thrust');
    const serie = await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos', repeticiones: 8, carga: 70, rpe: null });
    await expect(reemplazarEjercicioDeSesion(db, s.id, 'ej-hip-thrust', 'ej-puente-gluteo')).rejects.toThrow(/series/);
    await expect(reemplazarEjercicioDeSesion(db, s.id, 'ej-plancha', 'ej-puente-gluteo')).rejects.toThrow(/ya no está/);
    await expect(reemplazarEjercicioDeSesion(db, 'no-existe', 'ej-plancha', 'ej-puente-gluteo')).rejects.toThrow(/Sesión/);
    expect((await db.sesiones.get(s.id))!.ejercicioIds).toEqual(['ej-hip-thrust']);
    await eliminarSerie(db, serie.id);
    await reemplazarEjercicioDeSesion(db, s.id, 'ej-hip-thrust', 'ej-puente-gluteo');
    expect((await db.sesiones.get(s.id))!.ejercicioIds).toEqual(['ej-puente-gluteo']);
  });
});

describe('sesiones guardadas antes de los reemplazos', () => {
  it('al abrir la base se añade el campo vacío a cada sesión (versión 3 → 4)', async () => {
    const nombre = `test-upgrade-${++n}`;
    const v3 = new Dexie(nombre);
    v3.version(1).stores({
      zonas: 'id, region, padreId', ejercicios: 'id, nombre, patron, estado, aplicaA', sesiones: 'id, fecha',
      series: 'id, sesionId, ejercicioId, [sesionId+ejercicioId]', molestias: 'id, fecha, zonaId, sesionId, ejercicioId, [sesionId+ejercicioId]',
      tests: 'id, evaluaId', resultadosTest: 'id, testId, fecha', movilidades: 'id', reglas: 'id, tipo', hipotesis: 'id, zonaSintomaId, estado',
      aristas: 'id, origenId, destinoId, tipo, origenDato, [origenId+tipo], [destinoId+tipo]', meta: 'clave',
    });
    v3.version(2).stores({ cola: '[tabla+registroId], tabla' });
    v3.version(3).stores({ planDias: 'id, dia' });
    await v3.table('sesiones').add({
      id: 's1', fecha: '2026-11-24', inicio: '2026-11-24T15:00:00.000Z', fin: null, duracionMin: null, rpeGlobal: null,
      ejercicioIds: ['ej-hip-thrust'], movilidadIds: [],
    });
    v3.close();

    const nueva = new MasterTrainerDB(nombre);
    const s = (await nueva.sesiones.get('s1'))!;
    expect(s.sustituciones).toEqual({});
    expect(s.ejercicioIds).toEqual(['ej-hip-thrust']);
    nueva.close();
  });

  it('un respaldo antiguo se importa con los campos que le faltan, sin perder lo que trae', async () => {
    const s = await iniciarSesion(db);
    await agregarEjercicio(db, s.id, 'ej-hip-thrust');
    const copia = JSON.parse(JSON.stringify(await exportarTodo(db)));
    for (const f of copia.tablas.sesiones) { delete f.sustituciones; delete f.movilidadIds; } // como lo guardó la versión 0.2
    await borrarTodo(db);
    await importarTodo(db, copia);
    const g = (await db.sesiones.get(s.id))!;
    expect(g.sustituciones).toEqual({});
    expect(g.movilidadIds).toEqual([]);
    expect(g.ejercicioIds).toEqual(['ej-hip-thrust']);
  });

  it('un respaldo nuevo conserva los reemplazos del día', async () => {
    const r = { refId: 'ej-puente-gluteo', nombre: 'Puente de glúteo', repeticiones: '12', carga: '' };
    const s = await iniciarSesion(db);
    await db.sesiones.update(s.id, { sustituciones: { 'p4-1': r } });
    const copia = JSON.parse(JSON.stringify(await exportarTodo(db)));
    await borrarTodo(db);
    await importarTodo(db, copia);
    expect((await db.sesiones.get(s.id))!.sustituciones).toEqual({ 'p4-1': r });
  });
});
