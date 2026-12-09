import { describe, expect, it } from 'vitest';
import ejerciciosJson from '../seed/ejercicios.json';
import zonasJson from '../seed/zonas.json';
import {
  GRUPO_DE_MUSCULO, PENALIZACION_MOLESTIA, PESOS, TOPE_SIN_GRUPO, comparar, etiquetaDe, grupoDe, gruposPrincipales,
  masSimilares, ordenarPorSimilitud, similitudDeGrupos, similitudMuscular, vectorMuscular, zonasRelacionadas,
} from './similitud';
import type { Ejercicio, Zona } from './types';

const catalogo = ejerciciosJson as unknown as Ejercicio[];
const zonas = zonasJson as unknown as Zona[];
const ej = (id: string) => catalogo.find((e) => e.id === `ej-${id}`)!;
const ids = (xs: { ejercicio: Ejercicio }[]) => xs.map((c) => c.ejercicio.id.replace(/^ej-/, ''));

/** Los ejercicios de la rutina de la usuaria. */
const RUTINA = [
  'hip-thrust', 'prensa-trineo', 'sentadilla-bulgara', 'curl-femoral', 'extension-cuadriceps', 'abduccion-maquina',
  'jalon', 'remo-polea', 'press-pecho-maquina', 'aperturas-posteriores', 'elevaciones-laterales',
  'elevacion-piernas', 'plancha', 'crunch-polea',
];

describe('músculos y grupos', () => {
  it('principal pesa 1, secundario 0.4, y "deltoides" son sus tres partes', () => {
    const v = vectorMuscular({ musculosPrimarios: ['glúteo mayor', 'deltoides'], musculosSecundarios: ['isquiotibiales', 'glúteo mayor'] });
    expect(v.get('glúteo mayor')).toBe(1); // si está en las dos listas vale el mayor
    expect(v.get('isquiotibiales')).toBe(0.4);
    expect([v.get('deltoides anterior'), v.get('deltoides medio'), v.get('deltoides posterior')]).toEqual([1, 1, 1]);
    expect(v.has('deltoides')).toBe(false);
  });

  it('el parecido muscular va de 0 a 1 y es simétrico', () => {
    const a = ej('hip-thrust');
    const b = ej('peso-muerto-rumano');
    expect(similitudMuscular(a, a)).toBeCloseTo(1);
    expect(similitudMuscular(a, ej('jalon'))).toBe(0);
    expect(similitudMuscular(a, b)).toBeCloseTo(similitudMuscular(b, a));
    expect(similitudMuscular(a, b)).toBeGreaterThan(0);
    expect(similitudMuscular({ musculosPrimarios: [], musculosSecundarios: [] }, a)).toBe(0);
  });

  it('cada músculo del catálogo pertenece a un grupo', () => {
    const musculos = new Set(catalogo.flatMap((e) => [...e.musculosPrimarios, ...e.musculosSecundarios]));
    for (const m of musculos) expect(GRUPO_DE_MUSCULO[m], m).toBeTruthy();
    expect(grupoDe('músculo que no existe')).toBe('músculo que no existe');
  });

  it('agrupa los músculos como se habla de ellos en una rutina', () => {
    expect(gruposPrincipales(ej('abduccion-maquina'))).toEqual(['glúteos']);
    expect(gruposPrincipales(ej('press-pecho-maquina'))).toEqual(['pecho', 'tríceps']);
    expect(gruposPrincipales(ej('remo-polea'))).toEqual(['espalda']);
    expect(similitudDeGrupos(ej('hip-thrust'), ej('abduccion-maquina'))).toBeGreaterThan(0.8);
    expect(similitudDeGrupos(ej('hip-thrust'), ej('jalon'))).toBe(0);
  });
});

