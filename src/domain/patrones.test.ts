import { describe, expect, it } from 'vitest';
import aristasJson from '../seed/aristas.json';
import ejerciciosJson from '../seed/ejercicios.json';
import movilidadesJson from '../seed/movilidades.json';
import reglasJson from '../seed/reglas.json';
import zonasJson from '../seed/zonas.json';
import { categoriaDe } from './prehab';
import { ID_REGLA_PATRONES, PATRONES_POR_DEFECTO, detectarPatrones, parametrosPatrones, prehabPorPatrones, type ArgsPatrones } from './patrones';
import { evaluarZonas } from './semaforo';
import type { Arista, Ejercicio, Molestia, Movilidad, PlanDia, Regla, Serie, Sesion, Zona } from './types';

const zonas = zonasJson as Zona[];
const ejercicios = ejerciciosJson as unknown as Ejercicio[];
const aristas = aristasJson as unknown as Arista[];
const movilidades = movilidadesJson as unknown as Movilidad[];
const reglas = reglasJson as unknown as Regla[];

const AHORA = new Date('2026-11-28T12:00:00Z');
const H = 3_600_000;
const haceDias = (d: number, h = 18) => new Date(AHORA.getTime() - d * 24 * H + (h - 12) * H).toISOString();

let n = 0;
const sesion = (dias: number, ejercicioIds: string[]): Sesion => ({
  id: `s${++n}`, fecha: haceDias(dias).slice(0, 10), inicio: haceDias(dias), fin: null, duracionMin: 60, rpeGlobal: null,
  ejercicioIds, movilidadIds: [], sustituciones: {},
});
const molestia = (s: Sesion, zonaId: string, intensidad: number, horasDespues = 2, ejercicioId: string | null = null): Molestia => ({
  id: `m${++n}`, fecha: new Date(new Date(s.inicio).getTime() + horasDespues * H).toISOString(), zonaId, lado: 'central', intensidad,
  cualidad: intensidad ? 'sordo' as Molestia['cualidad'] : null, momento: null, empeoraCon: [], aliviaCon: [],
  sesionId: horasDespues <= 3 ? s.id : null, ejercicioId,
});
const serie = (s: Sesion, ejercicioId: string, carga: number, reps = 10): Serie => ({
  id: `r${++n}`, sesionId: s.id, ejercicioId, orden: 1, lado: 'ambos' as Serie['lado'], repeticiones: reps, carga, rpe: null,
});

const BUL = 'ej-sentadilla-bulgara';
const PRENSA = 'ej-prensa-trineo';
const JALON = 'ej-jalon';
const PRESS = 'ej-press-hombro';

/**
 * Cinco sesiones de pierna con búlgara (cuatro seguidas de molestia de rodilla, una con «sin molestia»), y cinco de torso
 * (una con molestia de rodilla). La prensa va en tres de las de pierna y en dos de torso, para poder separarla.
 */
function escenario() {
  const sesiones: Sesion[] = [];
  const molestias: Molestia[] = [];
  const series: Serie[] = [];
  const pierna = [40, 33, 26, 19, 12];
  pierna.forEach((d, i) => {
    const s = sesion(d, i < 3 ? [BUL, PRENSA] : [BUL]);
    sesiones.push(s);
    series.push(serie(s, BUL, i === 3 ? 30 : 20));
    if (i !== 2) molestias.push(molestia(s, 'z-rodilla', 4, i % 2 ? 20 : 2, i % 2 ? null : BUL));
    else molestias.push(molestia(s, 'z-rodilla', 0, 2, BUL));
  });
  const torso = [38, 31, 24, 17, 10];
  torso.forEach((d, i) => {
    const s = sesion(d, i < 2 ? [JALON, PRESS, PRENSA] : [JALON, PRESS]);
    sesiones.push(s);
    if (i === 4) molestias.push(molestia(s, 'z-rodilla', 3, 30));
  });
  // Una molestia de hombro que no coincide con nada (varios días sin entrenar).
  molestias.push({ ...molestia(sesiones[0], 'z-hombro', 3), fecha: haceDias(45), sesionId: null });
  return { sesiones, molestias, series };
}

