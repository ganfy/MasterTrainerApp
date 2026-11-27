import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { MasterTrainerDB } from '../db/db';
import { validarTrazabilidad } from '../domain/trazabilidad';
import { asegurarSemilla, importarSemilla, semillaIncluida, validarSemilla } from './importar';

let n = 0;
const nuevaDB = () => new MasterTrainerDB(`test-seed-${++n}`);

describe('semilla mínima', () => {
  it('tiene 5 ejercicios, 3 zonas y 2 tests', () => {
    expect(semillaIncluida.ejercicios).toHaveLength(5);
    expect(semillaIncluida.zonas).toHaveLength(3);
    expect(semillaIncluida.tests).toHaveLength(2);
  });

  it('todos los registros tienen metadatos de trazabilidad completos', () => {
    expect(validarSemilla(semillaIncluida)).toEqual([]);
  });

  it('las referencias entre ejercicios y zonas existen', () => {
    const ej = new Set(semillaIncluida.ejercicios.map((e) => e.id));
    const zs = new Set(semillaIncluida.zonas.map((z) => z.id));
    for (const e of semillaIncluida.ejercicios) {
      for (const id of [...e.progresion, ...e.regresion, ...e.sustitutos]) expect(ej.has(id), `${e.id} → ${id}`).toBe(true);
      for (const id of [...e.zonasCargadas, ...e.contraindicadoEn]) expect(zs.has(id), `${e.id} → ${id}`).toBe(true);
    }
    for (const t of semillaIncluida.tests) expect(zs.has(t.evaluaId)).toBe(true);
  });

  it('se importa sin errores y es idempotente', async () => {
    const db = nuevaDB();
    await importarSemilla(db);
    await asegurarSemilla(db);
    await importarSemilla(db);
    expect(await db.ejercicios.count()).toBe(5);
    expect(await db.zonas.count()).toBe(3);
    expect(await db.tests.count()).toBe(2);
    expect(await db.aristas.where('tipo').equals('carga').count()).toBeGreaterThan(5);
    // cada arista importada lleva fuente, origen y estado
    for (const a of await db.aristas.toArray()) expect(validarTrazabilidad(a as never)).toEqual([]);
  });

  it('rechaza un registro sin trazabilidad y no escribe nada', async () => {
    const db = nuevaDB();
    const mala = structuredClone(semillaIncluida);
    delete (mala.ejercicios[0] as Partial<(typeof mala.ejercicios)[0]>).fuente;
    await expect(importarSemilla(db, mala)).rejects.toThrow(/falta fuente/);
    expect(await db.ejercicios.count()).toBe(0);
  });
});

describe('validarTrazabilidad', () => {
  const base = {
    fuente: 'https://ejemplo.org/x', origen: 'investigación', estado: 'revisado',
    confianza: 'medio', aplicaA: 'general', revisadoPor: 'Fisio', fechaRevision: '2026-12-01',
  };
  it('acepta un registro completo', () => expect(validarTrazabilidad(base)).toEqual([]));
  it('"por completar" solo vale en borrador', () => {
    expect(validarTrazabilidad({ ...base, fuente: 'por completar' })).not.toEqual([]);
    expect(validarTrazabilidad({ ...base, fuente: 'por completar', estado: 'borrador', revisadoPor: null, fechaRevision: null })).toEqual([]);
  });
  it('un borrador no puede tener revisor', () => {
    expect(validarTrazabilidad({ ...base, estado: 'borrador' })).not.toEqual([]);
  });
  it('la terapia personal solo aplica a la capa personal', () => {
    const r = { ...base, fuente: 'terapia personal', origen: 'terapia personal' };
    expect(validarTrazabilidad(r)).not.toEqual([]);
    expect(validarTrazabilidad({ ...r, aplicaA: 'personal' })).toEqual([]);
  });
});
