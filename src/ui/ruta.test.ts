import { describe, expect, it } from 'vitest';
import { hashDe, parseRuta } from './ruta';
import { ZONAS } from './Menu';

describe('rutas', () => {
  it('lee el hash y vuelve al menú si no lo entiende', () => {
    expect(parseRuta('')).toEqual({ zona: 'menu' });
    expect(parseRuta('#/')).toEqual({ zona: 'menu' });
    expect(parseRuta('#/hipotesis')).toEqual({ zona: 'menu' });
    expect(parseRuta('#/patrones')).toEqual({ zona: 'patrones' });
    expect(parseRuta('#/datos')).toEqual({ zona: 'datos' });
    expect(parseRuta('#/dieta')).toEqual({ zona: 'dieta' });
    expect(parseRuta('#/social')).toEqual({ zona: 'social' });
    expect(parseRuta('#/consideraciones')).toEqual({ zona: 'consideraciones' });
    expect(parseRuta('#/entrenamiento/rutinas')).toEqual({ zona: 'entrenamiento', pestaña: 'rutinas' });
    expect(parseRuta('#/molestias')).toEqual({ zona: 'molestias' });
    expect(parseRuta('#/entrenamiento')).toEqual({ zona: 'entrenamiento', pestaña: 'semana' });
    expect(parseRuta('#/entrenamiento/historial')).toEqual({ zona: 'entrenamiento', pestaña: 'historial' });
    expect(parseRuta('#/entrenamiento/otra')).toEqual({ zona: 'entrenamiento', pestaña: 'semana' });
    // La antigua pestaña «Libre» lleva a la semana, donde ahora se añaden ejercicios a cualquier día.
    expect(parseRuta('#/entrenamiento/libre')).toEqual({ zona: 'entrenamiento', pestaña: 'semana' });
    expect(parseRuta('#/prehab')).toEqual({ zona: 'prehab', pestaña: 'rutinas' });
    expect(parseRuta('#/prehab/catalogo')).toEqual({ zona: 'prehab', pestaña: 'catalogo' });
    expect(parseRuta('#/prehab/otra')).toEqual({ zona: 'prehab', pestaña: 'rutinas' });
  });

  it('ida y vuelta entre ruta y hash', () => {
    for (const r of [{ zona: 'menu' }, { zona: 'datos' }, { zona: 'molestias' }, { zona: 'entrenamiento', pestaña: 'rutinas' }, { zona: 'consideraciones' }, { zona: 'prehab', pestaña: 'rutinas' }, { zona: 'prehab', pestaña: 'catalogo' }] as const) {
      expect(parseRuta(hashDe(r))).toEqual(r);
    }
  });
});

describe('menú', () => {
  it('las zonas activas llevan a una ruta y las demás quedan en construcción', () => {
    const activas = ZONAS.filter((z) => z.ruta).map((z) => z.id);
    expect(activas).toEqual(['entrenamiento', 'prehab', 'molestias', 'dieta', 'social', 'patrones', 'consideraciones', 'tests', 'datos']);
    expect(ZONAS.filter((z) => !z.ruta).map((z) => z.titulo)).toEqual(['Hipótesis']);
    expect(new Set(ZONAS.map((z) => z.id)).size).toBe(ZONAS.length);
  });
});

describe('ruta de tests', () => {
  it('lista y ficha de un test, ida y vuelta', () => {
    expect(parseRuta('#/tests')).toEqual({ zona: 'tests', testId: null });
    expect(parseRuta('#/tests/te-wall-angel')).toEqual({ zona: 'tests', testId: 'te-wall-angel' });
    expect(hashDe({ zona: 'tests', testId: 'te-wall-angel' })).toBe('#/tests/te-wall-angel');
    expect(hashDe({ zona: 'tests', testId: null })).toBe('#/tests');
  });
  it('un id raro no se usa', () => {
    expect(parseRuta('#/tests/<script>')).toEqual({ zona: 'tests', testId: null });
  });
});
