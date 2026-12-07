import { describe, expect, it } from 'vitest';
import { AJUSTES_INICIALES, consumoDe, kcalSemana, macrosDe, mediaAnotada, mediaPeso, tipoPorRutina, validarAjustes, type TipoDia } from './dieta';

describe('zigzag', () => {
  // Semana de Giulia: L pierna, M superior, X estabilidad, J superior + abs, V pierna, S impacto, D libre.
  const semana: TipoDia[] = ['alto', 'normal', 'normal', 'normal', 'alto', 'normal', 'bajo'];
  it('la semana suma siete veces la media', () => {
    const k = kcalSemana(semana, AJUSTES_INICIALES);
    expect(k[0]).toBe(2000);
    expect(k[6]).toBe(1650);
    expect(k.reduce((s, x) => s + x, 0)).toBeCloseTo(7 * 1800, -2);
  });
  it('sin días normales reparte la diferencia entre todos', () => {
    const k = kcalSemana(['alto', 'alto', 'alto', 'bajo', 'bajo', 'bajo', 'bajo'], AJUSTES_INICIALES);
    expect(k.reduce((s, x) => s + x, 0)).toBeCloseTo(7 * 1800, -2);
    expect(k[0]).toBeGreaterThan(k[3]);
  });
  it('todos normales = la media', () => {
    expect(kcalSemana(Array(7).fill('normal'), AJUSTES_INICIALES)).toEqual(Array(7).fill(1800));
  });
});

describe('macros', () => {
  it('los carbohidratos completan: 2000 kcal, 110 P, 60 G → 255 C', () => {
    expect(macrosDe(2000, AJUSTES_INICIALES)).toEqual({ proteina: 110, carbohidratos: 255, grasa: 60 });
  });
  it('nunca negativos', () => {
    expect(macrosDe(500, AJUSTES_INICIALES).carbohidratos).toBe(0);
  });
});

describe('tipo de día por la rutina', () => {
  it('pierna es alto; descanso o vacío es bajo; lo demás normal', () => {
    expect(tipoPorRutina({ titulo: 'Pierna', ejercicios: 6 })).toBe('alto');
    expect(tipoPorRutina({ titulo: 'Glúteo y femoral', ejercicios: 5 })).toBe('alto');
    expect(tipoPorRutina({ titulo: 'Descanso o caminata', ejercicios: 0 })).toBe('bajo');
    expect(tipoPorRutina(undefined)).toBe('bajo');
    expect(tipoPorRutina({ titulo: 'Superior + abs', ejercicios: 8 })).toBe('normal');
  });
});

describe('registro', () => {
  it('suma lo anotado; proteína null si nadie la puso', () => {
    expect(consumoDe([{ kcal: 500, proteina: 30 }, { kcal: 700, proteina: null }])).toEqual({ kcal: 1200, proteina: 30, entradas: 2 });
    expect(consumoDe([{ kcal: 500, proteina: null }]).proteina).toBeNull();
  });
  it('la media ignora los días sin registro', () => {
    const m = new Map([['2026-12-01', 1800], ['2026-12-02', 1900]]);
    expect(mediaAnotada(m, ['2026-12-01', '2026-12-02', '2026-12-03'])).toEqual({ media: 1850, dias: 2 });
    expect(mediaAnotada(new Map(), ['2026-12-01'])).toEqual({ media: null, dias: 0 });
  });
  it('media de peso de los últimos 7 días', () => {
    const p = [{ fecha: '2026-11-29', kg: 70 }, { fecha: '2026-12-01', kg: 60 }, { fecha: '2026-12-07', kg: 61 }];
    expect(mediaPeso(p, '2026-12-07')).toEqual({ kg: 60.5, n: 2 });
  });
  it('valida los ajustes', () => {
    expect(validarAjustes(AJUSTES_INICIALES)).toBeNull();
    expect(validarAjustes({ ...AJUSTES_INICIALES, mediaKcal: 500 })).not.toBeNull();
    expect(validarAjustes({ ...AJUSTES_INICIALES, mediaKcal: 1000, proteina: 200, grasa: 60 })).not.toBeNull();
  });
});
