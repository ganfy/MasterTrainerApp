import { describe, expect, it } from 'vitest';
import { aplicanA, ordenarPorUrgencia, validarConsideracion } from './consideraciones';
import { TIPOS_CONSIDERACION } from './listas';
import type { Consideracion } from './types';

const c = (parche: Partial<Consideracion>): Consideracion => ({
  id: 'x', tipo: 'principio', titulo: 'T', texto: '', condicionId: null, ejercicioIds: [], zonaIds: [], activa: true, creada: '2026-11-29T00:00:00.000Z', ...parche,
});
const prensa = { id: 'ej-prensa-piernas', zonasCargadas: ['z-rodilla', 'z-cadera'] };

describe('consideraciones: a qué ejercicios afectan', () => {
  it('afecta a los ejercicios que nombra', () => {
    expect(aplicanA(prensa, [c({ ejercicioIds: ['ej-prensa-piernas'] })])).toHaveLength(1);
    expect(aplicanA(prensa, [c({ ejercicioIds: ['ej-hip-thrust'] })])).toHaveLength(0);
  });

  it('sin ejercicios, afecta a los que cargan una de sus zonas', () => {
    expect(aplicanA(prensa, [c({ zonaIds: ['z-rodilla'] })])).toHaveLength(1);
    expect(aplicanA(prensa, [c({ zonaIds: ['z-hombro'] })])).toHaveLength(0);
  });

  it('si nombra ejercicios, la zona no cuenta: afecta solo a esos', () => {
    expect(aplicanA(prensa, [c({ ejercicioIds: ['ej-hip-thrust'], zonaIds: ['z-rodilla'] })])).toHaveLength(0);
  });

  it('una general (sin ejercicios ni zonas) no se pega a ninguna línea', () => {
    expect(aplicanA(prensa, [c({})])).toHaveLength(0);
  });

  it('una pausada no afecta', () => {
    expect(aplicanA(prensa, [c({ ejercicioIds: ['ej-prensa-piernas'], activa: false })])).toHaveLength(0);
  });
});

describe('consideraciones: orden y validación', () => {
  it('«No por ahora» va primero, luego rango, condición y principio', () => {
    const orden = ordenarPorUrgencia([
      c({ id: 'a', tipo: 'principio', titulo: 'A' }), c({ id: 'b', tipo: 'condicion', titulo: 'B' }),
      c({ id: 'c', tipo: 'rango', titulo: 'C' }), c({ id: 'd', tipo: 'restriccion', titulo: 'D', ejercicioIds: ['e'] }),
    ]);
    expect(orden.map((x) => x.tipo)).toEqual(['restriccion', 'rango', 'condicion', 'principio']);
  });

  it('pide título, tipo de la lista y, en «No por ahora», al menos un ejercicio', () => {
    expect(() => validarConsideracion(c({ titulo: '  ' }), TIPOS_CONSIDERACION)).toThrow(/título/);
    expect(() => validarConsideracion(c({ tipo: 'otro' as never }), TIPOS_CONSIDERACION)).toThrow(/Tipo/);
    expect(() => validarConsideracion(c({ tipo: 'restriccion' }), TIPOS_CONSIDERACION)).toThrow(/ejercicio/);
    expect(() => validarConsideracion(c({ tipo: 'restriccion', ejercicioIds: ['ej-sentadilla-goblet'] }), TIPOS_CONSIDERACION)).not.toThrow();
  });
});
