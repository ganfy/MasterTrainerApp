import {
  ANTEBRAZO_F, ANTEBRAZO_L, BRAZO_F, BRAZO_L, MUSLO_F, MUSLO_L, PIERNA_F, PIERNA_L, TRONCO_DELANTE, TRONCO_DETRAS, TRONCO_FRENTE,
  anchoEn, silueta, type Grupo as GrupoBase, type NivelMusculo,
} from '../silueta';
import type { Esqueleto, Vec } from '../figura';
import { trazo, type PuntoArte } from './geometria';
import { ANCHO, REF, armarRig, peso, type Hueso, type Rig, type Transformacion } from './rig';
import { LATERAL } from './lateral';
import { FRONTAL } from './frontal';
import { DORSAL } from './dorsal';
import type { AnclajeZona, Pieza } from './tipos';

/** Una forma lista para dibujar. */
export interface FormaCuerpo {
  id: string;
  t: 'm' | 't' | 'l' | 'r';
  d: string;
  /** Músculo de la app y su nivel, si la pieza se marca en este ejercicio. */
  m?: string;
  nivel?: NivelMusculo;
  profundo?: boolean;
}

export type { AnclajeZona };

export interface GrupoCuerpo {
  id: string;
  lejano: boolean;
  /** Relleno y contorno del cuerpo gris de la silueta (debajo de los músculos). */
  base: string[];
  lineasBase: string[];
  piezas: FormaCuerpo[];
}

/** Músculos de la app que incluyen a otros: marcar «deltoides» marca sus tres haces. */
const PADRE: Record<string, string> = { 'deltoides anterior': 'deltoides', 'deltoides medio': 'deltoides', 'deltoides posterior': 'deltoides' };

function nivelDe(res: Record<string, NivelMusculo>, m: string): NivelMusculo | undefined {
  const a = res[m], b = res[PADRE[m] ?? ''];
  return a === 'principal' || b === 'principal' ? 'principal' : a ?? b;
}

const huesoDeGrupo = (id: string): Hueso[] =>
  id.startsWith('pierna') ? ['muslo', 'pierna', 'pie'] : id.startsWith('brazo') ? ['brazo', 'antebrazo', 'mano'] : id === 'tronco' ? ['torso', 'escapula'] : ['cuello', 'cabeza'];

const esZona = (a: Pieza['h']): a is AnclajeZona => typeof a === 'object' && 'h' in a;
const primero = (a: Pieza['h']): Hueso => (typeof a === 'string' ? a : esZona(a) ? a.h : a[0]);
const tramo = (v: number, r?: readonly [number, number]): number => (r ? (r[0] < r[1] ? peso(v, r[1], r[0]) : 1 - peso(v, r[0], r[1])) : 1);

export function transformar(rig: Rig, h: Pieza['h'], lado: 0 | 1): Transformacion {
  const T = (x: Hueso): Transformacion => {
    const v = rig[x];
    return Array.isArray(v) ? v[lado] : (v as Transformacion);
  };
  if (typeof h === 'string') return T(h);
  if (esZona(h)) {
    const A = T(h.h), B = T(h.a);
    if (h.gira) {
      // Hombro de la referencia y giro de cada hueso respecto de ella.
      const o: Vec = [rig.vista === 'frontal' ? (lado === 0 ? ANCHO.hombro : -ANCHO.hombro) : 0, REF.tronco];
      const giro = (F: Transformacion) => { const a = F(o), b = F([o[0], o[1] - 10]); return Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; };
      const c = A(o), ga = giro(A);
      let d = giro(B) - ga;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      return (p) => {
        const w = tramo(p[1], h.y), g = ga + d * w;
        const x = p[0] - o[0], y = p[1] - o[1], cs = Math.cos(g), sn = Math.sin(g);
        const q: Vec = [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs];
        const a = A(p), v = Math.min(1, w * 3);
        return [a[0] * (1 - v) + q[0] * v, a[1] * (1 - v) + q[1] * v];
      };
    }
    return (p) => {
      const w = tramo(Math.abs(p[0]), h.x) * tramo(p[1], h.y);
      if (w <= 0) return A(p);
      const a = A(p), b = B(p);
      return [a[0] * (1 - w) + b[0] * w, a[1] * (1 - w) + b[1] * w];
    };
  }
  const A = T(h[0]), B = T(h[1]);
  return (p) => {
    const w = peso(p[1], h[2], h[3]);
    const a = A(p), b = B(p);
    return [a[0] * w + b[0] * (1 - w), a[1] * w + b[1] * (1 - w)];
  };
}

type Perfiles = Partial<Record<Hueso, { y0: number; largo: number; x0: number; perfil: Parameters<typeof anchoEn>[0] }>>;
const LARGOS = { muslo: REF.muslo, pierna: REF.pierna, brazo: REF.brazo, antebrazo: REF.antebrazo };
const PERFILES: Record<'lateral' | 'frontal', Perfiles> = {
  lateral: {
    muslo: { y0: 0, largo: LARGOS.muslo, x0: 0, perfil: MUSLO_L }, pierna: { y0: -REF.muslo, largo: LARGOS.pierna, x0: 0, perfil: PIERNA_L },
    brazo: { y0: REF.tronco, largo: LARGOS.brazo, x0: 0, perfil: BRAZO_L }, antebrazo: { y0: REF.tronco - REF.brazo, largo: LARGOS.antebrazo, x0: 0, perfil: ANTEBRAZO_L },
  },
  frontal: {
    muslo: { y0: 0, largo: LARGOS.muslo, x0: ANCHO.cadera, perfil: MUSLO_F }, pierna: { y0: -REF.muslo, largo: LARGOS.pierna, x0: ANCHO.cadera, perfil: PIERNA_F },
    brazo: { y0: REF.tronco, largo: LARGOS.brazo, x0: ANCHO.hombro, perfil: BRAZO_F }, antebrazo: { y0: REF.tronco - REF.brazo, largo: LARGOS.antebrazo, x0: ANCHO.hombro, perfil: ANTEBRAZO_F },
  },
};

