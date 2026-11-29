import type { Vec } from './figura';
import { dosPuntosAncho, piezaInfo, type Matriz, type NombrePieza } from './piezas';
import { curvaAbierta, curvaCerrada, type NivelMusculo } from './silueta';

/**
 * Vista en primera persona: lo que verías desde tus ojos (sentada en la prensa, de pie al bajar la mirada, apoyada en el
 * banco del hip thrust). Las piernas se modelan en 3D (cadera, rodilla, tobillo y pie) y se proyectan con perspectiva
 * desde los ojos; se dibujan con el mismo estilo que la silueta anatómica: cuerpo gris con relieve y los músculos que
 * trabajan en rojo. Es un esquema geométrico con proporciones genéricas, no una medición.
 *
 * Mundo: x a la derecha, y hacia delante (hacia la plataforma o hacia los pies), z hacia arriba (en la prensa, «arriba»
 * es hacia la cabeza, a lo largo de la plataforma). Todo en centímetros.
 */

export type V3 = readonly [number, number, number];

const sum = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const res = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const esc = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const pto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = (a: V3) => Math.hypot(a[0], a[1], a[2]) || 1e-9;
const uni = (a: V3): V3 => esc(a, 1 / norma(a));
const mez3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
export const mezcla3 = mez3;
const rad = (g: number) => (g * Math.PI) / 180;
const n1 = (n: number) => Math.round(n * 10) / 10;

/** Largos de los huesos, iguales que los del muñeco lateral. */
export const LARGOS = { muslo: 46, pierna: 44, pie: 24 } as const;

// ---------- Cámara ----------

export interface Camara {
  ojo: V3; mira: V3; focal: number;
  /** Qué dirección del mundo queda hacia arriba en la imagen (por defecto, la vertical). */
  arriba?: V3;
  /**
   * Proyección ortográfica (dibujo plano, sin perspectiva): las láminas son 2D y así sus piezas no se deforman.
   * `escala` son unidades de pantalla por cm.
   */
  orto?: boolean;
  escala?: number;
}

/** Unidades de pantalla por cm a una profundidad `z` (en ortográfica, constante). */
export const escalaCamara = (c: Camara, z: number) => (c.orto ? c.escala ?? 1 : c.focal / Math.max(z, 4));
export interface Proyectado { s: Vec; z: number }

export function proyector(c: Camara) {
  const f = uni(res(c.mira, c.ojo));
  let r = cruz(f, c.arriba ?? [0, 0, 1]);
  if (norma(r) < 1e-6) r = [1, 0, 0];
  r = uni(r);
  const u = cruz(r, f);
  return (p: V3): Proyectado => {
    const d = res(p, c.ojo);
    const z = pto(d, f);
    const k = escalaCamara(c, z);
    return { s: [k * pto(d, r), k * pto(d, u)], z: c.orto ? Math.max(z, 50) : z };
  };
}

// ---------- Piernas ----------

/** Un pie apoyado en un plano: talón, dirección del talón a la punta y la normal del plano (hacia el empeine). */
export interface Pie { talon: V3; dir: V3; arriba: V3 }

export interface PiernaEscena {
  lado: 0 | 1;
  cadera: V3;
  pie: Pie;
  /** Hacia dónde se dobla la rodilla si sigue la línea del pie; el error de valgo la lleva hacia dentro. */
  flexion: V3;
  /** Desplazamiento de la rodilla hacia dentro (cm, a lo largo de la cara medial): 0 = sigue al pie. */
  valgo?: number;
  /** Pierna que no se comprueba ni muestra el pie (la de atrás en la sentadilla dividida). */
  sinPie?: boolean;
  /** Pierna que se dibuja entera pero no se mide (la que no apoya). */
  sinGuia?: boolean;
}

export interface Superficie {
  puntos: V3[];
  clase: 'plataforma' | 'suelo' | 'banco';
  /** Líneas de referencia sobre la superficie (antideslizante, centro, tercios). */
  lineas?: Array<{ de: V3; a: V3; clase?: 'ref' | 'textura' }>;
  rotulos?: Array<{ en: V3; texto: string }>;
}

