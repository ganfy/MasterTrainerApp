import type { Vec } from './figura';
import {
  dibujarSuperficie, escalaCamara, proyector, type Camara, type Capa, type Guia, type Proyectado, type Rotulo, type Superficie, type V3,
} from './primeraPersona';
import { cabezaSobreTronco, dosPuntosAncho, piezaInfo, tresPuntos, type NombrePieza } from './piezas';
import { curvaAbierta, curvaCerrada, type NivelMusculo } from './silueta';

/**
 * Tren superior en 3D: tronco, cabeza, brazos, manos y lo que se agarra (barra, mancuernas, asas, cuerda), proyectados
 * desde una cámara con el estilo de la silueta anatómica. Sirve para ver el agarre (hacia dónde miran las palmas, a qué
 * anchura) y el camino de los codos respecto del tronco, que en el dibujo lateral no se ven.
 *
 * El tronco es un cilindro elíptico (ancho de lado a lado, estrecho de delante atrás); su contorno es la envolvente
 * convexa de su superficie proyectada. Los músculos del tronco son parches de su superficie que solo se pintan si miran
 * a la cámara; los de los brazos se colocan en la cara del brazo que corresponde (bíceps delante, tríceps detrás).
 * Esquema con proporciones genéricas, no una medición.
 */

const sum = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const res = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const esc = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const pto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = (a: V3) => Math.hypot(a[0], a[1], a[2]) || 1e-9;
const uni = (a: V3): V3 => esc(a, 1 / norma(a));
const mez3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rad = (g: number) => (g * Math.PI) / 180;
const grados = (r: number) => (r * 180) / Math.PI;
const n1 = (n: number) => Math.round(n * 10) / 10;
/** Quita de `v` su componente a lo largo de `eje`. */
const sinComponente = (v: V3, eje: V3): V3 => res(v, esc(eje, pto(v, eje)));
export const v3 = { sum, res, esc, pto, cruz, norma, uni, mez3, sinComponente };

export const LARGOS_BRAZO = { brazo: 29, antebrazo: 26, mano: 5 } as const;
const MEDIO_HOMBROS = 17;
/** Distancia de la barra a la palma en un agarre de fuerza (la barra va en los dedos). */
export const BARRA_EN_DEDOS = 2.4;

// ---------- Escena ----------

/** El tronco: centro entre los hombros, hacia dónde va la cabeza y hacia dónde mira el pecho. */
export interface Torso { centro: V3; arriba: V3; delante: V3; /** Hombros encogidos hacia las orejas (cm). */ elevacion?: number }

export interface Brazo3D {
  /** 0 = brazo derecho de la persona, 1 = izquierdo. */
  lado: 0 | 1;
  /** Centro del puño (o de la palma, con la mano plana). */
  agarre: V3;
  /** De la muñeca a los dedos. */
  dedos: V3;
  /** Hacia dónde mira la palma. */
  palma: V3;
  /** Hacia dónde se dobla el codo. */
  polo: V3;
  mano?: 'puno' | 'plana';
}

export type Implemento =
  | { t: 'barra'; de: V3; a: V3; r?: number }
  | { t: 'mancuerna'; centro: V3; eje: V3 }
  | { t: 'asa'; centro: V3; eje: V3; largo?: number }
  | { t: 'cable'; de: V3; a: V3 };

export interface BrazoResuelto { lado: 0 | 1; hombro: V3; codo: V3; muneca: V3; agarre: V3; dedos: V3; palma: V3; mano: 'puno' | 'plana' }

export interface Medida { texto: string; referencia: string; valor: string; ok: boolean }

export interface CuadroSup {
  camara: Camara;
  torso: Torso;
  brazos: Brazo3D[];
  implementos?: Implemento[];
  superficies?: Superficie[];
  /** Piernas sencillas (flexiones): de la cadera a la rodilla y de la rodilla al tobillo. */
  piernas?: Array<{ cadera: V3; rodilla: V3; tobillo: V3 }>;
  /** Guías y medidas a partir de los brazos ya resueltos. */
  medir?: (b: BrazoResuelto[], t: Torso) => { guias: Array<{ de: V3; a: V3; ok: boolean }>; medidas: Medida[]; textos?: Array<{ en: V3; texto: string }> };
}

export const derechaDe = (t: Torso): V3 => uni(cruz(t.delante, t.arriba));
const ladoSigno = (lado: 0 | 1) => (lado === 0 ? 1 : -1);

export function hombroDe(t: Torso, lado: 0 | 1): V3 {
  return sum(sum(t.centro, esc(derechaDe(t), ladoSigno(lado) * MEDIO_HOMBROS)), esc(t.arriba, (t.elevacion ?? 0) - 1));
}

