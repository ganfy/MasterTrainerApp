import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import rutina from '../seed/rutina.json';
import { IDS_CON_DIBUJO_PROPIO, ejecucionDe } from './ejecucion';
import { calcular, extremosDe, mezclar, puntoDeAncla, sobreSegmento, todosLosPuntos } from './figura';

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

  it('las indicaciones de colocación tienen texto, anclas válidas y no se salen del dibujo', () => {
    let conAjustes = 0;
    for (const e of ejercicios) {
      const ej = ejecucionDe(e);
      if (!ej?.ajustes) continue;
      conAjustes++;
      expect(ej.generica, `${e.id}: un dibujo genérico no lleva indicaciones de una máquina`).toBeFalsy();
      expect(ej.ajustes.length, e.id).toBeLessThanOrEqual(4);
      for (const a of ej.ajustes) {
        expect(a.texto.trim().length, e.id).toBeGreaterThan(10);
        expect(a.d.every(Number.isFinite), e.id).toBe(true);
        for (const k of [0, 0.5, 1]) {
          const esq = calcular(mezclar(ej.poses[0], ej.poses[1], k), ej.vista);
          const p = puntoDeAncla(esq, a.ancla);
          expect(p.every(Number.isFinite), `${e.id}: ancla "${a.texto}"`).toBe(true);
          // La insignia no queda bajo el suelo.
          expect(p[1] + a.d[1], `${e.id}: insignia bajo el suelo`).toBeGreaterThan(-2);
        }
      }
    }
    expect(conAjustes).toBeGreaterThanOrEqual(15);
  });

  it('los ejercicios de la rutina con máquina o accesorio llevan indicaciones y esquema de agarre cuando hay algo que agarrar', () => {
    const conMaquina = ['ej-hip-thrust', 'ej-prensa-trineo', 'ej-curl-femoral', 'ej-extension-cuadriceps', 'ej-abduccion-maquina',
      'ej-jalon', 'ej-remo-polea', 'ej-press-pecho-maquina', 'ej-aperturas-posteriores'];
    for (const id of conMaquina) {
      const ej = ejecucionDe(porId.get(id)!)!;
      expect(ej.ajustes?.length, id).toBeGreaterThanOrEqual(2);
      expect(ej.agarre, id).toBeTruthy();
    }
  });

  it('los rodillos y almohadillas quedan pegados al segmento que sujetan', () => {
    for (const e of ejercicios) {
      const ej = ejecucionDe(e);
      for (const p of ej?.props ?? []) {
        if (p.t !== 'rodillo') continue;
        for (const k of [0, 0.5, 1]) {
          const esq = calcular(mezclar(ej!.poses[0], ej!.poses[1], k), ej!.vista);
          const lados: Array<0 | 1> = p.i === 'ambos' || (p.i === undefined && ej!.vista === 'frontal') ? [0, 1] : [p.i ?? 0];
          for (const i of lados) {
            const c = sobreSegmento(esq, p.seg, p.k, p.lado, i);
            const [a, b] = extremosDe(esq, p.seg, i);
            // Distancia del centro al segmento: no más que su separación declarada.
            const dx = b[0] - a[0], dy = b[1] - a[1];
            const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
            const d = Math.hypot(c[0] - (a[0] + dx * t), c[1] - (a[1] + dy * t));
            expect(d, `${e.id} k=${k}`).toBeLessThan(Math.abs(p.lado) + 0.5);
            expect(Math.abs(p.lado), `${e.id}: rodillo demasiado lejos del cuerpo`).toBeLessThanOrEqual(14);
          }
        }
      }
    }
  });

  it('un dibujo que solo sirve de guía no arrastra rodillos, numeración ni esquema de agarre de otro ejercicio', () => {
    for (const id of ['ej-dominada-asistida', 'ej-remo-mancuerna', 'ej-press-banca-mancuernas', 'ej-subida-cajon']) {
      const ej = ejecucionDe(porId.get(id)!)!;
      expect(ej.generica, id).toBe(true);
      expect(ej.ajustes, id).toBeUndefined();
      expect(ej.agarre, id).toBeUndefined();
      expect(ej.props?.some((p) => p.t === 'rodillo' || p.t === 'asa'), id).toBeFalsy();
    }
    // El dibujo propio sí los conserva.
    expect(ejecucionDe(porId.get('ej-jalon')!)!.props?.some((p) => p.t === 'rodillo')).toBe(true);
    // Y la prensa de piernas hereda las indicaciones del trineo, porque se coloca igual.
    expect(ejecucionDe(porId.get('ej-prensa-piernas')!)!.ajustes?.length).toBeGreaterThanOrEqual(2);
  });
});