export interface Cuadro {
  camara: Camara;
  piernas: PiernaEscena[];
  superficies: Superficie[];
  /** Vista de frente: se dibuja la cadera (bajo abdomen e ingle) entre los muslos; `arriba` es hacia el tronco. */
  cadera?: { arriba: V3 };
  /** Textos sueltos en el espacio (por ejemplo, «Techo»). */
  textos?: Array<{ en: V3; texto: string }>;
}

/** Lado de fuera de cada pierna: la 0 es la derecha (x positiva), la 1 la izquierda. */
export const FUERA: Record<0 | 1, V3> = { 0: [1, 0, 0], 1: [-1, 0, 0] };

/** Pie apoyado con la punta girada `giro` grados hacia fuera respecto de `base`, sobre el plano de normal `arriba`. */
export function pieGirado(talon: V3, base: V3, arriba: V3, giro: number, lado: 0 | 1): Pie {
  const b = uni(base);
  const lat = uni(cruz(b, arriba));
  // `lat` es la derecha de la dirección del pie: hacia fuera para la pierna derecha, hacia dentro para la izquierda.
  const fuera = pto(lat, FUERA[lado]) >= 0 ? lat : esc(lat, -1);
  return { talon, dir: uni(sum(esc(b, Math.cos(rad(giro))), esc(fuera, Math.sin(rad(giro))))), arriba: uni(arriba) };
}

/** Pie con el talón despegado `grados` del plano, girando sobre la base de los dedos. */
export function talonDespegado(p: Pie, grados: number): Pie {
  const bola = sum(p.talon, esc(p.dir, LARGOS.pie * 0.72));
  const dir = uni(sum(esc(p.dir, Math.cos(rad(grados))), esc(p.arriba, -Math.sin(rad(grados)))));
  const arriba = uni(sum(esc(p.arriba, Math.cos(rad(grados))), esc(p.dir, Math.sin(rad(grados)))));
  return { talon: sum(bola, esc(dir, -LARGOS.pie * 0.72)), dir, arriba };
}

/** Pie rodado sobre su eje: positivo hacia fuera (supinación, peso en el borde externo), negativo hacia dentro. */
export function pieRodado(p: Pie, lado: 0 | 1, grados: number): Pie {
  const fuera = lateralDePie(p, lado);
  const g = rad(grados);
  return { ...p, arriba: uni(sum(esc(p.arriba, Math.cos(g)), esc(fuera, Math.sin(g)))) };
}

const lateralDePie = (p: Pie, lado: 0 | 1): V3 => {
  const l = uni(cruz(p.dir, p.arriba));
  return pto(l, FUERA[lado]) >= 0 ? l : esc(l, -1);
};

/** Punto del pie: `a` cm desde el talón hacia la punta, `b` cm hacia fuera, `h` cm por encima del plano. */
const enPie = (p: Pie, lado: 0 | 1, a: number, b: number, h: number): V3 =>
  sum(sum(sum(p.talon, esc(p.dir, a)), esc(lateralDePie(p, lado), b)), esc(p.arriba, h));

export const tobilloDe = (p: Pie, lado: 0 | 1): V3 => enPie(p, lado, 5, 0, 7);
/** Segundo dedo: la referencia a la que apunta la rodilla. */
export const segundoDedo = (p: Pie, lado: 0 | 1): V3 => enPie(p, lado, LARGOS.pie, -1.1, 1.2);

/** Plano de la pierna «bien alineada»: pasa por la cadera y el tobillo y contiene la dirección del pie. */
function normalPlano(cad: V3, tob: V3, dir: V3, lado: 0 | 1): V3 {
  let n = cruz(res(tob, cad), dir);
  if (norma(n) < 1e-6) n = FUERA[lado];
  n = uni(n);
  return pto(n, FUERA[lado]) >= 0 ? n : esc(n, -1);
}

