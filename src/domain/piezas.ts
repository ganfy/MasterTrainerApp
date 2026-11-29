import { pie, type Esqueleto, type Vec } from './figura';
import datos from './piezas.json';

/**
 * Muñeco por piezas: las piezas ilustradas de las láminas (tronco, pelvis, brazo, antebrazo, puño, muslo, pantorrilla,
 * pie, cabeza) se colocan sobre el esqueleto 2D haciendo coincidir sus anclajes (las articulaciones de la lámina) con
 * las articulaciones calculadas. Cada pieza se estira a lo largo del hueso para que el largo coincida y conserva su
 * proporción de ancho. Las láminas son ilustraciones de referencia: se usan por su apariencia, no como fuente anatómica.
 */

export type NombrePieza = keyof typeof datos;
interface Pieza { w: number; h: number; anclas: Record<string, number[]> }
const PIEZAS = datos as unknown as Record<NombrePieza, Pieza>;

/** Matriz SVG (a, b, c, d, e, f): de píxeles de la pieza a coordenadas de pantalla (y hacia abajo). */
export type Matriz = [number, number, number, number, number, number];
export interface Colocada { pieza: NombrePieza; w: number; h: number; m: Matriz; lejano: boolean }

/** Del mundo (altura hacia arriba) a la pantalla. */
const S = (v: Vec): Vec => [v[0], -v[1]];
const ancla = (p: NombrePieza, k: string): Vec => {
  const a = PIEZAS[p].anclas[k];
  if (!a) throw new Error(`La pieza ${p} no tiene el anclaje ${k}`);
  return [a[0], a[1]];
};

/**
 * Dos puntos de la pieza a dos puntos de la pantalla: a lo largo del eje se estira lo justo; a lo ancho se escala
 * `ancho` veces lo mismo (1 = la proporción del dibujo).
 */
export function dosPuntos(p: NombrePieza, a0: string, a1: string, t0: Vec, t1: Vec, ancho = 1): Matriz {
  const A0 = ancla(p, a0), A1 = ancla(p, a1);
  const lp = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) || 1;
  const lt = Math.hypot(t1[0] - t0[0], t1[1] - t0[1]) || 1e-6;
  const up: Vec = [(A1[0] - A0[0]) / lp, (A1[1] - A0[1]) / lp];
  const vp: Vec = [-up[1], up[0]];
  const ut: Vec = [(t1[0] - t0[0]) / lt, (t1[1] - t0[1]) / lt];
  const vt: Vec = [-ut[1], ut[0]];
  const sl = lt / lp;
  const sw = sl * ancho;
  // L = sl · ut ⊗ up + sw · vt ⊗ vp
  const a = sl * ut[0] * up[0] + sw * vt[0] * vp[0];
  const c = sl * ut[0] * up[1] + sw * vt[0] * vp[1];
  const b = sl * ut[1] * up[0] + sw * vt[1] * vp[0];
  const d = sl * ut[1] * up[1] + sw * vt[1] * vp[1];
  return [a, b, c, d, t0[0] - (a * A0[0] + c * A0[1]), t0[1] - (b * A0[0] + d * A0[1])];
}

/**
 * Como `dosPuntos`, pero el ancho de la pieza en pantalla se da en unidades de pantalla (en perspectiva, el ancho
 * depende de la distancia, no del largo). `espejo` la refleja sobre su eje (para que el pecho o la punta del pie miren
 * hacia donde toca).
 */
export function dosPuntosAncho(p: NombrePieza, a0: string, a1: string, t0: Vec, t1: Vec, anchoPantalla: number, espejo = false): Matriz {
  const A0 = ancla(p, a0), A1 = ancla(p, a1);
  const lp = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) || 1;
  const lt = Math.hypot(t1[0] - t0[0], t1[1] - t0[1]) || 1e-6;
  const sl = lt / lp;
  const sw = anchoPantalla / PIEZAS[p].w;
  return dosPuntos(p, a0, a1, t0, t1, (sw / sl) * (espejo ? -1 : 1));
}

export const piezaInfo = (p: NombrePieza) => PIEZAS[p];

/** Dónde cae en pantalla un punto de la pieza (en píxeles de la pieza) con su matriz. */
export const aplicar = (m: Matriz, p: readonly number[]): Vec => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];

/**
 * Cuello y cabeza encadenados al tronco ya colocado: la base del cuello va dentro del cuello del tronco (el tronco,
 * dibujado encima, tapa la unión) y la cabeza se escala sin estirarse (su ancho anatómico) en la dirección `dir`.
 * Devuelve las piezas en orden de dibujo, antes del tronco.
 */
