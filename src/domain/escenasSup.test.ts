import { describe, expect, it } from 'vitest';
import { GRUPOS_ENFOQUE, escenaDe } from './enfoques';
import { ESCENAS_SUP, abduccion, type EscenaSupId } from './escenasSup';
import { dibujarSup, resolverBrazo, v3 } from './superior3d';
import { VISTAS } from './vistas3d';

const K = [0, 0.25, 0.5, 0.75, 1];
const casos = GRUPOS_ENFOQUE.flatMap((g) => g.ejercicioIds.flatMap((id) => {
  const esc = escenaDe(g, id);
  return esc && esc in ESCENAS_SUP ? g.enfoques.map((e) => ({ id, esc: esc as EscenaSupId, enfoque: e.id })) : [];
}));
const brazos = (esc: EscenaSupId, k: number, enfoque: string, id: string, error: string | null = null) => {
  const c = ESCENAS_SUP[esc].cuadro(k, { enfoque, error, ejercicioId: id });
  return { c, b: c.brazos.map((x) => resolverBrazo(c.torso, x)) };
};

describe('vista 3D del agarre (tren superior)', () => {
  it('cubre los ejercicios de tren superior con agarre y cada escena dibuja todos sus enfoques', () => {
    for (const id of ['ej-jalon', 'ej-jalon-neutro', 'ej-remo-polea', 'ej-remo-mancuerna', 'ej-press-banca-mancuernas', 'ej-press-inclinado-mancuernas', 'ej-flexiones', 'ej-press-hombro', 'ej-curl-biceps', 'ej-curl-martillo', 'ej-triceps-polea', 'ej-elevaciones-laterales']) {
      expect(casos.some((c) => c.id === id), id).toBe(true);
    }
    for (const { esc, enfoque } of casos) expect(ESCENAS_SUP[esc].enfoques, `${esc}/${enfoque}`).toContain(enfoque);
    for (const g of GRUPOS_ENFOQUE.filter((x) => x.escena && x.escena in ESCENAS_SUP)) {
      for (const e of g.enfoques) expect(e.agarre, `${g.id}/${e.id}: agarre`).toBeDefined();
    }
  });

  it('bien hecho, todas las medidas quedan dentro de su referencia en todo el recorrido', () => {
    for (const { esc, enfoque, id } of casos) {
      for (const k of K) {
        const d = dibujarSup(ESCENAS_SUP[esc].cuadro(k, { enfoque, error: null, ejercicioId: id }));
        expect(d.medidas.length, `${esc}/${enfoque}`).toBeGreaterThan(0);
        for (const m of d.medidas) expect(m.ok, `${id}/${enfoque} k=${k}: ${m.texto} ${m.valor}`).toBe(true);
      }
    }
  });

  it('cada error incumple al menos una medida en algún momento del recorrido', () => {
    for (const { esc, enfoque, id } of casos) {
      for (const err of ESCENAS_SUP[esc].errores) {
        const falla = K.some((k) => dibujarSup(ESCENAS_SUP[esc].cuadro(k, { enfoque, error: err.id, ejercicioId: id })).medidas.some((m) => !m.ok));
        expect(falla, `${id}/${enfoque}: ${err.id}`).toBe(true);
      }
    }
  });

  it('los trazos son números válidos y los brazos conservan sus largos', () => {
    for (const { esc, enfoque, id } of casos) {
      for (const error of [null, ...ESCENAS_SUP[esc].errores.map((e) => e.id)]) {
        for (const k of K) {
          const d = VISTAS[esc].dibujar(k, { enfoque, error, ejercicioId: id }, { 'dorsal ancho': 'principal', 'bíceps': 'secundario', 'pectoral mayor': 'principal', 'tríceps': 'principal' });
          for (const c of [...d.capas, ...d.guias]) expect(c.d, `${esc}/${enfoque}/${error}`).not.toMatch(/NaN|Infinity/);
          for (const b of brazos(esc, k, enfoque, id, error).b) expect(v3.norma(v3.res(b.codo, b.hombro)), `${esc}/${enfoque}`).toBeCloseTo(29, 0);
        }
      }
    }
  });

  it('las palmas miran hacia donde dice el agarre', () => {
    const palma = (esc: EscenaSupId, enfoque: string, id: string) => {
      const { c, b } = brazos(esc, 0.5, enfoque, id);
      return { t: c.torso, b: b[0] };
    };
    const jp = palma('jalon', 'prono-ancho', 'ej-jalon');
    expect(v3.pto(jp.b.palma, jp.t.delante)).toBeGreaterThan(0.6);
    const js = palma('jalon', 'supino', 'ej-jalon');
    expect(v3.pto(js.b.palma, js.t.delante)).toBeLessThan(-0.6);
    const ph = palma('curl', 'neutro', 'ej-curl-martillo');
    // Martillo: la palma derecha mira hacia el centro del cuerpo.
    expect(Math.abs(ph.b.palma[0])).toBeGreaterThan(0.8);
    expect(ph.b.palma[0]).toBeLessThan(0);
  });

  it('el agarre cambia el camino del codo como dice la biomecánica general', () => {
    const ab = (esc: EscenaSupId, enfoque: string, id: string, k: number) => {
      const { c, b } = brazos(esc, k, enfoque, id);
      return abduccion(b[0], c.torso);
    };
    expect(ab('press', 'neutro', 'ej-press-banca-mancuernas', 0)).toBeLessThan(ab('press', 'prono', 'ej-press-banca-mancuernas', 0));
    expect(ab('remo', 'prono-ancho', 'ej-remo-polea', 1)).toBeGreaterThan(ab('remo', 'neutro', 'ej-remo-polea', 1) + 30);
    expect(ab('flexiones', 'estrechas', 'ej-flexiones', 1)).toBeLessThan(ab('flexiones', 'anchas', 'ej-flexiones', 1));
  });
});
