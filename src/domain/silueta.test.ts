import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import { puntosDeEsqueleto } from './alineacion';
import { CLAVES, clavesDeEjercicio, validarClaves } from './claves';
import { ejecucionDe, type Ejecucion, type Guia } from './ejecucion';
import { vistasDeGuia } from './vistasGuia';
import { IDS_PREHAB_CON_DIBUJO, ejecucionDeMovilidad } from './ejecucionPrehab';
import { calcular, mezclar } from './figura';
import { MUSCULOS_DIBUJABLES, silueta } from './silueta';
import type { Ejercicio } from './types';

const EJ = ejercicios as unknown as Ejercicio[];
const todosLosMusculos = [...new Set(EJ.flatMap((e) => [...e.musculosPrimarios, ...e.musculosSecundarios]))];

const puntosGuia = (g: Guia): string[] =>
  g.t === 'linea' || g.t === 'nivel' ? [g.de, g.a] : g.t === 'vertical' ? [g.por] : [g.vertice, g.a, g.b];

/** Recorre una ejecución (y su vista de control) en varios puntos del movimiento. */
function comprobar(nombre: string, ej: Ejecucion, musculos: string[]) {
  const vistas = [{ vista: ej.vista, poses: ej.poses, guias: ej.guias ?? [], espalda: false }];
  if (ej.control) vistas.push({ vista: ej.control.vista, poses: ej.control.poses, guias: ej.control.guias ?? [], espalda: !!ej.control.espalda });
  const res = Object.fromEntries(musculos.map((m) => [m, 'principal' as const]));
  for (const v of vistas) {
    for (const k of [0, 0.5, 1]) {
      const e = calcular(mezclar(v.poses[0], v.poses[1], k), v.vista);
      const s = silueta(e, res, v.espalda);
      const texto = s.grupos.flatMap((g) => [...g.formas, ...g.lineas, ...g.musculos.map((m) => m.d)]).join('');
      expect(texto, nombre).not.toMatch(/NaN|Infinity/);
      expect(s.grupos.length, nombre).toBe(6);
      const p = puntosDeEsqueleto(e);
      for (const g of v.guias) for (const n of puntosGuia(g)) expect(p[n], `${nombre}: punto ${n}`).toBeDefined();
    }
  }
}

describe('silueta anatómica', () => {
  it('todos los músculos del catálogo tienen dónde dibujarse', () => {
    for (const m of todosLosMusculos) expect(MUSCULOS_DIBUJABLES, m).toContain(m);
  });

  it('cada ejercicio con dibujo produce trazos válidos, con sus guías y su vista de control', () => {
    for (const e of EJ) {
      const ej = ejecucionDe(e);
      if (ej) comprobar(e.id, ej, [...e.musculosPrimarios, ...e.musculosSecundarios]);
    }
  });

  it('los músculos que trabaja se marcan sobre el cuerpo', () => {
    const e = calcular(EJ.length ? ejecucionDe(EJ.find((x) => x.id === 'ej-sentadilla-goblet')!)!.poses[1] : ({} as never), 'lateral');
    const s = silueta(e, { 'cuádriceps': 'principal', 'glúteo mayor': 'secundario' });
    const marcados = s.grupos.flatMap((g) => g.musculos.map((m) => `${m.musculo}:${m.nivel}`));
    expect(marcados).toContain('cuádriceps:principal');
    expect(marcados).toContain('glúteo mayor:secundario');
    expect(silueta(e).grupos.every((g) => g.musculos.length === 0)).toBe(true);
  });
});

describe('prehab con dibujo', () => {
  const ids = new Set((movilidades as Array<{ id: string }>).map((m) => m.id));
  it('cada dibujo de prehab es de una entrada del catálogo y es válido', () => {
    expect(IDS_PREHAB_CON_DIBUJO.length).toBeGreaterThanOrEqual(30);
    for (const id of IDS_PREHAB_CON_DIBUJO) {
      expect(ids.has(id), id).toBe(true);
      const ej = ejecucionDeMovilidad(id);
      expect(ej, id).not.toBeNull();
      comprobar(id, ej!, [...(ej!.musculos?.primarios ?? []), ...(ej!.musculos?.secundarios ?? [])]);
      // Los músculos del arco del pie no están en el mapa del cuerpo: se ven en sus rayos X.
      if (id !== 'mov-pie-corto') expect(ej!.musculos?.primarios.length ?? 0, `${id}: sin músculos`).toBeGreaterThan(0);
    }
  });
  it('girar la palma no se ve de lado: los giros de antebrazo enseñan los huesos por dentro', () => {
    expect(vistasDeGuia(ejecucionDeMovilidad('mov-giros-antebrazo')!)[0]).toMatchObject({ corto: 'Por dentro', antebrazo: [0, 180] });
  });
  it('las articulaciones pequeñas se dibujan de cerca', () => {
    for (const id of ['mov-circulos-muneca', 'mov-circulos-tobillo', 'mov-cuello-lateral']) expect(ejecucionDeMovilidad(id)?.cerca, id).toBeDefined();
  });
});

describe('claves del atlas', () => {
  it('trazabilidad en borrador e ids que existen, sin repetir', () => {
    const errores = validarClaves(EJ.map((e) => e.id), (movilidades as Array<{ id: string }>).map((m) => m.id));
    expect(errores).toEqual([]);
  });
  it('no fijan un ángulo universal de 90° como objetivo', () => {
    for (const c of CLAVES) {
      for (const t of [...c.claves, ...Object.values(c.articulaciones)]) {
        if (/90\s?°/.test(t)) expect(t, c.id).toMatch(/no|sin/i);
      }
    }
  });
  it('los ejercicios de la lámina tienen claves', () => {
    for (const id of ['ej-prensa-trineo', 'ej-sentadilla-smith', 'ej-peso-muerto-rumano', 'ej-hip-thrust', 'ej-zancada-atras', 'ej-extension-cuadriceps', 'ej-curl-femoral', 'ej-abduccion-maquina', 'ej-aduccion-maquina']) {
      expect(clavesDeEjercicio(id), id).toBeDefined();
    }
  });
});