const args = (x: Partial<ArgsPatrones> = {}): ArgsPatrones => ({ ...escenario(), ejercicios, zonas, aristas, reglas, ahora: AHORA, ...x });

describe('patrones entre ejercicios y molestias', () => {
  it('la regla está en el catálogo y sus parámetros coinciden con los valores por defecto', () => {
    expect(reglas.find((r) => r.id === ID_REGLA_PATRONES)?.estado).toBe('borrador');
    expect(parametrosPatrones(reglas)).toEqual(PATRONES_POR_DEFECTO);
    expect(parametrosPatrones([])).toEqual(PATRONES_POR_DEFECTO);
  });

  it('señala el ejercicio que precede a la molestia más que el resto, con su explicación', () => {
    const r = detectarPatrones(args());
    const p = r.patrones.find((x) => x.ejercicioId === BUL && x.zonaId === 'z-rodilla')!;
    expect(p.nivel).toBe('posible contribuyente');
    expect(p.con).toEqual({ molestia: 4, sinMolestia: 1, sinRegistro: 0, total: 5 });
    expect(p.tasa).toBeCloseTo(0.8);
    expect(p.tasaResto).toBeCloseTo(0.2);
    expect(p.plausibilidad.tipo).toBe('carga la zona');
    expect(p.directas).toBe(2);
    expect(p.explicacion[0]).toContain('De 5 sesiones con Sentadilla búlgara, 4 fueron seguidas de molestia en rodilla');
    expect(r.patrones[0].id).toBe(p.id);
  });

  it('detecta la carga más alta las veces con molestia', () => {
    const p = detectarPatrones(args()).patrones.find((x) => x.ejercicioId === BUL)!;
    expect(p.carga!.razon).toBeGreaterThan(1);
    expect(p.subidas).toBe(1);
  });

  it('un ejercicio que aparece igual con y sin molestia no es patrón', () => {
    const r = detectarPatrones(args());
    expect(r.patrones.find((x) => x.ejercicioId === JALON)).toBeUndefined();
    expect(r.patrones.find((x) => x.ejercicioId === PRESS)).toBeUndefined();
  });

  it('una molestia que no sigue a ninguna sesión queda explicada sin patrón', () => {
    const r = detectarPatrones(args());
    const h = r.zonasSinPatron.find((z) => z.zonaId === 'z-hombro')!;
    expect(h.molestias).toBe(1);
  });

  it('«sin registro» no cuenta como 0, y lo que aún no cumplió el plazo queda pendiente', () => {
    const base = escenario();
    const sinCeros = base.molestias.filter((m) => m.intensidad > 0);
    const reciente = sesion(1, [BUL]);
    const r = detectarPatrones(args({ ...base, molestias: sinCeros, sesiones: [...base.sesiones, reciente] }));
    const p = r.patrones.find((x) => x.ejercicioId === BUL)!;
    expect(p.con).toEqual({ molestia: 4, sinMolestia: 0, sinRegistro: 1, total: 5 });
    expect(p.exposiciones.at(-1)!.resultado).toBe('pendiente');
    expect(p.explicacion[0]).toContain('en 1 no registraste nada');
  });

  it('una molestia de una zona contenida cuenta para la que la contiene, no al revés', () => {
    const base = escenario();
    const rotula = base.molestias.map((m) => (m.zonaId === 'z-rodilla' ? { ...m, zonaId: 'z-rotula' } : m));
    const r = detectarPatrones(args({ ...base, molestias: rotula }));
    expect(r.patrones.find((x) => x.ejercicioId === BUL && x.zonaId === 'z-rotula')?.nivel).toBe('posible contribuyente');
  });

  it('avisa cuando dos ejercicios van siempre juntos y no se pueden separar', () => {
    const base = escenario();
    const juntos = base.sesiones.map((s) => (s.ejercicioIds.includes(BUL) ? { ...s, ejercicioIds: [BUL, 'ej-extension-cuadriceps'] } : s));
    const p = detectarPatrones(args({ ...base, sesiones: juntos })).patrones.find((x) => x.ejercicioId === BUL)!;
    expect(p.inseparable).toBe(true);
    expect(p.acompanantes).toContain('ej-extension-cuadriceps');
    expect(p.confianza).toBe('baja');
    expect(p.explicacion.join(' ')).toContain('no se pueden separar');
  });

  it('un ejercicio que no carga la zona no pasa de «a vigilar»', () => {
    const base = escenario();
    const conCurl = base.sesiones.map((s) => (s.ejercicioIds.includes(BUL) ? { ...s, ejercicioIds: [...s.ejercicioIds, 'ej-curl-biceps'] } : s));
    const p = detectarPatrones(args({ ...base, sesiones: conCurl })).patrones.find((x) => x.ejercicioId === 'ej-curl-biceps')!;
    expect(p.nivel).toBe('a vigilar');
    expect(p.plausibilidad.tipo).toBe('ninguna');
  });

  it('con pocas sesiones no hay patrón, y la regla manda sobre el umbral', () => {
    const r = detectarPatrones(args({ reglas: reglas.map((x) => (x.id === ID_REGLA_PATRONES ? { ...x, condicion: { ...x.condicion, minExposiciones: 10 } } : x)) }));
    expect(r.patrones).toEqual([]);
    expect(r.zonasSinPatron.find((z) => z.zonaId === 'z-rodilla')?.motivo).toContain('Pocas sesiones');
  });

  it('fuera de la ventana de días no se mira', () => {
    const r = detectarPatrones(args({ ahora: new Date(AHORA.getTime() + 120 * 24 * H) }));
    expect(r.patrones).toEqual([]);
    expect(r.sesiones).toBe(0);
  });
});