export interface PiernaResuelta {
  lado: 0 | 1;
  cadera: V3;
  rodilla: V3;
  /** Rodilla si siguiera la línea del pie (la referencia verde). */
  ideal: V3;
  tobillo: V3;
  pie: Pie;
  /** Hacia dónde mira la cara anterior de la rodilla (ahí va la rótula). */
  frente: V3;
  /** Desvío de la rodilla respecto del plano de la pierna, en cm: positivo hacia fuera, negativo hacia dentro. */
  desvio: number;
  sinPie: boolean;
  sinGuia: boolean;
}

function rodillaIK(cad: V3, tob: V3, hacia: V3): V3 {
  const d = res(tob, cad);
  const L = Math.min(norma(d), LARGOS.muslo + LARGOS.pierna - 0.05);
  const t = uni(d);
  const a = (LARGOS.muslo ** 2 - LARGOS.pierna ** 2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, LARGOS.muslo ** 2 - a * a));
  let w = res(hacia, esc(t, pto(hacia, t)));
  if (norma(w) < 1e-6) w = [0, 0, 1];
  return sum(sum(cad, esc(t, a)), esc(uni(w), h));
}

export function resolverPierna(p: PiernaEscena): PiernaResuelta {
  const tob = tobilloDe(p.pie, p.lado);
  const n = normalPlano(p.cadera, tob, p.pie.dir, p.lado);
  const enPlano = res(p.flexion, esc(n, pto(p.flexion, n)));
  const ideal = rodillaIK(p.cadera, tob, enPlano);
  // Valgo: la rodilla se desplaza hacia dentro; el desplazamiento crece con la flexión (con la pierna estirada no hay sitio).
  const eje = uni(res(tob, p.cadera));
  const rel = res(ideal, p.cadera);
  const flexion = norma(res(rel, esc(eje, pto(rel, eje))));
  const rodilla = p.valgo ? sum(ideal, esc(n, -p.valgo * Math.min(1, flexion / 30))) : ideal;
  // La cara anterior de la rodilla mira lejos del punto medio entre cadera y tobillo.
  const frente = uni(res(rodilla, mez3(p.cadera, tob, 0.5)));
  const desvio = pto(res(rodilla, p.cadera), n);
  return { lado: p.lado, cadera: p.cadera, rodilla, ideal, tobillo: tob, pie: p.pie, frente, desvio, sinPie: !!p.sinPie, sinGuia: !!p.sinGuia };
}

// ---------- Perfiles (cara anterior a la vista) ----------

/** [u a lo largo del hueso, ancho hacia fuera, ancho hacia dentro] en cm. */
type Perfil = ReadonlyArray<readonly [number, number, number]>;
// Muslo visto de frente: vasto lateral por fuera, aductores arriba por dentro y la «gota» del vasto medial sobre la rodilla.
const MUSLO: Perfil = [[0, 8.4, 8.6], [0.15, 8.6, 8.4], [0.35, 8.0, 7.2], [0.55, 7.2, 6.0], [0.72, 6.3, 5.8], [0.84, 5.4, 5.9], [0.94, 4.8, 5.0], [1, 4.7, 4.6]];
// Pierna vista de frente: gemelo interno más bajo y más ancho que el externo.
const PIERNA: Perfil = [[0, 4.6, 4.6], [0.1, 4.6, 5.2], [0.26, 4.4, 5.6], [0.42, 3.8, 4.6], [0.62, 3.0, 3.2], [0.82, 2.5, 2.6], [1, 2.6, 2.7]];

