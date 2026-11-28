import { describe, expect, it } from 'vitest';
import aristasJson from '../seed/aristas.json';
import ejerciciosJson from '../seed/ejercicios.json';
import reglasJson from '../seed/reglas.json';
import zonasJson from '../seed/zonas.json';
import { detectarPatrones } from './patrones';
import {
  ID_REGLA_RECOMENDACIONES, RECOMENDACIONES_POR_DEFECTO, alternativasDeEquipo, alternativasParaPatron, equipoQueFalta, equipoUsado,
  parametrosRecomendaciones, personalizar, type ContextoPersonal,
} from './recomendaciones';
import { ordenarPorSimilitud } from './similitud';
import type { Arista, Ejercicio, Molestia, Regla, Serie, Sesion, Zona } from './types';

const zonas = zonasJson as Zona[];
const ejercicios = ejerciciosJson as unknown as Ejercicio[];
const aristas = aristasJson as unknown as Arista[];
const reglas = reglasJson as unknown as Regla[];
const ej = (id: string) => ejercicios.find((e) => e.id === id)!;

const AHORA = new Date('2026-11-28T12:00:00Z');
const H = 3_600_000;
const haceDias = (d: number) => new Date(AHORA.getTime() - d * 24 * H).toISOString();
let n = 0;
const sesion = (d: number, ids: string[]): Sesion => ({
  id: `s${++n}`, fecha: haceDias(d).slice(0, 10), inicio: haceDias(d), fin: null, duracionMin: 60, rpeGlobal: null,
  ejercicioIds: ids, movilidadIds: [], sustituciones: {},
});
const molestia = (s: Sesion, zonaId: string, intensidad: number, ejercicioId: string | null = null): Molestia => ({
  id: `m${++n}`, fecha: new Date(new Date(s.inicio).getTime() + 2 * H).toISOString(), zonaId, lado: 'central', intensidad,
  cualidad: null, momento: null, empeoraCon: [], aliviaCon: [], sesionId: s.id, ejercicioId,
});

const BUL = 'ej-sentadilla-bulgara';
const TOL = 'ej-sentadilla-goblet';
const PRENSA = 'ej-prensa-trineo';

/** Búlgara coincide con molestias de rodilla; la goblet se hizo cuatro veces con «sin molestia» en rodilla; prensa también carga rodilla, sin historial. */
function contexto(): ContextoPersonal {
  const sesiones: Sesion[] = [];
  const molestias: Molestia[] = [];
  const series: Serie[] = [];
  [40, 33, 26, 19, 12].forEach((d, i) => {
    const s = sesion(d, [BUL]);
    sesiones.push(s);
    molestias.push(molestia(s, 'z-rodilla', i === 2 ? 0 : 4, BUL));
  });
  [38, 31, 24, 17, 10].forEach((d, i) => {
    const s = sesion(d, [TOL, 'ej-jalon']);
    sesiones.push(s);
    series.push({ id: `r${++n}`, sesionId: s.id, ejercicioId: TOL, orden: 1, lado: 'ambos' as Serie['lado'], repeticiones: 10, carga: 40 + i * 5, rpe: null });
    if (i < 4) molestias.push(molestia(s, 'z-rodilla', 0, TOL));
  });
  const patrones = detectarPatrones({ sesiones, series, molestias, ejercicios, zonas, aristas, reglas, ahora: AHORA }).patrones;
  return { reglas, ejercicios, zonas, sesiones, series, molestias, patrones, ahora: AHORA };
}

