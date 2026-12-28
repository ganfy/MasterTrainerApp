import type { Vec } from './figura';
import {
  dibujarSuperficie, proyector, type Camara, type Capa, type Guia, type Rotulo, type Superficie, type V3,
} from './primeraPersona';

/**
 * Tren superior en 3D: tronco, cabeza, brazos, manos y lo que se agarra (barra, mancuernas, asas, cuerda), proyectados
 * desde una cámara. Sirve para ver el agarre (hacia dónde miran las palmas, a qué
 * anchura) y el camino de los codos respecto del tronco, que en el dibujo lateral no se ven.
 *
 * Aquí van los huesos y las medidas; el cuerpo lo pinta `CuerpoAgarre` (ui) con el mismo dibujo que las demás figuras.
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
  | { t: 'barra'; de: V3; a: V3; r?: number; /** Cuerda en vez de metal. */ cuerda?: boolean }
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

/** Músculos que sabe pintar el cuerpo de las vistas de agarre. */
export const MUSCULOS_SUP = [
  'pectoral mayor', 'abdominales', 'oblicuos', 'trapecio superior', 'trapecio medio', 'romboides', 'trapecio inferior',
  'manguito rotador', 'redondo mayor', 'dorsal ancho', 'erectores espinales',
  'deltoides anterior', 'deltoides medio', 'deltoides posterior', 'bíceps', 'braquial', 'tríceps', 'antebrazo',
];

const P = (v: Vec) => `${n1(v[0])},${n1(-v[1])}`;

/** Lo que rodea al cuerpo (banco, guías, rótulos) y sus medidas; el cuerpo lo dibuja `CuerpoAgarre` con los brazos ya resueltos. */
export interface DibujoSup { capas: Capa[]; guias: Guia[]; rotulos: Rotulo[]; medidas: Medida[]; brazos: BrazoResuelto[] }

export function dibujarSup(c: CuadroSup): DibujoSup {
  const proy = proyector(c.camara);
  const t = c.torso;
  const capas: Capa[] = [];
  const rotulos: Rotulo[] = [];
  for (const s of c.superficies ?? []) {
    const d = dibujarSuperficie(proy, s);
    capas.push(...d.capas);
    rotulos.push(...d.rotulos);
  }
  const brazos = c.brazos.map((b) => resolverBrazo(t, b));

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

/**
 * Cámara para ver solo los brazos y lo que agarran. `cabeza`: desde la cabeza hacia los pies, que es como te ves las manos
 * al remar; el alto del dibujo es hacia donde mira el pecho (o al revés si el pecho mira al suelo). Se acerca todo lo que
 * cabe y acompaña a las manos parte del recorrido. Se le pasan el principio, el medio y el final.
 */
export function camaraBrazos(cuadros: [CuadroSup, CuadroSup, CuadroSup], desde: 'cabeza' | 1 | -1, k: number, ancho = 200): { camara: Camara; alto: number } {
  const t = cuadros[0].torso, der = derechaDe(t);
  const cabeza = desde === 'cabeza';
  const signo = cabeza && t.delante[2] < -0.5 ? -1 : 1;
  const U = cabeza ? esc(t.delante, signo) : t.arriba;
  const R = cabeza ? esc(der, signo) : esc(der, -desde);
  const O = t.centro;
  const en = (p: V3): [number, number] => [pto(res(p, O), R), pto(res(p, O), U)];
  const cajas = cuadros.map((c) => {
    const pts: Array<[number, number]> = [];
    const llevan = (c.implementos ?? []).filter((i) => i.t === 'mancuerna' || i.t === 'asa');
    for (const b of c.brazos.map((x) => resolverBrazo(c.torso, x))) {
      if (cabeza && llevan.length === 1 && c.brazos.length > 1 && b.lado === 1) continue;
      const [ex, ey] = en(b.codo), [gx, gy] = en(b.agarre), [hx, hy] = en(b.hombro);
      pts.push([ex - 5, ey - 5], [ex + 5, ey + 5], [gx - 7, gy - 7], [gx + 7, gy + 7]);
      if (!cabeza) pts.push([hx - 8, hy + 9], [hx + 8, hy + 9]);
    }
    for (const i of c.implementos ?? []) if (i.t === 'mancuerna') for (const d of [-11, 11]) pts.push(en(sum(i.centro, esc(uni(i.eje), d))));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), m: en(resolverBrazo(c.torso, c.brazos[0]).agarre)[1] };
  });
  // La cámara acompaña a las manos algo más de la mitad del recorrido.
  const sigue = cabeza ? 0.6 : 0.35;
  const mano = (j: number) => sigue * cajas[j].m;
  const x0 = Math.min(...cajas.map((c) => c.x0)), x1 = Math.max(...cajas.map((c) => c.x1));
  const y0 = Math.min(...cajas.map((c, j) => c.y0 - mano(j))), y1 = Math.max(...cajas.map((c, j) => c.y1 - mano(j)));
  const w = Math.max(x1 - x0, 44) + 6, h = Math.max(y1 - y0 + 6, w * 0.7);
  const escala = Math.min(ancho / w, 250 / h);
  const ahora = k < 0.5 ? mano(0) + (mano(1) - mano(0)) * 2 * k : mano(1) + (mano(2) - mano(1)) * (2 * k - 1);
  const mira = sum(sum(O, esc(R, (x0 + x1) / 2)), esc(U, (y0 + y1) / 2 + ahora));
  const hacia = cabeza ? t.arriba : esc(t.delante, desde as number);
  return { camara: { ojo: sum(mira, esc(hacia, 300)), mira, focal: 300, arriba: U, orto: true, escala }, alto: Math.round(h * escala) };
}