function anchoEn(p: Perfil, u: number, col: 1 | 2): number {
  if (u <= p[0][0]) return p[0][col];
  for (let i = 1; i < p.length; i++) {
    if (u <= p[i][0]) {
      const k = (u - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      const s = k * k * (3 - 2 * k);
      return p[i - 1][col] + (p[i][col] - p[i - 1][col]) * s;
    }
  }
  return p[p.length - 1][col];
}

interface MiembroProyectado {
  /** Punto en pantalla: `v` de -1 (borde interno) a 1 (borde externo). */
  en: (u: number, v: number) => Vec;
  contorno: Vec[];
  z: number;
  delante: boolean;
}

function miembro(proy: (p: V3) => Proyectado, a: V3, b: V3, perfil: Perfil, fuera: V3, focal: number): MiembroProyectado {
  const centro = (u: number) => mez3(a, b, u);
  const delante = proy(a).z > 6 && proy(b).z > 6;
  const datos = (u: number) => {
    const c = proy(centro(u));
    const p0 = proy(centro(Math.max(0, u - 0.03))).s;
    const p1 = proy(centro(Math.min(1, u + 0.03))).s;
    let t: Vec = [p1[0] - p0[0], p1[1] - p0[1]];
    const l = Math.hypot(t[0], t[1]);
    t = l < 1e-6 ? [0, 1] : [t[0] / l, t[1] / l];
    let n: Vec = [-t[1], t[0]];
    const f = proy(sum(centro(u), esc(fuera, 3))).s;
    if (n[0] * (f[0] - c.s[0]) + n[1] * (f[1] - c.s[1]) < 0) n = [-n[0], -n[1]];
    const z = Math.max(c.z, 4);
    return { c: c.s, n, fuera: (focal * anchoEn(perfil, u, 1)) / z, dentro: (focal * anchoEn(perfil, u, 2)) / z };
  };
  const en = (u: number, v: number): Vec => {
    const d = datos(u);
    const w = v >= 0 ? v * d.fuera : v * d.dentro;
    return [d.c[0] + d.n[0] * w, d.c[1] + d.n[1] * w];
  };
  const pasos = 12;
  const ida: Vec[] = [];
  const vuelta: Vec[] = [];
  for (let i = 0; i <= pasos; i++) {
    const u = i / pasos;
    ida.push(en(u, 1));
    vuelta.push(en(u, -1));
  }
  // Extremos redondeados (pliegue de la cadera y articulación), en vez de cortes rectos.
  const tapa = (u: number, s: number): Vec[] => [en(u + s * 0.03, -0.7), en(u + s * 0.05, 0), en(u + s * 0.03, 0.7)];
  return { en, contorno: [...ida, ...tapa(1, 1).reverse(), ...vuelta.reverse(), ...tapa(0, -1)], z: (proy(a).z + proy(b).z) / 2, delante };
}

/** Región con forma de huso sobre un miembro. */
function huso(m: MiembroProyectado, u: [number, number], v: [number, number]): Vec[] {
  const pasos = 8;
  const medio = (v[0] + v[1]) / 2;
  const ida: Vec[] = [];
  const vuelta: Vec[] = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const uu = u[0] + (u[1] - u[0]) * t;
    const s = Math.pow(Math.sin(Math.PI * t), 0.55);
    ida.push(m.en(uu, medio + (v[1] - medio) * s));
    vuelta.push(m.en(uu, medio + (v[0] - medio) * s));
  }
  return [...ida, ...vuelta.reverse()];
}

/** Músculos visibles desde los ojos (cara anterior de muslo y pierna): tramo `u` y franja `v` (-1 dentro, 1 fuera). */
export const REGIONES_PP: Record<string, Array<{ seg: 'muslo' | 'pierna'; u: [number, number]; v: [number, number] }>> = {
  'cuádriceps': [{ seg: 'muslo', u: [0.08, 0.93], v: [-0.5, 0.86] }],
  'aductores': [{ seg: 'muslo', u: [0.03, 0.62], v: [-0.98, -0.52] }],
  'tensor de la fascia lata': [{ seg: 'muslo', u: [0, 0.3], v: [0.62, 0.98] }],
  'flexores de cadera': [{ seg: 'muslo', u: [0, 0.16], v: [-0.45, 0.45] }],
  'tibial anterior': [{ seg: 'pierna', u: [0.08, 0.7], v: [0.02, 0.62] }],
  'gemelos': [{ seg: 'pierna', u: [0.08, 0.46], v: [-0.98, -0.6] }, { seg: 'pierna', u: [0.1, 0.4], v: [0.7, 0.98] }],
  'sóleo': [{ seg: 'pierna', u: [0.42, 0.76], v: [-0.98, -0.62] }, { seg: 'pierna', u: [0.42, 0.74], v: [0.66, 0.98] }],
};

