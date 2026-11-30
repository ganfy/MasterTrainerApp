import { describe, expect, it } from 'vitest';
import ejercicios from '../../seed/ejercicios.json';
import { calcular, mezclar } from '../figura';
import { ejecucionDe } from '../ejecucion';
import { REGIONES } from '../silueta';
import { armarCuerpo, tileACm } from './armar';
import { DORSAL } from './dorsal';
import { FRONTAL } from './frontal';
import { LATERAL } from './lateral';
import { puntos, trazo } from './geometria';
import { REF, dosPuntos } from './rig';

describe('muñeco vectorial', () => {
  it('geometría: «x,y» y «x,y!» (esquina) y el trazo suave cerrado o abierto', () => {
    const p = puntos('0,0 1,2! 3,1');
    expect(p).toEqual([[0, 0], [1, 2, 1], [3, 1]]);
    expect(trazo([[0, 0], [1, 0], [1, 1]], [false, false, false], true)).toMatch(/Z$/);
    expect(trazo([[0, 0], [1, 0], [1, 1]], [false, false, false], false)).not.toMatch(/Z/);
  });

  it('la transformación de dos puntos lleva los extremos del hueso a los del esqueleto', () => {
    const T = dosPuntos([0, 0], [0, -46], [10, 20], [30, 30]);
    const a = T([0, 0]);
    const b = T([0, -46]);
    expect(a[0]).toBeCloseTo(10);
    expect(a[1]).toBeCloseTo(20);
    expect(b[0]).toBeCloseTo(30);
    expect(b[1]).toBeCloseTo(30);
  });

  it('las piezas en tile encajan en el perfil: el muslo acaba donde empieza la pierna', () => {
    for (const vista of ['lateral', 'frontal'] as const) {
      const rodillaMuslo = tileACm('muslo', vista, 1, 0);
      const rodillaPierna = tileACm('pierna', vista, 0, 0);
      expect(rodillaMuslo[1]).toBeCloseTo(rodillaPierna[1]);
      expect(rodillaMuslo[1]).toBeCloseTo(-REF.muslo);
    }
    // El borde delantero del muslo queda por delante del trasero.
    expect(tileACm('muslo', 'lateral', 0.5, 1)[0]).toBeGreaterThan(tileACm('muslo', 'lateral', 0.5, -1)[0]);
  });

  it('cada músculo que nombran las piezas existe en el mapa de regiones de la app', () => {
    const conocidos = new Set(Object.keys(REGIONES));
    for (const pz of [...LATERAL, ...FRONTAL, ...DORSAL]) if (pz.m) expect(conocidos.has(pz.m), `${pz.id}: ${pz.m}`).toBe(true);
  });

  it('cada músculo del mapa de regiones se dibuja en las vistas donde la app lo marca (salvo los que no tienen pieza propia)', () => {
    const PADRES: Record<string, string[]> = { deltoides: ['deltoides anterior', 'deltoides medio', 'deltoides posterior'] };
    const vistas = { L: LATERAL, F: FRONTAL, D: DORSAL } as const;
    // Sin pieza propia en esa vista: o quedan tapados por otros músculos o son profundos.
    const SIN_PIEZA = new Set(['glúteo menor', 'flexores de cadera', 'tibial anterior@D']);
    const faltan: string[] = [];
    for (const [musculo, v] of Object.entries(REGIONES)) {
      for (const clave of Object.keys(v) as Array<keyof typeof vistas>) {
        const nombres = new Set([musculo, ...(PADRES[musculo] ?? [])]);
        if (!vistas[clave].some((p) => p.m && nombres.has(p.m)) && !SIN_PIEZA.has(musculo) && !SIN_PIEZA.has(`${musculo}@${clave}`)) faltan.push(`${musculo} (${clave})`);
      }
    }
    expect(faltan).toEqual([]);
  });

  it('los identificadores de pieza no se repiten dentro de una vista', () => {
    for (const arte of [LATERAL, FRONTAL, DORSAL]) {
      const ids = arte.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('cualquier ejercicio, en cualquier momento del movimiento y en sus dos vistas, da trazos finitos y los músculos que trabajan salen marcados', () => {
    let con = 0;
    for (const e of ejercicios as Array<{ id: string; patron: string; musculosPrimarios: string[] }>) {
      const ej = ejecucionDe(e);
      if (!ej) continue;
      const vistas = [{ vista: ej.vista, poses: ej.poses, espalda: ej.espalda }, ...(ej.control ? [{ vista: ej.control.vista, poses: ej.control.poses, espalda: ej.control.espalda }] : [])];
      for (const v of vistas) {
        for (const k of [0, 0.5, 1]) {
          const esq = calcular(mezclar(v.poses[0], v.poses[1], k), v.vista);
          const res = Object.fromEntries(e.musculosPrimarios.map((m) => [m, 'principal' as const]));
          const grupos = armarCuerpo(esq, res, !!(v as { espalda?: boolean }).espalda);
          expect(grupos.length, e.id).toBeGreaterThan(0);
          for (const g of grupos) {
            for (const pz of g.piezas) {
              expect(pz.d, `${e.id} ${pz.id}`).not.toMatch(/NaN|Infinity|undefined/);
              expect(pz.d.length, `${e.id} ${pz.id}`).toBeGreaterThan(8);
            }
            if (g.piezas.some((p) => p.nivel === 'principal')) con++;
          }
        }
      }
    }
    expect(con).toBeGreaterThan(50);
  });
});
