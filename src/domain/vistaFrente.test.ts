import { describe, expect, it } from 'vitest';
import { silueta } from './silueta';
import { baseDe, grupoEnfoquesDe } from './enfoques';
import { erroresRXDe } from './erroresRX';
import { calcular, poseEn } from './figura';
import { IDS_DE_FRENTE, vistaFrenteDe } from './vistaFrente';

const K = [0, 0.25, 0.5, 0.75, 1];
const casos = IDS_DE_FRENTE.flatMap((id) => (grupoEnfoquesDe(id)?.enfoques ?? []).map((e) => ({ id, enfoque: e.id })));

describe('vista de frente de los ejercicios de pierna', () => {
  it('cubre los que cambian con la colocación y dibuja el cuerpo entero en todas', () => {
    for (const id of IDS_DE_FRENTE) expect(grupoEnfoquesDe(id), id).toBeDefined();
    for (const { id, enfoque } of casos) {
      const v = vistaFrenteDe(id, enfoque)!;
      expect(v.control.vista).toBe('frontal');
      for (const k of K) {
        const s = silueta(calcular(poseEn(v.control, k), 'frontal'));
        expect(s.grupos.map((g) => g.id), `${id}/${enfoque}`).toEqual(expect.arrayContaining(['pierna0', 'pierna1', 'tronco', 'cabeza', 'brazo0', 'brazo1']));
        for (const f of s.grupos.flatMap((g) => g.formas)) expect(f, `${id}/${enfoque} k=${k}`).not.toMatch(/NaN|Infinity/);
      }
    }
  });

  it('bien hecho, la rodilla no se mete hacia dentro del pie y la pelvis va nivelada', () => {
    for (const { id, enfoque } of casos) for (const k of K) {
      const e = calcular(poseEn(vistaFrenteDe(id, enfoque)!.control, k), 'frontal'), p = e.piernas[0], c = e.cadera[0], fuera = Math.sign(p.extremo[0]);
      // Dónde quedaría en la línea recta de la cadera al tobillo (con los pies muy abiertos la pierna va en diagonal).
      const t = Math.min(1, Math.max(0, (p.articulacion[1] - c[1]) / (p.extremo[1] - c[1] || 1))), recta = c[0] + (p.extremo[0] - c[0]) * t;
      expect((p.articulacion[0] - recta) * fuera, `${id}/${enfoque} k=${k}`).toBeGreaterThan(-3.1);
      expect(Math.abs(e.cadera[0][1] - e.cadera[1][1]), `${id}/${enfoque}`).toBeLessThan(0.5);
    }
  });

  it('en el hip thrust la cadera sube y el tronco se ve más corto cuanto más tumbado queda', () => {
    const { control } = vistaFrenteDe('ej-hip-thrust', 'estandar')!, [a, b] = [0, 1].map((k) => calcular(poseEn(control, k), 'frontal'));
    expect(b.cadera[0][1]).toBeGreaterThan(a.cadera[0][1] + 10);
    expect(b.base[1] - b.cadera[0][1]).toBeLessThan(a.base[1] - a.cadera[0][1]);
  });

  it('todos enseñan ahí mismo qué evitar: la rodilla que se mete o el tobillo que se tuerce', () => {
    for (const id of IDS_DE_FRENTE) {
      const l = erroresRXDe(id, baseDe(grupoEnfoquesDe(id)!, id)).filter((x) => x.vista === 'frontal' && !x.espalda);
      expect(l.length, id).toBeGreaterThan(0);
    }
  });
});
