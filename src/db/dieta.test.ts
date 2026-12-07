import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { añadirRegistro, guardarAjustes, guardarPeso, leerAjustes, quitarRegistro, semanaDieta } from './dieta';
import { AJUSTES_INICIALES } from '../domain/dieta';

let db: MasterTrainerDB;

beforeEach(async () => {
  db = new MasterTrainerDB(`dieta-${Math.random()}`);
  await db.open();
  // Rutina: lunes y viernes pierna, martes superior, miércoles estabilidad, jueves superior + abs; finde sin rutina.
  const ej = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `i${i}`, tipo: 'ejercicio' as const, refId: 'ej-x', nombre: 'x', bloque: '', series: 3, repeticiones: '10', carga: '' }));
  await db.planDias.bulkAdd([
    { id: 'p0', dia: 0, titulo: 'Pierna', items: ej(6) },
    { id: 'p1', dia: 1, titulo: 'Superior', items: ej(5) },
    { id: 'p2', dia: 2, titulo: 'Estabilidad y pump', items: ej(4) },
    { id: 'p3', dia: 3, titulo: 'Superior + abs', items: ej(7) },
    { id: 'p4', dia: 4, titulo: 'Pierna', items: ej(6) },
  ]);
});

describe('semana de la dieta', () => {
  it('días de pierna altos, finde bajo, y la media se mantiene', async () => {
    const s = await semanaDieta(db, '2026-12-09', AJUSTES_INICIALES);
    expect(s.map((d) => d.fecha)[0]).toBe('2026-12-07');
    expect(s.map((d) => d.tipo)).toEqual(['alto', 'normal', 'normal', 'normal', 'alto', 'bajo', 'bajo']);
    expect(s.reduce((t, d) => t + d.kcal, 0)).toBeCloseTo(7 * 1800, -2);
    expect(s[0].macros.carbohidratos).toBe(255);
  });

  it('un día fijado a mano manda sobre la rutina', async () => {
    await guardarAjustes(db, { ...AJUSTES_INICIALES, tipos: { '2': 'bajo', '9': 'alto' } });
    const { ajustes, guardados } = await leerAjustes(db);
    expect(guardados).toBe(true);
    expect(ajustes.tipos).toEqual({ '2': 'bajo' });
    const s = await semanaDieta(db, '2026-12-07', ajustes);
    expect(s[2]).toMatchObject({ tipo: 'bajo', auto: false });
    await guardarAjustes(db, { ...ajustes, mediaKcal: 1900 });
    expect(await db.ajustesDieta.count()).toBe(1);
  });

  it('lo anotado se suma por día', async () => {
    await añadirRegistro(db, '2026-12-07', 600, 35);
    const r = await añadirRegistro(db, '2026-12-07', 700, null);
    let s = await semanaDieta(db, '2026-12-07', AJUSTES_INICIALES);
    expect(s[0].consumo).toEqual({ kcal: 1300, proteina: 35, entradas: 2 });
    await quitarRegistro(db, r.id);
    s = await semanaDieta(db, '2026-12-07', AJUSTES_INICIALES);
    expect(s[0].consumo.kcal).toBe(600);
    await expect(añadirRegistro(db, '2026-12-07', 0, null)).rejects.toThrow();
  });

  it('un peso por fecha', async () => {
    await guardarPeso(db, '2026-12-07', 60.04);
    await guardarPeso(db, '2026-12-07', 60.5);
    expect(await db.pesosCorporales.toArray()).toMatchObject([{ fecha: '2026-12-07', kg: 60.5 }]);
    await expect(guardarPeso(db, '2026-12-07', 5)).rejects.toThrow();
  });
});
