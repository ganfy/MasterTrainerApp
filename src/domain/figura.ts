/**
 * Muñeco articulado en 2D para ilustrar la ejecución de un ejercicio.
 * Coordenadas del mundo: x hacia la derecha, h = altura sobre el suelo (hacia arriba).
 * Ángulos en grados, convención matemática: 0° = derecha, 90° = arriba, -90° = abajo.
 */
export type Vec = [number, number];
export type Vista = 'lateral' | 'frontal';

/** Pierna: o bien se fija el tobillo (cinemática inversa, la rodilla se calcula) o se dan los ángulos. */
export interface Pierna {
  a?: Vec; // tobillo
  d?: 1 | -1; // hacia qué lado se dobla la rodilla (1 = giro antihorario desde la línea cadera→tobillo)
  t?: number; // cadera→rodilla
  s?: number; // rodilla→tobillo
  /** Escorzo del muslo (0–1): con el muslo apuntando hacia quien mira, se ve más corto. Solo con ángulos. */
  z?: number;
}

/** Brazo: mano fija (el codo se calcula) o ángulos hombro→codo y codo→muñeca. */
export interface Brazo {
  m?: Vec;
  e?: 1 | -1;
  u?: number;
  f?: number;
  /** Escorzo del brazo (0–1), como el del muslo. Solo con ángulos. */
  z?: number;
}

export interface Pose {
  /** Posición de la cadera… */
  h?: Vec;
  /** …o del hombro (cuando el hombro está apoyado y manda). */
  s?: Vec;
  /** Ángulo del tronco: cadera→hombro. */
  T: number;
  /** Inclinación extra de la cabeza. */
  c?: number;
  /** Pierna cercana (vista lateral) o derecha de la figura (frontal). */
  P1: Pierna;
  P2?: Pierna;
  B1: Brazo;
  B2?: Brazo;
}

export const LARGO = { muslo: 46, pierna: 44, tronco: 56, brazo: 28, antebrazo: 26, cuello: 8, cabeza: 10, tobillo: 8 } as const;
const ANCHO_CADERA = 7;
const ANCHO_HOMBROS = 14;

const rad = (g: number) => (g * Math.PI) / 180;
const dir = (g: number): Vec => [Math.cos(rad(g)), Math.sin(rad(g))];
const suma = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const esc = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];

/** Dos huesos: dado el origen y un objetivo, devuelve la articulación del medio y el extremo alcanzado. */
export function dosHuesos(origen: Vec, objetivo: Vec, l1: number, l2: number, signo: 1 | -1): { medio: Vec; fin: Vec } {
  const vx = objetivo[0] - origen[0];
  const vy = objetivo[1] - origen[1];
  const dist = Math.hypot(vx, vy) || 1e-6;
  const d = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const base = (Math.atan2(vy, vx) * 180) / Math.PI;
  const alfa = (Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180) / Math.PI;
  const medio = suma(origen, esc(dir(base + signo * alfa), l1));
  const fin = suma(origen, esc(dir(base), d));
  return { medio, fin };
}

export interface MiembroCalculado { articulacion: Vec; extremo: Vec }

export interface Esqueleto {
  vista: Vista;
  cadera: Vec[]; // una por pierna (lateral: la misma)
  hombro: Vec[];
  cuello: Vec;
  cabeza: Vec;
  piernas: MiembroCalculado[]; // rodilla y tobillo
  brazos: MiembroCalculado[]; // codo y mano
  /** Fondo de lo que se dibuja detrás (miembro lejano en vista lateral). */
  lejano: boolean[];
}

function calcPierna(cadera: Vec, p: Pierna): MiembroCalculado {
  if (p.a) {
    const { medio, fin } = dosHuesos(cadera, p.a, LARGO.muslo, LARGO.pierna, p.d ?? 1);
    return { articulacion: medio, extremo: fin };
  }
  const rodilla = suma(cadera, esc(dir(p.t ?? -90), LARGO.muslo * (p.z ?? 1)));
  return { articulacion: rodilla, extremo: suma(rodilla, esc(dir(p.s ?? -90), LARGO.pierna)) };
}

function calcBrazo(hombro: Vec, b: Brazo): MiembroCalculado {
  if (b.m) {
    const { medio, fin } = dosHuesos(hombro, b.m, LARGO.brazo, LARGO.antebrazo, b.e ?? -1);
    return { articulacion: medio, extremo: fin };
  }
  const z = b.z ?? 1;
  const codo = suma(hombro, esc(dir(b.u ?? -90), LARGO.brazo * z));
  return { articulacion: codo, extremo: suma(codo, esc(dir(b.f ?? -90), LARGO.antebrazo * z)) };
}

export function calcular(pose: Pose, vista: Vista): Esqueleto {
  const eje = dir(pose.T);
  let cadera: Vec;
  let hombro: Vec;
  if (pose.s) {
    hombro = pose.s;
    cadera = suma(hombro, esc(eje, -LARGO.tronco));
  } else {
    cadera = pose.h ?? [0, 98];
    hombro = suma(cadera, esc(eje, LARGO.tronco));
  }
  const frontal = vista === 'frontal';
  const lado = (c: Vec, ang: number, w: number, sig: 1 | -1): Vec => (frontal ? suma(c, esc(dir(ang), w * sig)) : c);
  const caderas: Vec[] = [lado(cadera, pose.T - 90, ANCHO_CADERA, 1), lado(cadera, pose.T - 90, ANCHO_CADERA, -1)];
  const hombros: Vec[] = [lado(hombro, pose.T - 90, ANCHO_HOMBROS, 1), lado(hombro, pose.T - 90, ANCHO_HOMBROS, -1)];
  const cuello = suma(hombro, esc(dir(pose.T + (pose.c ?? 0)), LARGO.cuello));
  const cabeza = suma(cuello, esc(dir(pose.T + (pose.c ?? 0)), LARGO.cabeza));
  const p2 = pose.P2 ?? pose.P1;
  const b2 = pose.B2 ?? pose.B1;
  return {
    vista,
    cadera: caderas,
    hombro: hombros,
    cuello,
    cabeza,
    piernas: [calcPierna(caderas[0], pose.P1), calcPierna(caderas[1], p2)],
    brazos: [calcBrazo(hombros[0], pose.B1), calcBrazo(hombros[1], b2)],
    lejano: frontal ? [false, false] : [false, true],
  };
}

