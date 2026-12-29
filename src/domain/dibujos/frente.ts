import type { Ejecucion, Guia, Prop, VistaControl } from '../ejecucion';
import { calcular, poseEn, type Pose, type Vec } from '../figura';
import { ALTO_ESCALON } from './pierna';

/**
 * Ejercicios de pierna mirados de frente, con el cuerpo entero: es donde se ve si las rodillas se juntan, si la pelvis cae
 * o si el tobillo se tuerce. Hip thrust y prensa salen del mismo dibujo de lado, así las dos vistas se mueven igual.
 */
export interface Apertura {
  /** Medio ancho entre los pies y entre las rodillas (al empezar y al terminar). */
  pies?: number;
  rodillas?: [number, number];
  /** Solo una pierna trabaja. */
  una?: boolean;
  /** Cuánto cae la pelvis hacia el lado libre al terminar (grados). */
  cae?: number;
  /** Prensa: pies más arriba (+) o más abajo (−) en la plataforma (cm). */
  sube?: number;
}
const RODILLAS_F: Guia[] = [{ t: 'linea', de: 'rodilla.0', a: 'tobillo.0', mas: 8 }, { t: 'linea', de: 'rodilla.1', a: 'tobillo.1', mas: 8 }];
const PELVIS_F: Guia = { t: 'nivel', de: 'cadera.1', a: 'cadera.0' };
const entre = ([a, b]: [number, number], k: number) => a + (b - a) * k;
const tresPoses = (f: (k: number) => Pose): Pick<VistaControl, 'poses' | 'media'> => ({ poses: [f(0), f(1)], media: f(0.5) });

// ---------- Hip thrust: desde los pies, con la cámara a 45° de altura ----------
const Q = Math.SQRT1_2;
/** Altura del dibujo a la que queda el suelo bajo la punta de los pies. */
const BASE = 16;
/** De un punto del dibujo de lado (x hacia los pies, altura) a su altura en esta vista, con el tobillo en `pie`. */
const desdePies = (p: Vec, pie: Vec) => BASE + (pie[0] - p[0] + p[1]) * Q;

export function hipThrustDesdePies(e: Pick<Ejecucion, 'poses' | 'media'>, k: number, { pies = 12, rodillas = [12, 12], una = false, cae = 0 }: Apertura = {}): Pose {
  const l = calcular(poseEn(e, k), 'lateral'), pie = l.piernas[0].extremo;
  const cad = desdePies(l.cadera[0], pie), hom = desdePies(l.base, pie), tob = desdePies(pie, pie), rod = desdePies(l.piernas[0].articulacion, pie);
  const kx = entre(rodillas, k), barra = cad + 8.5, codo = (barra + hom) / 2 - 2;
  const apoyada = (s: 1 | -1) => ({ a: [s * pies, tob] as Vec, rodilla: [s * kx, rod] as Vec, empeine: 19 });
  const libre = l.piernas[1];
  return {
    h: [0, cad], T: 90 + cae * k, tronco: hom - cad, P1: apoyada(1),
    P2: una ? { a: [-11, desdePies(libre.extremo, pie)], rodilla: [-11, desdePies(libre.articulacion, pie)], empeine: 12 } : apoyada(-1),
    B1: { m: [27, barra], codo: [31, codo] }, B2: { m: [-27, barra], codo: [-31, codo] },
  };
}
export function vistaHipThrust(e: Ejecucion, a: Apertura = {}): VistaControl {
  const pie = calcular(e.poses[0], 'lateral').piernas[0].extremo, banco = e.props?.find((p) => p.t === 'banco');
  const props: Prop[] = [{ t: 'piso', h: 220 }];
  if (banco?.t === 'banco') props.push({ t: 'bancoFrente', h: desdePies([banco.x[1], banco.h + 3.5], pie), ancho: 50, fondo: (banco.x[1] - banco.x[0]) * Q, patas: banco.h * Q });
  props.push({ t: 'barra', en: 'cadera', ancho: 62, dh: 8.5 });
  return { titulo: 'Desde los pies: rodillas y pelvis', vista: 'frontal', ...tresPoses((k) => hipThrustDesdePies(e, k, a)), props, guias: [...RODILLAS_F.slice(0, a.una ? 1 : 2), PELVIS_F] };
}

