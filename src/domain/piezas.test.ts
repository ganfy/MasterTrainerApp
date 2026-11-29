import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import { ejecucionDe } from './ejecucion';
import { calcular, mezclar, type Vec } from './figura';
import datos from './piezas.json';
import { PIEZAS_DISPONIBLES, aplicar, colocarPiezas, dosPuntos, tresPuntos, } from './piezas';

const cerca = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('muñeco por piezas', () => {
  it('cada pieza del manifiesto tiene su imagen y sus anclajes caen dentro de ella', () => {
    for (const n of PIEZAS_DISPONIBLES) {
      expect(existsSync(`src/assets/piezas/${n}.webp`), n).toBe(true);
      const p = (datos as Record<string, { w: number; h: number; anclas: Record<string, number[]> }>)[n];
      for (const [k, [x, y]] of Object.entries(p.anclas)) {
        expect(x, `${n}.${k}`).toBeGreaterThanOrEqual(0);
        expect(x, `${n}.${k}`).toBeLessThanOrEqual(p.w);
        expect(y, `${n}.${k}`).toBeGreaterThanOrEqual(0);
        expect(y, `${n}.${k}`).toBeLessThanOrEqual(p.h);
      }
    }
  });

  it('los anclajes de una pieza caen exactamente sobre las articulaciones', () => {
    const m = dosPuntos('muslo-izq', 'cadera', 'rodilla', [10, -90], [30, -50], 0.8);
    expect(cerca(aplicar(m, datos['muslo-izq'].anclas.cadera), [10, -90])).toBeLessThan(1e-6);
    expect(cerca(aplicar(m, datos['muslo-izq'].anclas.rodilla), [30, -50])).toBeLessThan(1e-6);
    const t = tresPuntos('torso-frente', ['hombroI', 'hombroD', 'base'], [[-14, -140], [14, -141], [0, -88]]);
    expect(cerca(aplicar(t, datos['torso-frente'].anclas.hombroI), [-14, -140])).toBeLessThan(1e-6);
    expect(cerca(aplicar(t, datos['torso-frente'].anclas.base), [0, -88])).toBeLessThan(1e-6);
  });

  it('el codo del brazo y el del antebrazo coinciden en todo el recorrido de cada ejercicio con dibujo', () => {
    for (const e of ejercicios as Array<{ id: string; patron: string }>) {
      const ej = ejecucionDe(e);
      if (!ej) continue;
      const escenas = [{ vista: ej.vista, poses: ej.poses }, ...(ej.control ? [{ vista: ej.control.vista, poses: ej.control.poses }] : [])];
      for (const esc of escenas) {
        for (const k of [0, 0.5, 1]) {
          const sk = calcular(mezclar(esc.poses[0], esc.poses[1], k), esc.vista);
          const piezas = colocarPiezas(sk);
          for (const p of piezas) for (const v of p.m) expect(Number.isFinite(v), `${e.id} ${p.pieza}`).toBe(true);
          const brazo = piezas.find((p) => p.pieza.startsWith('brazo-'))!;
          const ante = piezas.find((p) => p.pieza === brazo.pieza.replace('brazo', 'antebrazo'))!;
          const nb = brazo.pieza as 'brazo-lado';
          const na = ante.pieza as 'antebrazo-lado';
          expect(cerca(aplicar(brazo.m, datos[nb].anclas.codo), aplicar(ante.m, datos[na].anclas.codo)), e.id).toBeLessThan(0.01);
        }
      }
    }
  });

  it('la cabeza no se desencaja: su base cae dentro del cuello del tronco en todo el recorrido', () => {
    const d = datos as unknown as Record<string, { anclas: Record<string, number[]> }>;
    for (const e of ejercicios as Array<{ id: string; patron: string }>) {
      const ej = ejecucionDe(e);
      if (!ej) continue;
      const escenas = [{ vista: ej.vista, poses: ej.poses }, ...(ej.control ? [{ vista: ej.control.vista, poses: ej.control.poses }] : [])];
      for (const esc of escenas) {
        for (const k of [0, 0.5, 1]) {
          for (const espalda of [false, true]) {
            const piezas = colocarPiezas(calcular(mezclar(esc.poses[0], esc.poses[1], k), esc.vista), { espalda });
            const tronco = piezas.find((p) => p.pieza.startsWith('torso-'))!;
            const base = piezas.find((p) => p.pieza === 'cuello-frente' || p.pieza === 'cabeza-perfil')!;
            const ancla = base.pieza === 'cuello-frente' ? d['cuello-frente'].anclas.base : d['cabeza-perfil'].anclas.cuello;
            const cuelloTronco = aplicar(tronco.m, d[tronco.pieza].anclas.cuello);
            expect(cerca(aplicar(base.m, ancla), cuelloTronco), `${e.id} ${esc.vista} k=${k}`).toBeLessThan(6);
            // Y se dibuja antes que el tronco, que tapa la unión.
            expect(piezas.indexOf(base), e.id).toBeLessThan(piezas.indexOf(tronco));
          }
        }
      }
    }
  });
});