/** Codo a partir del hombro y la muñeca (largos fijos) y de hacia dónde se dobla. */
export function codoIK(hombro: V3, muneca: V3, polo: V3): V3 {
  const { brazo: L1, antebrazo: L2 } = LARGOS_BRAZO;
  const d = res(muneca, hombro);
  const L = Math.min(norma(d), L1 + L2 - 0.05);
  const t = uni(d);
  const a = (L1 * L1 - L2 * L2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let w = sinComponente(polo, t);
  if (norma(w) < 1e-6) w = sinComponente([0, 0, -1], t);
  return sum(sum(hombro, esc(t, a)), esc(uni(w), h));
}

export function resolverBrazo(t: Torso, b: Brazo3D): BrazoResuelto {
  const dedos = uni(b.dedos);
  const palma = uni(sinComponente(b.palma, dedos));
  const hombro = hombroDe(t, b.lado);
  // Agarre de fuerza: la barra queda en la base de los dedos, por delante de la palma; la muñeca, detrás.
  const enDedos = (b.mano ?? 'puno') === 'puno' ? esc(palma, -BARRA_EN_DEDOS) : [0, 0, 0] as V3;
  let muneca = sum(sum(b.agarre, esc(dedos, -LARGOS_BRAZO.mano)), enDedos);
  // Si no se alcanza, la mano se queda donde llega el brazo estirado.
  const d = res(muneca, hombro);
  const max = LARGOS_BRAZO.brazo + LARGOS_BRAZO.antebrazo - 0.05;
  if (norma(d) > max) muneca = sum(hombro, esc(uni(d), max));
  const codo = codoIK(hombro, muneca, b.polo);
  return { lado: b.lado, hombro, codo, muneca, agarre: sum(sum(muneca, esc(dedos, LARGOS_BRAZO.mano)), esc(enDedos, -1)), dedos, palma, mano: b.mano ?? 'puno' };
}

/** Ángulo (°) entre dos vectores. */
export const angulo = (a: V3, b: V3) => grados(Math.acos(Math.max(-1, Math.min(1, pto(uni(a), uni(b))))));

// ---------- Geometría de pantalla ----------

const P = (v: Vec) => `${n1(v[0])},${n1(-v[1])}`;

/** Envolvente convexa (cadena monótona). */
export function envolvente(pts: Vec[]): Vec[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const giro = (o: Vec, a: Vec, b: Vec) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const abajo: Vec[] = [];
  for (const q of p) {
    while (abajo.length >= 2 && giro(abajo[abajo.length - 2], abajo[abajo.length - 1], q) <= 0) abajo.pop();
    abajo.push(q);
  }
  const arriba: Vec[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (arriba.length >= 2 && giro(arriba[arriba.length - 2], arriba[arriba.length - 1], q) <= 0) arriba.pop();
    arriba.push(q);
  }
  return [...abajo.slice(0, -1), ...arriba.slice(0, -1)];
}

const forma = (pts: Vec[]) => curvaCerrada(envolvente(pts));

/** Puntos de un elipsoide (centro y tres semiejes como vectores). */
function elipsoide(c: V3, e1: V3, e2: V3, e3: V3, n = 8): V3[] {
  const r: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (Math.PI * i) / n;
    for (let j = 0; j < 2 * n; j++) {
      const ph = (Math.PI * j) / n;
      r.push(sum(sum(sum(c, esc(e1, Math.cos(th))), esc(e2, Math.sin(th) * Math.cos(ph))), esc(e3, Math.sin(th) * Math.sin(ph))));
    }
  }
  return r;
}

/** Cilindro (puntos de sus dos tapas). */
function cilindro(a: V3, b: V3, r: number, n = 12): V3[] {
  const eje = uni(res(b, a));
  let u = cruz(eje, [0, 0, 1]);
  if (norma(u) < 1e-3) u = cruz(eje, [1, 0, 0]);
  u = uni(u);
  const v = cruz(eje, u);
  const pts: V3[] = [];
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n;
    const o = sum(esc(u, r * Math.cos(t)), esc(v, r * Math.sin(t)));
    pts.push(sum(a, o), sum(b, o));
  }
  return pts;
}

// ---------- Miembros (brazos, piernas) ----------

type Perfil = ReadonlyArray<readonly [number, number]>;
const BRAZO: Perfil = [[0, 5.4], [0.14, 5.3], [0.34, 4.4], [0.6, 4.1], [0.84, 3.6], [1, 3.3]];
const ANTEBRAZO: Perfil = [[0, 3.5], [0.2, 3.8], [0.48, 3.1], [0.8, 2.4], [1, 2.1]];
const MUSLO: Perfil = [[0, 8.2], [0.4, 7.2], [0.8, 5.6], [1, 4.8]];
const PIERNA: Perfil = [[0, 4.7], [0.3, 5.0], [0.7, 3.1], [1, 2.6]];

function anchoEn(p: Perfil, u: number): number {
  if (u <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (u <= p[i][0]) {
      const k = (u - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k * k * (3 - 2 * k);
    }
  }
  return p[p.length - 1][1];
}

interface Seg {
  a: V3; b: V3;
  en: (u: number, v: number) => Vec;
  normal: (u: number) => Vec;
  contorno: Vec[];
  z: number;
}

function segmento(proy: (p: V3) => Proyectado, focal: number, a: V3, b: V3, perfil: Perfil): Seg {
  const centro = (u: number) => mez3(a, b, u);
  const normal = (u: number): Vec => {
    const p0 = proy(centro(u - 0.03)).s;
    const p1 = proy(centro(u + 0.03)).s;
    let t: Vec = [p1[0] - p0[0], p1[1] - p0[1]];
    const l = Math.hypot(t[0], t[1]);
    t = l < 1e-6 ? [0, 1] : [t[0] / l, t[1] / l];
    return [-t[1], t[0]];
  };
  const en = (u: number, v: number): Vec => {
    const c = proy(centro(u));
    const n = normal(Math.max(0, Math.min(1, u)));
    const w = (focal * anchoEn(perfil, Math.max(0, Math.min(1, u))) * v) / Math.max(c.z, 4);
    return [c.s[0] + n[0] * w, c.s[1] + n[1] * w];
  };
  const pasos = 10;
  const ida: Vec[] = [];
  const vuelta: Vec[] = [];
  for (let i = 0; i <= pasos; i++) { ida.push(en(i / pasos, 1)); vuelta.push(en(i / pasos, -1)); }
  const tapa = (u: number, s: number): Vec[] => [en(u + s * 0.04, -0.7), en(u + s * 0.07, 0), en(u + s * 0.04, 0.7)];
  return { a, b, en, normal, contorno: [...ida, ...tapa(1, 1).reverse(), ...vuelta.reverse(), ...tapa(0, -1)], z: (proy(a).z + proy(b).z) / 2 };
}

function husoSeg(s: Seg, u: [number, number], v: [number, number]): Vec[] {
  const pasos = 8;
  const medio = (v[0] + v[1]) / 2;
  const ida: Vec[] = [];
  const vuelta: Vec[] = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const uu = u[0] + (u[1] - u[0]) * t;
    const k = Math.pow(Math.sin(Math.PI * t), 0.55);
    ida.push(s.en(uu, medio + (v[1] - medio) * k));
    vuelta.push(s.en(uu, medio + (v[0] - medio) * k));
  }
  return [...ida, ...vuelta.reverse()];
}