/** Un punto `(u, s)` de un hueso, a la pose de referencia en cm (lado derecho de la pantalla en vista frontal). */
const CUELLO_L = [[-0.4, 4.6, 4.6], [0.4, 3.2, 3.4], [1, 3.2, 3.4]] as const;
const CUELLO_F = [[-0.4, 4.8, 4.8], [0.4, 3.1, 3.1], [1, 3.0, 3.0]] as const;

export function tileACm(h: Hueso, vista: 'lateral' | 'frontal', u: number, s: number): Vec {
  if (h === 'cuello') {
    const t = vista === 'frontal' ? CUELLO_F : CUELLO_L;
    return [s * anchoEn(t, u, s >= 0 ? 1 : 2), REF.tronco + u * REF.cuello];
  }
  if (h === 'torso' || h === 'escapula' || h === 'hombro') {
    const x = vista === 'frontal' ? s * anchoEn(TRONCO_FRENTE, u) : s >= 0 ? s * anchoEn(TRONCO_DELANTE, u) : -s * anchoEn(TRONCO_DETRAS, u);
    return [x, u * REF.tronco];
  }
  const c = PERFILES[vista][h];
  if (!c) throw new Error(`El hueso ${h} no tiene perfil para dibujar por tile`);
  return [c.x0 + (s >= 0 ? s * anchoEn(c.perfil, u, 1) : s * anchoEn(c.perfil, u, 2)), c.y0 - u * c.largo];
}

function forma(T: Transformacion, pts: readonly PuntoArte[], abierta: boolean, a: (q: PuntoArte) => Vec): string {
  return trazo(pts.map((q) => T(a(q))), pts.map((q) => q.length === 3), !abierta);
}

/**
 * El cuerpo vectorial: para cada grupo de la silueta (en su orden de dibujo), su cuerpo gris y las piezas dibujadas
 * de cada músculo, llevadas a la pose del esqueleto. `resaltados` marca los músculos que trabajan; en `sinMano` van los
 * brazos cuya mano se dibuja aparte.
 */
export function armarCuerpo(e: Esqueleto, resaltados: Record<string, NivelMusculo> = {}, espalda = false, agarra = false, antebrazosAparte = false, sinMano: ReadonlyArray<0 | 1> = []): GrupoCuerpo[] {
  const rig = armarRig(e);
  const base = silueta(e, {}, espalda, agarra).grupos;
  const frontal = e.vista === 'frontal';
  const arte: Pieza[] = frontal ? (espalda ? DORSAL : FRONTAL) : LATERAL;
  return base.flatMap((g: GrupoBase): GrupoCuerpo[] => {
    const huesos = huesoDeGrupo(g.id);
    const lado: 0 | 1 = g.id.endsWith('1') ? 1 : 0;
    const piezas: FormaCuerpo[] = [];
    const deAntebrazo: FormaCuerpo[] = [];
    for (const pz of arte) {
      if (!huesos.includes(primero(pz.h))) continue;
      const lados: Array<0 | 1> = pz.sim && frontal ? [0, 1] : [lado];
      for (const l of lados) {
        if (primero(pz.h) === 'mano' && sinMano.includes(l)) continue;
        const espejo = frontal && (pz.sim ? l === 1 : lado === 1);
        const hueso = primero(pz.h);
        const aCm = (q: PuntoArte): Vec => {
          const c = pz.sis === 'cm' ? ([q[0], q[1]] as Vec) : tileACm(hueso, rig.vista, q[0], q[1]);
          return espejo ? [-c[0], c[1]] : c;
        };
        (antebrazosAparte && (hueso === 'antebrazo' || hueso === 'mano') ? deAntebrazo : piezas).push({
          id: `${pz.id}${l}`, t: pz.t, d: forma(transformar(rig, pz.h, l), pz.p, (pz.t === 'l' || pz.t === 'r') && !!pz.abierta, aCm),
          ...(pz.m ? { m: pz.m, nivel: nivelDe(resaltados, pz.m) } : {}), ...(pz.profundo ? { profundo: true } : {}),
        });
      }
    }
    const aparte = antebrazosAparte && g.id.startsWith('brazo');
    // Formas del brazo, en el orden de la silueta: hombro, brazo, antebrazo, codo y mano.
    const corta = g.id.startsWith('brazo') && sinMano.includes(lado), formas = corta ? g.formas.slice(0, 4) : g.formas;
    (corta ? [] : g.detalles ?? []).forEach((d, k) => (aparte ? deAntebrazo : piezas).push({ id: `mano-${k}`, t: 'r', d }));
    if (!aparte) return [{ id: g.id, lejano: g.lejano, base: formas, lineasBase: g.lineas, piezas }];
    const [hombro, brazo, antebrazo, codo, ...mano] = formas;
    return [
      { id: g.id, lejano: g.lejano, base: [hombro, brazo, codo], lineasBase: g.lineas, piezas },
      { id: `antebrazo${lado}`, lejano: g.lejano, base: [antebrazo, codo, ...mano], lineasBase: [], piezas: deAntebrazo },
    ];
  });
}

export type { Vec };
