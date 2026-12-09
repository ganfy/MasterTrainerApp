import { describe, expect, it } from 'vitest';
import {
  encabezadoKg, esDropValido, esFormaValida, etiquetaForma, formaLimpia, kgTotales, mismaForma, repsConDrops, sufijoKg, textoTotal,
  totalDe, volumenSerie, type FormaCarga,
} from './carga';
import { textoSerie } from '../db/semana';
import { kgParaSL } from './fuerza';

const lb: FormaCarga = { modo: 'total', cuantas: 1, base: 0, unidad: 'lb' };
const ladoLb: FormaCarga = { modo: 'lado', cuantas: 1, base: 45, unidad: 'lb' };

describe('peso en libras', () => {
  it('lo anotado en lb se pasa a kilos para las cuentas', () => {
    expect(totalDe(100, lb)).toEqual({ kg: 45.4, enUnidad: 100, faltaBase: false });
    expect(kgTotales({ carga: 100, forma: lb })).toBe(45.4);
    // Barra de 45 lb + 2 × 45 lb = 135 lb = 61.2 kg
    expect(totalDe(45, ladoLb).kg).toBe(61.2);
    expect(textoTotal(45, ladoLb)).toBe('135 lb (61.2 kg)');
  });
  it('la cabecera y los resúmenes dicen lb', () => {
    expect(encabezadoKg(lb)).toBe('lb');
    expect(encabezadoKg(ladoLb)).toBe('lb/lado');
    expect(sufijoKg(lb)).toBe('lb');
    expect(etiquetaForma(lb)).toBe('Total · lb');
    expect(textoSerie({ carga: 50, repeticiones: 12, forma: lb }, 'repeticiones')).toBe('50 lb × 12');
  });
  it('una forma sin unidad es en kilos, como las anteriores', () => {
    const viejo: FormaCarga = { modo: 'total', cuantas: 1, base: 0 };
    expect(mismaForma(viejo, { ...viejo, unidad: 'kg' })).toBe(true);
    expect(mismaForma(viejo, lb)).toBe(false);
    expect(formaLimpia(viejo)).toEqual({ ...viejo, unidad: 'kg' });
    expect(esFormaValida({ ...viejo, unidad: 'stone' })).toBe(false);
  });
  it('Strength Level recibe kilos aunque se anote en libras', () => {
    expect(kgParaSL({ carga: 100, repeticiones: 10, forma: lb }, 0)).toBe(45.4);
  });
});

describe('dropsets', () => {
  const s = { carga: 40, repeticiones: 10, forma: null, drops: [{ carga: 30, repeticiones: 8 }, { carga: 20, repeticiones: 6 }] };
  it('el volumen suma los tramos con la misma forma', () => {
    expect(volumenSerie(s)).toBe(40 * 10 + 30 * 8 + 20 * 6);
    expect(volumenSerie({ ...s, forma: { modo: 'lado', cuantas: 1, base: 20 } })).toBe(100 * 10 + 80 * 8 + 60 * 6);
    expect(repsConDrops(s)).toBe(24);
  });
  it('el texto de la serie enseña los tramos', () => {
    expect(textoSerie(s, 'repeticiones')).toBe('40 kg × 10 ↘ 30 × 8 ↘ 20 × 6');
  });
  it('un drop necesita peso y al menos una repetición', () => {
    expect(esDropValido({ carga: 30, repeticiones: 8 })).toBe(true);
    expect(esDropValido({ carga: -1, repeticiones: 8 })).toBe(false);
    expect(esDropValido({ carga: 30, repeticiones: 0 })).toBe(false);
  });
});