export function cabezaSobreTronco(tronco: NombrePieza, mTronco: Matriz, dir: Vec, deFrente: boolean, escala = 1): Array<{ pieza: NombrePieza; m: Matriz }> {
  const ct = PIEZAS[tronco].anclas.cuello;
  // Cuánto mide en pantalla un píxel del tronco (para meter la base del cuello unos píxeles dentro de él).
  const bajo = aplicar(mTronco, [ct[0], ct[1] + 9]);
  const d = unit(dir);
  const uni = (p: NombrePieza, a0: string, a1: string, t0: Vec): Matriz => {
    const A0 = ancla(p, a0), A1 = ancla(p, a1);
    const k = ((ANCHO_CM[p] ?? 10) / PIEZAS[p].w) * escala;
    return dosPuntos(p, a0, a1, t0, mas(t0, por(d, Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) * k)), 1);
  };
  if (!deFrente) return [{ pieza: 'cabeza-perfil', m: uni('cabeza-perfil', 'cuello', 'cabeza', bajo) }];
  const mCuello = uni('cuello-frente', 'base', 'arriba', bajo);
  const tope = aplicar(mCuello, ancla('cuello-frente', 'arriba'));
  // La barbilla, un poco por debajo del tope del cuello: la cabeza tapa esa unión.
  const barbilla = mas(tope, por(d, -2.5 * escala));
  return [{ pieza: 'cuello-frente', m: mCuello }, { pieza: 'cabeza-frente', m: uni('cabeza-frente', 'barbilla', 'arriba', barbilla) }];
}

/** Tres puntos de la pieza a tres de la pantalla (afín exacta): el tronco de frente sigue hombros y cadera. */
export function tresPuntos(p: NombrePieza, a: [string, string, string], t: [Vec, Vec, Vec]): Matriz {
  const [P0, P1, P2] = a.map((k) => ancla(p, k));
  const det = (P1[0] - P0[0]) * (P2[1] - P0[1]) - (P2[0] - P0[0]) * (P1[1] - P0[1]) || 1e-9;
  // Coeficientes de x' = A x + C y + E (y lo mismo para y').
  const resolver = (q0: number, q1: number, q2: number): [number, number, number] => {
    const A = ((q1 - q0) * (P2[1] - P0[1]) - (q2 - q0) * (P1[1] - P0[1])) / det;
    const C = ((P1[0] - P0[0]) * (q2 - q0) - (P2[0] - P0[0]) * (q1 - q0)) / det;
    return [A, C, q0 - A * P0[0] - C * P0[1]];
  };
  const [ax, cx, ex] = resolver(t[0][0], t[1][0], t[2][0]);
  const [by, dy, fy] = resolver(t[0][1], t[1][1], t[2][1]);
  return [ax, by, cx, dy, ex, fy];
}

const mas = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const por = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];
const medio = (a: Vec, b: Vec): Vec => por(mas(a, b), 0.5);
const unit = (a: Vec): Vec => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const dif = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];

/**
 * Ancho real (cm) de cada pieza, de proporciones anatómicas de un adulto: así todas las piezas guardan la misma escala
 * aunque la lámina las dibuje a tamaños distintos (la silueta queda armónica). El largo lo da el hueso.
 */
export const ANCHO_CM: Partial<Record<NombrePieza, number>> = {
  'torso-lado': 25, 'cabeza-frente': 15.5, 'cabeza-perfil': 21, 'cuello-frente': 12.5,
  'brazo-frente': 15, 'antebrazo-frente': 9, 'brazo-lado': 10.5, 'antebrazo-lado': 8.5, 'brazo-atras': 12, 'antebrazo-atras': 9,
  'muslo-izq': 17, 'muslo-der': 17, 'pantorrilla-izq': 11.5, 'pantorrilla-der': 11.5,
  'muslo-perfil': 22, 'pantorrilla-perfil': 13, 'pie-frente': 10, 'pie-arriba': 10,
};
/** Largo real (cm) de las piezas que no van entre dos articulaciones del esqueleto: escala uniforme. */
const LARGO_MANO = 18.5;
const LARGO_PUNO = 9.5;

/** Pieza entre dos articulaciones con su ancho anatómico. */
const hueso = (p: NombrePieza, a0: string, a1: string, t0: Vec, t1: Vec, espejo = false): Matriz =>
  dosPuntosAncho(p, a0, a1, t0, t1, ANCHO_CM[p] ?? 10, espejo);
/** Pieza sin segunda articulación: se escala igual en largo y ancho, a lo largo de `dir`. */
const uniforme = (p: NombrePieza, a0: string, a1: string, t0: Vec, dir: Vec, largo: number, espejo = false): Matriz =>
  dosPuntos(p, a0, a1, t0, mas(t0, por(unit(dir), largo)), espejo ? -1 : 1);

export interface OpcionesPiezas {
  /** Vista de frente desde atrás. */
  espalda?: boolean;
  /** Las manos sostienen algo (barra, mancuernas, asas): puño en vez de mano abierta. */
  agarra?: boolean;
}

