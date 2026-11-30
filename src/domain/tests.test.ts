import { describe, expect, it } from 'vitest';
import type { Criterio, Molestia, ResultadoTest, Test, Zona } from './types';
import {
  agruparTomas, criterioVigente, enZonas, evaluarToma, frenteABase, ladoPeor, molestiaDeToma, resultadoDeToma, simetria,
  testsVisibles, tocaRepetir, validarCriterios, type Toma,
} from './tests';

const TRAZA = {
  fuente: 'por completar', origen: 'investigación', estado: 'borrador', confianza: 'bajo', aplicaA: 'general',
  revisadoPor: null, fechaRevision: null, generadoPorModelo: true,
} as const;

const test = (p: Partial<Test> = {}): Test => ({
  id: 'te-x', nombre: 'X', evaluaId: 'z-rodilla', procedimiento: '', unidad: 'repeticiones', criterioReferencia: '',
  conLado: true, criterios: [{ tipo: 'minimo', valor: 10 }, { tipo: 'simetria', minPct: 90 }], ...TRAZA, ...p,
});

const zonas: Zona[] = [
  { id: 'z-rodilla', nombre: 'Rodilla', region: '', padreId: null, lado: 'central' },
  { id: 'z-rotula', nombre: 'Rótula', region: '', padreId: 'z-rodilla', lado: 'central' },
  { id: 'z-hombro', nombre: 'Hombro', region: '', padreId: null, lado: 'central' },
];

const mol = (p: Partial<Molestia>): Molestia => ({
  id: 'm', fecha: '2026-11-30T10:00:00.000Z', zonaId: 'z-rodilla', lado: 'central', intensidad: 0, cualidad: null,
  momento: null, empeoraCon: [], aliviaCon: [], sesionId: null, ejercicioId: null, ...p,
});

describe('simetría', () => {
  it('es lado peor / lado mejor × 100', () => {
    expect(simetria({ izquierdo: 9, derecho: 10 })).toBe(90);
    expect(simetria({ izquierdo: 10, derecho: 8 })).toBe(80);
    expect(ladoPeor({ izquierdo: 10, derecho: 8 })).toBe('derecho');
  });
  it('sin un lado no hay simetría (no se inventa)', () => {
    expect(simetria({ izquierdo: 9 })).toBeNull();
    expect(ladoPeor({ izquierdo: 9, derecho: 9 })).toBeNull();
  });
  it('si menos es mejor, el peor es el más alto', () => {
    expect(simetria({ izquierdo: 4, derecho: 5 }, true)).toBe(80);
    expect(ladoPeor({ izquierdo: 4, derecho: 5 }, true)).toBe('derecho');
  });
});

describe('evaluar una toma', () => {
  const t = test();
  it('cumple solo si cumple todos los criterios en todos los lados', () => {
    expect(evaluarToma(t.criterios!, t, { izquierdo: 12, derecho: 11 }).veredicto).toBe('cumple');
    const e = evaluarToma(t.criterios!, t, { izquierdo: 12, derecho: 9 });
    expect(e.veredicto).toBe('no cumple');
    expect(e.pasaPorLado).toEqual({ izquierdo: false, derecho: false }); // la simetría (75 %) es de la toma
  });
  it('un lado sin registro deja la toma sin datos, nunca en cumple', () => {
    const e = evaluarToma(t.criterios!, t, { izquierdo: 15 });
    expect(e.veredicto).toBe('sin datos');
    expect(e.pasaPorLado.derecho).toBeUndefined();
  });
  it('un lado que no cumple decide aunque falte el otro', () => {
    expect(evaluarToma(t.criterios!, t, { izquierdo: 3 }).veredicto).toBe('no cumple');
  });
  it('sin criterios no se puede decir que cumple', () => {
    expect(evaluarToma([], t, { izquierdo: 99, derecho: 99 }).veredicto).toBe('sin datos');
  });
  it('sí/no: pasa con 1 en cada lado', () => {
    const s = test({ unidad: 'sí/no', criterios: [{ tipo: 'si-no' }] });
    expect(evaluarToma(s.criterios!, s, { izquierdo: 1, derecho: 1 }).veredicto).toBe('cumple');
    expect(evaluarToma(s.criterios!, s, { izquierdo: 1, derecho: 0 }).pasaPorLado).toEqual({ izquierdo: true, derecho: false });
  });
  it('máximo: menos es mejor', () => {
    const c: Criterio[] = [{ tipo: 'maximo', valor: 5 }];
    expect(evaluarToma(c, t, { izquierdo: 5, derecho: 4 }).veredicto).toBe('cumple');
    expect(evaluarToma(c, t, { izquierdo: 6, derecho: 4 }).veredicto).toBe('no cumple');
  });
  it('es determinista', () => {
    const a = evaluarToma(t.criterios!, t, { izquierdo: 11, derecho: 10 });
    expect(evaluarToma(t.criterios!, t, { izquierdo: 11, derecho: 10 })).toEqual(a);
  });
});