// ---------- Interpolación ----------

const suave = (k: number) => k * k * (3 - 2 * k);

function mezclarValor<T>(a: T, b: T, k: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * k) as T;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mezclarValor(x, b[i], k)) as T;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const r: Record<string, unknown> = {};
    for (const key of Object.keys(a as object)) {
      const va = (a as Record<string, unknown>)[key];
      const vb = (b as Record<string, unknown>)[key];
      r[key] = vb === undefined ? va : mezclarValor(va, vb, k);
    }
    return r as T;
  }
  return a;
}

/** Pose intermedia entre dos poses (k de 0 a 1, con suavizado en los extremos). */
export function mezclar(p0: Pose, p1: Pose, k: number): Pose {
  return mezclarValor(p0, p1, suave(Math.min(1, Math.max(0, k))));
}

// ---------- Puntos de interés ----------

export type NombrePunto = 'cadera' | 'hombro' | 'rodilla' | 'tobillo' | 'codo' | 'mano' | 'cuello' | 'cabeza';

/** Puntos del esqueleto por nombre (los pares devuelven los dos lados). */
export function puntos(e: Esqueleto, nombre: NombrePunto): Vec[] {
  switch (nombre) {
    case 'cadera': return e.vista === 'frontal' ? e.cadera : [e.cadera[0]];
    case 'hombro': return e.vista === 'frontal' ? e.hombro : [e.hombro[0]];
    case 'rodilla': return e.piernas.map((p) => p.articulacion);
    case 'tobillo': return e.piernas.map((p) => p.extremo);
    case 'codo': return e.brazos.map((b) => b.articulacion);
    case 'mano': return e.brazos.map((b) => b.extremo);
    case 'cuello': return [e.cuello];
    case 'cabeza': return [e.cabeza];
  }
}

// ---------- Segmentos del cuerpo (para colocar rodillos, almohadillas y marcas) ----------

export type Segmento = 'muslo' | 'pierna' | 'tronco' | 'brazo' | 'antebrazo';

/** Radio del muñeco en cada extremo de un segmento (base, punta), en las mismas unidades del dibujo. */
export const RADIOS: Record<Segmento, [number, number]> = {
  muslo: [6.6, 4.8], pierna: [4.8, 2.8], tronco: [8.5, 7.5], brazo: [3.8, 3], antebrazo: [3, 2.1],
};

/** Base y punta de un segmento. `i`: 0 = miembro cercano (o derecho de la figura en vista frontal), 1 = el otro. */
export function extremosDe(e: Esqueleto, seg: Segmento, i: 0 | 1 = 0): [Vec, Vec] {
  const frontal = e.vista === 'frontal';
  switch (seg) {
    case 'muslo': return [e.cadera[i], e.piernas[i].articulacion];
    case 'pierna': return [e.piernas[i].articulacion, e.piernas[i].extremo];
    case 'brazo': return [frontal ? e.hombro[i] : e.hombro[0], e.brazos[i].articulacion];
    case 'antebrazo': return [e.brazos[i].articulacion, e.brazos[i].extremo];
    case 'tronco': {
      const c = e.cadera;
      const h = e.hombro;
      return [[(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2]];
    }
  }
}

/**
 * Punto a lo largo de un segmento (`k`: 0 = base, 1 = punta), desplazado `lado` hacia el lado izquierdo de la
 * dirección base→punta. En vista frontal, `lado` positivo va hacia afuera en los dos lados del cuerpo.
 */
export function sobreSegmento(e: Esqueleto, seg: Segmento, k: number, lado = 0, i: 0 | 1 = 0): Vec {
  const [a, b] = extremosDe(e, seg, i);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const s = e.vista === 'frontal' && i === 1 ? -1 : 1;
  return [a[0] + dx * k - (dy / l) * lado * s, a[1] + dy * k + (dx / l) * lado * s];
}

/** Dónde apunta una marca: un punto de un segmento del muñeco o un punto fijo del escenario. */
export type Ancla = { seg: Segmento; k: number; lado?: number; i?: 0 | 1 } | { xy: Vec };

export function puntoDeAncla(e: Esqueleto, a: Ancla): Vec {
  return 'xy' in a ? a.xy : sobreSegmento(e, a.seg, a.k, a.lado ?? 0, a.i ?? 0);
}

/** Punto a lo largo del tronco (0 = cadera, 1 = hombro). */
export function enTronco(e: Esqueleto, k: number): Vec {
  const c = e.cadera[0];
  const h = e.hombro[0];
  return [c[0] + (h[0] - c[0]) * k, c[1] + (h[1] - c[1]) * k];
}

/** Todos los puntos de una pose (para calcular el encuadre). */
export function todosLosPuntos(e: Esqueleto): Vec[] {
  return [
    ...e.cadera, ...e.hombro, e.cuello, e.cabeza,
    ...e.piernas.flatMap((p) => [p.articulacion, p.extremo]),
    ...e.brazos.flatMap((b) => [b.articulacion, b.extremo]),
  ];
}
