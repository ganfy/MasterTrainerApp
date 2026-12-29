import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import { CONDICIONES, condicionesDeEnfoque, condicionesPara, consejosPara, familiaDe, notaDe } from './adaptaciones';
import { sinRegion } from './anatomia';
import { ejecucionDe } from './ejecucion';
import { GRUPOS_ENFOQUE, ejecucionConEnfoque, grupoEnfoquesDe } from './enfoques';
import { calcular, mezclar, todosLosPuntos } from './figura';
import { MUSCULOS_DIBUJABLES } from './silueta';
import type { Ejercicio } from './types';

const EJ = ejercicios as unknown as Ejercicio[];
const ej = (id: string) => EJ.find((e) => e.id === id)!;
const K = [0, 0.25, 0.5, 0.75, 1];

describe('enfoques (colocaciones y variantes)', () => {
  it('cada grupo apunta a ejercicios del catálogo, sin repetir ejercicio entre grupos, y su enfoque base existe', () => {
    const vistos = new Set<string>();
    for (const g of GRUPOS_ENFOQUE) {
      expect(g.estado).toBe('borrador');
      expect(g.enfoques.some((e) => e.id === g.base), g.id).toBe(true);
      for (const id of g.ejercicioIds) {
        expect(ej(id), id).toBeDefined();
        expect(vistos.has(id), id).toBe(false);
        vistos.add(id);
      }
    }
  });

  it('los músculos de cada enfoque tienen región en el atlas y en la silueta', () => {
    for (const g of GRUPOS_ENFOQUE) {
      for (const e of g.enfoques) {
        const todos = [...e.primarios, ...e.secundarios];
        expect(e.primarios.length, `${g.id}/${e.id}`).toBeGreaterThan(0);
        expect(sinRegion(todos), `${g.id}/${e.id}`).toEqual([]);
        for (const m of todos) expect(MUSCULOS_DIBUJABLES, `${g.id}/${e.id}: ${m}`).toContain(m);
        expect(e.primarios.filter((m) => e.secundarios.includes(m)), `${g.id}/${e.id}`).toEqual([]);
      }
    }
  });

  it('la colocación mueve el énfasis como dice la biomecánica general', () => {
    const prensa = grupoEnfoquesDe('ej-prensa-piernas')!;
    const en = (id: string) => prensa.enfoques.find((e) => e.id === id)!;
    expect(en('altos').primarios).toContain('glúteo mayor');
    expect(en('altos').primarios).not.toContain('cuádriceps');
    expect(en('bajos').primarios).toEqual(['cuádriceps']);
    expect(en('ancho').primarios).toContain('aductores');
    const div = grupoEnfoquesDe('ej-sentadilla-bulgara')!;
    expect(div.enfoques.find((e) => e.id === 'cuadriceps')!.primarios).toEqual(['cuádriceps']);
    expect(div.enfoques.find((e) => e.id === 'gluteo')!.primarios).toEqual(['glúteo mayor']);
    // En la prensa los isquiotibiales apenas cambian de largo (se acortan en la rodilla y se alargan en la cadera):
    // con los pies al centro no se marcan como principales.
    expect(en('medio').primarios).not.toContain('isquiotibiales');
  });

  it('las notas por condición usan condiciones que existen', () => {
    const ids = new Set(CONDICIONES.map((c) => c.id));
    for (const g of GRUPOS_ENFOQUE) for (const e of g.enfoques) for (const c of condicionesDeEnfoque(e)) expect(ids.has(c as never), c).toBe(true);
  });

  it('el dibujo lateral con enfoque sigue siendo alcanzable y cambia la postura', () => {
    for (const id of ['ej-sentadilla-bulgara', 'ej-hip-thrust', 'ej-peso-muerto-rumano']) {
      const base = ejecucionDe(ej(id))!;
      const g = grupoEnfoquesDe(id)!;
      for (const e of g.enfoques) {
        const x = ejecucionConEnfoque(id, base, e.id);
        for (const k of K) {
          const pts = todosLosPuntos(calcular(mezclar(x.poses[0], x.poses[1], k), x.vista));
          for (const p of pts) expect(Number.isFinite(p[0]) && Number.isFinite(p[1]), `${id}/${e.id}`).toBe(true);
        }
      }
      const [a, b] = g.enfoques.map((e) => ejecucionConEnfoque(id, base, e.id));
      expect(JSON.stringify(a.poses)).not.toBe(JSON.stringify(b.poses));
    }
  });
});