/** Las piezas del esqueleto, en orden de dibujo (de lo más lejano a lo más cercano). */
export function colocarPiezas(e: Esqueleto, op: OpcionesPiezas | boolean = {}): Colocada[] {
  const { espalda = false, agarra = false } = typeof op === 'boolean' ? { espalda: op } : op;
  const r: Colocada[] = [];
  const pon = (pieza: NombrePieza, m: Matriz, lejano = false) => r.push({ pieza, w: PIEZAS[pieza].w, h: PIEZAS[pieza].h, m, lejano });
  const vistaBrazo = e.vista !== 'frontal' ? 'lado' : espalda ? 'atras' : 'frente';
  const centroTronco = S(medio(medio(e.hombro[0], e.hombro[e.hombro.length - 1]), medio(e.cadera[0], e.cadera[e.cadera.length - 1])));
  const brazo = (i: number) => {
    const h = S(e.vista === 'frontal' ? e.hombro[i] : e.hombro[0]);
    const c = S(e.brazos[i].articulacion);
    const m = S(e.brazos[i].extremo);
    const lej = e.lejano[i] ?? false;
    const v = vistaBrazo;
    // De frente o de espalda, el lado del pectoral de la pieza (su izquierda) va hacia el cuerpo.
    const prueba = hueso(`brazo-${v}`, 'hombro', 'codo', h, c);
    const espejo = e.vista === 'frontal' && -prueba[0] * (centroTronco[0] - h[0]) - prueba[1] * (centroTronco[1] - h[1]) < 0;
    pon(`brazo-${v}`, hueso(`brazo-${v}`, 'hombro', 'codo', h, c, espejo), lej);
    pon(`antebrazo-${v}`, hueso(`antebrazo-${v}`, 'codo', 'muneca', c, m, espejo), lej);
    const dir = dif(m, c);
    if (agarra) pon('puno', uniforme('puno', 'muneca', 'nudillos', m, dir, LARGO_PUNO), lej);
    else pon(`mano-${v}`, uniforme(`mano-${v}`, 'muneca', 'dedos', m, dir, LARGO_MANO, espejo), lej);
  };
  const pierna = (i: number, lado: 'izq' | 'der', lejano: boolean) => {
    const cad = S(e.cadera[i]);
    const rod = S(e.piernas[i].articulacion);
    const tob = S(e.piernas[i].extremo);
    const f = pie(e, i);
    if (e.vista === 'frontal') {
      const fuera = i === 0 ? 1 : -1;
      pon('pie-frente', hueso('pie-frente', 'tobillo', 'punta', tob, [tob[0] + fuera * 1.5, -Math.min(f.punta[1], f.talon[1])]), lejano);
      pon(`pantorrilla-${lado}`, hueso(`pantorrilla-${lado}`, 'rodilla', 'tobillo', rod, tob), lejano);
      pon(`muslo-${lado}`, hueso(`muslo-${lado}`, 'cadera', 'rodilla', cad, rod), lejano);
      return;
    }
    // De lado, la pierna de perfil de la lámina (el muslo trae el glúteo; la pantorrilla, el gemelo).
    const largoPie = Math.hypot(f.punta[0] - f.talon[0], f.punta[1] - f.talon[1]);
    pon('pie-perfil', uniforme('pie-perfil', 'talon', 'punta', S(f.talon), dif(S(f.punta), S(f.talon)), largoPie), lejano);
    pon('pantorrilla-perfil', hueso('pantorrilla-perfil', 'rodilla', 'tobillo', rod, tob), lejano);
    pon('muslo-perfil', hueso('muslo-perfil', 'cadera', 'rodilla', cad, rod), lejano);
  };
  const cuello = S(e.cuello), cabeza = S(e.cabeza);
  const ejeCabeza = unit(dif(cabeza, cuello));

  if (e.vista === 'frontal') {
    // De frente, el índice 0 queda a la derecha de la pantalla.
    pierna(0, 'izq', false);
    pierna(1, 'der', false);
    const hI = S(e.hombro[1]), hD = S(e.hombro[0]);
    const base = medio(S(e.cadera[0]), S(e.cadera[1]));
    const tronco: NombrePieza = espalda ? 'torso-espalda' : 'torso-frente';
    const mT = tresPuntos(tronco, ['hombroI', 'hombroD', 'base'], [hI, hD, mas(base, [0, 3])]);
    // Cuello y cabeza encadenados al tronco y dibujados antes: el tronco tapa la base del cuello.
    for (const c of cabezaSobreTronco(tronco, mT, ejeCabeza, true)) pon(c.pieza, c.m);
    pon(tronco, mT);
    brazo(0);
    brazo(1);
    return r;
  }

  // De lado (mirando a la derecha): primero el brazo y la pierna lejanos.
  brazo(1);
  pierna(1, 'der', true);
  const hombro = S(e.hombro[0]);
  const cadera = S(e.cadera[0]);
  // La cabeza sale del cuello del tronco (sin estirarse) y se dibuja antes: el tronco tapa la unión.
  const mT = hueso('torso-lado', 'hombro', 'cadera', hombro, cadera);
  for (const c of cabezaSobreTronco('torso-lado', mT, ejeCabeza, false)) pon(c.pieza, c.m);
  pon('torso-lado', mT);
  // La pierna cercana va sobre el tronco: su glúteo cubre la base del tronco.
  pierna(0, 'izq', false);
  brazo(0);
  return r;
}

export const PIEZAS_DISPONIBLES = Object.keys(PIEZAS) as NombrePieza[];