// ---------- Prensa: desde el asiento, por encima del hombro (cámara a 50° de altura) ----------
const desdeAsiento = (p: Vec) => p[0] * 0.766 + p[1] * 0.643;
export function prensaDesdeAsiento(e: Pick<Ejecucion, 'poses' | 'media'>, k: number, { pies = 13, rodillas = [16, 13], una = false, sube = 0 }: Apertura = {}): Pose {
  const l = calcular(poseEn(e, k), 'lateral');
  const cad = desdeAsiento(l.cadera[0]), tob = desdeAsiento(l.piernas[0].extremo) + sube, rod = desdeAsiento(l.piernas[0].articulacion), kx = entre(rodillas, k);
  // El cuerpo está cabeza abajo en el dibujo: lo propio queda abajo y los pies, al fondo, arriba.
  const enPlaca = (s: 1 | -1) => ({ a: [s * pies, tob] as Vec, rodilla: [s * kx, rod] as Vec, empeine: -17, abre: 1.5 });
  const libre = l.piernas[1];
  return {
    h: [0, cad], T: -90, P1: enPlaca(-1), P2: una ? { a: [28, desdeAsiento(libre.extremo) + 8], rodilla: [21, desdeAsiento(libre.articulacion)], empeine: -10 } : enPlaca(1),
    B1: { m: [-26, cad + 2], codo: [-32, cad - 20] }, B2: { m: [26, cad + 2], codo: [32, cad - 20] },
  };
}
export function vistaPrensa(e: Ejecucion, a: Apertura = {}): VistaControl {
  const v = tresPoses((k) => prensaDesdeAsiento(e, k, a));
  return {
    titulo: 'Desde el asiento: rodillas y pies', vista: 'frontal', ...v, props: [{ t: 'plataforma', ancho: 40, alto: [22 + (a.sube ?? 0), 26 - (a.sube ?? 0)], detras: true }],
    guias: RODILLAS_F.slice(0, a.una ? 1 : 2), cerca: [[-62, 0], [62, 134]],
  };
}

// ---------- Subir los talones, en el borde de un escalón ----------
/** `g`, grados que sube el talón; `vence`, cuánto se va el tobillo hacia fuera (cm); `puntas`, hacia dónde miran. */
export const talonesDeFrente = (g: number, { una = false, vence = 0, puntas = 0 }: { una?: boolean; vence?: number; puntas?: number } = {}): Pose => {
  const a = (g * Math.PI) / 180, tob = ALTO_ESCALON + 12 * Math.sin(a) + 8 * Math.cos(a), x = una ? 5 : 10, h = tob + 89.5;
  const p = (s: 1 | -1) => ({ a: [s * (x + vence), tob] as Vec, rodilla: [s * (x + vence * 0.25), tob + 44] as Vec, empeine: tob - ALTO_ESCALON + 1.5, abre: puntas - vence });
  const agarrada = { m: [20, h + 34] as Vec, codo: [26, h + 26] as Vec };
  return {
    h: [una ? 2 : 0, h], T: 90, P1: p(1), P2: una ? { a: [-10, tob + 30], rodilla: [-8, tob + 46], empeine: 14 } : p(-1),
    B1: agarrada, B2: una ? { u: -98, f: -88 } : { m: [-20, h + 34], codo: [-26, h + 26] },
  };
};
export const vistaTalones = (o: { una?: boolean; puntas?: number } = {}): VistaControl => ({
  titulo: 'De frente: tobillos y pies', vista: 'frontal', poses: [talonesDeFrente(-10, o), talonesDeFrente(38, o)],
  props: [{ t: 'cajon', x: [-34, 34], h: ALTO_ESCALON }], guias: RODILLAS_F.slice(0, o.una ? 1 : 2), cerca: [[-62, -8], [62, 116]],
});
