import { describe, expect, it } from 'vitest';
import { FORMA_TOTAL, cuentaDe, encabezadoKg, esFormaValida, etiquetaForma, kgTotales, sufijoKg, textoTotal, totalDe, type FormaCarga } from './carga';

const lado20: FormaCarga = { modo: 'lado', cuantas: 1, base: 20 };
const ladoSinBase: FormaCarga = { modo: 'lado', cuantas: 1, base: null };
const dos: FormaCarga = { modo: 'unidad', cuantas: 2, base: 0 };

describe('total de una serie', () => {
  it('discos por lado con barra: 20 + 2 × 40 = 100', () => {
    expect(totalDe(40, lado20)).toEqual({ kg: 100, enUnidad: 100, faltaBase: false });
    expect(cuentaDe(40, lado20)).toBe('20 + 2 × 40');
    expect(textoTotal(40, lado20)).toBe('100 kg');
  });
  it('por lado sin la base del trineo: avisa que falta', () => {
    expect(totalDe(40, ladoSinBase)).toEqual({ kg: 80, enUnidad: 80, faltaBase: true });
    expect(textoTotal(40, ladoSinBase)).toBe('80 kg + base');
    expect(cuentaDe(40, ladoSinBase)).toBe('2 × 40 + base');
  });
  it('dos mancuernas de 8 = 16; una = 8', () => {
    expect(totalDe(8, dos).kg).toBe(16);
    expect(totalDe(8, { ...dos, cuantas: 1 }).kg).toBe(8);
  });
  it('total: lo anotado es lo movido (y las series antiguas, sin forma, igual)', () => {
    expect(totalDe(10, FORMA_TOTAL).kg).toBe(10);
    expect(kgTotales({ carga: 12.5 })).toBe(12.5);
    expect(kgTotales({ carga: 40, forma: lado20 })).toBe(100);
  });
  it('decimales sin ruido', () => {
    expect(totalDe(2.3, { modo: 'lado', cuantas: 1, base: 7.5 }).kg).toBe(12.1);
  });
});

describe('textos', () => {
  it('cabecera y sufijo según lo que se escribe', () => {
    expect(encabezadoKg(lado20)).toBe('kg/lado');
    expect(encabezadoKg(dos)).toBe('kg c/u');
    expect(encabezadoKg(FORMA_TOTAL)).toBe('kg');
    expect(sufijoKg(undefined)).toBe('kg');
  });
  it('etiqueta del botón', () => {
    expect(etiquetaForma(lado20)).toBe('Por lado · base 20');
    expect(etiquetaForma(ladoSinBase)).toBe('Por lado · falta la base');
    expect(etiquetaForma(dos)).toBe('2 mancuernas');
    expect(etiquetaForma(FORMA_TOTAL)).toBe('Total');
  });
  it('valida la forma', () => {
    expect(esFormaValida(lado20)).toBe(true);
    expect(esFormaValida({ modo: 'lado', cuantas: 3, base: 0 })).toBe(false);
    expect(esFormaValida({ modo: 'x', cuantas: 1, base: 0 })).toBe(false);
    expect(esFormaValida({ modo: 'total', cuantas: 1, base: -1 })).toBe(false);
  });
});