/** Músculos que se ven en la vista en primera persona. */
export const MUSCULOS_PP = Object.keys(REGIONES_PP);

// ---------- Dibujo ----------

/** Una capa del dibujo: un trazo SVG o, con `img`, una pieza ilustrada colocada con una matriz. */
export interface Capa { d: string; clase: string; titulo?: string; img?: { pieza: NombrePieza; m: Matriz; w: number; h: number } }
export interface Guia { d: string; ok: boolean }
export interface Rotulo { p: Vec; texto: string }
export interface Lectura { lado: 0 | 1; desvio: number; ok: boolean }
export interface DibujoPP { capas: Capa[]; guias: Guia[]; rotulos: Rotulo[]; lecturas: Lectura[] }

/** Tolerancia del desvío de la rodilla respecto de la línea del pie (cm). Referencia visual, no un umbral clínico. */
export const TOLERANCIA_RODILLA = 3;

const P = (v: Vec) => `${n1(v[0])},${n1(-v[1])}`;
const segmento = (a: Vec, b: Vec) => `M${P(a)}L${P(b)}`;
function elipse(c: Vec, rx: number, ry: number, ang = 0, pasos = 14): Vec[] {
  const r: Vec[] = [];
  for (let i = 0; i < pasos; i++) {
    const t = (2 * Math.PI * i) / pasos;
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    r.push([c[0] + x * Math.cos(ang) - y * Math.sin(ang), c[1] + x * Math.sin(ang) + y * Math.cos(ang)]);
  }
  return r;
}

// Contorno de la huella (a: cm desde el talón, b: cm hacia fuera) y alto del empeine sobre el plano.
const HUELLA: Array<[number, number]> = [
  [-0.6, 0], [0.4, 2.7], [4, 3.5], [9, 3.9], [14, 4.5], [17.6, 4.7], [20.4, 4.1], [22.6, 3.0], [23.8, 1.6], [24.4, 0], [24.2, -1.6],
  [23.4, -3.2], [21.6, -4.5], [18.4, -4.7], [15, -3.6], [10, -2.7], [5, -2.9], [0.6, -2.6],
];
const empeine = (a: number) => (a < 4 ? 2.5 + a * 0.9 : a < 13 ? 6.1 - (a - 4) * 0.33 : Math.max(1.2, 3.1 - (a - 13) * 0.17));

function dibujarPie(proy: (p: V3) => Proyectado, p: Pie, lado: 0 | 1, focal: number): { formas: string[]; lineas: string[]; huella: string; z: number } {
  const s = (a: number, b: number, h: number) => proy(enPie(p, lado, a, b, h)).s;
  const huella = HUELLA.map(([a, b]) => s(a, b, 0.6));
  const dorso = HUELLA.map(([a, b]) => s(a, b * 0.92, empeine(a)));
  // Separación de los dedos y tobillo (maléolos).
  const lineas = [
    curvaAbierta([s(19.6, -4.4, 1.8), s(21.4, -1.9, 2.0), s(24.2, -1.3, 1.6)]),
    ...[0.4, 1.9, 3.2].map((b) => curvaAbierta([s(20.6, b, 1.9), s(22.4, b + 0.2, 1.7)])),
    curvaAbierta([s(6.5, -3.6, 5.2), s(12, -3.0, 4.2), s(16, -2.6, 3.2)]),
  ];
  const tob = proy(tobilloDe(p, lado));
  const zt = Math.max(tob.z, 4);
  return {
    formas: [curvaCerrada(huella), curvaCerrada(dorso), curvaCerrada(elipse(tob.s, (3.2 * focal) / zt, (3.0 * focal) / zt))],
    lineas,
    huella: curvaCerrada(HUELLA.map(([a, b]) => s(a, b * 0.92, empeine(a)))),
    z: proy(enPie(p, lado, 12, 0, 3)).z,
  };
}