describe('ordenar por similitud', () => {
  it('los pesos suman 1 y el tope sin grupo queda por debajo de toda etiqueta', () => {
    expect(Object.values(PESOS).reduce((t, x) => t + x, 0)).toBeCloseTo(1);
    expect(etiquetaDe(TOPE_SIN_GRUPO)).toBeNull();
  });

  it('las etiquetas siguen el orden de la nota', () => {
    expect(etiquetaDe(0.95)).toBe('muy parecido');
    expect(etiquetaDe(0.6)).toBe('parecido');
    expect(etiquetaDe(0.4)).toBe('algo parecido');
    expect(etiquetaDe(0.1)).toBeNull();
  });

  it('no ofrece el propio ejercicio ni los excluidos, y va de mayor a menor nota', () => {
    const r = ordenarPorSimilitud(ej('hip-thrust'), catalogo, { excluir: ['ej-puente-gluteo'] });
    expect(r).toHaveLength(catalogo.length - 2);
    expect(ids(r)).not.toContain('hip-thrust');
    expect(ids(r)).not.toContain('puente-gluteo');
    for (let i = 1; i < r.length; i++) expect(r[i - 1].puntaje).toBeGreaterThanOrEqual(r[i].puntaje);
    for (const c of r) expect(c.puntaje >= 0 && c.puntaje <= 1).toBe(true);
  });

  it('es determinista: mismas entradas, mismo orden (los empates se desempatan por nombre)', () => {
    const a = ids(ordenarPorSimilitud(ej('plancha'), catalogo));
    const b = ids(ordenarPorSimilitud(ej('plancha'), [...catalogo].reverse()));
    expect(a).toEqual(b);
  });

  it('empuje de cadera: primero los de glúteo mayor y bisagra de cadera', () => {
    const r = ordenarPorSimilitud(ej('hip-thrust'), catalogo);
    // Sus otras ejecuciones (Smith, máquina, mancuerna) están entre los más cercanos; la hoja de «Cambiar» las pone aparte, primero.
    const familia = r.filter((c) => c.ejercicio.ejecucionDe === 'ej-hip-thrust');
    expect(familia.length).toBe(3);
    for (const c of familia) expect(r.indexOf(c), c.ejercicio.id).toBeLessThan(6);
    const primeros = r.filter((c) => c.ejercicio.ejecucionDe !== 'ej-hip-thrust').slice(0, 5);
    // Todos trabajan el glúteo mayor como músculo principal o son bisagras de cadera, y los dos más cercanos están entre ellos.
    for (const c of primeros) {
      expect(c.ejercicio.musculosPrimarios.includes('glúteo mayor') || c.ejercicio.patron === 'bisagra de cadera', c.ejercicio.id).toBe(true);
    }
    expect(ids(primeros)).toContain('puente-una-pierna');
    expect(ids(primeros)).toContain('hip-thrust-unilateral');
    expect(r[0].etiqueta).toBe('muy parecido');
  });

  it('jalón: los de espalda van antes que los de otro grupo', () => {
    const r = ordenarPorSimilitud(ej('jalon'), catalogo);
    expect(ids(r).slice(0, 3)).toEqual(['dominada-asistida', 'jalon-neutro', 'pullover-polea']);
    // los remos (otra tracción, mismo grupo) van antes que cualquier ejercicio de pecho
    expect(ids(r).indexOf('remo-polea')).toBeLessThan(ids(r).indexOf('press-pecho-maquina'));
    expect(ids(r).indexOf('press-pecho-maquina')).toBeGreaterThan(ids(r).indexOf('face-pull'));
  });

  it('un ejercicio sin el mismo grupo muscular ni enlace del catálogo no pasa de «sin etiqueta»', () => {
    const c = comparar(ej('hip-thrust'), ej('jalon'));
    expect(c.mismoGrupo).toBe(false);
    expect(c.etiqueta).toBeNull();
    expect(c.puntaje).toBeLessThanOrEqual(TOPE_SIN_GRUPO);
    // «aislamiento» no es un patrón de movimiento: dos aislamientos de grupos distintos no se parecen por eso
    const tope = comparar(ej('curl-femoral'), ej('gemelos-pie'));
    expect(tope.razones.join(' ')).not.toMatch(/patrón/);
    expect(tope.etiqueta).toBeNull();
  });

  it('lo que el catálogo enlaza (alternativas y versiones) se explica y no baja de «algo parecido»', () => {
    const c = comparar(ej('hip-thrust'), ej('puente-gluteo'));
    expect(c.razones).toContain('Versión más fácil del ejercicio');
    expect(comparar(ej('puente-gluteo'), ej('hip-thrust')).razones).toContain('Versión más difícil del ejercicio');
    expect(comparar(ej('hip-thrust'), ej('patada-gluteo')).razones).toContain('Alternativa indicada en el catálogo');
    // la alternativa también cuenta si solo la nombra el otro ejercicio
    expect(comparar(ej('patada-gluteo'), ej('puente-una-pierna')).razones).toContain('Alternativa indicada en el catálogo');
    for (const e of catalogo) {
      for (const idSust of e.sustitutos) {
        const otro = catalogo.find((x) => x.id === idSust);
        if (otro) expect(comparar(e, otro).etiqueta, `${e.id} → ${idSust}`).not.toBeNull();
      }
    }
  });

  it('cada candidato con etiqueta trae al menos una razón con palabras, y ninguna razón está vacía', () => {
    for (const base of catalogo) {
      for (const c of ordenarPorSimilitud(base, catalogo)) {
        if (c.etiqueta) expect(c.razones.length, `${base.id} → ${c.ejercicio.id}`).toBeGreaterThan(0);
        for (const r of c.razones) expect(r.trim().length).toBeGreaterThan(8);
      }
    }
  });

  it('todo ejercicio de la rutina tiene al menos dos reemplazos del mismo grupo muscular para ofrecer al inicio', () => {
    for (const id of RUTINA) {
      const r = masSimilares(ordenarPorSimilitud(ej(id), catalogo));
      expect(r.length, id).toBeGreaterThanOrEqual(2);
      expect(r.length).toBeLessThanOrEqual(6);
      for (const c of r) expect(c.mismoGrupo || c.etiqueta !== null, `${id} → ${c.ejercicio.id}`).toBe(true);
    }
  });

  it('el comienzo de la lista no incluye otros grupos solo por compartir un músculo secundario', () => {
    // Sin contar sus otras ejecuciones (tumbado, fitball, deslizante), el más cercano es el curl nórdico.
    const r = masSimilares(ordenarPorSimilitud(ej('curl-femoral'), catalogo)).filter((c) => c.ejercicio.ejecucionDe !== 'ej-curl-femoral');
    expect(ids(r)[0]).toBe('curl-nordico');
    expect(r.length).toBeGreaterThanOrEqual(3);
    // Todos tienen los isquiotibiales como músculo principal: ninguno entra por compartir un secundario (los gemelos del curl).
    for (const c of r) expect(c.ejercicio.musculosPrimarios, c.ejercicio.id).toContain('isquiotibiales');
  });
});