// ---------- Músculos ----------

/**
 * Parches del tronco como polígonos de (ángulo, alto): ángulo alrededor del eje (0 = delante, 90 = lado derecho,
 * 180 = espalda) y alto en cm bajo la línea de los hombros. Se dibujan los dos lados (ángulo y su espejo).
 */
const PARCHES_TRONCO: Record<string, Array<Array<[number, number]>>> = {
  'pectoral mayor': [[[6, 2], [40, 0], [72, 3], [84, 8], [70, 15], [36, 19], [8, 17]]],
  'abdominales': [[[0, 24], [20, 24], [22, 46], [0, 46]]],
  'oblicuos': [[[36, 22], [80, 20], [88, 32], [70, 44], [40, 44]]],
  'trapecio superior': [[[178, -6], [120, -5], [96, -3], [150, 3], [178, 4]]],
  'trapecio medio': [[[178, 2], [138, 3], [158, 12], [178, 14]]],
  'romboides': [[[178, 4], [160, 5], [164, 18], [178, 21]]],
  'trapecio inferior': [[[178, 12], [160, 14], [170, 32], [178, 34]]],
  'manguito rotador': [[[126, 4], [154, 3], [158, 13], [134, 15]]],
  'redondo mayor': [[[108, 10], [140, 12], [136, 18], [110, 16]]],
  'dorsal ancho': [[[98, 12], [128, 14], [160, 26], [174, 40], [160, 46], [128, 38], [100, 24]]],
  'erectores espinales': [[[166, 24], [178, 24], [178, 48], [166, 48]]],
};

type Cara = 'delante' | 'detras' | 'fuera' | 'brazoDelante' | 'brazoDetras' | 'todo';
/** Músculos del brazo: segmento, tramo y cara que ocupan. */
const MUSCULOS_BRAZO: Record<string, { seg: 'brazo' | 'antebrazo'; u: [number, number]; cara: Cara; ancho?: number }> = {
  'deltoides anterior': { seg: 'brazo', u: [0, 0.36], cara: 'delante' },
  'deltoides medio': { seg: 'brazo', u: [0, 0.36], cara: 'fuera' },
  'deltoides posterior': { seg: 'brazo', u: [0, 0.36], cara: 'detras' },
  'bíceps': { seg: 'brazo', u: [0.3, 0.92], cara: 'brazoDelante' },
  'braquial': { seg: 'brazo', u: [0.6, 0.96], cara: 'brazoDelante', ancho: 0.9 },
  'tríceps': { seg: 'brazo', u: [0.16, 0.92], cara: 'brazoDetras' },
  'antebrazo': { seg: 'antebrazo', u: [0.04, 0.72], cara: 'todo' },
};

export const MUSCULOS_SUP = [...Object.keys(PARCHES_TRONCO), ...Object.keys(MUSCULOS_BRAZO)];

/** Ancho y fondo del tronco (medio ancho de lado a lado, medio fondo) según la altura bajo los hombros. */
const SECCION: ReadonlyArray<readonly [number, number, number]> = [
  [-6, 9, 5], [-2, 14, 8], [2, 16.5, 10], [12, 16, 11], [24, 14, 10], [36, 13, 9.5], [46, 15, 10],
];
function seccion(h: number): [number, number] {
  if (h <= SECCION[0][0]) return [SECCION[0][1], SECCION[0][2]];
  for (let i = 1; i < SECCION.length; i++) {
    if (h <= SECCION[i][0]) {
      const k = (h - SECCION[i - 1][0]) / (SECCION[i][0] - SECCION[i - 1][0]);
      return [SECCION[i - 1][1] + (SECCION[i][1] - SECCION[i - 1][1]) * k, SECCION[i - 1][2] + (SECCION[i][2] - SECCION[i - 1][2]) * k];
    }
  }
  const u = SECCION[SECCION.length - 1];
  return [u[1], u[2]];
}

// ---------- Dibujo ----------

export interface DibujoSup { capas: Capa[]; guias: Guia[]; rotulos: Rotulo[]; medidas: Medida[]; brazos: BrazoResuelto[] }

interface Pieza { z: number; capas: Capa[] }

export interface OpcionesDibujo {
  /** Solo un brazo, su mano y lo que agarra (primer plano de la mano): sin tronco, cabeza, piernas ni cables. */
  soloLado?: 0 | 1;
}

