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
import type { Pieza } from './tipos';

/** Una forma lista para dibujar. */
export interface FormaCuerpo {
  id: string;
  t: 'm' | 't' | 'l' | 'r';
  d: string;
  /** Músculo de la app y su nivel, si la pieza se marca en este ejercicio. */
  m?: string;
  nivel?: NivelMusculo;
}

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
  id.startsWith('pierna') ? ['muslo', 'pierna', 'pie'] : id.startsWith('brazo') ? ['brazo', 'antebrazo', 'mano'] : id === 'tronco' ? ['torso'] : ['cuello', 'cabeza'];

const primero = (a: Pieza['h']): Hueso => (typeof a === 'string' ? a : a[0]);

function transformar(rig: Rig, h: Pieza['h'], lado: 0 | 1): Transformacion {
  const T = (x: Hueso): Transformacion => {
    const v = rig[x];
    return Array.isArray(v) ? v[lado] : (v as Transformacion);
  };
  if (typeof h === 'string') return T(h);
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
  if (h === 'torso') {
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
 * de cada músculo, llevadas a la pose del esqueleto. `resaltados` marca los músculos que trabajan.
 */
export function armarCuerpo(e: Esqueleto, resaltados: Record<string, NivelMusculo> = {}, espalda = false): GrupoCuerpo[] {
  const rig = armarRig(e);
  const base = silueta(e, {}, espalda).grupos;
  const frontal = e.vista === 'frontal';
  const arte: Pieza[] = frontal ? (espalda ? DORSAL : FRONTAL) : LATERAL;
  return base.map((g: GrupoBase): GrupoCuerpo => {
    const huesos = huesoDeGrupo(g.id);
    const lado: 0 | 1 = g.id.endsWith('1') ? 1 : 0;
    const piezas: FormaCuerpo[] = [];
    for (const pz of arte) {
      if (!huesos.includes(primero(pz.h))) continue;
      const lados: Array<0 | 1> = pz.sim && frontal ? [0, 1] : [lado];
      for (const l of lados) {
        const espejo = frontal && (pz.sim ? l === 1 : lado === 1);
        const hueso = primero(pz.h);
        const aCm = (q: PuntoArte): Vec => {
          const c = pz.sis === 'cm' ? ([q[0], q[1]] as Vec) : tileACm(hueso, rig.vista, q[0], q[1]);
          return espejo ? [-c[0], c[1]] : c;
        };
        piezas.push({
          id: `${pz.id}${l}`, t: pz.t, d: forma(transformar(rig, pz.h, l), pz.p, (pz.t === 'l' || pz.t === 'r') && !!pz.abierta, aCm),
          ...(pz.m ? { m: pz.m, nivel: nivelDe(resaltados, pz.m) } : {}),
        });
      }
    }
    return { id: g.id, lejano: g.lejano, base: g.formas, lineasBase: g.lineas, piezas };
  });
}

export type { Vec };