describe('recomendaciones personalizadas', () => {
  it('la regla está en el catálogo, en borrador, y coincide con los valores por defecto', () => {
    expect(reglas.find((r) => r.id === ID_REGLA_RECOMENDACIONES)?.estado).toBe('borrador');
    expect(parametrosRecomendaciones(reglas)).toEqual(RECOMENDACIONES_POR_DEFECTO);
    expect(parametrosRecomendaciones([])).toEqual(RECOMENDACIONES_POR_DEFECTO);
  });

  it('entiende el equipo del catálogo: opcional, alternativas y plurales', () => {
    expect(alternativasDeEquipo('mancuernas opcionales')).toBeNull();
    expect(alternativasDeEquipo('cajón o banco')).toEqual(['cajon', 'banco']);
    expect(alternativasDeEquipo('Mancuernas')).toEqual(['mancuerna']);
    const usado = equipoUsado(ejercicios, [BUL]);
    expect(equipoQueFalta(ej('ej-sentadilla-goblet'), usado)).toEqual([]);
    expect(equipoQueFalta(ej('ej-jalon'), usado)).toEqual(['polea alta']);
  });

  it('al reemplazar un ejercicio con patrón, sube lo que no carga la zona o la tolera, y baja lo que la carga', () => {
    const ctx = contexto();
    expect(ctx.patrones.some((p) => p.ejercicioId === BUL && p.zonaId === 'z-rodilla')).toBe(true);
    const parecidos = ordenarPorSimilitud(ej(BUL), ejercicios, { zonas });
    const rec = personalizar(ej(BUL), parecidos, ctx);
    const r = (id: string) => rec.find((x) => x.ejercicio.id === id)!;
    const antes = (id: string) => parecidos.find((x) => x.ejercicio.id === id)!.puntaje;

    // Goblet: carga rodilla, pero 4 sesiones sin molestia, y ya la hace.
    expect(r(TOL).puntaje).toBeGreaterThan(antes(TOL));
    expect(r(TOL).razones.join(' ')).toContain('historial limpio: 4 sesiones sin molestia');
    expect(r(TOL).razones.join(' ')).toContain('Ya lo haces: 5 sesiones');
    expect(r(TOL).historial?.ultimaSerie).toEqual({ carga: 60, repeticiones: 10 });
    // Prensa: carga rodilla sin historial.
    expect(r(PRENSA).puntaje).toBeLessThan(antes(PRENSA));
    expect(r(PRENSA).avisos.join(' ')).toContain('También carga rodilla');
  });

  it('un candidato que coincide con molestias baja y lo avisa', () => {
    const ctx = contexto();
    const base = ej('ej-zancada-atras');
    const parecidos = ordenarPorSimilitud(base, ejercicios, { zonas });
    const r = personalizar(base, parecidos, ctx).find((x) => x.ejercicio.id === BUL)!;
    expect(r.puntaje).toBeLessThan(parecidos.find((x) => x.ejercicio.id === BUL)!.puntaje);
    expect(r.avisos.join(' ')).toContain('coincide con molestias de rodilla (posible contribuyente)');
  });

  it('sin historial ni patrones, el orden es el del parecido', () => {
    const base = ej(BUL);
    const parecidos = ordenarPorSimilitud(base, ejercicios, { zonas });
    const rec = personalizar(base, parecidos, { reglas, ejercicios, zonas, sesiones: [], series: [], molestias: [], patrones: [], ahora: AHORA });
    expect(rec.map((x) => x.ejercicio.id)).toEqual(parecidos.map((x) => x.ejercicio.id));
    expect(rec.every((x) => x.ajuste === 0)).toBe(true);
  });

  it('las alternativas para un patrón no cargan la zona, o la toleran', () => {
    const ctx = contexto();
    const p = ctx.patrones.find((x) => x.ejercicioId === BUL)!;
    const rec = personalizar(ej(BUL), ordenarPorSimilitud(ej(BUL), ejercicios, { zonas }), ctx);
    const alt = alternativasParaPatron(p, rec, zonas);
    expect(alt.length).toBeGreaterThan(0);
    expect(alt.length).toBeLessThanOrEqual(3);
    for (const a of alt) {
      const cargaRodilla = a.ejercicio.zonasCargadas.some((z) => z === 'z-rodilla' || z === 'z-rotula');
      if (cargaRodilla) expect(a.razones.join(' ')).toContain('historial limpio');
    }
    expect(alt.map((a) => a.ejercicio.id)).toContain(TOL);
  });
});
