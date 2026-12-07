import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { agregarSerie, uid } from './repo';
import { guardarForma } from './formas';
import { guardarPeso } from './dieta';
import { anotarNivel, fuerzaPorEjercicio, guardarPerfil, leerPerfil, pesoParaConsulta } from './social';

let db: MasterTrainerDB;
const EJ = 'ej-hip-thrust';

beforeEach(async () => {
  db = new MasterTrainerDB(`social-${Math.random()}`);
  await db.open();
});

async function serie(fecha: string, carga: number, reps: number, ejercicioId = EJ) {
  const id = uid();
  await db.sesiones.add({ id, fecha, inicio: `${fecha}T10:00:00.000Z`, fin: null, duracionMin: null, rpeGlobal: null, ejercicioIds: [ejercicioId], movilidadIds: [], sustituciones: {} });
  return agregarSerie(db, { sesionId: id, ejercicioId, lado: 'ambos', carga, repeticiones: reps, rpe: null });
}

describe('perfil', () => {
  it('se crea con código y se actualiza sin cambiarlo', async () => {
    const p = await guardarPerfil(db, { sexo: 'mujer' });
    expect(p.codigo).toMatch(/^[A-Z2-9]{6}$/);
    const q = await guardarPerfil(db, { nombre: '  Giulia ', edad: 24 });
    expect(q).toMatchObject({ id: p.id, codigo: p.codigo, nombre: 'Giulia', sexo: 'mujer', edad: 24, compartirKilos: false });
    expect(await db.perfiles.count()).toBe(1);
    await expect(guardarPerfil(db, { edad: 5 })).rejects.toThrow();
    expect((await leerPerfil(db))?.edad).toBe(24);
  });
});

describe('fuerza por ejercicio', () => {
  it('mejor serie con el total, y aviso de récord frente al último nivel', async () => {
    await guardarForma(db, EJ, { modo: 'lado', cuantas: 1, base: 20 }, 'todo', '2026-12-01');
    await serie('2026-12-04', 40, 10);
    let [f] = await fuerzaPorEjercicio(db);
    expect(f.mejor).toMatchObject({ kg: 100, unoRm: 133.3, fecha: '2026-12-04' });
    expect(f.nuevoRecord).toBe(true);
    await anotarNivel(db, { ejercicioId: EJ, slug: 'hip-thrust', fecha: '2026-12-07', kg: 100, repeticiones: 10, pesoCorporal: 60, nivel: 'intermedio', percentil: 55 });
    [f] = await fuerzaPorEjercicio(db);
    expect(f.nuevoRecord).toBe(false);
    expect(f.niveles[0]).toMatchObject({ nivel: 'intermedio', percentil: 55, unoRm: 133.3 });
    await serie('2026-12-11', 45, 10);
    [f] = await fuerzaPorEjercicio(db);
    expect(f.nuevoRecord).toBe(true);
  });

  it('sin la base del trineo, la serie no cuenta', async () => {
    await guardarForma(db, 'ej-prensa-trineo', { modo: 'lado', cuantas: 1, base: null }, 'todo', '2026-12-01');
    await serie('2026-12-04', 40, 12, 'ej-prensa-trineo');
    const [f] = await fuerzaPorEjercicio(db);
    expect(f).toMatchObject({ mejor: null, sinBase: 1 });
  });

  it('valida lo anotado', async () => {
    await expect(anotarNivel(db, { ejercicioId: EJ, slug: 'hip-thrust', fecha: '2026-12-07', kg: 100, repeticiones: 10, pesoCorporal: 60, nivel: 'intermedio', percentil: 140 })).rejects.toThrow();
  });

  it('peso para la consulta: media de 7 días o el último', async () => {
    expect(await pesoParaConsulta(db, '2026-12-07')).toBeNull();
    await guardarPeso(db, '2026-11-20', 61);
    expect(await pesoParaConsulta(db, '2026-12-07')).toBe(61);
    await guardarPeso(db, '2026-12-06', 60);
    expect(await pesoParaConsulta(db, '2026-12-07')).toBe(60);
  });
});
