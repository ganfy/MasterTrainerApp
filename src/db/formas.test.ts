import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { agregarSerie, uid } from './repo';
import { formaDe, guardarForma, seriesAfectadas } from './formas';
import { kgTotales } from '../domain/carga';

let db: MasterTrainerDB;
const EJ = 'ej-hip-thrust';

async function sesion(fecha: string) {
  const id = uid();
  await db.sesiones.add({ id, fecha, inicio: `${fecha}T10:00:00.000Z`, fin: null, duracionMin: null, rpeGlobal: null, ejercicioIds: [EJ], movilidadIds: [], sustituciones: {} });
  return id;
}

beforeEach(async () => {
  db = new MasterTrainerDB(`formas-${Math.random()}`);
  await db.open();
});

describe('forma de anotar el peso', () => {
  it('las series nuevas guardan la forma del ejercicio', async () => {
    await guardarForma(db, EJ, { modo: 'lado', cuantas: 1, base: 20 }, 'desde', '2026-12-07');
    const s = await agregarSerie(db, { sesionId: await sesion('2026-12-07'), ejercicioId: EJ, lado: 'ambos', carga: 40, repeticiones: 10, rpe: null });
    expect(s.forma).toEqual({ modo: 'lado', cuantas: 1, base: 20, unidad: 'kg' });
    expect(kgTotales(s)).toBe(100);
  });

  it('«desde» deja igual lo anterior; «todo» corrige el historial', async () => {
    const viernes = await agregarSerie(db, { sesionId: await sesion('2026-12-04'), ejercicioId: EJ, lado: 'ambos', carga: 40, repeticiones: 10, rpe: null });
    expect(viernes.forma).toBeUndefined();
    const lado = { modo: 'lado', cuantas: 1, base: 20 } as const;
    expect(await guardarForma(db, EJ, lado, 'desde', '2026-12-07')).toBe(0);
    expect(kgTotales((await db.series.get(viernes.id))!)).toBe(40);
    expect((await seriesAfectadas(db, EJ, lado, 'todo', '2026-12-07')).length).toBe(1);
    expect(await guardarForma(db, EJ, lado, 'todo', '2026-12-07')).toBe(1);
    expect(kgTotales((await db.series.get(viernes.id))!)).toBe(100);
    expect((await db.cola.toArray()).some((c) => c.tabla === 'series' && c.registroId === viernes.id)).toBe(true);
  });

  it('una sola fila por ejercicio; «cuántas» solo cuenta en mancuernas', async () => {
    await guardarForma(db, EJ, { modo: 'unidad', cuantas: 2, base: 0 }, 'desde', '2026-12-07');
    await guardarForma(db, EJ, { modo: 'lado', cuantas: 2, base: null }, 'desde', '2026-12-07');
    expect(await db.formasCarga.count()).toBe(1);
    expect((await formaDe(db, EJ))?.cuantas).toBe(1);
  });

  it('rechaza formas inválidas', async () => {
    await expect(guardarForma(db, EJ, { modo: 'lado', cuantas: 1, base: -5 }, 'todo', '2026-12-07')).rejects.toThrow();
  });
});