describe('adaptaciones por condición', () => {
  const prehab = new Set((movilidades as Array<{ id: string }>).map((m) => m.id));

  it('cada condición sugiere prehab que existe y está en borrador', () => {
    for (const c of CONDICIONES) {
      expect(c.estado).toBe('borrador');
      expect(c.prehab.length, c.id).toBeGreaterThan(0);
      for (const id of c.prehab) expect(prehab.has(id), `${c.id}: ${id}`).toBe(true);
    }
  });

  it('clasifica los ejercicios por familia', () => {
    expect(familiaDe(ej('ej-prensa-piernas'))).toBe('rodilla');
    expect(familiaDe(ej('ej-extension-cuadriceps'))).toBe('pierna');
    expect(familiaDe(ej('ej-gemelos-pie'))).toBe('pantorrilla');
    expect(familiaDe(ej('ej-elevaciones-laterales'))).toBe('brazo');
    expect(familiaDe(ej('ej-remo-polea'))).toBe('traccion');
  });

  it('da consejos donde aplican y no los inventa donde no', () => {
    const condro = CONDICIONES.find((c) => c.id === 'condromalacia')!;
    expect(consejosPara(condro, ej('ej-prensa-piernas')).join(' ')).toMatch(/pies al centro o un poco altos/i);
    expect(consejosPara(condro, ej('ej-extension-cuadriceps')).join(' ')).toMatch(/90° a unos 45°/);
    expect(consejosPara(condro, ej('ej-jalon'))).toEqual([]);
    const escap = CONDICIONES.find((c) => c.id === 'discinesia-escapular')!;
    expect(consejosPara(escap, ej('ej-remo-polea')).length).toBeGreaterThan(0);
    expect(consejosPara(escap, ej('ej-prensa-piernas'))).toEqual([]);
    // Todo ejercicio del catálogo tiene al menos una condición con consejos.
    for (const e of EJ) expect(condicionesPara(e).length, e.id).toBeGreaterThan(0);
  });
});

describe('notas por condición: catálogo central y efectos', () => {
  const efectosUsados = new Set(GRUPOS_ENFOQUE.flatMap((g) => g.enfoques.flatMap((e) => e.efectos ?? [])));
  const efectosDelCatalogo = new Set(CONDICIONES.flatMap((c) => Object.keys(c.porEfecto ?? {})));

  it('cada efecto que declara una colocación tiene nota en alguna condición, y cada nota del catálogo se usa', () => {
    for (const ef of efectosUsados) expect(efectosDelCatalogo.has(ef), `sin nota: ${ef}`).toBe(true);
    for (const ef of efectosDelCatalogo) expect(efectosUsados.has(ef as never), `sin uso: ${ef}`).toBe(true);
  });

  it('la nota propia de una colocación manda sobre el catálogo; con varios efectos, la precaución sobre lo que conviene', () => {
    expect(notaDe({ efectos: ['menos-flexion-rodilla'] }, 'condromalacia')?.tipo).toBe('recomendado');
    expect(notaDe({ efectos: ['menos-flexion-rodilla', 'mas-flexion-rodilla'] }, 'condromalacia')?.tipo).toBe('precaucion');
    const propia = { tipo: 'precaucion', texto: 'propia' } as const;
    expect(notaDe({ efectos: ['menos-flexion-rodilla'], condiciones: { condromalacia: propia } }, 'condromalacia')).toBe(propia);
    expect(notaDe({}, 'condromalacia')).toBeUndefined();
    expect(notaDe({ efectos: ['agarre-neutro'] }, 'valgo')).toBeUndefined();
  });

  it('no se vuelven a repetir notas: las propias son únicas y no copian al catálogo', () => {
    const vistos = new Map<string, string>();
    const delCatalogo = new Set(CONDICIONES.flatMap((c) => Object.values(c.porEfecto ?? {}).map((n) => `${c.id}|${n.texto}`)));
    for (const g of GRUPOS_ENFOQUE) for (const e of g.enfoques) {
      for (const [c, n] of Object.entries(e.condiciones ?? {})) {
        const clave = `${c}|${n!.tipo}|${n!.texto}`;
        expect(vistos.has(clave), `repetida en ${g.id}/${e.id} y ${vistos.get(clave)}: ${n!.texto}`).toBe(false);
        vistos.set(clave, `${g.id}/${e.id}`);
        expect(delCatalogo.has(`${c}|${n!.texto}`), `${g.id}/${e.id} copia al catálogo`).toBe(false);
        // Una nota propia no debe contradecir lo que ya dicen los efectos de la misma colocación.
        const porEfecto = (e.efectos ?? []).map((ef) => CONDICIONES.find((x) => x.id === c)?.porEfecto?.[ef]).filter(Boolean);
        expect(porEfecto.length, `${g.id}/${e.id}: la nota de ${c} ya sale de los efectos`).toBe(0);
      }
    }
  });

  it('las 60 notas de antes siguen marcando lo mismo en los ejercicios con grupo', () => {
    const marca = (grupo: string, enfoque: string, c: never) => notaDe(GRUPOS_ENFOQUE.find((g) => g.id === grupo)!.enfoques.find((e) => e.id === enfoque)!, c)?.tipo;
    expect(marca('enf-prensa', 'bajos', 'condromalacia' as never)).toBe('precaucion');
    expect(marca('enf-prensa', 'altos', 'tobillo-rigido' as never)).toBe('recomendado');
    expect(marca('enf-prensa', 'altos', 'lumbar' as never)).toBe('precaucion');
    expect(marca('enf-sentadilla', 'sumo', 'valgo' as never)).toBe('precaucion');
    expect(marca('enf-pared', 'profunda', 'condromalacia' as never)).toBe('precaucion');
    expect(marca('enf-jalon', 'neutro', 'hombro' as never)).toBe('recomendado');
  });
});