/** Superficie (plataforma, suelo, banco) con su textura, sus referencias y sus rótulos. */
export function dibujarSuperficie(proy: (p: V3) => Proyectado, sup: Superficie): { capas: Capa[]; rotulos: Rotulo[] } {
  const capas: Capa[] = [];
  const pts = sup.puntos.map((q) => proy(q).s);
  capas.push({ d: `M${pts.map(P).join('L')}Z`, clase: `pp-${sup.clase}` });
  const tex = (sup.lineas ?? []).filter((l) => l.clase === 'textura').map((l) => segmento(proy(l.de).s, proy(l.a).s));
  if (tex.length) capas.push({ d: tex.join(''), clase: 'pp-textura' });
  const ref = (sup.lineas ?? []).filter((l) => l.clase !== 'textura').map((l) => segmento(proy(l.de).s, proy(l.a).s));
  if (ref.length) capas.push({ d: ref.join(''), clase: 'pp-ref' });
  return { capas, rotulos: (sup.rotulos ?? []).map((r) => ({ p: proy(r.en).s, texto: r.texto })) };
}

/**
 * Dibuja el cuadro: superficies, pies, piernas, muslos y rótulas en orden de profundidad, con los músculos marcados y
 * la referencia de alineación de cada rodilla (del segundo dedo hacia donde iría la rodilla si siguiera al pie).
 */
