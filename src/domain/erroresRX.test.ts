import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import movilidad from '../seed/movilidades.json';
import { puntosDeEsqueleto } from './alineacion';
import { IDS_CON_ERRORES, erroresRXDe } from './erroresRX';
import { centroMano } from './figura';
import { grupoEnfoquesDe } from './enfoques';
import { esqueletoRX, regionRX } from './testsRX';

const ids = new Set([...ejercicios, ...movilidad].map((e) => (e as { id: string }).id));
const PROPIO = 'ej-propio-x';
const errores = (id: string, enf?: string) => (/^(ej|mov)-/.test(id) ? erroresRXDe(id, enf) : erroresRXDe(PROPIO, enf, id));
const TODOS = IDS_CON_ERRORES.flatMap((id) => [undefined, ...(grupoEnfoquesDe(id)?.enfoques.map((e) => e.id) ?? [])].flatMap((enf) => errores(id, enf).map((x) => ({ id, enf, x }))));

describe('errores comparados', () => {
  it('son de ejercicios que existen y no se repiten dentro de cada uno', () => {
    for (const id of IDS_CON_ERRORES) {
      if (/^(ej|mov)-/.test(id)) expect(ids.has(id), id).toBe(true);
      const l = errores(id);
      expect(l.length, id).toBeGreaterThan(0);
      expect(new Set(l.map((x) => x.id)).size, id).toBe(l.length);
    }
  });

  it('cada pareja es primero la correcta y luego el error, con sus piezas y efectos dibujados', () => {
    for (const { id, x } of TODOS) {
      expect(x.estados.map((s) => s.ok), `${id} ${x.id}`).toEqual([true, false]);
      if (!x.region) continue;
      for (const s of x.estados) for (const k of [0, 0.5, 1]) {
        const r = regionRX(x, s, k)!;
        const piezas = new Set(r.formas.map((f) => f.id));
        for (const e of x.estructuras) expect(piezas.has(e.piezas[0]), `${x.id}: ${e.nombre}`).toBe(true);
        for (const f of r.formas) expect(f.d, `${x.id} ${f.id}`).not.toMatch(/NaN|Infinity/);
        for (const p of x.estados[1].procesos ?? []) expect(r.efectos.some((e) => e.id === p.efecto), `${x.id}: ${p.efecto}`).toBe(true);
      }
    }
  });

  it('el error se distingue a simple vista: la línea que se compara se aparta de la correcta', () => {
    for (const { id, x } of TODOS) {
      if (x.soloRX) continue; // por fuera no se ve: lo enseñan los rayos X
      const giro = (n: 0 | 1, k: number) => {
        const e = esqueletoRX(x, x.estados[n], x.estados[n].ritmo?.(k) ?? k);
        const p = { ...puntosDeEsqueleto(e), 'nudillos.0': centroMano(e, 0), 'nudillos.1': centroMano(e, 1) } as Record<string, [number, number]>;
        return x.senal.map((s) => p[s]).slice(1).map((q, i) => Math.atan2(q[1] - p[x.senal[i]][1], q[0] - p[x.senal[i]][0]));
      };
      const max = Math.max(...[0, 0.5, 1].flatMap((k) => { const a = giro(0, k), b = giro(1, k); return a.map((g, i) => Math.abs(Math.atan2(Math.sin(g - b[i]), Math.cos(g - b[i])))); }));
      expect((max * 180) / Math.PI, `${id} ${x.id}`).toBeGreaterThan(15);
    }
  });

  it('en el error cada proceso va a más, salvo en los que solo restan trabajo, y todos citan fuentes', () => {
    for (const { id, x } of TODOS) {
      expect(x.fuentes.length, x.id).toBeGreaterThan(0);
      expect(x.certeza, x.id).toBeDefined();
      // Los que vienen de unos rayos X ya hechos cuentan también lo que baja.
      if (x.id.startsWith('rx-')) continue;
      for (const p of x.estados[1].procesos ?? []) {
        const [a, b] = [0, 1].map((n) => regionRX(x, x.estados[n], 1)!.efectos.find((e) => e.id === p.efecto)!.fuerza);
        if (x.tipo === 'cuida') expect(b - a, `${id} ${x.id} ${p.efecto}`).toBeGreaterThan(0.25);
        else expect(a - b, `${id} ${x.id} ${p.efecto}`).toBeGreaterThan(0.25);
      }
    }
  });
});
