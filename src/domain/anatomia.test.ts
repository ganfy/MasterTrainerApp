import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import rutina from '../seed/rutina.json';
import zonas from '../seed/zonas.json';
import { CAPAS, EJE_X, MUSCULOS, PAR, TAMANO, VISTAS, ZONAS_DIBUJO, caja, recorte, resaltar, sinRegion, vistaPrincipal, type Vista } from './anatomia';

const porId = new Map(ejercicios.map((e) => [e.id, e]));

/** Músculos que el atlas no dibuja (se avisa en la guía en vez de inventar una región). */
const SIN_DIBUJO = ['rotadores externos de cadera'];

/** Ancho y alto de un WebP con transparencia (contenedor VP8X). */
function medidaWebp(ruta: string): { ancho: number; alto: number } {
  const b = readFileSync(ruta);
  expect(b.toString('ascii', 0, 4)).toBe('RIFF');
  expect(b.toString('ascii', 8, 12)).toBe('WEBP');
  expect(b.toString('ascii', 12, 16)).toBe('VP8X');
  return { ancho: b.readUIntLE(24, 3) + 1, alto: b.readUIntLE(27, 3) + 1 };
}

describe('figura anatómica (atlas)', () => {
  it('cada vista tiene sus dos imágenes (color y gris) al doble del tamaño del lienzo', () => {
    for (const vista of VISTAS) {
      for (const sufijo of ['', '-gris']) {
        const ruta = `src/assets/atlas/${vista}${sufijo}.webp`;
        const m = medidaWebp(ruta);
        expect(m, ruta).toEqual({ ancho: TAMANO[vista].ancho * 2, alto: TAMANO[vista].alto * 2 });
        expect(readFileSync(ruta).length, ruta).toBeLessThan(80_000);
      }
    }
  });

  it('los trazos de los músculos son cerrados, finitos y caben en el lienzo de su vista', () => {
    for (const vista of VISTAS) {
      const { ancho, alto } = TAMANO[vista];
      expect(CAPAS[vista].length).toBeGreaterThan(10);
      for (const c of CAPAS[vista]) {
        expect(c.d.startsWith('M'), c.musculo).toBe(true);
        expect(c.d.endsWith('Z'), c.musculo).toBe(true);
        expect(c.d, c.musculo).not.toMatch(/NaN|undefined|Infinity/);
        expect(c.d, c.musculo).toMatch(/^[MLZ0-9.,\-]+$/);
        const n = (c.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        expect(n.length % 2, c.musculo).toBe(0);
        for (let i = 0; i < n.length; i += 2) {
          expect(n[i], c.musculo).toBeGreaterThanOrEqual(0);
          expect(n[i], c.musculo).toBeLessThanOrEqual(ancho);
          expect(n[i + 1], c.musculo).toBeGreaterThanOrEqual(0);
          expect(n[i + 1], c.musculo).toBeLessThanOrEqual(alto);
        }
        // La caja envolvente describe el trazo.
        const xs = n.filter((_, i) => i % 2 === 0);
        const ys = n.filter((_, i) => i % 2 === 1);
        expect(c.caja.x0).toBeCloseTo(Math.min(...xs), 0);
        expect(c.caja.x1).toBeCloseTo(Math.max(...xs), 0);
        expect(c.caja.y0).toBeCloseTo(Math.min(...ys), 0);
        expect(c.caja.y1).toBeCloseTo(Math.max(...ys), 0);
      }
    }
  });

  it('no hay dos regiones con el mismo nombre en una vista', () => {
    for (const vista of VISTAS) {
      const nombres = CAPAS[vista].map((c) => c.musculo);
      expect(new Set(nombres).size).toBe(nombres.length);
    }
  });

  it('todo músculo de la semilla tiene región dibujada, salvo los que se avisan expresamente', () => {
    const nombres = [...new Set(ejercicios.flatMap((e) => [...e.musculosPrimarios, ...e.musculosSecundarios]))];
    expect(sinRegion(nombres).sort()).toEqual(SIN_DIBUJO.filter((m) => nombres.includes(m)).sort());
  });

  it('cada zona de la semilla se puede dibujar en alguna vista, y no hay zonas inventadas', () => {
    const ids = new Set(zonas.map((z) => z.id));
    const dibujadas = new Set(VISTAS.flatMap((v) => ZONAS_DIBUJO[v].map((z) => z.id)));
    for (const id of ids) expect(dibujadas.has(id), id).toBe(true);
    for (const id of dibujadas) expect(ids.has(id), id).toBe(true);
  });

  it('las zonas caen dentro del lienzo y las pares tienen un lado de cada lado del eje', () => {
    for (const v of VISTAS) {
      const { ancho, alto } = TAMANO[v];
      for (const z of ZONAS_DIBUJO[v]) {
        expect(z.formas.length, z.id).toBeGreaterThan(0);
        for (const f of z.formas) {
          const rx = f.tipo === 'c' ? f.r : f.rx;
          const ry = f.tipo === 'c' ? f.r : f.ry;
          expect(f.x - rx, z.id).toBeGreaterThanOrEqual(0);
          expect(f.x + rx, z.id).toBeLessThanOrEqual(ancho);
          expect(f.y - ry, z.id).toBeGreaterThanOrEqual(0);
          expect(f.y + ry, z.id).toBeLessThanOrEqual(alto);
        }
        if (z.formas.length === 2) {
          const [a, b] = z.formas;
          expect(Math.min(a.x, b.x), z.id).toBeLessThan(EJE_X[v]);
          expect(Math.max(a.x, b.x), z.id).toBeGreaterThan(EJE_X[v]);
        }
      }
    }
  });

  it('las dos vistas caben una junto a la otra en el lienzo del par', () => {
    for (const v of VISTAS) {
      expect(PAR.x[v] + TAMANO[v].ancho).toBeLessThanOrEqual(PAR.ancho);
      expect(TAMANO[v].alto).toBeLessThan(PAR.rotuloY);
    }
    expect(PAR.x.frente + TAMANO.frente.ancho).toBeLessThanOrEqual(PAR.x.espalda);
    expect(PAR.rotuloY).toBeLessThan(PAR.alto);
  });

  it('«deltoides» es el hombro entero y el músculo en ambos niveles cuenta como principal', () => {
    expect(Object.keys(resaltar(['deltoides'], [])).sort()).toEqual(['deltoides anterior', 'deltoides medio', 'deltoides posterior']);
    expect(resaltar(['bíceps'], ['bíceps', 'braquial'])).toEqual({ braquial: 'secundario', 'bíceps': 'principal' });
  });

  it('un músculo sin región no rompe el dibujo y se puede detectar', () => {
    expect(resaltar(['músculo inventado'], [])).toEqual({});
    expect(sinRegion(['músculo inventado', 'cuádriceps', 'músculo inventado'])).toEqual(['músculo inventado']);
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
      const { ancho, alto } = TAMANO[vista];
      const r = recorte(vista, res);
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(ancho + 1e-9);
      expect(r.y + r.h).toBeLessThanOrEqual(alto + 1e-9);
      expect(r.h).toBeGreaterThanOrEqual(112 - 1e-9);
      expect(r.h).toBeLessThanOrEqual(235 + 1e-9);
      expect(r.w / r.h).toBeGreaterThanOrEqual(0.69);
      // Lo principal queda dentro del recorte.
      const c = caja(CAPAS[vista].filter((k) => res[k.musculo] === 'principal'))!;
      expect(c.y0).toBeGreaterThanOrEqual(r.y - 1e-9);
      expect(c.y1).toBeLessThanOrEqual(r.y + r.h + 1e-9);
    }
    expect(recorte('frente', {})).toEqual({ x: 0, y: 0, w: TAMANO.frente.ancho, h: TAMANO.frente.alto });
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
