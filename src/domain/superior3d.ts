import type { Vec } from './figura';
import {
  dibujarSuperficie, proyector, type Camara, type Capa, type Guia, type Proyectado, type Rotulo, type Superficie, type V3,
} from './primeraPersona';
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
  let muneca = sum(b.agarre, esc(dedos, -LARGOS_BRAZO.mano));
  // Si no se alcanza, la mano se queda donde llega el brazo estirado.
  const d = res(muneca, hombro);
  const max = LARGOS_BRAZO.brazo + LARGOS_BRAZO.antebrazo - 0.05;
  if (norma(d) > max) muneca = sum(hombro, esc(uni(d), max));
  const codo = codoIK(hombro, muneca, b.polo);
  return { lado: b.lado, hombro, codo, muneca, agarre: sum(muneca, esc(dedos, LARGOS_BRAZO.mano)), dedos, palma, mano: b.mano ?? 'puno' };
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

export function dibujarSup(c: CuadroSup, resaltados: Record<string, NivelMusculo> = {}): DibujoSup {
  const proy = proyector(c.camara);
  const { focal, ojo } = c.camara;
  const t = c.torso;
  const der = derechaDe(t);
  const capas: Capa[] = [];
  const rotulos: Rotulo[] = [];
  const hacia = (p: V3) => uni(res(ojo, p));
  const orden = Object.entries(resaltados).sort((a, b) => (a[1] === b[1] ? 0 : a[1] === 'secundario' ? -1 : 1));

  for (const s of c.superficies ?? []) {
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
  {
    const pts: Vec[] = [];
    for (let h = -6; h <= 46; h += 4) for (let th = 0; th < 360; th += 15) pts.push(proy(sup(th, h)).s);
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
    piezas.push({ z: proy(sum(t.centro, esc(t.arriba, -20))).z, capas: cuerpo([forma(pts)], lineas, musculos) });
    // Cuello y cabeza.
    const cuello = cilindro(sum(t.centro, esc(t.arriba, -2)), sum(t.centro, esc(t.arriba, 15)), 5.6).map((q) => proy(q).s);
    const cc = sum(sum(t.centro, esc(t.arriba, 23)), esc(t.delante, 1.5));
    const cabeza = elipsoide(cc, esc(t.arriba, 11), esc(t.delante, 10), esc(der, 8.6)).map((q) => proy(q).s);
    piezas.push({ z: proy(cc).z, capas: cuerpo([forma(cuello), forma(cabeza)]) });
  }

  // Piernas sencillas.
  for (const p of c.piernas ?? []) {
    const m = segmento(proy, focal, p.cadera, p.rodilla, MUSLO);
    const pi = segmento(proy, focal, p.rodilla, p.tobillo, PIERNA);
    piezas.push({ z: pi.z, capas: cuerpo([curvaCerrada(pi.contorno)]) });
    piezas.push({ z: m.z, capas: cuerpo([curvaCerrada(m.contorno)]) });
  }

  // Brazos.
  const brazos = c.brazos.map((b) => resolverBrazo(t, b));
  for (const b of brazos) {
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
    const relieve = [curvaAbierta([brazo.en(0.36, -0.9), brazo.en(0.4, 0), brazo.en(0.36, 0.9)])];
    piezas.push({ z: brazo.z, capas: cuerpo([curvaCerrada(brazo.contorno)], relieve, musculosDe(brazo, 'brazo')) });
    piezas.push({ z: ante.z, capas: cuerpo([curvaCerrada(ante.contorno)], [], musculosDe(ante, 'antebrazo')) });
    piezas.push({ z: proy(b.agarre).z - 1, capas: mano(b) });
  }

  // La mano: el puño o la palma, el pulgar y, según la cara que se ve, los nudillos o los pliegues de la palma.
  function mano(b: BrazoResuelto): Capa[] {
    const s = ladoSigno(b.lado);
    const D = b.dedos;
    const Pn = b.palma;
    const W = uni(cruz(D, Pn));
    const pulgar = esc(W, s);
    const formas: string[] = [];
    const lineas: string[] = [];
    if (b.mano === 'plana') {
      formas.push(forma(elipsoide(sum(b.muneca, esc(D, 4.5)), esc(D, 4.8), esc(W, 4.4), esc(Pn, 1.3), 6).map((q) => proy(q).s)));
      for (const x of [-3, -1, 1, 3]) {
        const base = sum(sum(b.muneca, esc(D, 8.6)), esc(W, x));
        const punta = sum(base, esc(uni(sum(D, esc(W, x * 0.05))), x === 3 || x === -3 ? 5.4 : 6.6));
        formas.push(forma(cilindro(base, punta, 1.0, 8).map((q) => proy(q).s)));
      }
      const pb = sum(sum(b.muneca, esc(D, 2.5)), esc(pulgar, 4.6));
      formas.push(forma(cilindro(pb, sum(pb, esc(uni(sum(D, esc(pulgar, 0.8))), 5)), 1.2, 8).map((q) => proy(q).s)));
    } else {
      const c0 = sum(b.muneca, esc(D, 5));
      formas.push(forma(elipsoide(c0, esc(D, 5.2), esc(W, 4.5), esc(Pn, 3.3), 6).map((q) => proy(q).s)));
      const pb = sum(sum(sum(b.muneca, esc(D, 3.2)), esc(pulgar, 4.2)), esc(Pn, 1.8));
      formas.push(forma(elipsoide(pb, esc(D, 2.6), esc(pulgar, 1.6), esc(Pn, 1.5), 5).map((q) => proy(q).s)));
      const dorso = pto(esc(Pn, -1), hacia(c0));
      if (dorso > 0.15) {
        lineas.push(curvaAbierta([-3.2, -1.1, 1.1, 3.2].map((x) => proy(sum(sum(sum(b.muneca, esc(D, 8.4)), esc(W, x)), esc(Pn, -2.6))).s)));
      } else if (dorso < -0.15) {
        for (const a of [6.6, 8.6]) lineas.push(curvaAbierta([-3, 0, 3].map((x) => proy(sum(sum(sum(b.muneca, esc(D, a)), esc(W, x)), esc(Pn, 3))).s)));
      }
    }
    return cuerpo(formas, lineas).map((x) => (x.clase === 'sil-relleno' ? { ...x, clase: 'sil-relleno sup-mano' } : x));
  }

  // Lo que se agarra.
  for (const im of c.implementos ?? []) {
    if (im.t === 'cable') {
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
    for (const sg of [-1, 1]) formas.push(forma(cilindro(sum(im.centro, esc(e, sg * 7)), sum(im.centro, esc(e, sg * 15)), 5.6).map((q) => proy(q).s)));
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
