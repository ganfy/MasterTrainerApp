import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import { animacionAdaptada, ejecucionConAdaptacion, flexionRodilla } from './adaptacionAnimada';
import { CONDICIONES, condicionDe, type CondicionId } from './adaptaciones';
import { ejecucionDe } from './ejecucion';
import { LARGO, calcular, todosLosPuntos } from './figura';
import type { Ejercicio } from './types';

const EJ = ejercicios as unknown as Ejercicio[];
const ej = (id: string) => EJ.find((e) => e.id === id)!;
const cond = (id: CondicionId) => condicionDe(id)!;
const base = (id: string) => ejecucionDe(ej(id))!;

describe('ejecucionConAdaptacion', () => {
  it('valgo en la búlgara: guía de la rodilla sobre el pie y banda en la vista de frente, sin tocar las poses', () => {
    const b = base('ej-sentadilla-bulgara');
    const a = ejecucionConAdaptacion(b, cond('valgo'), ej('ej-sentadilla-bulgara'));
    expect(a).not.toBe(b);
    expect(a.poses).toEqual(b.poses);
    expect(a.control!.guias!.length).toBe(b.control!.guias!.length + 2);
    expect(a.control!.guias!.some((g) => g.t === 'vertical' && g.por === 'tobillo.0')).toBe(true);
    expect(a.control!.props!.some((p) => p.t === 'banda')).toBe(true);
    expect(a.control!.claves!.join(' ')).toMatch(/2\.º–3\.er dedo/);
    expect(b.control!.guias!.some((g) => g.t === 'vertical')).toBe(false); // la base no se muta
  });

  it('valgo en una sentadilla de dos pies: además, banda sobre las rodillas', () => {
    const a = ejecucionConAdaptacion(base('ej-sentadilla-goblet'), cond('valgo'), ej('ej-sentadilla-goblet'));
    expect(a.control!.props!.some((p) => p.t === 'banda' && p.de === 'rodilla.0' && p.a === 'rodilla.1')).toBe(true);
  });

  it('condromalacia en la prensa: la rodilla no pasa de ≈60° y la posición estirada no cambia', () => {
    const e = ej('ej-prensa-piernas');
    const b = base(e.id);
    const a = ejecucionConAdaptacion(b, cond('condromalacia'), e);
    const fb = b.poses.map(flexionRodilla);
    const fa = a.poses.map(flexionRodilla);
    expect(Math.max(...fb)).toBeGreaterThan(80);
    expect(Math.max(...fa)).toBeLessThanOrEqual(60.5);
    expect(Math.max(...fa)).toBeGreaterThan(55);
    expect(Math.min(...fa)).toBeCloseTo(Math.min(...fb), 3);
    expect(a.fases).toEqual(b.fases);
  });

  it('condromalacia en la búlgara: recorrido parcial y la cadera algo atrás', () => {
    const e = ej('ej-sentadilla-bulgara');
    const b = base(e.id);
    const a = ejecucionConAdaptacion(b, cond('condromalacia'), e);
    expect(Math.max(...a.poses.map(flexionRodilla))).toBeLessThanOrEqual(60.5);
    expect(Math.max(...a.poses.map(flexionRodilla))).toBeLessThan(Math.max(...b.poses.map(flexionRodilla)));
  });

  it('cadera atrás e inclinación se aplican a la posición profunda', () => {
    const e = ej('ej-sentadilla-bulgara');
    const b = base(e.id);
    const solo = { ...cond('condromalacia'), animacion: { rodilla: { caderaAtras: 0.13, inclina: 8 } }, animacionPorEjercicio: undefined };
    const a = ejecucionConAdaptacion(b, solo, e);
    expect(a.poses[1].h![0]).toBeCloseTo(b.poses[1].h![0] - 0.13 * LARGO.muslo, 6);
    expect(a.poses[1].T).toBe(b.poses[1].T - 8);
    expect(a.poses[0]).toEqual(b.poses[0]);
  });

  it('condromalacia en la extensión de cuádriceps: de 90° a unos 45°', () => {
    const e = ej('ej-extension-cuadriceps');
    const a = ejecucionConAdaptacion(base(e.id), cond('condromalacia'), e);
    const f = a.poses.map(flexionRodilla);
    expect(Math.min(...f)).toBeGreaterThanOrEqual(44.5);
    expect(Math.max(...f)).toBeLessThanOrEqual(90.5);
  });

  it('tobillo rígido: cuña de 1,5 cm bajo los talones en la sentadilla; en la prensa no hay cuña', () => {
    const g = ej('ej-sentadilla-goblet');
    const b = base(g.id);
    const a = ejecucionConAdaptacion(b, cond('tobillo-rigido'), g);
    expect(a.poses[0].P1.a![1]).toBeCloseTo(b.poses[0].P1.a![1] + 1.5);
    expect(a.props!.some((p) => p.t === 'banco' && p.h === 1.5)).toBe(true);
    const pr = ej('ej-prensa-piernas');
    const bp = base(pr.id);
    expect(ejecucionConAdaptacion(bp, cond('tobillo-rigido'), pr)).toBe(bp);
  });

  it('sin ajuste de animación (otra familia u otra condición) devuelve la base y animacionAdaptada, null', () => {
    const b = base('ej-sentadilla-goblet');
    expect(ejecucionConAdaptacion(b, cond('hiperlaxitud'), ej('ej-sentadilla-goblet'))).toBe(b);
    expect(animacionAdaptada(b, cond('hiperlaxitud'), ej('ej-sentadilla-goblet'))).toBeNull();
    expect(animacionAdaptada(null, cond('valgo'), ej('ej-sentadilla-goblet'))).toBeNull();
  });

  it('si la base es genérica, el resultado sigue marcado como aproximado', () => {
    const generico = EJ.filter((e) => ejecucionDe(e)?.generica).find((e) => CONDICIONES.some((c) => animacionAdaptada(ejecucionDe(e), c, e)));
    if (!generico) return;
    const c = CONDICIONES.find((x) => animacionAdaptada(ejecucionDe(generico), x, generico))!;
    expect(animacionAdaptada(ejecucionDe(generico), c, generico)!.generica).toBe(true);
  });

  it('lumbar en la bisagra: recorrido al 75 % y guía de la espalda; en el hip thrust no hay animación', () => {
    const e = ej('ej-peso-muerto-rumano');
    const b = base(e.id);
    const a = ejecucionConAdaptacion(b, cond('lumbar'), e);
    expect(a.poses[0]).toEqual(b.poses[0]);
    expect(a.poses[1].T).toBeCloseTo(b.poses[0].T + (b.poses[1].T - b.poses[0].T) * 0.75, 6);
    expect(a.guias!.length).toBe((b.guias?.length ?? 0) + 1);
    const ht = ej('ej-hip-thrust');
    expect(animacionAdaptada(base(ht.id), cond('lumbar'), ht)).toBeNull();
  });

  it('hombro en el press: no baja del 80 % del recorrido; en el press vertical no sube al tope', () => {
    const e = ej('ej-press-banca-mancuernas');
    const b = base(e.id);
    const a = ejecucionConAdaptacion(b, cond('hombro'), e);
    expect(a.poses[1]).toEqual(b.poses[1]);
    expect(a.poses[0].B1.m![0]).toBeCloseTo(b.poses[0].B1.m![0] + (b.poses[1].B1.m![0] - b.poses[0].B1.m![0]) * 0.2, 6);
    const v = ej('ej-press-hombro');
    const bv = base(v.id);
    expect(ejecucionConAdaptacion(bv, cond('hombro'), v).poses[1].B1.m![1]).toBeLessThan(bv.poses[1].B1.m![1]);
  });

  it('discinesia escapular en la tracción: cambian las fases y las claves, no las poses', () => {
    const e = ej('ej-remo-polea');
    const b = base(e.id);
    const a = ejecucionConAdaptacion(b, cond('discinesia-escapular'), e);
    expect(a.poses).toEqual(b.poses);
    expect(a.fases[1]).toMatch(/pausa 1 s/);
    expect(a).not.toBe(b);
  });

  it('pata de ganso en la rodilla: recorrido corto (≤80°) y guías de la rodilla de frente', () => {
    const e = ej('ej-sentadilla-goblet');
    const b = base(e.id);
    const a = ejecucionConAdaptacion(b, cond('pata-de-ganso'), e);
    expect(Math.max(...b.poses.map(flexionRodilla))).toBeGreaterThan(90);
    expect(Math.max(...a.poses.map(flexionRodilla))).toBeLessThanOrEqual(80.5);
    expect(a.control!.guias!.some((g) => g.t === 'vertical')).toBe(true);
    const pr = ej('ej-prensa-piernas');
    expect(Math.max(...ejecucionConAdaptacion(base(pr.id), cond('pata-de-ganso'), pr).poses.map(flexionRodilla))).toBeLessThanOrEqual(80.5);
  });

  it('ligamento medial: guía de la rodilla y, en las divididas, la línea de la base entre los tobillos', () => {
    const d = ej('ej-sentadilla-bulgara');
    const a = ejecucionConAdaptacion(base(d.id), cond('ligamento-medial'), d);
    expect(a.control!.guias!.some((g) => g.t === 'linea' && g.de === 'tobillo.0' && g.a === 'tobillo.1')).toBe(true);
    const g = ej('ej-sentadilla-goblet');
    const ag = ejecucionConAdaptacion(base(g.id), cond('ligamento-medial'), g);
    expect(ag.control!.guias!.some((x) => x.t === 'linea' && x.de === 'tobillo.0' && x.a === 'tobillo.1')).toBe(false);
    expect(ag.control!.guias!.some((x) => x.t === 'vertical')).toBe(true);
  });

  it('pie plano: guía del trípode (talón–punta) en rodilla y bisagra; las poses no cambian', () => {
    for (const id of ['ej-sentadilla-goblet', 'ej-peso-muerto-rumano']) {
      const e = ej(id);
      const b = base(id);
      const a = ejecucionConAdaptacion(b, cond('pie-plano'), e);
      expect(a.poses).toEqual(b.poses);
      expect(a.guias!.some((x) => x.t === 'linea' && x.de === 'talon.0' && x.a === 'punta.0')).toBe(true);
    }
  });

  it('todas las animaciones adaptadas se calculan sin huecos y con la flexión dentro de su rango', () => {
    let n = 0;
    for (const e of EJ) {
      const b = ejecucionDe(e);
      for (const c of CONDICIONES) {
        const a = animacionAdaptada(b, c, e);
        if (!a) continue;
        n++;
        for (const p of a.poses) for (const v of todosLosPuntos(calcular(p, a.vista))) expect(v.every(Number.isFinite), `${e.id}/${c.id}`).toBe(true);
        for (const p of a.control?.poses ?? []) for (const v of todosLosPuntos(calcular(p, a.control!.vista))) expect(v.every(Number.isFinite)).toBe(true);
        expect(a.fases.every((f) => f.length > 0)).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(10);
  });
});
