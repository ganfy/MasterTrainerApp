import { MANO, conPelvis, enColumna, marcoPie, type Esqueleto, type Vec } from '../figura';
import { GIRO_VISTO, aplastar, bultoDe, troncoBlando } from './blando';

/**
 * Huesos del muñeco vectorial. Cada pieza dibujada se escribe sobre una pose de REFERENCIA (de pie, brazos caídos,
 * cm, y hacia arriba, origen en la cadera) y cada hueso la lleva a la pose real con una transformación de dos puntos:
 * gira y se estira solo a lo largo del hueso, así el ancho de los músculos no cambia con el escorzo.
 */
export type Hueso = 'torso' | 'escapula' | 'hombro' | 'muslo' | 'pierna' | 'pie' | 'brazo' | 'antebrazo' | 'mano' | 'cuello' | 'cabeza';
export type Transformacion = (p: Vec) => Vec;

/** Largos de la referencia: los mismos del esqueleto 2D (`LARGO` de figura.ts). */
export const REF = { muslo: 46, pierna: 44, tronco: 56, brazo: 28, antebrazo: 26, cuello: 8, cabeza: 10, tobillo: 8, mano: MANO.largo } as const;

const unit = (a: Vec): Vec => { const l = Math.hypot(a[0], a[1]) || 1e-9; return [a[0] / l, a[1] / l]; };
const dif = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const suma = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const esc = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];
/** Giro de 90° antihorario. */
const izq = (a: Vec): Vec => [-a[1], a[0]];

/** Dos puntos de la referencia a dos del mundo: giro, traslación y estiramiento a lo largo del eje. */
export function dosPuntos(ra: Vec, rb: Vec, wa: Vec, wb: Vec): Transformacion {
  const ur = unit(dif(rb, ra));
  const nr = izq(ur);
  const lr = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]) || 1;
  const uw = unit(dif(wb, wa));
  const nw = izq(uw);
  // El escorzo acorta el hueso, pero nunca lo anula del todo.
  const k = Math.max(0.12, Math.hypot(wb[0] - wa[0], wb[1] - wa[1]) / lr);
  return (p) => {
    const d = dif(p, ra);
    const s = d[0] * ur[0] + d[1] * ur[1];
    const t = d[0] * nr[0] + d[1] * nr[1];
    return suma(wa, suma(esc(uw, s * k), esc(nw, t)));
  };
}

/** Suavizado 0–1 entre dos alturas de referencia (1 arriba de `alto`, 0 debajo de `bajo`). */
export const peso = (y: number, alto: number, bajo: number): number => {
  const t = Math.min(1, Math.max(0, (y - bajo) / (alto - bajo)));
  return t * t * (3 - 2 * t);
};

/** El tronco de lado sigue la curva de la columna (cadera → hombro); fuera de 0–1 se prolonga en recta. */
function troncoLateral(e: Esqueleto): Transformacion {
  const [a, c, b] = e.columna;
  const tangente = (k: number): Vec => unit([2 * (1 - k) * (c[0] - a[0]) + 2 * k * (b[0] - c[0]), 2 * (1 - k) * (c[1] - a[1]) + 2 * k * (b[1] - c[1])]);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return ([x, y]) => {
    const k = y / REF.tronco;
    const kc = Math.min(1, Math.max(0, k));
    const t = tangente(kc);
    const delante: Vec = [t[1], -t[0]];
    return conPelvis(e, suma(suma(enColumna(e, kc), esc(t, (k - kc) * L)), esc(delante, x)), y);
  };
}

export interface Rig {
  vista: 'lateral' | 'frontal';
  /** Transformaciones por hueso. Las extremidades llevan un lado (0 = cercano o derecho de la pantalla, 1 = el otro). */
  torso: Transformacion;
  /** Cada escápula: el tronco, más su giro hacia arriba y lo que se desplaza el hombro. */
  escapula: [Transformacion, Transformacion];
  /** El tronco desplazado con el hombro, sin girar: lo que se estira hacia el brazo (pectoral, dorsal, clavícula). */
  hombro: [Transformacion, Transformacion];
  cuello: Transformacion;
  cabeza: Transformacion;
  muslo: [Transformacion, Transformacion];
  pierna: [Transformacion, Transformacion];
  pie: [Transformacion, Transformacion];
  brazo: [Transformacion, Transformacion];
  antebrazo: [Transformacion, Transformacion];
  mano: [Transformacion, Transformacion];
}

/** Medio ancho de caderas y de hombros del esqueleto (figura.ts). */
export const ANCHO = { cadera: 9, hombro: 17 } as const;

/** Articulaciones de la pose de referencia de una extremidad del lado `s` (+1 derecha de la pantalla, −1 izquierda). */
export function articulacionesRef(vista: 'lateral' | 'frontal', s: 1 | -1) {
  const x0 = vista === 'frontal' ? s : 0;
  const cad = x0 * ANCHO.cadera, hom = x0 * ANCHO.hombro;
  return {
    cadera: [cad, 0] as Vec, rodilla: [cad, -REF.muslo] as Vec, tobillo: [cad, -REF.muslo - REF.pierna] as Vec,
    hombro: [hom, REF.tronco] as Vec, codo: [hom, REF.tronco - REF.brazo] as Vec, muneca: [hom, REF.tronco - REF.brazo - REF.antebrazo] as Vec,
    cuello: [0, REF.tronco + REF.cuello] as Vec, cabeza: [0, REF.tronco + REF.cuello + REF.cabeza] as Vec,
  };
}