export function dibujarSup(c: CuadroSup, resaltados: Record<string, NivelMusculo> = {}, op: OpcionesDibujo = {}): DibujoSup {
  const proy = proyector(c.camara);
  const { focal, ojo } = c.camara;
  const t = c.torso;
  const der = derechaDe(t);
  const capas: Capa[] = [];
  const rotulos: Rotulo[] = [];
  const hacia = (p: V3) => uni(res(ojo, p));
  const orden = Object.entries(resaltados).sort((a, b) => (a[1] === b[1] ? 0 : a[1] === 'secundario' ? -1 : 1));

  for (const s of op.soloLado === undefined ? c.superficies ?? [] : []) {
    const d = dibujarSuperficie(proy, s);
    capas.push(...d.capas);
    rotulos.push(...d.rotulos);
  }

  const piezas: Pieza[] = [];
  const cuerpo = (formas: string[], lineas: string[] = [], extra: Capa[] = []): Capa[] => [
    { d: formas.join(''), clase: 'sil-borde' },
    ...formas.map((d) => ({ d, clase: 'sil-relleno' })),
    ...(lineas.length ? [{ d: lineas.join(''), clase: 'sil-linea' }] : []),
    ...extra,
  ];

  // Piezas ilustradas de la lámina, colocadas en perspectiva (dos puntos 3D y el ancho a esa distancia).
  const enPantalla = (q: V3): Vec => { const r = proy(q).s; return [r[0], -r[1]]; };
  const imagen = (pz: NombrePieza, a0: string, a1: string, q0: V3, q1: V3, anchoCm: number, espejo = false, clase = 'pz'): Capa | null => {
    const r0 = proy(q0), r1 = proy(q1);
    if (r0.z < 6 || r1.z < 6) return null;
    const { w, h } = piezaInfo(pz);
    return { d: '', clase, img: { pieza: pz, m: dosPuntosAncho(pz, a0, a1, enPantalla(q0), enPantalla(q1), anchoCm * escalaCamara(c.camara, (r0.z + r1.z) / 2), espejo), w, h } };
  };
  /** Si una pieza dibujada «mirando a la derecha» debe reflejarse para que mire hacia `hacia3d` en pantalla. */
  const reflejar = (c: Capa | null, origen: V3, hacia3d: V3): boolean => {
    if (!c?.img) return false;
    const a = enPantalla(origen), b = enPantalla(sum(origen, esc(hacia3d, 10)));
    return c.img.m[0] * (b[0] - a[0]) + c.img.m[1] * (b[1] - a[1]) < 0;
  };
  const conImagen = (c: Capa | null): Capa[] => (c ? [c] : []);

  // Tronco: punto de la superficie a un ángulo y una altura.
  const sup = (th: number, h: number): V3 => {
    const [a, b] = seccion(h);
    const c0 = sum(t.centro, esc(t.arriba, -h));
    return sum(sum(c0, esc(t.delante, b * Math.cos(rad(th)))), esc(der, a * Math.sin(rad(th))));
  };
  const normalSup = (th: number, h: number): V3 => {
    const [a, b] = seccion(h);
    return uni(sum(esc(t.delante, Math.cos(rad(th)) / b), esc(der, Math.sin(rad(th)) / a)));
  };
  const visible = (th: number, h: number) => pto(normalSup(th, h), hacia(sup(th, h))) > 0.12;
  if (op.soloLado === undefined) {
    // El tronco por volúmenes (como un cuerpo real, no un cilindro): caja torácica, cintura, pelvis y trapecios.
    const vol = (h0: number, h1: number, paso = 3): Vec[] => {
      const r: Vec[] = [];
      for (let h = h0; h <= h1 + 1e-6; h += paso) for (let th = 0; th < 360; th += 15) r.push(proy(sup(th, h)).s);
      return r;
    };
    const anillo = (h: number, a: number, b: number, th0 = 0, th1 = 360, paso = 20): V3[] => {
      const r: V3[] = [];
      for (let th = th0; th < th1; th += paso) {
        r.push(sum(sum(sum(t.centro, esc(t.arriba, -h)), esc(t.delante, b * Math.cos(rad(th)))), esc(der, a * Math.sin(rad(th)))));
      }
      return r;
    };
    const trapecios = [...anillo(-7, 6, 5), ...anillo(-2.5, 15.5, 6.5, 50, 135, 12), ...anillo(-2.5, 15.5, 6.5, 225, 310, 12), ...anillo(1, 16, 9)];
    const volumenes = [forma(vol(-3, 26)), forma(vol(24, 38)), forma(vol(37, 47)), forma(trapecios.map((q) => proy(q).s))];
    const lineas: string[] = [];
    const linea = (th: number, hs: number[]) => {
      const vis = hs.filter((h) => visible(th, h));
      if (vis.length >= 2) lineas.push(curvaAbierta(vis.map((h) => proy(sup(th, h)).s)));
    };
    linea(0, [3, 8, 14, 20]);
    linea(180, [0, 8, 16, 24, 32, 40, 46]);
    for (const s of [1, -1]) {
      // Clavícula y borde del omóplato.
      const cl = [12, 30, 50, 72].map((th) => s * th).filter((th) => visible(th, 1));
      if (cl.length >= 2) lineas.push(curvaAbierta(cl.map((th) => proy(sup(th, 1)).s)));
      const om: Array<[number, number]> = [[150, 3], [158, 10], [152, 17], [140, 19]];
      const omv = om.filter(([th, h]) => visible(s * th, h));
      if (omv.length >= 3) lineas.push(curvaAbierta(omv.map(([th, h]) => proy(sup(s * th, h)).s)));
    }
    const musculos: Capa[] = [];
    for (const [m, nivel] of orden) {
      for (const poli of PARCHES_TRONCO[m] ?? []) {
        for (const sg of [1, -1]) {
          const thm = sg * (poli.reduce((a, q) => a + q[0], 0) / poli.length);
          const hm = poli.reduce((a, q) => a + q[1], 0) / poli.length;
          if (!visible(thm, hm)) continue;
          // Además de los vértices, puntos intermedios: el parche sigue la curva del tronco.
          const pts2: Vec[] = [];
          for (let i = 0; i < poli.length; i++) {
            const [a0, h0] = poli[i];
            const [a1, h1] = poli[(i + 1) % poli.length];
            for (const f of [0, 0.5]) pts2.push(proy(sup(sg * (a0 + (a1 - a0) * f), h0 + (h1 - h0) * f)).s);
          }
          musculos.push({ d: curvaCerrada(pts2), clase: `sil-musculo ${nivel}`, titulo: m });
        }
      }
    }
    // Línea blanca, borde inferior del pectoral y cresta ilíaca, si se ven.
    linea(0, [24, 30, 36, 42]);
    for (const sg of [1, -1]) {
      const pec: Array<[number, number]> = [[8, 18], [34, 20], [60, 17], [78, 10]];
      const pv = pec.filter(([th, h]) => visible(sg * th, h));
      if (pv.length >= 3) lineas.push(curvaAbierta(pv.map(([th, h]) => proy(sup(sg * th, h)).s)));
      const il: Array<[number, number]> = [[30, 41], [60, 39], [90, 38]];
      const iv = il.filter(([th, h]) => visible(sg * th, h));
      if (iv.length >= 2) lineas.push(curvaAbierta(iv.map(([th, h]) => proy(sup(sg * th, h)).s)));
    }
    // El tronco ilustrado: de frente, de espalda o de lado según hacia dónde mira el pecho.
    const mira = pto(t.delante, hacia(sum(t.centro, esc(t.arriba, -20))));
    const pubis = sum(t.centro, esc(t.arriba, -44));
    let tronco: Capa | null = null;
    if (Math.abs(mira) > 0.45) {
      const pz: NombrePieza = mira > 0 ? 'torso-frente' : 'torso-espalda';
      const [i0, i1] = mira > 0 ? [hombroDe(t, 0), hombroDe(t, 1)] : [hombroDe(t, 1), hombroDe(t, 0)];
      const { w, h } = piezaInfo(pz);
      if ([i0, i1, pubis].every((q) => proy(q).z > 6)) {
        tronco = { d: '', clase: 'pz', img: { pieza: pz, m: tresPuntos(pz, ['hombroI', 'hombroD', 'base'], [enPantalla(i0), enPantalla(i1), enPantalla(pubis)]), w, h } };
      }
    } else {
      const cerca = pto(der, hacia(t.centro)) >= 0 ? 0 : 1;
      const sg = cerca === 0 ? 1 : -1;
      const hom = hombroDe(t, cerca);
      const cad = sum(sum(t.centro, esc(t.arriba, -50)), esc(der, sg * 9));
      tronco = imagen('torso-lado', 'hombro', 'cadera', hom, cad, 25);
      if (reflejar(tronco, t.centro, t.delante)) tronco = imagen('torso-lado', 'hombro', 'cadera', hom, cad, 25, true);
    }
    piezas.push({ z: proy(sum(t.centro, esc(t.arriba, -20))).z, capas: tronco ? [tronco, ...musculos] : cuerpo(volumenes, lineas, musculos) });
    // Cuello y cabeza: cráneo, cara y mandíbula, orejas; de frente, nariz y esternocleidomastoideos.
    const cuello = cilindro(sum(t.centro, esc(t.arriba, -4)), sum(t.centro, esc(t.arriba, 16)), 5.3).map((q) => proy(q).s);
    const cc = sum(sum(t.centro, esc(t.arriba, 24)), esc(t.delante, 0.5));
    const craneo = elipsoide(cc, esc(t.arriba, 10.6), esc(t.delante, 10), esc(der, 8.3)).map((q) => proy(q).s);
    const cara = elipsoide(sum(sum(t.centro, esc(t.arriba, 18.6)), esc(t.delante, 3.6)), esc(t.arriba, 5), esc(t.delante, 5.4), esc(der, 6.2)).map((q) => proy(q).s);
    const formasCabeza = [forma(cuello), forma(craneo), forma(cara)];
    const lineasCabeza: string[] = [];
    for (const sg of [1, -1]) {
      const oreja = sum(sum(t.centro, esc(t.arriba, 22)), esc(der, sg * 8.4));
      if (pto(esc(der, sg), hacia(oreja)) > 0.1) formasCabeza.push(forma(elipsoide(oreja, esc(t.arriba, 2.8), esc(t.delante, 1.6), esc(der, sg * 0.9), 5).map((q) => proy(q).s)));
      const scm = [sum(sum(t.centro, esc(t.arriba, 18)), esc(der, sg * 6)), sum(sum(t.centro, esc(t.arriba, 8)), sum(esc(der, sg * 4), esc(t.delante, 3))), sum(sum(t.centro, esc(t.arriba, 0)), sum(esc(der, sg * 1.5), esc(t.delante, 5)))];
      if (pto(t.delante, hacia(scm[1])) > 0.25) lineasCabeza.push(curvaAbierta(scm.map((q) => proy(q).s)));
    }
    const frente = pto(t.delante, hacia(cc));
    if (frente > 0.35) {
      const nariz = (u: number, f: number) => proy(sum(sum(t.centro, esc(t.arriba, u)), esc(t.delante, f))).s;
      lineasCabeza.push(curvaAbierta([nariz(24, 9.6), nariz(21, 10.6), nariz(19.6, 10.2)]));
    }
    // Cabeza ilustrada, encadenada al cuello del tronco ya colocado y dibujada justo antes que él: el tronco tapa la
    // base del cuello y la cabeza no se separa ni se estira.
    let cabeza: Capa[] = [];
    let zCabeza = proy(cc).z;
    if (tronco?.img && tronco.img.pieza !== 'torso-lado') {
      const a0 = enPantalla(t.centro), a1 = enPantalla(cc);
      const unidas = cabezaSobreTronco(tronco.img.pieza, tronco.img.m, [a1[0] - a0[0], a1[1] - a0[1]], true, escalaCamara(c.camara, proy(cc).z));
      cabeza = unidas.map((u) => ({ d: '', clase: 'pz', img: { pieza: u.pieza, m: u.m, w: piezaInfo(u.pieza).w, h: piezaInfo(u.pieza).h } }));
      zCabeza = proy(sum(t.centro, esc(t.arriba, -20))).z + 0.01;
    } else {
      const q0 = sum(t.centro, esc(t.arriba, 3)), q1 = sum(sum(t.centro, esc(t.arriba, 23)), esc(t.delante, 1));
      let c0 = imagen('cabeza-perfil', 'cuello', 'cabeza', q0, q1, 22);
      if (reflejar(c0, cc, t.delante)) c0 = imagen('cabeza-perfil', 'cuello', 'cabeza', q0, q1, 22, true);
      cabeza = conImagen(c0);
    }
    piezas.push({ z: zCabeza, capas: cabeza.length ? cabeza : cuerpo(formasCabeza, lineasCabeza) });
  }

  // Piernas sencillas.
  for (const p of op.soloLado === undefined ? c.piernas ?? [] : []) {
    const m = segmento(proy, focal, p.cadera, p.rodilla, MUSLO);
    const pi = segmento(proy, focal, p.rodilla, p.tobillo, PIERNA);
    const ld = p.cadera[0] * der[0] + p.cadera[1] * der[1] + p.cadera[2] * der[2] - pto(t.centro, der) >= 0 ? 'der' : 'izq';
    const ip = imagen(`pantorrilla-${ld}`, 'rodilla', 'tobillo', p.rodilla, p.tobillo, 10);
    const im = imagen(`muslo-${ld}`, 'cadera', 'rodilla', p.cadera, p.rodilla, 16);
    piezas.push({ z: pi.z, capas: ip ? [ip] : cuerpo([curvaCerrada(pi.contorno)]) });
    piezas.push({ z: m.z, capas: im ? [im] : cuerpo([curvaCerrada(m.contorno)]) });
  }

  // Brazos.
  const brazos = c.brazos.map((b) => resolverBrazo(t, b));
  for (const b of brazos) {
    if (op.soloLado !== undefined && b.lado !== op.soloLado) continue;
    const s = ladoSigno(b.lado);
    const brazo = segmento(proy, focal, b.hombro, b.codo, BRAZO);
    const ante = segmento(proy, focal, b.codo, b.muneca, ANTEBRAZO);
    // Cara anterior del brazo: hacia donde se dobla el antebrazo; con el codo estirado, hacia la palma.
    const ejeB = uni(res(b.codo, b.hombro));
    let anterior = sinComponente(res(b.muneca, b.codo), ejeB);
    if (norma(anterior) < 6) anterior = sum(anterior, sinComponente(b.palma, ejeB));
    anterior = uni(anterior);
    const caraDe = (cara: Cara): V3 | null =>
      cara === 'delante' ? t.delante : cara === 'detras' ? esc(t.delante, -1) : cara === 'fuera' ? esc(der, s)
        : cara === 'brazoDelante' ? anterior : cara === 'brazoDetras' ? esc(anterior, -1) : null;
    const musculosDe = (seg: Seg, cual: 'brazo' | 'antebrazo'): Capa[] => {
      const r: Capa[] = [];
      for (const [m, nivel] of orden) {
        const def = MUSCULOS_BRAZO[m];
        if (!def || def.seg !== cual) continue;
        const F = caraDe(def.cara);
        if (!F) { r.push({ d: curvaCerrada(husoSeg(seg, def.u, [-0.85, 0.85])), clase: `sil-musculo ${nivel}`, titulo: m }); continue; }
        const um = (def.u[0] + def.u[1]) / 2;
        const cm = mez3(seg.a, seg.b, um);
        const mira = pto(uni(F), hacia(cm));
        if (mira < -0.3) continue;
        const pf = proy(sum(cm, esc(uni(F), 4))).s;
        const pc = proy(cm).s;
        const d: Vec = [pf[0] - pc[0], pf[1] - pc[1]];
        const l = Math.hypot(d[0], d[1]) || 1;
        const n = seg.normal(um);
        const fv = ((d[0] * n[0] + d[1] * n[1]) / l) * Math.sqrt(Math.max(0, 1 - mira * mira));
        const w = (def.ancho ?? 1) * (mira > 0 ? 0.6 : 0.4);
        const v: [number, number] = [Math.max(-0.95, fv - w), Math.min(0.95, fv + w)];
        if (v[1] - v[0] < 0.2) continue;
        r.push({ d: curvaCerrada(husoSeg(seg, def.u, v)), clase: `sil-musculo ${nivel}`, titulo: m });
      }
      return r;
    };
    // Deltoides: un casquete redondeado sobre el hombro; el codo, con el olécranon.
    const fuera = esc(der, s);
    const deltoides = forma(elipsoide(sum(sum(b.hombro, esc(fuera, 1.6)), esc(ejeB, 4)), esc(ejeB, 7.2), esc(fuera, 5.4), esc(t.delante, 5.8), 6).map((q) => proy(q).s));
    const codoF = forma(elipsoide(b.codo, esc(ejeB, 3.2), esc(fuera, 3.3), esc(anterior, 3.3), 5).map((q) => proy(q).s));
    const relieve = [curvaAbierta([brazo.en(0.4, -0.9), brazo.en(0.44, 0), brazo.en(0.4, 0.9)])];
    // Brazo de frente o de espalda según hacia dónde mira el pecho; el lado del pectoral, hacia el cuerpo.
    const vb = pto(t.delante, hacia(b.hombro)) >= 0 ? 'frente' : 'atras';
    const anchoB = vb === 'frente' ? [15, 9] : [12, 9];
    const alCuerpo = (cap: Capa | null) => {
      if (!cap?.img) return false;
      const h0 = enPantalla(b.hombro), cu = enPantalla(t.centro);
      return -cap.img.m[0] * (cu[0] - h0[0]) - cap.img.m[1] * (cu[1] - h0[1]) < 0;
    };
    let ib = imagen(`brazo-${vb}`, 'hombro', 'codo', b.hombro, b.codo, anchoB[0]);
    const espejoB = alCuerpo(ib);
    if (espejoB) ib = imagen(`brazo-${vb}`, 'hombro', 'codo', b.hombro, b.codo, anchoB[0], true);
    const ia = imagen(`antebrazo-${vb}`, 'codo', 'muneca', b.codo, b.muneca, anchoB[1], espejoB);
    piezas.push({ z: brazo.z, capas: ib ? [ib, ...musculosDe(brazo, 'brazo')] : cuerpo([curvaCerrada(brazo.contorno), deltoides, codoF], relieve, musculosDe(brazo, 'brazo')) });
    piezas.push({ z: ante.z, capas: ia ? [ia, ...musculosDe(ante, 'antebrazo')] : cuerpo([curvaCerrada(ante.contorno)], [], musculosDe(ante, 'antebrazo')) });
    piezas.push(...mano(b));
  }

  // La mano, anatómica: palma con la eminencia tenar, cuatro dedos con sus tres falanges (en el puño envuelven la
  // barra hacia la palma), el pulgar que se opone por el otro lado, nudillos y tendones en el dorso y pliegues en la
  // palma según la cara que se ve. Cada falange se pinta por profundidad para que se lean los dedos.
  function mano(b: BrazoResuelto): Pieza[] {
    // Puño: la pieza ilustrada, de la muñeca a los nudillos.
    if (b.mano !== 'plana') {
      const p = imagen('puno', 'muneca', 'nudillos', b.muneca, sum(b.muneca, esc(b.dedos, 8.5)), 8.6);
      if (p) return [{ z: proy(sum(b.muneca, esc(b.dedos, 4))).z - 0.5, capas: [p] }];
    }
    const s = ladoSigno(b.lado);
    const D = b.dedos;
    const Pn = b.palma;
    const T = esc(uni(cruz(D, Pn)), s); // hacia el pulgar
    const w = b.muneca;
    const en = (d: number, tt: number, pn: number) => sum(sum(sum(w, esc(D, d)), esc(T, tt)), esc(Pn, pn));
    const piezasM: Pieza[] = [];
    const palmaC = en(4.7, 0.2, 0);
    const dorsoVisible = pto(esc(Pn, -1), hacia(palmaC));
    const palmaF = [
      forma(elipsoide(palmaC, esc(D, 5.4), esc(T, 4.4), esc(Pn, 1.9), 6).map((q) => proy(q).s)),
      forma(elipsoide(en(3, 2.6, 0.9), esc(D, 2.9), esc(T, 2.0), esc(Pn, 1.6), 5).map((q) => proy(q).s)),
      forma(cilindro(sum(w, esc(D, -1.5)), sum(w, esc(D, 1)), 2.4, 10).map((q) => proy(q).s)),
    ];
    const lineasP: string[] = [];
    // Dedos: índice (lado del pulgar) a meñique.
    const DEDOS: Array<{ tt: number; d: number; L: [number, number, number]; r: number }> = [
      { tt: 3.2, d: 9.4, L: [4.4, 2.5, 2.0], r: 0.98 },
      { tt: 1.05, d: 9.7, L: [4.9, 2.9, 2.1], r: 1.0 },
      { tt: -1.1, d: 9.4, L: [4.6, 2.7, 2.0], r: 0.95 },
      { tt: -3.1, d: 8.7, L: [3.7, 2.1, 1.8], r: 0.85 },
    ];
    const plana = b.mano === 'plana';
    const curva = plana ? [4, 6, 4] : [58, 82, 58];
    const nudillos: V3[] = [];
    DEDOS.forEach((f) => {
      let p = en(f.d, f.tt, 0.1);
      nudillos.push(p);
      let ang = 0;
      const abre = plana ? (f.tt * 0.045) : 0;
      f.L.forEach((L, j) => {
        ang += curva[j];
        const dir = uni(sum(sum(esc(D, Math.cos(rad(ang))), esc(Pn, Math.sin(rad(ang)))), esc(T, abre)));
        const q = sum(p, esc(dir, L));
        const r = f.r * (1 - j * 0.1);
        piezasM.push({ z: proy(mez3(p, q, 0.5)).z - 0.2, capas: [{ d: forma(cilindro(p, q, r, 10).map((x) => proy(x).s)), clase: 'sup-dedo' }] });
        p = q;
      });
    });
    // Pulgar: metacarpiano, falange proximal y distal; en el puño cruza por delante de los dedos.
    {
      const cmc = en(1.6, 2.7, 0.8);
      const dirs = plana
        ? [uni(sum(esc(D, 0.55), esc(T, 0.8))), uni(sum(esc(D, 0.75), esc(T, 0.6))), uni(sum(esc(D, 0.9), esc(T, 0.35)))]
        : [uni(sum(sum(esc(D, 0.75), esc(T, 0.35)), esc(Pn, 0.55))), uni(sum(sum(esc(D, 0.45), esc(T, -0.25)), esc(Pn, 0.85))), uni(sum(sum(esc(D, 0.15), esc(T, -0.75)), esc(Pn, 0.65)))];
      const L = [4.3, 3.1, 2.6];
      let p = cmc;
      dirs.forEach((dir, j) => {
        const q = sum(p, esc(dir, L[j]));
        piezasM.push({ z: proy(mez3(p, q, 0.5)).z - 0.3, capas: [{ d: forma(cilindro(p, q, 1.4 - j * 0.18, 10).map((x) => proy(x).s)), clase: 'sup-dedo' }] });
        p = q;
      });
    }
    if (dorsoVisible > 0.12) {
      // Nudillos y tendones extensores en el dorso.
      for (const k of nudillos) {
        const c = proy(sum(k, esc(Pn, -1.2)));
        const r = (0.85 * focal) / Math.max(c.z, 4);
        lineasP.push(`M${P([c.s[0] - r, c.s[1]])}a${n1(r)},${n1(r)} 0 1 0 ${n1(2 * r)},0a${n1(r)},${n1(r)} 0 1 0 ${n1(-2 * r)},0`);
        lineasP.push(curvaAbierta([proy(sum(en(1.2, 0, 0), esc(Pn, -1.9))).s, proy(sum(mez3(en(1.2, 0, 0), k, 0.55), esc(Pn, -1.95))).s, proy(sum(k, esc(Pn, -1.5))).s]));
      }
    } else if (dorsoVisible < -0.12 && !plana) {
      // Pliegues de la palma: el de la eminencia tenar y el palmar distal.
      lineasP.push(curvaAbierta([en(1.6, 1.2, 1.9), en(4, 1.6, 1.9), en(6.6, 2.6, 1.8)].map((q) => proy(q).s)));
      lineasP.push(curvaAbierta([en(7.6, -3.6, 1.8), en(7.2, -1, 1.9), en(7.8, 2.2, 1.8)].map((q) => proy(q).s)));
    }
    piezasM.push({ z: proy(palmaC).z, capas: cuerpo(palmaF, lineasP).map((x) => (x.clase === 'sil-relleno' ? { ...x, clase: 'sil-relleno sup-mano' } : x)) });
    return piezasM;
  }

  // Lo que se agarra.
  for (const im of c.implementos ?? []) {
    if (im.t === 'cable') {
      if (op.soloLado !== undefined) continue;
      const a = proy(im.de), b = proy(im.a);
      if (a.z > 6 && b.z > 6) piezas.push({ z: Math.max(a.z, b.z) + 5, capas: [{ d: `M${P(a.s)}L${P(b.s)}`, clase: 'fig-cable' }] });
      continue;
    }
    if (im.t === 'barra') {
      const pts = cilindro(im.de, im.a, im.r ?? 1.5).map((q) => proy(q).s);
      piezas.push({ z: proy(mez3(im.de, im.a, 0.5)).z + 0.5, capas: [{ d: forma(pts), clase: 'sup-metal' }] });
      continue;
    }
    if (im.t === 'asa') {
      const l = (im.largo ?? 12) / 2;
      const e = uni(im.eje);
      const pts = cilindro(sum(im.centro, esc(e, -l)), sum(im.centro, esc(e, l)), 1.7).map((q) => proy(q).s);
      piezas.push({ z: proy(im.centro).z + 0.5, capas: [{ d: forma(pts), clase: 'sup-metal' }] });
      continue;
    }
    const e = uni(im.eje);
    const formas = [forma(cilindro(sum(im.centro, esc(e, -7)), sum(im.centro, esc(e, 7)), 1.6).map((q) => proy(q).s))];
    // En el primer plano de la mano solo el mango: los discos taparían la mano.
    if (op.soloLado === undefined) for (const sg of [-1, 1]) formas.push(forma(cilindro(sum(im.centro, esc(e, sg * 7)), sum(im.centro, esc(e, sg * 15)), 5.6).map((q) => proy(q).s)));
    piezas.push({ z: proy(im.centro).z + 0.5, capas: formas.map((d) => ({ d, clase: 'sup-metal' })) });
  }

  piezas.sort((a, b) => b.z - a.z);
  for (const p of piezas) capas.push(...p.capas);

  const m = c.medir?.(brazos, t);
  const guias: Guia[] = [];
  for (const g of m?.guias ?? []) {
    const a = proy(g.de), b = proy(g.a);
    if (a.z > 6 && b.z > 6) guias.push({ d: `M${P(a.s)}L${P(b.s)}`, ok: g.ok });
  }
  for (const x of m?.textos ?? []) {
    const q = proy(x.en);
    if (q.z > 6) rotulos.push({ p: q.s, texto: x.texto });
  }
  return { capas, guias, rotulos, medidas: m?.medidas ?? [], brazos };
}

