import { describe, expect, it } from 'vitest';
import { IDS_CON_AJUSTE, RESPALDO, ajusteDe, type AjusteEjercicio, type Caso } from './ajuste';
import { rodilloEn } from './ajuste/eje';
import { puntosDeEsqueleto } from './alineacion';
import { cuerpoArriba, espejoTrazo, puntosArriba } from './cuerpo/arriba';
import { calcular, mezclar, poseEn } from './figura';
import { ejecucionDe } from './ejecucion';

const de = (id: string): AjusteEjercicio => (id.startsWith('ej-') ? ajusteDe(id) : ajusteDe('ej-propio-1', id))!;
const casos: Array<[string, Caso]> = IDS_CON_AJUSTE.flatMap((id) => de(id).vistas.flatMap((v) => v.casos.map((c): [string, Caso] => [`${id} · ${v.id} · ${c.id}`, c])));
const KS = [0, 0.25, 0.5, 0.75, 1];

describe('ajuste de máquinas y ángulos', () => {
  it.each(IDS_CON_AJUSTE)('%s: la primera postura es la referencia y las demás se comparan con ella', (id) => {
    const a = de(id);
    expect(ejecucionDe({ id: id.startsWith('ej-') ? id : 'ej-propio-1', patron: 'aislamiento', nombre: id })).not.toBeNull();
    expect(a.vistas.length).toBeGreaterThan(0);
    for (const v of a.vistas) {
      expect(v.casos.filter((c) => c.ok === true)).toEqual([v.casos[0]]);
      expect(new Set(v.casos.map((c) => c.id)).size).toBe(v.casos.length);
      for (const c of v.casos) expect(!!c.arriba !== !!c.figura).toBe(true);
    }
  });

  it.each(IDS_CON_AJUSTE)('%s: cada indicación dice de dónde sale, y lo medido o del fabricante tiene fuente', (id) => {
    const a = de(id);
    for (const p of a.puntos) {
      expect(RESPALDO[p.respaldo]).toBeDefined();
      if (p.respaldo === 'estudio') expect(p.nota, `${id}: ${p.que}`).toBeTruthy();
    }
    if (a.puntos.some((p) => p.respaldo !== 'habitual')) expect(a.fuentes.length).toBeGreaterThan(0);
    for (const f of a.fuentes) expect(f.url).toMatch(/^https:\/\//);
  });

  it.each(casos.filter(([, c]) => c.figura?.eje))('%s: el eje coincide con la articulación solo cuando va bien', (nombre, c) => {
    const { eje } = c.figura!, tramo: number[] = [];
    let lejos = 0;
    for (const k of KS) {
      const e = calcular(poseEn(c.figura!, k), c.figura!.vista), q = puntosDeEsqueleto(e)[eje!.junto];
      lejos = Math.max(lejos, Math.hypot(q[0] - eje!.en[0], q[1] - eje!.en[1]));
      const r = rodilloEn(e, eje!)!;
      expect(Math.hypot(r.centro[0] - eje!.en[0], r.centro[1] - eje!.en[1]), nombre).toBeCloseTo(eje!.rodillo!.largo, 1);
      tramo.push(r.k);
    }
    const resbala = Math.max(...tramo) - Math.min(...tramo);
    if (lejos < 3) expect(resbala, `${nombre}: con el eje en su sitio el rodillo no se mueve`).toBeLessThan(0.05);
    else { expect(c.ok).toBe(false); expect(lejos).toBeGreaterThan(6); expect(resbala).toBeGreaterThan(0.05); }
  });

  it.each(casos.filter(([, c]) => c.arriba))('%s: desde arriba, los huesos no se alargan y todo se puede dibujar', (nombre, c) => {
    for (const k of KS) {
      const p = mezclar(c.arriba!.poses[0], c.arriba!.poses[1], k), q = puntosArriba(p);
      expect(Math.hypot(q.codo[0] - q.hombro[0], q.codo[1] - q.hombro[1]), nombre).toBeLessThanOrEqual(28.01);
      expect(Math.hypot(q.mano[0] - q.codo[0], q.mano[1] - q.codo[1]), nombre).toBeLessThanOrEqual(26.01);
      const cuerpo = cuerpoArriba(p);
      const trazos = [...cuerpo.piernas, ...cuerpo.cuerpo, cuerpo.cabeza].flatMap((g) => [...g.base, ...g.piezas.map((z) => z.d)]);
      expect(trazos.length).toBeGreaterThan(40);
      expect(trazos.filter((d) => /NaN|undefined|Infinity/.test(d))).toEqual([]);
    }
  });

  it('elevaciones laterales: por delante de la línea de los hombros va bien; por detrás, no', () => {
    const [bien, atras] = de('ej-elevaciones-laterales').vistas[0].casos;
    expect(puntosArriba(bien.arriba!.poses[1]).codo[1]).toBeGreaterThan(8);
    expect(puntosArriba(atras.arriba!.poses[1]).codo[1]).toBeLessThan(-6);
  });

  it('el espejo de un trazo cambia de lado también los arcos', () => {
    expect(espejoTrazo('M1,2C3,4 5,6 7,8a4,4 0 1 0 8,0Z')).toBe('M-1,2C-3,4 -5,6 -7,8a4,4 0 1 1 -8,0Z');
  });
});