describe('validar criterios', () => {
  it('acepta los cuatro tipos bien formados', () => {
    expect(validarCriterios([{ tipo: 'minimo', valor: 1 }, { tipo: 'simetria', minPct: 90 }], test())).toEqual([]);
    expect(validarCriterios([{ tipo: 'si-no' }], test({ unidad: 'sí/no' }))).toEqual([]);
  });
  it('rechaza lo mal formado o incoherente con el test', () => {
    expect(validarCriterios([])).not.toEqual([]);
    expect(validarCriterios([{ tipo: 'otro' }])).not.toEqual([]);
    expect(validarCriterios([{ tipo: 'simetria', minPct: 120 }])).not.toEqual([]);
    expect(validarCriterios([{ tipo: 'simetria', minPct: 90 }], test({ conLado: false }))).not.toEqual([]);
    expect(validarCriterios([{ tipo: 'minimo', valor: 3 }], test({ unidad: 'sí/no' }))).not.toEqual([]);
  });
});

describe('criterio personal', () => {
  const general = test();
  const personal = test({
    id: 'pers-te-x-1', aplicaA: 'personal', sustituyeId: 'te-x', criterios: [{ tipo: 'minimo', valor: 20 }],
    origen: 'terapia personal', fuente: 'terapia personal', generadoPorModelo: false,
  });
  it('manda sobre el general', () => {
    const v = criterioVigente(general, [general, personal]);
    expect(v.origen).toBe('personal');
    expect(v.criterios).toEqual([{ tipo: 'minimo', valor: 20 }]);
    expect(evaluarToma(v.criterios, general, { izquierdo: 15, derecho: 15 }).veredicto).toBe('no cumple');
  });
  it('sin personal, manda el general; la fila personal no sale como un test más', () => {
    expect(criterioVigente(general, [general]).origen).toBe('general');
    expect(testsVisibles([general, personal]).map((t) => t.id)).toEqual(['te-x']);
  });
  it('con varias filas personales gana la más reciente (id mayor)', () => {
    const otra = { ...personal, id: 'pers-te-x-2', criterios: [{ tipo: 'minimo', valor: 25 }] as Criterio[] };
    expect(criterioVigente(general, [general, otra, personal]).criterios).toEqual([{ tipo: 'minimo', valor: 25 }]);
  });
});

describe('tomas', () => {
  const r = (p: Partial<ResultadoTest>): ResultadoTest => ({ id: p.lado ?? 'x', testId: 'te-x', fecha: '2026-11-01T10:00:00.000Z', lado: 'izquierdo', valor: 1, pasa: false, ...p });
  it('agrupa los lados de una toma y las ordena por fecha', () => {
    const ts = agruparTomas([
      r({ id: 'b1', toma: 'b', fecha: '2026-11-08T10:00:00.000Z', lado: 'izquierdo', valor: 12 }),
      r({ id: 'a1', toma: 'a', lado: 'izquierdo', valor: 10, molestiaId: 'm1' }),
      r({ id: 'a2', toma: 'a', lado: 'derecho', valor: 8, molestiaId: 'm1' }),
    ]);
    expect(ts.map((t) => t.id)).toEqual(['a', 'b']);
    expect(ts[0].valores).toEqual({ izquierdo: 10, derecho: 8 });
    expect(ts[0].molestiaId).toBe('m1');
  });
  it('compara cada lado con su línea base (primer registro)', () => {
    const ts = agruparTomas([
      r({ id: 'a1', toma: 'a', lado: 'izquierdo', valor: 10 }), r({ id: 'a2', toma: 'a', lado: 'derecho', valor: 8 }),
      r({ id: 'b1', toma: 'b', fecha: '2026-11-08T10:00:00.000Z', lado: 'izquierdo', valor: 12 }),
    ]);
    const c = frenteABase(ts, ['izquierdo', 'derecho'], [{ tipo: 'minimo', valor: 1 }]);
    expect(c).toEqual([{ lado: 'izquierdo', base: 10, ultimo: 12, diferencia: 2, pct: 20, mejora: true }]);
  });
});

