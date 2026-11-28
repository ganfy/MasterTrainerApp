import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import rutina from '../seed/rutina.json';
import zonas from '../seed/zonas.json';
import {
  ALTO, ANCHO, CAPAS, MUSCULOS, SILUETA, ZONAS_DIBUJO, caja, contornos, curva, recorte, resaltar, sinRegion, trazos, vistaPrincipal,
  type Vista,
} from './anatomia';

const porId = new Map(ejercicios.map((e) => [e.id, e]));
const VISTAS: Vista[] = ['frente', 'espalda'];

describe('figura anatómica', () => {
  it('todo músculo de la semilla tiene región dibujada', () => {
    const nombres = [...new Set(ejercicios.flatMap((e) => [...e.musculosPrimarios, ...e.musculosSecundarios]))];
    expect(sinRegion(nombres)).toEqual([]);
  });

  it('todas las formas son finitas y caben en el lienzo', () => {
    for (const vista of VISTAS) {
      const partes = [...SILUETA[vista], ...CAPAS[vista].flatMap((c) => c.partes)];
      for (const p of partes) {
        for (const cont of contornos(p)) {
          for (const [x, y] of cont) {
            expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(ANCHO);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThanOrEqual(ALTO);
          }
        }
      }
    }
  });

  it('las curvas son trazos cerrados válidos', () => {
    for (const vista of VISTAS) {
      for (const p of [...SILUETA[vista], ...CAPAS[vista].flatMap((c) => c.partes)]) {
        for (const d of trazos(p)) {
          expect(d.startsWith('M')).toBe(true);
          expect(d.endsWith('Z')).toBe(true);
          expect(d).not.toMatch(/NaN|undefined/);
        }
      }
    }
    expect(curva([[0, 0], [1, 1]])).toBe('');
  });

  it('las partes pares se reflejan a ambos lados del eje', () => {
    for (const vista of VISTAS) {
      for (const c of CAPAS[vista]) {
        for (const p of c.partes) {
          if (p.tipo !== 'par') continue;
          const [izq, der] = contornos(p);
          expect(izq.length).toBe(der.length);
          const cx = (a: number[][]) => a.reduce((s, q) => s + q[0], 0) / a.length;
          expect(cx(izq) + cx(der)).toBeCloseTo(ANCHO, 5);
        }
      }
    }
    // El abdomen y los demás son pares; las formas centrales (cabeza, cuello, torso) abarcan el eje.
    const b = caja(SILUETA.frente.filter((p) => p.tipo === 'centro'))!;
    expect(b.x0 + b.x1).toBeCloseTo(ANCHO, 5);
  });

  it('cada zona de la semilla se puede dibujar en alguna vista, y no hay zonas inventadas', () => {
    const ids = new Set(zonas.map((z) => z.id));
    const dibujadas = new Set(VISTAS.flatMap((v) => ZONAS_DIBUJO[v].map((z) => z.id)));
    for (const id of ids) expect(dibujadas.has(id), id).toBe(true);
    for (const id of dibujadas) expect(ids.has(id), id).toBe(true);
  });

  it('las zonas caen dentro del lienzo', () => {
    for (const v of VISTAS) {
      for (const z of ZONAS_DIBUJO[v]) {
        for (const f of z.formas) {
          const rx = f.tipo === 'c' ? f.r : f.rx;
          const ry = f.tipo === 'c' ? f.r : f.ry;
          expect(f.x - rx, z.id).toBeGreaterThanOrEqual(0);
          expect(f.x + rx, z.id).toBeLessThanOrEqual(ANCHO);
          expect(f.y - ry, z.id).toBeGreaterThanOrEqual(0);
          expect(f.y + ry, z.id).toBeLessThanOrEqual(ALTO);
        }
      }
    }
  });

  it('«deltoides» es el hombro entero y el músculo en ambos niveles cuenta como principal', () => {
    expect(Object.keys(resaltar(['deltoides'], [])).sort()).toEqual(['deltoides anterior', 'deltoides medio', 'deltoides posterior']);
    expect(resaltar(['bíceps'], ['bíceps', 'braquial'])).toEqual({ braquial: 'secundario', 'bíceps': 'principal' });
  });

  it('un músculo sin región no rompe el dibujo y se puede detectar', () => {
    expect(resaltar(['músculo inventado'], [])).toEqual({});
    expect(sinRegion(['músculo inventado', 'cuádriceps'])).toEqual(['músculo inventado']);
  });

  it('elige la vista donde más se nota el trabajo', () => {
    const e = (id: string) => porId.get(id)!;
    const vista = (id: string) => vistaPrincipal(resaltar(e(id).musculosPrimarios, e(id).musculosSecundarios));
    expect(vista('ej-hip-thrust')).toBe('espalda');
    expect(vista('ej-sentadilla-goblet')).toBe('frente');
  });

  it('el recorte de la miniatura cabe en el lienzo y tiene un tamaño razonable', () => {
    const casos: Array<[Vista, Record<string, 'principal' | 'secundario'>]> = [
      ['espalda', resaltar(['glúteo mayor'], ['isquiotibiales'])],
      ['frente', resaltar(['abdominales'], [])],
      ['espalda', resaltar(['erectores espinales'], ['isquiotibiales', 'gemelos'])],
      ['frente', resaltar(['cuádriceps'], ['glúteo mayor'])],
      ['espalda', resaltar(['gemelos'], [])],
      ['frente', resaltar(['deltoides'], ['tríceps'])],
    ];
    for (const [vista, res] of casos) {
      const r = recorte(vista, res);
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(ANCHO + 1e-9);
      expect(r.y + r.h).toBeLessThanOrEqual(ALTO + 1e-9);
      expect(r.h).toBeGreaterThanOrEqual(120);
      expect(r.h).toBeLessThanOrEqual(250);
      expect(r.w / r.h).toBeGreaterThanOrEqual(0.69);
      // Lo principal queda dentro del recorte.
      const c = caja(CAPAS[vista].filter((k) => k.musculo && res[k.musculo] === 'principal').flatMap((k) => k.partes))!;
      expect(c.y0).toBeGreaterThanOrEqual(r.y - 1e-9);
      expect(c.y1).toBeLessThanOrEqual(r.y + r.h + 1e-9);
    }
    expect(recorte('frente', {})).toEqual({ x: 0, y: 0, w: ANCHO, h: ALTO });
  });

  it('todo ejercicio de la rutina tiene músculos que mostrar', () => {
    const usados = new Set(rutina.dias.flatMap((d) => d.items).filter((i) => i.tipo === 'ejercicio').map((i) => i.refId));
    for (const id of usados) {
      const e = porId.get(id)!;
      expect(Object.keys(resaltar(e.musculosPrimarios, e.musculosSecundarios)).length, id).toBeGreaterThan(0);
    }
  });

  it('cada músculo dibujado está en alguna vista', () => {
    for (const [nombre, r] of Object.entries(MUSCULOS)) expect(r.frente || r.espalda, nombre).toBeTruthy();
  });
});
