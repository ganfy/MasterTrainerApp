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

/** Las piezas del esqueleto, en orden de dibujo (de lo más lejano a lo más cercano). */
export function colocarPiezas(e: Esqueleto, espalda = false): Colocada[] {
  const r: Colocada[] = [];
  const pon = (pieza: NombrePieza, m: Matriz, lejano = false) => r.push({ pieza, w: PIEZAS[pieza].w, h: PIEZAS[pieza].h, m, lejano });
  const brazo = (i: number, lado: 'izq' | 'der') => {
    const h = S(e.vista === 'frontal' ? e.hombro[i] : e.hombro[0]);
    const c = S(e.brazos[i].articulacion);
    const m = S(e.brazos[i].extremo);
    const lej = e.lejano[i] ?? false;
    pon(`brazo-${lado}`, dosPuntos(`brazo-${lado}`, 'hombro', 'codo', h, c, 0.9), lej);
    pon(`antebrazo-${lado}`, dosPuntos(`antebrazo-${lado}`, 'codo', 'muneca', c, m, 0.9), lej);
    // El puño va a continuación del antebrazo.
    const dir = [m[0] - c[0], m[1] - c[1]];
    const l = Math.hypot(dir[0], dir[1]) || 1;
    pon('puno', dosPuntos('puno', 'muneca', 'nudillos', m, mas(m, por([dir[0] / l, dir[1] / l], 7.5)), 0.95), lej);
  };
  const pierna = (i: number, lado: 'izq' | 'der', lejano: boolean) => {
    const cad = S(e.cadera[i]);
    const rod = S(e.piernas[i].articulacion);
    const tob = S(e.piernas[i].extremo);
    const f = pie(e, i);
    if (e.vista === 'frontal') {
      pon(`muslo-${lado}`, dosPuntos(`muslo-${lado}`, 'cadera', 'rodilla', cad, rod, 0.82), lejano);
      pon(`pantorrilla-${lado}`, dosPuntos(`pantorrilla-${lado}`, 'rodilla', 'tobillo', rod, tob, 0.85), lejano);
      pon('pie-arriba', dosPuntos('pie-arriba', 'tobillo', 'punta', tob, S(f.punta), 1.1), lejano);
      return;
    }
    // De lado, la pierna de perfil de la lámina (el muslo trae el glúteo; la pantorrilla, el gemelo).
    pon('pie-perfil', dosPuntos('pie-perfil', 'talon', 'punta', S(f.talon), S(f.punta)), lejano);
    pon('pantorrilla-perfil', dosPuntos('pantorrilla-perfil', 'rodilla', 'tobillo', rod, tob, 0.95), lejano);
    pon('muslo-perfil', dosPuntos('muslo-perfil', 'cadera', 'rodilla', cad, rod, 0.95), lejano);
  };

  if (e.vista === 'frontal') {
    // De frente, el índice 0 queda a la derecha de la pantalla (el lado izquierdo de la persona).
    pierna(0, 'izq', false);
    pierna(1, 'der', false);
    const hI = S(e.hombro[1]), hD = S(e.hombro[0]);
    const base = medio(S(e.cadera[0]), S(e.cadera[1]));
    // Los anclajes del tronco están en los hombros; el centro de la cadera queda algo por debajo de su base.
    pon(espalda ? 'torso-espalda' : 'torso-frente', tresPuntos(espalda ? 'torso-espalda' : 'torso-frente', ['hombroI', 'hombroD', 'base'], [hI, hD, mas(base, [0, 4])]));
    const cuello = S(e.cuello), cabeza = S(e.cabeza);
    pon('cuello-frente', dosPuntos('cuello-frente', 'base', 'arriba', mas(medio(hI, hD), [0, -1]), cuello, 1));
    pon('cabeza-frente', dosPuntos('cabeza-frente', 'barbilla', 'arriba', mas(cabeza, por([cabeza[0] - cuello[0], cabeza[1] - cuello[1]], -0.95)), mas(cabeza, por([cabeza[0] - cuello[0], cabeza[1] - cuello[1]], 1.05)), 1));
    brazo(0, 'izq');
    brazo(1, 'der');
    return r;
  }

  // De lado (mirando a la derecha): primero el brazo y la pierna lejanos.
  brazo(1, 'der');
  pierna(1, 'der', true);
  const cuello = S(e.cuello), cabeza = S(e.cabeza);
  pon('cabeza-perfil', dosPuntos('cabeza-perfil', 'cuello', 'cabeza', cuello, mas(cabeza, por([cabeza[0] - cuello[0], cabeza[1] - cuello[1]], -0.12)), 1));
  const hombro = S(e.hombro[0]);
  const cadera = S(e.cadera[0]);
  pon('torso-lado', dosPuntos('torso-lado', 'hombro', 'cadera', hombro, cadera, 0.95));
  // La pierna cercana va sobre el tronco: su glúteo cubre la base del tronco.
  pierna(0, 'izq', false);
  brazo(0, 'izq');
  return r;
}

export const PIEZAS_DISPONIBLES = Object.keys(PIEZAS) as NombrePieza[];