/**
 * Cámara plana (2D, ortográfica) de frente (`lado` 1) o de espaldas (−1) al tronco, encuadrada para que quepa todo el
 * movimiento (se le pasan los cuadros del principio y del final): así las piezas de la lámina se ven como se dibujaron.
 */
export function camaraPlana(cuadros: CuadroSup[], lado: 1 | -1, ancho = 196, alto = 138): Camara {
  const t = cuadros[0].torso;
  const R = esc(derechaDe(t), -lado);
  const U = t.arriba;
  const pts: V3[] = [];
  for (const c of cuadros) {
    const tt = c.torso;
    pts.push(sum(tt.centro, esc(tt.arriba, 36)), sum(tt.centro, esc(tt.arriba, -48)), hombroDe(tt, 0), hombroDe(tt, 1));
    for (const b of c.brazos.map((x) => resolverBrazo(tt, x))) pts.push(b.codo, b.muneca, sum(b.agarre, esc(b.dedos, 6)));
    for (const p of c.piernas ?? []) pts.push(p.rodilla, p.tobillo);
  }
  const xs = pts.map((p) => pto(res(p, t.centro), R));
  const ys = pts.map((p) => pto(res(p, t.centro), U));
  const [x0, x1, y0, y1] = [Math.min(...xs) - 10, Math.max(...xs) + 10, Math.min(...ys) - 8, Math.max(...ys) + 8];
  const escala = Math.min(ancho / (x1 - x0), alto / (y1 - y0), 1.9);
  const mira = sum(sum(t.centro, esc(R, (x0 + x1) / 2)), esc(U, (y0 + y1) / 2));
  return { ojo: sum(mira, esc(t.delante, 300 * lado)), mira, focal: 300, arriba: U, orto: true, escala };
}
