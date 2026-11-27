import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import rutina from '../seed/rutina.json';
import { MUSCULOS, capasMusculares, recorteVertical, sinRegion, vistaPrincipal } from './musculos';

const porId = new Map(ejercicios.map((e) => [e.id, e]));

describe('mapa de músculos', () => {
  it('todo músculo de la semilla tiene región dibujada', () => {
    const nombres = [...new Set(ejercicios.flatMap((e) => [...e.musculosPrimarios, ...e.musculosSecundarios]))];
    expect(sinRegion(nombres)).toEqual([]);
  });

  it('cada región tiene formas finitas dentro de la silueta', () => {
    for (const [nombre, r] of Object.entries(MUSCULOS)) {
      expect(r.frente || r.espalda, nombre).toBeTruthy();
      for (const f of [...(r.frente ?? []), ...(r.espalda ?? [])]) {
        expect([f.x, f.y, f.rx, f.ry].every(Number.isFinite), nombre).toBe(true);
        expect(Math.abs(f.x) + f.rx, nombre).toBeLessThanOrEqual(56);
        expect(f.y - f.ry, nombre).toBeGreaterThanOrEqual(0);
        expect(f.y + f.ry, nombre).toBeLessThanOrEqual(298);
      }
    }
  });

  it('los músculos pares se dibujan a ambos lados', () => {
    const [c] = capasMusculares(['cuádriceps'], [], 'frente');
    expect(c.formas.map((f) => Math.sign(f.x)).sort()).toEqual([-1, 1]);
    const [abd] = capasMusculares(['abdominales'], [], 'frente');
    expect(abd.formas).toHaveLength(1);
  });

  it('«deltoides» es el hombro entero y el músculo en ambos niveles cuenta como principal', () => {
    const frente = capasMusculares(['deltoides'], [], 'frente').map((c) => c.nombre).sort();
    expect(frente).toEqual(['deltoides anterior', 'deltoides medio']);
    const espalda = capasMusculares(['deltoides'], [], 'espalda').map((c) => c.nombre).sort();
    expect(espalda).toEqual(['deltoides medio', 'deltoides posterior']);
    const capas = capasMusculares(['bíceps'], ['bíceps', 'braquial'], 'frente');
    expect(capas.map((c) => [c.nombre, c.nivel])).toEqual([['braquial', 'secundario'], ['bíceps', 'principal']]);
  });

  it('un músculo sin región no rompe el dibujo y se puede detectar', () => {
    expect(capasMusculares(['músculo inventado'], [], 'frente')).toEqual([]);
    expect(sinRegion(['músculo inventado', 'cuádriceps'])).toEqual(['músculo inventado']);
  });

  it('elige la vista y el tramo según el trabajo', () => {
    const e = (id: string) => porId.get(id)!;
    expect(vistaPrincipal(e('ej-hip-thrust').musculosPrimarios, e('ej-hip-thrust').musculosSecundarios)).toBe('espalda');
    expect(vistaPrincipal(e('ej-sentadilla-goblet').musculosPrimarios, e('ej-sentadilla-goblet').musculosSecundarios)).toBe('frente');
    const gluteo = capasMusculares(['glúteo mayor'], ['isquiotibiales'], 'espalda');
    expect(recorteVertical(gluteo)).toEqual({ y0: 118, y1: 298 });
    expect(recorteVertical(capasMusculares(['abdominales'], [], 'frente'))).toEqual({ y0: 0, y1: 182 });
    expect(recorteVertical(capasMusculares(['erectores espinales'], ['isquiotibiales'], 'espalda'))).toEqual({ y0: 0, y1: 300 });
    expect(recorteVertical([])).toEqual({ y0: 0, y1: 300 });
  });

  it('todo ejercicio de la rutina tiene músculos que mostrar', () => {
    const usados = new Set(rutina.dias.flatMap((d) => d.items).filter((i) => i.tipo === 'ejercicio').map((i) => i.refId));
    for (const id of usados) {
      const e = porId.get(id)!;
      const total = capasMusculares(e.musculosPrimarios, e.musculosSecundarios, 'frente').length
        + capasMusculares(e.musculosPrimarios, e.musculosSecundarios, 'espalda').length;
      expect(total, id).toBeGreaterThan(0);
    }
  });
});
