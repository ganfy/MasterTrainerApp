import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { MasterTrainerDB } from '../db/db';
import { validarTrazabilidad } from '../domain/trazabilidad';
import { PATRONES, TIPOS_CARGA } from '../domain/listas';
import type { Ejercicio } from '../domain/types';
import { asegurarSemilla, importarSemilla, semillaIncluida, validarSemilla } from './importar';

let n = 0;
const nuevaDB = () => new MasterTrainerDB(`test-seed-${++n}`);

describe('semilla mínima', () => {
  it('tiene de 80 a 150 ejercicios, unas 15 zonas y la batería de 8 tests', () => {
    const n = semillaIncluida.ejercicios.length;
    expect(n).toBeGreaterThanOrEqual(80);
    expect(n).toBeLessThanOrEqual(150);
    expect(semillaIncluida.zonas).toHaveLength(15);
    expect(semillaIncluida.tests).toHaveLength(8);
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

  it('el catálogo es coherente: ids únicos, listas cerradas y referencias válidas', () => {
    const ids = semillaIncluida.ejercicios.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const nombres = semillaIncluida.ejercicios.map((e) => e.nombre.toLowerCase());
    expect(new Set(nombres).size).toBe(nombres.length);
    const zs = new Set(semillaIncluida.zonas.map((z) => z.id));
    const todos = new Set(ids);
    for (const z of semillaIncluida.zonas) if (z.padreId) expect(zs.has(z.padreId), z.id).toBe(true);
    for (const e of semillaIncluida.ejercicios) {
      expect(PATRONES, e.id).toContain(e.patron);
      expect(TIPOS_CARGA, e.id).toContain(e.tipoCarga);
      expect(e.zonasCargadas.length, e.id).toBeGreaterThan(0);
      expect(e.musculosPrimarios.length, e.id).toBeGreaterThan(0);
      expect(e.instrucciones.length, e.id).toBeGreaterThan(30);
      for (const z of e.contraindicadoEn) expect(e.zonasCargadas, `${e.id} contraindicado en ${z}`).toContain(z);
      for (const x of [...e.progresion, ...e.regresion, ...e.sustitutos]) {
        expect(todos.has(x), `${e.id} → ${x}`).toBe(true);
        expect(x, `${e.id} se refiere a sí mismo`).not.toBe(e.id);
      }
    }
  });

  it('el catálogo cubre todos los patrones del balance semanal y las zonas prioritarias', () => {
    const patrones = new Set(semillaIncluida.ejercicios.map((e) => e.patron));
    for (const p of ['empuje horizontal', 'empuje vertical', 'tracción horizontal', 'tracción vertical', 'dominante de rodilla', 'bisagra de cadera', 'impacto', 'core']) {
      expect(patrones.has(p as never), p).toBe(true);
    }
    for (const z of ['z-rodilla', 'z-cadera', 'z-lumbar', 'z-hombro', 'z-tobillo']) {
      expect(semillaIncluida.ejercicios.filter((e) => e.zonasCargadas.includes(z)).length, z).toBeGreaterThanOrEqual(5);
    }
  });

  it('incluye el catálogo de prehab y sus rutinas, y la validación los revisa', () => {
    expect(semillaIncluida.movilidades.length).toBeGreaterThanOrEqual(50);
    expect(semillaIncluida.rutinasPrehab.length).toBeGreaterThanOrEqual(22);
    const rota = structuredClone(semillaIncluida);
    rota.rutinasPrehab[0].bloques[0].movilidadIds.push('mov-no-existe');
    expect(validarSemilla(rota).join('\n')).toMatch(/mov-no-existe no está en el catálogo/);
    const sinCategoria = structuredClone(semillaIncluida);
    (sinCategoria.movilidades[0] as { categoria: string }).categoria = 'estiramiento';
    expect(validarSemilla(sinCategoria).join('\n')).toMatch(/categoría inválida/);
  });

  it('todo el contenido generado por un modelo sigue en borrador', () => {
    for (const r of [...semillaIncluida.ejercicios, ...semillaIncluida.tests, ...semillaIncluida.aristas]) {
      expect(r.generadoPorModelo, r.id).toBe(true);
      expect(r.estado, r.id).toBe('borrador');
    }
  });

  it('se importa sin errores y es idempotente', async () => {
    const db = nuevaDB();
    await importarSemilla(db);
    await asegurarSemilla(db);
    await importarSemilla(db);
    expect(await db.ejercicios.count()).toBe(semillaIncluida.ejercicios.length);
    expect(await db.zonas.count()).toBe(15);
    expect(await db.tests.count()).toBe(8);
    expect(await db.movilidades.count()).toBe(semillaIncluida.movilidades.length);
    expect(await db.rutinasPrehab.count()).toBe(semillaIncluida.rutinasPrehab.length);
    expect(await db.reglas.count()).toBe(semillaIncluida.reglas.length);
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
  it('lo generado por un modelo no puede pasar a revisado sin contrastarlo', () => {
    expect(validarTrazabilidad({ ...base, generadoPorModelo: true })).not.toEqual([]);
    expect(validarTrazabilidad({ ...base, generadoPorModelo: false })).toEqual([]);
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

describe('batería de tests', () => {
  it('cada test tiene criterio estructurado, condiciones, demostración y trazabilidad de borrador', async () => {
    const { validarTests } = await import('./importar');
    expect(validarTests(semillaIncluida)).toEqual([]);
    for (const t of semillaIncluida.tests) {
      expect(t, t.id).toMatchObject({ estado: 'borrador', generadoPorModelo: true, fuente: 'por completar', aplicaA: 'general' });
      expect(t.condicionIds?.length, t.id).toBeGreaterThan(0);
      expect(t.demoId, t.id).toBeTruthy();
    }
  });
  it('la validación detecta criterios mal formados y condiciones que no existen', async () => {
    const { validarTests } = await import('./importar');
    const malo = { ...semillaIncluida.tests[0], criterios: [{ tipo: 'simetria', minPct: 0 }], condicionIds: ['inventada'] } as never;
    expect(validarTests({ ...semillaIncluida, tests: [malo] }).length).toBe(2);
  });
});

describe('ejecuciones alternativas del catálogo', () => {
  it('cada ejecución apunta a un principal que existe y no es a su vez ejecución de otro', async () => {
    const { validarEjecuciones } = await import('./importar');
    const ejercicios = (await import('./ejercicios.json')).default as unknown as Ejercicio[];
    expect(validarEjecuciones(ejercicios)).toEqual([]);
    const familias = new Set(ejercicios.filter((e) => e.ejecucionDe).map((e) => e.ejecucionDe));
    for (const id of ['ej-aperturas-posteriores', 'ej-hip-thrust', 'ej-peso-muerto-rumano', 'ej-press-pecho-maquina', 'ej-remo-polea']) {
      expect(familias.has(id), id).toBe(true);
    }
    expect(validarEjecuciones([{ ...ejercicios[0], ejecucionDe: 'no-existe' }])).toHaveLength(1);
  });
});