export function dibujar(cuadro: Cuadro, resaltados: Record<string, NivelMusculo> = {}): DibujoPP {
  const { camara } = cuadro;
  const proy = proyector(camara);
  const capas: Capa[] = [];
  const guias: Guia[] = [];
  const rotulos: Rotulo[] = [];

  for (const sup of cuadro.superficies) {
    const d = dibujarSuperficie(proy, sup);
    capas.push(...d.capas);
    rotulos.push(...d.rotulos);
  }

  const piernas = cuadro.piernas.map(resolverPierna);
  const orden = Object.entries(resaltados).sort((a, b) => (a[1] === b[1] ? 0 : a[1] === 'secundario' ? -1 : 1));
  const musculos = (m: MiembroProyectado, seg: 'muslo' | 'pierna'): Capa[] => {
    const r: Capa[] = [];
    for (const [musculo, nivel] of orden) {
      for (const reg of REGIONES_PP[musculo] ?? []) {
        if (reg.seg === seg) r.push({ d: curvaCerrada(huso(m, reg.u, reg.v)), clase: `sil-musculo ${nivel}`, titulo: musculo });
      }
    }
    return r;
  };

  // Primero lo más lejano: cada pierna se pinta pie → pierna → muslo → rótula; las piernas, de la más lejana a la más cercana.
  /** Pieza ilustrada entre dos puntos 3D, con el ancho que tendría a esa distancia (perspectiva). */
  const pieza = (p: NombrePieza, a0: string, a1: string, q0: V3, q1: V3, anchoCm: number, espejo = false, clase = 'pz'): Capa | null => {
    const r0 = proy(q0), r1 = proy(q1);
    if (r0.z < 6 || r1.z < 6) return null;
    const m = dosPuntosAncho(p, a0, a1, [r0.s[0], -r0.s[1]], [r1.s[0], -r1.s[1]], anchoCm * escalaCamara(camara, (r0.z + r1.z) / 2), espejo);
    const { w, h } = piezaInfo(p);
    return { d: '', clase, img: { pieza: p, m, w, h } };
  };
  const porPierna = piernas.map((pr) => {
    const fuera = FUERA[pr.lado];
    const pie = dibujarPie(proy, pr.pie, pr.lado, camara.focal);
    const pierna = miembro(proy, pr.rodilla, pr.tobillo, PIERNA, fuera, camara.focal);
    const muslo = miembro(proy, pr.cadera, pr.rodilla, MUSLO, fuera, camara.focal);
    const capasP: Capa[] = [];
    // Las piezas de la lámina: pie visto desde arriba, pierna y muslo; encima, los músculos que trabajan en rojo.
    const lado = pr.lado === 0 ? 'der' : 'izq';
    if (!pr.sinPie) {
      // Visto desde arriba, el pie se dibuja con su dorso; visto de frente (se proyecta corto), con la pieza de frente.
      const tal = enPie(pr.pie, pr.lado, 3, 0, 1.5), pun = enPie(pr.pie, pr.lado, 24, -0.6, 1.2);
      const largoPant = Math.hypot(proy(pun).s[0] - proy(tal).s[0], proy(pun).s[1] - proy(tal).s[1]);
      const deFrente = largoPant < 0.5 * 21 * escalaCamara(camara, proy(tal).z);
      const f = deFrente
        ? pieza('pie-frente', 'tobillo', 'punta', pr.tobillo, sum(enPie(pr.pie, pr.lado, 14, 0, 0), esc(pr.pie.arriba, -0.5)), 10)
        : pieza('pie-arriba', 'tobillo', 'punta', tal, pun, 9.6, pr.lado === 1);
      if (f) capasP.push(f);
    }
    const pz = pieza(`pantorrilla-${lado}`, 'rodilla', 'tobillo', pr.rodilla, pr.tobillo, 11);
    if (pz && pierna.delante) capasP.push(pz, ...musculos(pierna, 'pierna'));
    const mz = pieza(`muslo-${lado}`, 'cadera', 'rodilla', pr.cadera, pr.rodilla, 18.5);
    if (mz && muslo.delante) capasP.push(mz, ...musculos(muslo, 'muslo'));
    if (pr.sinPie || pr.sinGuia) return { capas: capasP, guias: [] as Guia[], z: muslo.z, lectura: null, oculto: null as string | null };
    // Referencia: del segundo dedo a la rodilla bien alineada (y un poco más allá).
    const pd = proy(segundoDedo(pr.pie, pr.lado));
    const pi = proy(pr.ideal);
    const prr = proy(pr.rodilla);
    const ok = Math.abs(pr.desvio) <= TOLERANCIA_RODILLA;
    const lectura: Lectura = { lado: pr.lado, desvio: pr.desvio, ok };
    if (Math.min(pd.z, pi.z, prr.z) < 8) return { capas: capasP, guias: [] as Guia[], z: muslo.z, lectura, oculto: null as string | null };
    const dedo = pd.s;
    const ideal = pi.s;
    const real = prr.s;
    const mas: Vec = [ideal[0] + (ideal[0] - dedo[0]) * 0.18, ideal[1] + (ideal[1] - dedo[1]) * 0.18];
    const g: Guia[] = [{ d: segmento(dedo, mas), ok: true }];
    if (!ok) g.push({ d: segmento(ideal, real), ok: false });
    return { capas: capasP, guias: g, z: muslo.z, lectura: lectura as Lectura | null, oculto: pie.huella };
  });
  // La cadera (vista de frente) entra en el orden por profundidad: si los muslos vienen hacia ti (sentadilla abajo),
  // van delante; de pie, la cadera va encima de sus extremos.
  const ordenadas: Array<{ capas: Capa[]; z: number }> = [...porPierna];
  if (cuadro.cadera && piernas.length === 2) {
    const medio = mez3(piernas[0].cadera, piernas[1].cadera, 0.5);
    const c = pieza('cadera-frente', 'base', 'ombligo', sum(medio, esc(cuadro.cadera.arriba, -7)), sum(medio, esc(cuadro.cadera.arriba, 9)), 36);
    if (c) ordenadas.push({ capas: [c], z: proy(medio).z - 6 });
  }
  ordenadas.sort((a, b) => b.z - a.z);
  for (const p of ordenadas) capas.push(...p.capas);
  // El pie, aunque lo tape el muslo, se marca con un contorno punteado: es lo que se viene a comprobar.
  const ocultos = porPierna.flatMap((p) => (p.oculto ? [p.oculto] : []));
  if (ocultos.length) capas.push({ d: ocultos.join(''), clase: 'pp-oculto' });
  for (const p of porPierna) guias.push(...p.guias);
  for (const t of cuadro.textos ?? []) {
    const q = proy(t.en);
    if (q.z > 8) rotulos.push({ p: q.s, texto: t.texto });
  }
  return { capas, guias, rotulos, lecturas: porPierna.flatMap((p) => (p.lectura ? [p.lectura] : [])).sort((a, b) => a.lado - b.lado) };
}