describe('molestias recientes', () => {
  const base = ej('sentadilla-goblet');
  const salto = ej('sentadilla-salto'); // contraindicada en rodilla y tobillo

  it('avisa y baja la nota si el catálogo la contraindica donde hubo molestia', () => {
    const sin = comparar(base, salto, { zonas });
    const con = comparar(base, salto, { zonas, molestias: new Map([['z-rodilla', 2]]) });
    expect(sin.avisos).toEqual([]);
    expect(con.avisos).toEqual(['El catálogo lo contraindica en rodilla y registraste molestia en rodilla hace 2 días.']);
    expect(con.puntaje).toBeCloseTo(sin.puntaje - PENALIZACION_MOLESTIA);
  });

  it('reconoce zonas dentro de otras (rótula dentro de rodilla), en las dos direcciones', () => {
    const porId = new Map(zonas.map((z) => [z.id, z]));
    expect(zonasRelacionadas('z-rotula', 'z-rodilla', porId)).toBe(true);
    expect(zonasRelacionadas('z-rodilla', 'z-rotula', porId)).toBe(true);
    expect(zonasRelacionadas('z-rodilla', 'z-rodilla', porId)).toBe(true);
    expect(zonasRelacionadas('z-rodilla', 'z-cadera', porId)).toBe(false);
    const rotula = comparar(base, salto, { zonas, molestias: new Map([['z-rotula', 0]]) });
    expect(rotula.avisos[0]).toBe('El catálogo lo contraindica en rodilla y registraste molestia en parte delantera de la rodilla (rótula y tendón) hoy.');
  });

  it('una molestia en otra zona no cambia nada', () => {
    const c = comparar(base, salto, { zonas, molestias: new Map([['z-hombro', 1]]) });
    expect(c.avisos).toEqual([]);
    expect(c.puntaje).toBeCloseTo(comparar(base, salto).puntaje);
  });

  it('la nota nunca baja de 0 y el aviso aparece una vez por zona contraindicada', () => {
    const c = comparar(ej('jalon'), salto, { zonas, molestias: new Map([['z-rodilla', 3], ['z-tobillo', 1]]) });
    expect(c.puntaje).toBeGreaterThanOrEqual(0);
    expect(c.avisos).toHaveLength(2);
    expect(c.avisos[1]).toMatch(/hace 1 día|ayer/);
  });
});
