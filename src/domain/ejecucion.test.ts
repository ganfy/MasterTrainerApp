import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import rutina from '../seed/rutina.json';
import { IDS_CON_DIBUJO_PROPIO, ejecucionDe } from './ejecucion';
import { calcular, mezclar, todosLosPuntos } from './figura';

const porId = new Map(ejercicios.map((e) => [e.id, e]));

describe('ilustraciones de ejecución', () => {
  it('todo ejercicio de la rutina tiene dibujo propio (no genérico)', () => {
    const usados = new Set(rutina.dias.flatMap((d) => d.items).filter((i) => i.tipo === 'ejercicio').map((i) => i.refId));
    for (const id of usados) {
      const e = ejecucionDe(porId.get(id)!);
      expect(e, id).not.toBeNull();
      expect(e!.generica, id).toBeFalsy();
    }
  });

  it('solo hay dibujos para ejercicios que existen', () => {
    for (const id of IDS_CON_DIBUJO_PROPIO) expect(porId.has(id), id).toBe(true);
  });

  it('un ejercicio sin dibujo propio usa el patrón y lo declara genérico; el aislamiento sin dibujo no inventa uno', () => {
    expect(ejecucionDe(porId.get('ej-subida-cajon')!)?.generica).toBe(true);
    expect(ejecucionDe(porId.get('ej-curl-biceps')!)).toBeNull();
    expect(ejecucionDe(porId.get('ej-dominada-asistida')!)?.generica).toBe(true);
    expect(ejecucionDe(porId.get('ej-sentadilla-goblet')!)?.generica).toBeFalsy();
  });

  it('todas las poses dan puntos válidos, sin nada bajo el suelo, y los objetivos fijados se alcanzan', () => {
    for (const e of ejercicios) {
      const ej = ejecucionDe(e);
      if (!ej) continue;
      for (const k of [0, 0.25, 0.5, 0.75, 1]) {
        const pose = mezclar(ej.poses[0], ej.poses[1], k);
        const esq = calcular(pose, ej.vista);
        for (const [x, h] of todosLosPuntos(esq)) {
          expect(Number.isFinite(x) && Number.isFinite(h), `${e.id} k=${k}`).toBe(true);
          expect(h, `${e.id} k=${k}: un punto quedó bajo el suelo`).toBeGreaterThan(-4);
        }
      }
      // Pies y manos fijados (cinemática inversa) quedan donde se pidió, salvo estiramiento total.
      for (const pose of ej.poses) {
        const esq = calcular(pose, ej.vista);
        ([pose.P1, pose.P2 ?? pose.P1] as const).forEach((p, i) => {
          if (!p.a) return;
          const real = esq.piernas[i].extremo;
          expect(Math.hypot(real[0] - p.a[0], real[1] - p.a[1]), `${e.id}: pierna ${i}`).toBeLessThan(2);
        });
        ([pose.B1, pose.B2 ?? pose.B1] as const).forEach((b, i) => {
          if (!b.m) return;
          const real = esq.brazos[i].extremo;
          expect(Math.hypot(real[0] - b.m[0], real[1] - b.m[1]), `${e.id}: brazo ${i}`).toBeLessThan(2.5);
        });
      }
    }
  });

  it('la pose intermedia queda entre las dos y los extremos coinciden', () => {
    const ej = ejecucionDe(porId.get('ej-hip-thrust')!)!;
    const a = calcular(mezclar(ej.poses[0], ej.poses[1], 0), ej.vista);
    const b = calcular(mezclar(ej.poses[0], ej.poses[1], 1), ej.vista);
    const m = calcular(mezclar(ej.poses[0], ej.poses[1], 0.5), ej.vista);
    expect(m.cadera[0][1]).toBeGreaterThan(Math.min(a.cadera[0][1], b.cadera[0][1]) - 0.001);
    expect(m.cadera[0][1]).toBeLessThan(Math.max(a.cadera[0][1], b.cadera[0][1]) + 0.001);
    expect(a.cadera[0][1]).toBeLessThan(b.cadera[0][1]); // la cadera sube
  });
});