/** El tronco sin deformar: solo coloca la pose de referencia sobre la columna. */
function troncoRigido(e: Esqueleto): Transformacion {
  if (e.vista !== 'frontal') return troncoLateral(e);
  return dosPuntos([0, 0], [0, REF.tronco], [(e.cadera[0][0] + e.cadera[1][0]) / 2, (e.cadera[0][1] + e.cadera[1][1]) / 2], e.base);
}

/** El tronco con la piel y los músculos que ceden: el mismo para la silueta y para cada músculo. */
export function troncoDe(e: Esqueleto): Transformacion {
  const T = troncoRigido(e), B = troncoBlando(e), A = aplastar(e);
  return (p) => A(T(B(p)));
}

/** Añade a un hueso largo de la referencia el vientre de sus músculos y lo que se aplasta contra un apoyo. */
function conBulto(e: Esqueleto, seg: 'muslo' | 'pierna' | 'brazo' | 'antebrazo', i: 0 | 1, ra: Vec, largo: number, T: Transformacion): Transformacion {
  const f = bultoDe(e, seg, i), A = aplastar(e, seg === 'brazo' || seg === 'antebrazo' ? i : undefined);
  return ([x, y]) => {
    const v = x - ra[0];
    return A(T([ra[0] + v * f((ra[1] - y) / largo, v >= 0 ? 1 : -1), y]));
  };
}

export function armarRig(e: Esqueleto): Rig {
  const frontal = e.vista === 'frontal';
  const lado = (i: 0 | 1): 1 | -1 => (i === 0 ? 1 : -1);
  const vista = frontal ? 'frontal' : 'lateral';
  const ref = [articulacionesRef(vista, 1), articulacionesRef(vista, -1)];
  const midHom: Vec = e.base;

  const rigido = troncoRigido(e);
  const torso = troncoDe(e);
  const cuello = dosPuntos([0, REF.tronco], [0, REF.tronco + REF.cuello], midHom, e.cuello);
  const cabeza = dosPuntos([0, REF.tronco + REF.cuello], [0, REF.tronco + REF.cuello + REF.cabeza], e.cuello, e.cabeza);

  const porLado = <T,>(f: (i: 0 | 1) => T): [T, T] => [f(0), f(1)];
  const cad = (i: 0 | 1) => (frontal ? e.cadera[i] : e.cadera[0]);
  const hom = (i: 0 | 1) => e.hombro[i];
  /** El tronco llevado con el hombro del lado `i`; `parte` del giro de la escápula que se ve en el plano del dibujo. */
  const conHombro = (i: 0 | 1, parte: number): Transformacion => {
    // De lado se ve poco de ese giro: la escápula se inclina hacia atrás, no rueda en el plano del dibujo.
    const g = (e.escapula[i].giro * parte * (frontal ? lado(i) : 0.5) * Math.PI) / 180;
    const c = Math.cos(g), s = Math.sin(g);
    const eje = rigido(ref[i].hombro);
    return (p) => {
      const q = rigido(p);
      const dx = q[0] - eje[0], dy = q[1] - eje[1];
      return [e.hombro[i][0] + dx * c - dy * s, e.hombro[i][1] + dx * s + dy * c];
    };
  };
  return {
    vista, torso, cuello, cabeza,
    escapula: porLado((i) => conHombro(i, GIRO_VISTO)),
    hombro: porLado((i) => conHombro(i, 0)),
    muslo: porLado((i) => conBulto(e, 'muslo', i, ref[i].cadera, REF.muslo, dosPuntos(ref[i].cadera, ref[i].rodilla, cad(i), e.piernas[i].articulacion))),
    pierna: porLado((i) => conBulto(e, 'pierna', i, ref[i].rodilla, REF.pierna, dosPuntos(ref[i].rodilla, ref[i].tobillo, e.piernas[i].articulacion, e.piernas[i].extremo))),
    pie: porLado((i) => {
      const tob = ref[i].tobillo;
      if (frontal) {
        // De frente el pie es corto: del tobillo al suelo, con la punta un poco hacia fuera.
        const real = e.piernas[i].extremo;
        // Con el cuerpo cabeza abajo (la prensa desde el asiento) la punta va hacia arriba y lo de fuera cambia de lado.
        const largo = e.empeine?.[i] ?? REF.tobillo, fuera = largo < 0 ? -lado(i) : lado(i);
        return dosPuntos(tob, [tob[0] + lado(i) * 1.5, tob[1] - REF.tobillo], real, [real[0] + fuera * (1.5 + (e.abre?.[i] ?? 0)), real[1] - largo]);
      }
      const F = marcoPie(e, i);
      return (p) => F([p[0] - tob[0], p[1] - tob[1]]);
    }),
    brazo: porLado((i) => conBulto(e, 'brazo', i, ref[i].hombro, REF.brazo, dosPuntos(ref[i].hombro, ref[i].codo, hom(i), e.brazos[i].articulacion))),
    antebrazo: porLado((i) => conBulto(e, 'antebrazo', i, ref[i].codo, REF.antebrazo, dosPuntos(ref[i].codo, ref[i].muneca, e.brazos[i].articulacion, e.brazos[i].extremo))),
    mano: porLado((i) => {
      const g = (e.manos[i].dir * Math.PI) / 180;
      return dosPuntos(ref[i].muneca, [ref[i].muneca[0], ref[i].muneca[1] - REF.mano], e.brazos[i].extremo, suma(e.brazos[i].extremo, esc([Math.cos(g), Math.sin(g)], REF.mano)));
    }),
  };
}
