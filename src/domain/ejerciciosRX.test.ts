import { describe, expect, it } from 'vitest';
import { EJERCICIOS_RX } from './ejerciciosRX';
import { TESTS_RX, esqueletoRX, leerRX, regionRX } from './testsRX';
import { desviacion, flexionRodilla } from './huesos/regiones';

const TODOS = [...EJERCICIOS_RX, ...TESTS_RX];

describe('rayos X', () => {
  it('cada estructura numerada existe en el dibujo y cada proceso tiene su efecto', () => {
    for (const t of EJERCICIOS_RX) for (const s of t.estados) for (const k of [0, 0.5, 1]) {
      const r = regionRX(t, s, k)!;
      const ids = new Set(r.formas.map((f) => f.id));
      for (const x of t.estructuras) expect(ids.has(x.piezas[0]), `${t.testId}: ${x.nombre}`).toBe(true);
      for (const f of r.formas) expect(f.d, `${t.testId} ${f.id}`).not.toMatch(/NaN|Infinity/);
      for (const p of s.procesos ?? []) expect(r.efectos.some((e) => e.id === p.efecto), `${t.testId}: ${p.efecto}`).toBe(true);
    }
  });

  it('las marcas del final coinciden con lo que dice cada forma de hacerlo', () => {
    for (const t of TODOS) for (const s of t.estados) {
      const mal = leerRX(t, s, 1).flatMap((l, i) => (l.activa && !l.ok ? [i] : []));
      expect(mal, `${t.testId} ${s.id}`).toEqual(s.viola ?? []);
    }
  });

  it('todos citan sus fuentes y dicen hasta dónde llega la evidencia', () => {
    for (const t of EJERCICIOS_RX) { expect(t.fuentes.length).toBeGreaterThan(0); expect(t.certeza).toBeDefined(); }
  });

  it('la extensión recomendada para en 45° y la muñeca recomendada va recta', () => {
    const de = (id: string) => EJERCICIOS_RX.find((t) => t.testId === id)!;
    const ext = de('ej-extension-cuadriceps'), mar = de('ej-curl-martillo');
    expect(flexionRodilla(esqueletoRX(ext, ext.estados[0], 1))).toBeCloseTo(45, 0);
    expect(desviacion(esqueletoRX(mar, mar.estados[0], 0.5))).toBeCloseTo(0, 1);
    expect(desviacion(esqueletoRX(mar, mar.estados[1], 1))).toBeLessThan(-20);
  });
});
