import { describe, expect, it } from 'vitest';
import { esExtraValido, MAX_EXTRAS, sonExtrasValidos, textoExtra } from './extras';
import { repsConDrops, volumenSerie } from './carga';
import { textoSerie } from '../db/semana';

describe('extras de una serie', () => {
  // Hip thrust del 2026-12-14: 10 reps + 10 pulsos + 10 s isométrico; luego 8; luego reps + isométrico; luego solo reps.
  const completa = { carga: 60, repeticiones: 10, extras: [{ tipo: 'pulsos' as const, cantidad: 10 }, { tipo: 'isometrico' as const, cantidad: 10 }] };
  it('el texto suma los extras con «+»', () => {
    expect(textoSerie(completa, 'repeticiones')).toBe('60 kg × 10 + 10 pulsos + 10 s isométrico');
    expect(textoSerie({ carga: 60, repeticiones: 10, extras: [{ tipo: 'isometrico', cantidad: 10 }] }, 'repeticiones')).toBe('60 kg × 10 + 10 s isométrico');
    expect(textoSerie({ carga: 60, repeticiones: 10, extras: [] }, 'repeticiones')).toBe('60 kg × 10');
    expect(textoSerie({ carga: 60, repeticiones: 10 }, 'repeticiones')).toBe('60 kg × 10');
  });
  it('con dropset, los extras van antes del drop', () => {
    expect(textoSerie({ ...completa, drops: [{ carga: 40, repeticiones: 8 }] }, 'repeticiones'))
      .toBe('60 kg × 10 + 10 pulsos + 10 s isométrico ↘ 40 × 8');
  });
  it('no suman al volumen ni a las repeticiones', () => {
    expect(volumenSerie(completa)).toBe(600);
    expect(repsConDrops(completa)).toBe(10);
  });
  it('validación', () => {
    expect(esExtraValido({ tipo: 'pulsos', cantidad: 10 })).toBe(true);
    expect(esExtraValido({ tipo: 'isometrico', cantidad: 0 })).toBe(false);
    expect(esExtraValido({ tipo: 'otro', cantidad: 5 })).toBe(false);
    expect(esExtraValido({ tipo: 'pulsos', cantidad: 2.5 })).toBe(false);
    expect(sonExtrasValidos(completa.extras)).toBe(true);
    expect(sonExtrasValidos(Array.from({ length: MAX_EXTRAS + 1 }, () => ({ tipo: 'pulsos', cantidad: 5 })))).toBe(false);
    expect(textoExtra({ tipo: 'pulsos', cantidad: 8 })).toBe('8 pulsos');
  });
});
