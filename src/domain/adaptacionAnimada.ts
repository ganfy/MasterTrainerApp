import { ajusteAnimacionDe, type AjusteAnimacion, type CambioVista, type Condicion } from './adaptaciones';
import type { Ejecucion, VistaControl } from './ejecucion';
import { LARGO, calcular, type Pose } from './figura';
import type { Ejercicio } from './types';

/**
 * La animación de un ejercicio con el ajuste de una condición (valgo, condromalacia, tobillo rígido…). Es un cambio
 * relativo sobre la ejecución base —acortar el recorrido, atrasar la cadera, subir los talones, añadir guías, una
 * banda—, nunca poses nuevas. Pautas generales de ejecución, no tratamiento.
 */

type Ej = Pick<Ejercicio, 'id' | 'patron' | 'musculosPrimarios'>;

// ---------- Interpolación de poses ----------

const TOMA_DEL_FINAL = new Set(['d', 'e']);

/** Mezcla dos poses (o cualquier parte de ellas) número a número; lo que no es número se toma de `b`. */
function mezcla<T>(a: T, b: T, k: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * k) as T;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((v, i) => mezcla(v, b[i], k)) as T;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const out: Record<string, unknown> = { ...(b as Record<string, unknown>) };
    for (const clave of Object.keys(b as object)) {
      const va = (a as Record<string, unknown>)[clave];
      if (va !== undefined && !TOMA_DEL_FINAL.has(clave)) out[clave] = mezcla(va, (b as Record<string, unknown>)[clave], k);
    }
    return out as T;
  }
  return b;
}

/** Flexión de la rodilla cercana en grados (0 = estirada). */
export function flexionRodilla(p: Pose): number {
  const e = calcular(p, 'lateral');
  const cad = e.cadera[0];
  const rod = e.piernas[0].articulacion;
  const tob = e.piernas[0].extremo;
  const a = [cad[0] - rod[0], cad[1] - rod[1]];
  const b = [tob[0] - rod[0], tob[1] - rod[1]];
  const cos = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]));
  return 180 - (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/** Mueve `desde` hacia `hacia` lo justo para que la flexión cumpla `cumple`; si ni `hacia` lo cumple, deja `desde`. */
function acercar(desde: Pose, hacia: Pose, cumple: (f: number) => boolean): Pose {
  if (cumple(flexionRodilla(desde)) || !cumple(flexionRodilla(hacia))) return desde;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (cumple(flexionRodilla(mezcla(desde, hacia, mid)))) hi = mid; else lo = mid;
  }
  return mezcla(desde, hacia, hi);
}

function limitarFlexion(poses: [Pose, Pose], [min, max]: [number, number]): [Pose, Pose] {
  const [f0, f1] = [flexionRodilla(poses[0]), flexionRodilla(poses[1])];
  const profunda = f0 >= f1 ? 0 : 1;
  const hondo = poses[profunda];
  const llano = poses[1 - profunda];
  const nuevoHondo = acercar(hondo, llano, (f) => f <= max);
  const nuevoLlano = acercar(llano, nuevoHondo, (f) => f >= min);
  return profunda === 0 ? [nuevoHondo, nuevoLlano] : [nuevoLlano, nuevoHondo];
}

// ---------- Cambios sobre el dibujo ----------

/** Cadera atrás y tronco más inclinado en la posición profunda. Si la pose manda por el hombro, no se toca. */
function atrasarCadera(poses: [Pose, Pose], atras: number, inclina: number): [Pose, Pose] {
  const profunda = flexionRodilla(poses[0]) >= flexionRodilla(poses[1]) ? 0 : 1;
  const p = poses[profunda];
  if (!p.h) return poses;
  const nueva: Pose = { ...p, h: [p.h[0] - atras, p.h[1]], T: p.T - inclina };
  return profunda === 0 ? [nueva, poses[1]] : [poses[0], nueva];
}

/** Talones sobre una cuña: el tobillo sube y se dibuja el bloque bajo el pie de apoyo. */
function conCuna(e: Ejecucion, cm: number): Ejecucion {
  const sube = (p: Pose): Pose => {
    const sube1 = (l: Pose['P1']): Pose['P1'] => (l.a && l.a[1] <= 16 ? { ...l, a: [l.a[0], l.a[1] + cm] } : l);
    return { ...p, P1: sube1(p.P1), P2: p.P2 ? sube1(p.P2) : p.P2 };
  };
  const ax = e.poses[0].P1.a?.[0] ?? 0;
  return { ...e, poses: [sube(e.poses[0]), sube(e.poses[1])], props: [...(e.props ?? []), { t: 'banco', x: [ax - 12, ax + 14], h: cm }] };
}

const sumar = <T>(base: T[] | undefined, extra: T[] | undefined) => (extra?.length ? [...(base ?? []), ...extra] : base);

function conCambios<T extends { guias?: Ejecucion['guias']; props?: Ejecucion['props']; claves?: string[] }>(v: T, c: CambioVista | undefined): T {
  if (!c) return v;
  return { ...v, guias: sumar(v.guias, c.guias), props: sumar(v.props, c.props), claves: c.claves ?? v.claves };
}

/** ¿Cambia algo visible en esta vista de frente? (hay vista y hay qué añadir.) */
const cambiaFrente = (c: VistaControl | undefined, f: CambioVista | undefined) => !!c && !!f && !!(f.guias?.length || f.props?.length || f.claves?.length);

/**
 * La ejecución con el ajuste de la condición para este ejercicio. Si la condición no tiene ajuste de animación para él
 * (o no cambia nada visible), devuelve `base` tal cual. Si la base es genérica sigue marcada `generica`: es aproximada.
 */
export function ejecucionConAdaptacion(base: Ejecucion, cond: Condicion, ejercicio: Ej): Ejecucion {
  const ajuste = ajusteAnimacionDe(cond, ejercicio);
  return ajuste ? aplicar(base, ajuste) : base;
}

function aplicar(base: Ejecucion, a: AjusteAnimacion): Ejecucion {
  let e: Ejecucion = base;
  let cambia = false;
  if (a.recorrido) {
    const { extremo, k } = a.recorrido;
    const poses: [Pose, Pose] = [e.poses[0], e.poses[1]];
    poses[extremo] = mezcla(poses[extremo], poses[1 - extremo], 1 - k);
    e = { ...e, poses };
    cambia = true;
  }
  if (a.flexion || a.caderaAtras || a.inclina) {
    let poses = e.poses;
    if (a.caderaAtras || a.inclina) poses = atrasarCadera(poses, (a.caderaAtras ?? 0) * LARGO.muslo, a.inclina ?? 0);
    if (a.flexion) poses = limitarFlexion(poses, a.flexion);
    cambia = true;
    e = { ...e, poses };
  }
  if (a.cuna && !e.estatico) { e = conCuna(e, a.cuna); cambia = true; }
  if (a.lateral) { e = conCambios(e, a.lateral); cambia = true; }
  if (a.fases || a.claves) cambia = true;
  if (e.control && cambiaFrente(e.control, a.frente)) { e = { ...e, control: conCambios(e.control, a.frente) }; cambia = true; }
  if (!cambia) return base;
  return { ...e, fases: a.fases ?? e.fases, claves: a.claves ?? e.claves, titulo: e.titulo };
}

/** La animación adaptada, o `null` si la condición no cambia nada visible en este ejercicio. */
export function animacionAdaptada(base: Ejecucion | null, cond: Condicion, ejercicio: Ej): Ejecucion | null {
  if (!base) return null;
  const e = ejecucionConAdaptacion(base, cond, ejercicio);
  return e === base ? null : e;
}