describe('molestia al hacer el test', () => {
  const toma: Pick<Toma, 'fecha' | 'molestiaId'> = { fecha: '2026-11-30T10:00:00.000Z', molestiaId: 'd' };
  const ahora = new Date('2026-11-30T12:00:00.000Z');
  const tarde = new Date('2026-12-03T12:00:00.000Z');
  const zt = ['z-rodilla'];

  it('sin registro de molestia: no se da por superado', () => {
    const m = molestiaDeToma({ ...toma, molestiaId: null }, zt, [], zonas, ahora);
    expect(m.estado).toBe('sin registro');
    expect(resultadoDeToma({ veredicto: 'cumple', criterios: [], pasaPorLado: {} }, m)).toBe('sin datos');
  });
  it('«sin molestia» vale tal cual', () => {
    const m = molestiaDeToma(toma, zt, [mol({ id: 'd', intensidad: 0 })], zonas, ahora);
    expect(m.estado).toBe('sin molestia');
    expect(resultadoDeToma({ veredicto: 'cumple', criterios: [], pasaPorLado: {} }, m)).toBe('superado');
  });
  it('con molestia queda pendiente hasta el seguimiento, y luego sin seguimiento', () => {
    const ms = [mol({ id: 'd', intensidad: 2, momento: 'durante el ejercicio', cualidad: 'tensión' })];
    expect(molestiaDeToma(toma, zt, ms, zonas, ahora).estado).toBe('pendiente 24 h');
    expect(resultadoDeToma({ veredicto: 'cumple', criterios: [], pasaPorLado: {} }, molestiaDeToma(toma, zt, ms, zonas, ahora))).toBe('pendiente');
    expect(molestiaDeToma(toma, zt, ms, zonas, tarde).estado).toBe('sin seguimiento');
  });
  it('pasa los criterios pero dispara molestia al día siguiente: no cuenta como superado', () => {
    const ms = [
      mol({ id: 'd', intensidad: 2 }),
      mol({ id: 's', intensidad: 3, previaId: 'd', fecha: '2026-12-01T09:00:00.000Z' }),
    ];
    const m = molestiaDeToma(toma, zt, ms, zonas, tarde);
    expect(m.estado).toBe('molestia al día siguiente');
    expect(resultadoDeToma({ veredicto: 'cumple', criterios: [], pasaPorLado: {} }, m)).toBe('no superado');
  });
  it('si sube aunque sea poco, tampoco', () => {
    const ms = [mol({ id: 'd', intensidad: 1 }), mol({ id: 's', intensidad: 2, previaId: 'd', fecha: '2026-12-01T09:00:00.000Z' })];
    expect(molestiaDeToma(toma, zt, ms, zonas, tarde).estado).toBe('molestia al día siguiente');
  });
  it('si baja y queda por debajo de 3, es tolerada', () => {
    const ms = [mol({ id: 'd', intensidad: 2 }), mol({ id: 's', intensidad: 1, previaId: 'd', fecha: '2026-12-01T09:00:00.000Z' })];
    expect(molestiaDeToma(toma, zt, ms, zonas, tarde).estado).toBe('tolerada');
  });
  it('una molestia alta en una zona contenida (rótula) tras un «sin molestia» también cuenta', () => {
    const ms = [mol({ id: 'd', intensidad: 0 }), mol({ id: 'o', zonaId: 'z-rotula', intensidad: 4, fecha: '2026-12-01T08:00:00.000Z' })];
    expect(molestiaDeToma(toma, zt, ms, zonas, tarde).estado).toBe('molestia al día siguiente');
    expect(enZonas('z-rotula', ['z-rodilla'], zonas)).toBe(true);
    expect(enZonas('z-hombro', ['z-rodilla'], zonas)).toBe(false);
  });
  it('una molestia fuera de la ventana o de otra zona no cuenta', () => {
    const ms = [
      mol({ id: 'd', intensidad: 0 }),
      mol({ id: 'o', intensidad: 6, fecha: '2026-12-03T08:00:00.000Z' }),
      mol({ id: 'h', zonaId: 'z-hombro', intensidad: 6, fecha: '2026-11-30T20:00:00.000Z' }),
    ];
    expect(molestiaDeToma(toma, zt, ms, zonas, tarde).estado).toBe('sin molestia');
  });
});

describe('toca repetir', () => {
  const ahora = new Date(2026, 10, 30, 9);
  it('sin registro no es «al día»', () => {
    expect(tocaRepetir(null, 7, ahora)).toEqual({ estado: 'sin registro' });
  });
  it('cuenta días de calendario según la frecuencia', () => {
    expect(tocaRepetir(new Date(2026, 10, 23, 20).toISOString(), 7, ahora)).toEqual({ estado: 'toca', diasDesde: 7 });
    expect(tocaRepetir(new Date(2026, 10, 25, 8).toISOString(), 7, ahora)).toEqual({ estado: 'al día', faltan: 2 });
  });
});
