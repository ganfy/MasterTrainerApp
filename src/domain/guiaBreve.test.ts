import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import { IDS_CON_AJUSTE, ajusteDe } from './ajuste';
import { primeraFrase, primeraIdea, quePartes } from './breve';
import { ejecucionDe } from './ejecucion';
import { ejecucionDeMovilidad } from './ejecucionPrehab';
import { grupoEnfoquesDe } from './enfoques';
import { IDS_CON_ERRORES, erroresRXDe } from './erroresRX';
import { muneca3D } from './huesos/muneca3d';
import type { Ejercicio } from './types';
import { vistaFrenteDe } from './vistaFrente';
import { vistasDeGuia } from './vistasGuia';

const EJ = ejercicios as unknown as Ejercicio[];
const guias = [
  ...EJ.flatMap((e) => { const d = ejecucionDe(e); return d ? [{ id: e.id, v: vistasDeGuia(d, vistaFrenteDe(e.id, grupoEnfoquesDe(e.id)?.base ?? '')) }] : []; }),
  ...(movilidades as Array<{ id: string }>).flatMap((m) => { const d = ejecucionDeMovilidad(m.id); return d ? [{ id: m.id, v: vistasDeGuia(d) }] : []; }),
];

describe('la guía, corta', () => {
  it('corta por la primera idea sin dejar frases vacías', () => {
    expect(primeraIdea('baja hasta los muslos, no las rodillas: te ancla.')).toBe('baja hasta los muslos, no las rodillas');
    expect(primeraIdea('A 45°. Luego sube.')).toBe('A 45°');
    expect(primeraIdea('Más fácil: con las rodillas dobladas. Luego, estiradas.')).toBe('Más fácil: con las rodillas dobladas');
    expect(primeraFrase('Tira con los codos. Baja el peso.')).toBe('Tira con los codos.');
    expect(quePartes('Barra: por delante. No detrás.')).toEqual({ que: 'Barra', como: 'por delante' });
  });
  it.each(guias)('$id: cada dibujo se elige por un nombre distinto y sus textos caben en dos líneas', ({ v }) => {
    expect(new Set(v.map((x) => x.corto)).size).toBe(v.length);
    for (const x of v) {
      expect(x.corto.length, x.corto).toBeLessThan(32);
      for (const t of x.numeros.map(quePartes)) expect((t.que?.length ?? 0) + t.como.length, t.como).toBeLessThan(125);
    }
  });
  it('los puntos del ajuste son cortos', () => {
    for (const id of IDS_CON_AJUSTE) for (const p of (id.startsWith('ej-') ? ajusteDe(id) : ajusteDe('ej-propio-1', id))!.puntos) expect(primeraIdea(p.como).length, `${id} ${p.que}: ${primeraIdea(p.como)}`).toBeLessThan(110);
  });
});

describe('la muñeca en cada ejercicio', () => {
  const con = IDS_CON_ERRORES.flatMap((id) => [undefined, ...(grupoEnfoquesDe(id)?.enfoques.map((e) => e.id) ?? [])].flatMap((f) => erroresRXDe(id, f)).filter((x) => x.muneca).map((x) => ({ id, x })));
  it('está en los elegidos de la rutina', () => {
    for (const id of ['ej-jalon', 'ej-triceps-polea', 'ej-press-pecho-maquina', 'ej-curl-martillo', 'ej-elevaciones-laterales', 'ej-rotacion-externa-banda', 'ej-extension-muneca']) expect(con.some((c) => c.id === id), id).toBe(true);
  });
  it('se vence hacia un solo lado y se puede dibujar en todo el recorrido', () => {
    for (const { id, x } of con) {
      const m = x.muneca!;
      expect(!!m.menique !== !!m.palma, `${id} ${x.id}`).toBe(true);
      expect(x.certeza, x.id).toBeDefined();
      for (const f of [0, 0.5, 1]) {
        const q = muneca3D({ giro: m.giro, menique: (m.menique ?? 0) * f, palma: (m.palma ?? 0) * f }, m.menique ? 'dorso' : 'canto');
        expect([...q.piezas.map((p) => p.d), q.dorso, q.cierra, q.bordePulgar].join(), id).not.toMatch(/NaN|Infinity/);
      }
    }
  });
});
