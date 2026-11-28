import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import { CONDICIONES, condicionesPara, consejosPara, familiaDe } from './adaptaciones';
import { sinRegion } from './anatomia';
import { ejecucionDe } from './ejecucion';
import { GRUPOS_ENFOQUE, ejecucionConEnfoque, escenaDe, grupoEnfoquesDe } from './enfoques';
import { ESCENAS, type EscenaId } from './escenasPP';
import { calcular, mezclar, todosLosPuntos } from './figura';
import { TOLERANCIA_RODILLA, dibujar, resolverPierna } from './primeraPersona';
import { MUSCULOS_DIBUJABLES } from './silueta';
import type { Ejercicio } from './types';

const EJ = ejercicios as unknown as Ejercicio[];
const ej = (id: string) => EJ.find((e) => e.id === id)!;
const K = [0, 0.25, 0.5, 0.75, 1];

/** Ángulo interno de la rodilla (180 = estirada) en grados. */
function anguloRodilla(p: ReturnType<typeof resolverPierna>): number {
  const a = p.cadera.map((v, i) => v - p.rodilla[i]);
  const b = p.tobillo.map((v, i) => v - p.rodilla[i]);
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return (Math.acos(d / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI;
}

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
    for (const g of GRUPOS_ENFOQUE) for (const e of g.enfoques) for (const c of Object.keys(e.condiciones ?? {})) expect(ids.has(c as never), c).toBe(true);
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

describe('vista en primera persona', () => {
  const casos = GRUPOS_ENFOQUE.flatMap((g) => g.ejercicioIds.flatMap((id) => {
    const esc = escenaDe(g, id);
    return esc && esc in ESCENAS ? g.enfoques.map((e) => ({ g, id, esc: esc as EscenaId, enfoque: e.id })) : [];
  }));

  it('cada escena sabe dibujar todos los enfoques de su grupo', () => {
    for (const { esc, enfoque } of casos) expect(ESCENAS[esc].enfoques, `${esc}/${enfoque}`).toContain(enfoque);
    expect(escenaDe(grupoEnfoquesDe('ej-puente-gluteo'), 'ej-puente-gluteo')).toBeUndefined();
  });

  it('bien hecho, cada rodilla sigue la línea del pie; con valgo se va hacia dentro', () => {
    for (const { esc, enfoque, id } of casos) {
      for (const k of K) {
        const bien = dibujar(ESCENAS[esc].cuadro(k, { enfoque, error: null, ejercicioId: id }));
        expect(bien.lecturas.length, `${esc}/${enfoque}`).toBeGreaterThan(0);
        for (const l of bien.lecturas) expect(Math.abs(l.desvio), `${esc}/${enfoque} k=${k}`).toBeLessThanOrEqual(TOLERANCIA_RODILLA);
      }
      const valgo = ESCENAS[esc].errores.some((e) => e.id === 'valgo');
      if (!valgo) continue;
      // Con la rodilla doblada el valgo se ve; se mira en el extremo más flexionado.
      const flexionado = esc === 'prensa' || esc === 'prensa-una' || esc === 'hipthrust' ? 0 : 1;
      const mal = dibujar(ESCENAS[esc].cuadro(flexionado, { enfoque, error: 'valgo', ejercicioId: id }));
      for (const l of mal.lecturas) {
        expect(l.ok, `${esc}/${enfoque}`).toBe(false);
        expect(l.desvio, `${esc}/${enfoque}`).toBeLessThan(0);
      }
    }
  });

  it('los trazos son números válidos en todo el recorrido y en cada error', () => {
    for (const { esc, enfoque, id } of casos) {
      for (const error of [null, ...ESCENAS[esc].errores.map((e) => e.id)]) {
        for (const k of K) {
          const d = dibujar(ESCENAS[esc].cuadro(k, { enfoque, error, ejercicioId: id }), { 'cuádriceps': 'principal', aductores: 'secundario' });
          for (const c of [...d.capas, ...d.guias]) expect(c.d, `${esc}/${enfoque}/${error}`).not.toMatch(/NaN|Infinity/);
        }
      }
    }
  });

  it('los huesos conservan su largo (la rodilla se calcula, no se estira)', () => {
    for (const { esc, enfoque, id } of casos) {
      for (const k of K) {
        for (const p of ESCENAS[esc].cuadro(k, { enfoque, error: null, ejercicioId: id }).piernas) {
          const r = resolverPierna(p);
          const muslo = Math.hypot(...r.rodilla.map((v, i) => v - r.cadera[i]));
          expect(muslo, `${esc}/${enfoque}`).toBeCloseTo(46, 0);
        }
      }
    }
  });

  it('en la prensa, con los pies altos la rodilla se dobla menos abajo que con los pies bajos', () => {
    const rodilla = (enfoque: string) =>
      anguloRodilla(resolverPierna(ESCENAS.prensa.cuadro(0, { enfoque, error: null, ejercicioId: 'ej-prensa-piernas' }).piernas[0]));
    expect(rodilla('altos')).toBeGreaterThan(rodilla('medio'));
    expect(rodilla('medio')).toBeGreaterThan(rodilla('bajos'));
    // Arriba, sin bloquear.
    const arriba = anguloRodilla(resolverPierna(ESCENAS.prensa.cuadro(1, { enfoque: 'medio', error: null, ejercicioId: 'ej-prensa-piernas' }).piernas[0]));
    expect(arriba).toBeLessThan(172);
  });

  it('en la búlgara, con paso corto la rodilla avanza más allá de la punta y con paso largo la espinilla queda casi vertical', () => {
    const pierna = (enfoque: string) => resolverPierna(ESCENAS.dividida.cuadro(1, { enfoque, error: null, ejercicioId: 'ej-sentadilla-bulgara' }).piernas[0]);
    const corto = pierna('cuadriceps');
    const largo = pierna('gluteo');
    expect(corto.rodilla[1]).toBeGreaterThan(20);
    expect(Math.abs(largo.rodilla[1] - largo.tobillo[1])).toBeLessThan(8);
  });

  it('cubre los ejercicios de pierna donde la vista ayuda a colocarse', () => {
    for (const id of ['ej-prensa-piernas', 'ej-prensa-unilateral', 'ej-sentadilla-bulgara', 'ej-sentadilla-goblet', 'ej-hip-thrust', 'ej-hip-thrust-unilateral', 'ej-subida-cajon', 'ej-step-down', 'ej-gemelos-pie', 'ej-gemelos-unilateral']) {
      expect(escenaDe(grupoEnfoquesDe(id), id), id).toBeDefined();
    }
  });

  it('en los gemelos el talón baja del escalón al empezar y sube al final', () => {
    const talon = (k: number) => ESCENAS.gemelos.cuadro(k, { enfoque: 'neutras', error: null, ejercicioId: 'ej-gemelos-pie' }).piernas[0].pie.talon[2];
    expect(talon(0)).toBeLessThan(0);
    expect(talon(1)).toBeGreaterThan(5);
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
