import { describe, expect, it } from 'vitest';
import { alCruzar, caraDe, caraEnFigura } from './caraMano';
import { dibujoPropio } from './ejecucion';
import { calcular } from './figura';
import { GRUPOS_ENFOQUE } from './enfoques';
import { manoDe, manoSuelta, type Orientacion } from './manos';
import { vistasDeGuia } from './vistasGuia';

const O: Orientacion[] = ['prono', 'supino', 'neutro'];
const EJERCICIOS = GRUPOS_ENFOQUE.filter((g) => g.enfoques.some((e) => e.agarre && e.agarre.con !== 'suelo')).flatMap((g) => g.ejercicioIds);

describe('supino, prono y neutro no se confunden', () => {
  it('la palma solo se ve en supino, y el pulgar queda a cada lado', () => {
    const tiene = (o: Orientacion, t: string) => manoDe(o).some((c) => c.t === t);
    expect(tiene('supino', 'palma')).toBe(true);
    expect(tiene('prono', 'palma')).toBe(false);
    expect(tiene('prono', 'nudillo')).toBe(true);
    // Mano derecha con los dedos hacia arriba: en prono el pulgar va por dentro (izquierda) y en supino, por fuera.
    const x = (o: Orientacion) => { const n = [...manoDe(o).find((c) => c.t === 'pulgar')!.d.matchAll(/(-?[\d.]+),-?[\d.]+/g)].map((m) => +m[1]); return n.reduce((a, b) => a + b, 0) / n.length; };
    expect(x('prono')).toBeLessThan(-2);
    expect(x('supino')).toBeGreaterThan(2);
  });
  it.each(EJERCICIOS)('%s: en todas sus vistas, cada agarre enseña una cara distinta de la mano', (id) => {
    const d = dibujoPropio(id);
    expect(d, id).toBeDefined();
    for (const v of vistasDeGuia(d!)) {
      const caras = O.map((o) => caraEnFigura(o, v.escena.vista, !!v.escena.espalda, v.escena.poses));
      expect(new Set(caras).size, `${id} ${v.corto}: ${caras.join()}`).toBe(3);
    }
  });
  it('de lado: supino enseña el pulgar; prono, el meñique; neutro, el dorso', () => {
    const p = dibujoPropio('ej-curl-biceps')!.poses;
    expect(O.map((o) => caraEnFigura(o, 'lateral', false, p))).toEqual(['canto', 'neutro', 'prono']);
  });
  it('por encima de la cabeza, en prono se ve la palma de frente y el dorso por detrás', () => {
    const p = dibujoPropio('ej-press-hombro')!.poses;
    expect(caraEnFigura('prono', 'frontal', false, p)).toBe('supino');
    expect(caraEnFigura('prono', 'frontal', true, p)).toBe('prono');
  });
  it('la cara sale de hacia dónde miran la palma y el pulgar', () => {
    expect([caraDe(1, 0), caraDe(-1, 0), caraDe(0.1, 1), caraDe(0.1, -1)]).toEqual(['supino', 'prono', 'neutro', 'canto']);
  });
  it('la mano que va en el cuerpo no lleva los músculos del antebrazo', () => {
    for (const o of [...O, 'canto'] as const) {
      expect(manoSuelta(o).length).toBeLessThan(manoDe(o).length);
      for (const c of manoSuelta(o)) expect(c.d).not.toMatch(/NaN|Infinity/);
    }
  });
  it('al cruzar el brazo por delante, el pulgar sigue arriba en neutro y la palma sigue abajo en prono', () => {
    const p = dibujoPropio('ej-aperturas-posteriores-unilateral')!.poses, [ini, fin] = p.map((q) => calcular(q, 'frontal'));
    const cara = (o: Orientacion, e: typeof ini) => alCruzar(caraEnFigura(o, 'frontal', true, p), e, 0, p);
    expect([cara('neutro', ini), cara('neutro', fin)]).toEqual(['supino', 'prono']);
    expect([cara('prono', ini), cara('prono', fin)]).toEqual(['neutro', 'canto']);
  });
});