describe('prehab según los patrones', () => {
  const plan: PlanDia[] = [
    { id: 'd1', dia: 1, titulo: 'Lunes · pierna', items: [{ id: 'i1', tipo: 'ejercicio', refId: BUL, nombre: 'Búlgara', bloque: 'A', series: 3, repeticiones: '8', carga: '' }] },
    { id: 'd3', dia: 3, titulo: 'Miércoles · torso', items: [{ id: 'i2', tipo: 'ejercicio', refId: JALON, nombre: 'Jalón', bloque: 'A', series: 3, repeticiones: '10', carga: '' }] },
  ];

  it('propone activación o movilidad para la zona, antes del ejercicio y en los días en que toca', () => {
    const r = detectarPatrones(args());
    const p = r.patrones.filter((x) => x.ejercicioId === BUL);
    const semaforos = evaluarZonas(zonas, escenario().molestias, reglas, AHORA);
    const s = prehabPorPatrones({ patrones: p, movilidades, aristas, zonas, semaforos, reglas, ejercicios, plan });
    expect(s.length).toBeGreaterThan(0);
    expect(s.length).toBeLessThanOrEqual(PATRONES_POR_DEFECTO.prehab.maximo);
    expect(new Set(s.map((x) => categoriaDe(x.movilidad)))).toEqual(new Set(['activación', 'movilidad']));
    for (const x of s) {
      expect(['activación', 'movilidad']).toContain(categoriaDe(x.movilidad));
      expect(x.antesDe).toEqual(['Sentadilla búlgara']);
      expect(x.dias).toEqual([1]);
      expect(x.razones.length).toBeGreaterThan(0);
    }
  });

  it('no propone nada que trabaje una zona en rojo', () => {
    const p = detectarPatrones(args()).patrones.filter((x) => x.ejercicioId === BUL);
    const roja = evaluarZonas(zonas, [{ ...escenario().molestias[0], fecha: haceDias(1), intensidad: 8 }], reglas, AHORA);
    expect(roja.get('z-rodilla')!.estado).toBe('rojo');
    const s = prehabPorPatrones({ patrones: p, movilidades, aristas, zonas, semaforos: roja, reglas, ejercicios, plan });
    for (const x of s) expect(x.movilidad.zonasQueTrabaja).not.toContain('z-rodilla');
  });
});

