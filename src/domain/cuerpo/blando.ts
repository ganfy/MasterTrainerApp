import { LARGO, type Esqueleto, type Segmento, type Vec } from '../figura';

/**
 * Lo blando del cuerpo: los huesos giran como piezas rígidas, pero la piel y los músculos se estiran, se abultan y se
 * aplastan con ellos. Aquí está ese cambio de forma, calculado solo desde el esqueleto, para que todos los dibujos lo
 * hereden. La silueta y cada músculo usan las mismas funciones, así el borde y lo de dentro se mueven juntos.
 */

const S = (v: number, a: number, b: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const campana = (v: number, c: number, w: number): number => Math.exp(-(((v - c) / w) ** 2));
const tope = (v: number): number => Math.min(1, Math.max(0, v));
const grados = (a: Vec, b: Vec): number => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const vuelta = (g: number): number => ((((g + 180) % 360) + 360) % 360) - 180;

/** Parte del giro real de la escápula que se dibuja de frente o de espaldas. */
export const GIRO_VISTO = 0.48;

/** El hombro en el sistema del tronco: hacia fuera (de frente) o hacia delante (de lado) y hacia arriba, en cm. */
function hombroLocal(e: Esqueleto, i: 0 | 1): Vec {
  const c: Vec = [(e.cadera[0][0] + e.cadera[1][0]) / 2, (e.cadera[0][1] + e.cadera[1][1]) / 2];
  const l = Math.hypot(e.base[0] - c[0], e.base[1] - c[1]) || 1;
  const t: Vec = [(e.base[0] - c[0]) / l, (e.base[1] - c[1]) / l];
  const d: Vec = [e.hombro[i][0] - e.base[0], e.hombro[i][1] - e.base[1]];
  return [d[0] * t[1] - d[1] * t[0], LARGO.tronco + d[0] * t[0] + d[1] * t[1]];
}

/**
 * De frente y de espaldas: al subir el brazo la escápula gira y su punta de abajo sale por el costado, la piel la sigue
 * y el dorsal se abre como un ala; al bajarla y juntarla, el dorsal engorda y la espalda se estrecha arriba.
 */
function troncoFrente(e: Esqueleto): (p: Vec) => Vec {
  const lados = ([0, 1] as const).map((i) => {
    const s = i === 0 ? 1 : -1;
    const [hx, hy] = hombroLocal(e, i);
    const g = (e.escapula[i].giro * GIRO_VISTO * Math.PI) / 180;
    return { x: hx * s, y: hy, c: Math.cos(g), s: Math.sin(g), abre: e.escapula[i].giro / 50, junta: Math.max(0, e.escapula[i].junta - 1.6 * (e.escapula[i].giro / 50)) };
  });
  return ([x, y]) => {
    if (y < 6) return [x, y];
    const lado = x >= 0 ? 0 : 1;
    const q = lados[lado];
    const X = Math.abs(x);
    const dx = X - 17, dy = y - LARGO.tronco;
    const rx = q.x + dx * q.c - dy * q.s, ry = q.y + dx * q.s + dy * q.c;
    // El borde del cuerpo sigue a la escápula solo en parte: la piel resbala sobre ella.
    const w = S(X, 1.5, 8) * S(y, 16, 38) * (1 - 0.36 * S(X, 8.5, 13) * (1 - S(y, 44, 52)));
    let nx = X + (rx - X) * w;
    const ny = y + (ry - y) * w;
    nx += 0.55 * q.junta * campana(y, 38, 9) * S(X, 6, 11);
    nx -= 1.1 * q.abre * campana(y, 20, 8) * S(X, 6, 10);
    return [lado === 0 ? nx : -nx, ny];
  };
}

/**
 * De lado: al enrollar el tronco el abdomen se acorta y hace pliegue, al arquearlo se estira y las costillas se abren; el
 * pecho y la espalda suben con el hombro y el glúteo se aplana al sentarse.
 */
function troncoLado(e: Esqueleto): (p: Vec) => Vec {
  const [hx, hy] = hombroLocal(e, 0);
  const arriba = hy - LARGO.tronco;
  const { giro, junta } = e.escapula[0];
  const f = giro / 50, re = junta - 1.6 * f;
  const enrolla = Math.max(0, e.curva) / 55, arquea = Math.max(0, -e.curva) / 25;
  const cadera = vuelta(grados(e.piernas[0].articulacion, e.cadera[0]) - grados(e.cadera[0], e.base));
  const sentada = tope(cadera / 95);
  return ([x, y]) => {
    let nx = x, ny = y;
    const w = S(y, 30, 54) * (1 - 0.6 * S(y, 57, 63));
    nx += 0.6 * hx * w;
    ny += 0.5 * arriba * w;
    if (x > 0) {
      const p = Math.min(1, x / 5);
      nx += p * (2.1 * enrolla * campana(y, 11, 8) - 1.3 * enrolla * campana(y, 27, 4.5));
      nx += p * (-1.2 * arquea * campana(y, 12, 9) + 1.1 * arquea * campana(y, 37, 8));
      nx += p * (0.9 * f * campana(y, 33, 7) + 0.4 * re * campana(y, 41, 9));
    } else {
      const p = Math.min(1, -x / 5);
      nx += p * (1.5 * f * campana(y, 37, 8) - 0.55 * re * campana(y, 44, 7));
      nx += p * (0.9 * arquea * campana(y, 16, 7) + 1.1 * enrolla * campana(y, 15, 8));
      nx += p * (1.3 * sentada * campana(y, 1, 9) - 0.5 * (1 - sentada) * campana(y, 0, 8));
    }
    return [nx, ny];
  };
}

/** Deformación del tronco, de la pose de referencia a sí misma (cm, origen en la cadera). */
export const troncoBlando = (e: Esqueleto): ((p: Vec) => Vec) => (e.vista === 'frontal' ? troncoFrente(e) : troncoLado(e));

/**
 * Cuánto se ensancha una extremidad en `u` (0 base, 1 punta): el músculo que se acorta hace vientre y el que se estira se
 * afina. `lado`: 1 = cara de delante (de lado), −1 = la de atrás; de frente las dos caras cambian igual y la mitad.
 */
export function bultoDe(e: Esqueleto, seg: Exclude<Segmento, 'tronco'>, i: 0 | 1): (u: number, lado: 1 | -1) => number {
  const brazo = seg === 'brazo' || seg === 'antebrazo';
  const m = brazo ? e.brazos[i] : e.piernas[i];
  const base = brazo ? e.hombro[i] : e.cadera[i];
  const f = tope((Math.abs(vuelta(grados(m.articulacion, m.extremo) - grados(base, m.articulacion))) - 8) / 122);
  const pl = seg === 'pierna' ? tope(Math.max((e.taloneAltura[i] ?? 0) / 8, (e.flexionPlantar?.[i] ?? 0) / 45)) : 0;
  const v = (u: number, lado: 1 | -1): number => {
    if (seg === 'brazo') return lado === 1 ? 0.3 * f * campana(u, 0.56, 0.21) - 0.05 * (1 - f) * campana(u, 0.55, 0.25) : -0.07 * f * campana(u, 0.5, 0.25) + 0.08 * (1 - f) * campana(u, 0.42, 0.2);
    if (seg === 'antebrazo') return 0.1 * f * campana(u, 0.18, 0.16);
    if (seg === 'muslo') return lado === 1 ? 0.06 * (1 - f) * campana(u, 0.6, 0.24) - 0.05 * f * campana(u, 0.5, 0.3) : 0.16 * f * campana(u, 0.58, 0.24);
    return lado === -1 ? 0.15 * pl * campana(u, 0.24, 0.14) + 0.07 * f * campana(u, 0.24, 0.16) : 0;
  };
  const frontal = e.vista === 'frontal';
  return (u, lado) => 1 + (frontal ? (v(u, 1) + v(u, -1)) * 0.5 : v(u, lado));
}

/** Los bancos y el suelo no se atraviesan: lo que queda por debajo de la superficie se aplasta contra ella. */
export function aplastar(e: Esqueleto, brazo?: 0 | 1): (p: Vec) => Vec {
  // Un codo por debajo de la superficie es un brazo que baja por el costado del banco: ahí no hay nada que lo aplaste.
  const codo = brazo === undefined ? null : e.brazos[brazo]?.articulacion;
  const apoyos = (e.apoyos ?? []).filter((a) => !codo || a.h <= 0 || codo[1] > a.h - 1);
  if (!apoyos.length) return (p) => p;
  return ([x, h]) => {
    for (const a of apoyos) {
      const hondo = a.h - h;
      if (hondo <= 0 || hondo > 9) continue;
      const w = S(x, a.x[0] - 5, a.x[0] + 1) * (1 - S(x, a.x[1] - 1, a.x[1] + 5)) * (1 - S(hondo, 6, 9));
      if (w > 0) return [x, h + hondo * 0.92 * w];
    }
    return [x, h];
  };
}
