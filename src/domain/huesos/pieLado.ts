import { marcoPie, pie, type Esqueleto, type Vec } from '../figura';
import { armarHuesos } from './armar';
import { ang, Lamina, marco, mundo, RAD, S, tope, vuelta, type Marco } from './lamina';
import { PIERNA_LATERAL } from './lateral';
import type { ContextoRX, Efecto, Region } from './regiones';

/** Tobillo y pie de lado: subir de puntillas y acortar el pie. */

/** Cuánto sube el talón respecto de la base de los dedos (grados): negativo si cuelga por debajo del escalón. */
export const alturaTalon = (e: Esqueleto): number => {
  const { talon, bola } = pie(e, 0);
  return ang(bola, [2 * bola[0] - talon[0], 2 * bola[1] - talon[1]]) / -RAD;
};
const dobladaRodilla = (e: Esqueleto): number => Math.abs(vuelta(ang(e.piernas[0].articulacion, e.piernas[0].extremo) - ang(e.cadera[0], e.piernas[0].articulacion))) / RAD;

export function tobilloLado(e: Esqueleto): Region {
  const formas = armarHuesos(e).filter((h) => !h.lejano);
  const sube = alturaTalon(e), dobla = dobladaRodilla(e), arriba = S(sube, -6, 36);
  const R = e.piernas[0].articulacion, T = e.piernas[0].extremo, eje = ang(T, R), B = marco(T, eje);
  // De la referencia de la pierna (tobillo en −90) a este marco: x sube por la espinilla, y va hacia atrás.
  const efectos: Efecto[] = [
    { id: 'gemelo', t: 'tira', en: B([21.5, 4]), dir: eje, r: 2.8, fuerza: tope((0.22 + 0.74 * arriba) * (1 - 0.6 * S(dobla, 12, 60))) },
    { id: 'soleo', t: 'tira', en: B([15, 2.6]), dir: eje, r: 2.4, fuerza: tope(0.24 + 0.5 * arriba + 0.12 * S(dobla, 12, 60)) },
    { id: 'aquiles', t: 'estira', en: B([8, 4]), dir: eje, r: 2.4, fuerza: tope(0.42 + 0.3 * arriba + 0.2 * S(-sube, 0, 12)) },
  ];
  const { bola } = pie(e, 0);
  return { formas, efectos, camara: { c: [bola[0] - 9, bola[1] + 19], g: 0, r: 21.5 }, piel: ['pierna0'] };
}

const DE = new Map(PIERNA_LATERAL.map((p) => [p.id, p.p.map((q): Vec => [q[0], q[1]])]));

/**
 * Pie corto: la base del dedo gordo se acerca al talón y el arco sube, con los dedos largos. El talón y la base de los dedos
 * no se despegan; lo que se mueve es la cúpula. Está exagerado: de verdad son milímetros.
 */
export function arcoPie(e: Esqueleto, x: ContextoRX): Region {
  const L = new Lamina(), arco = x.arco ?? 0, garra = x.garra ?? 0;
  const F0 = marcoPie(e, 0), F: Marco = ([a, b]) => F0([a, b]);
  // Pie en reposo con el tobillo en (0, 0) y la planta en −8.
  const en = (id: string): Vec[] => (DE.get(id) ?? []).map(([a, b]) => [a, b + 90]);
  const TALON: Vec = [-3.6, -7.2], J: Vec = [5.2, -2.4], CABEZA: Vec = [12.4, -6.9];
  const gira = (c: Vec, g: number): Marco => { const M = marco(c, g); return (p) => M([p[0] - c[0], p[1] - c[1]]); };
  const H = gira(TALON, 13 * arco * RAD), J1 = H(J);
  const r = Math.hypot(CABEZA[0] - J[0], CABEZA[1] - J[1]), g0 = ang(J, CABEZA), g1 = Math.asin(Math.max(-1, (CABEZA[1] - J1[1]) / r));
  const A: Marco = (p) => { const q = gira(J, g1 - g0)(p); return [q[0] + J1[0] - J[0], q[1] + J1[1] - J[1]]; };
  const C = A(CABEZA), dx = C[0] - CABEZA[0];
  const MTP: Vec = [13.1, -6.4], IP: Vec = [15.9, -6.8];
  const D1: Marco = (p) => { const q = gira(MTP, 34 * garra * RAD)(p); return [q[0] + dx, q[1]]; };
  const D2: Marco = (p) => { const a = gira(IP, -92 * garra * RAD)(p); return D1(a); };
  const tob = H([0, 0]);
  const pierna: Marco = ([a, b]) => [a + tob[0], b + tob[1]];
  const y = (M: Marco): Marco => (p) => F(M(p));
  L.pon('piel-pie', 'bolsa', y(mundo), [[-6, -7.9], [14 + dx, -7.9]], { g: 0.5, tenue: true });
  L.pon('tibia', 'hueso', y(pierna), en('tibia').filter(([, b]) => b < 14).concat([[1.5, 14], [-1, 14]].map((p) => p as Vec)).sort((p, q) => Math.atan2(p[1] - 6, p[0]) - Math.atan2(q[1] - 6, q[0])), { tenue: true });
  L.pon('astragalo', 'hueso', y(H), en('astragalo'));
  L.pon('calcaneo', 'hueso', y(H), en('calcaneo'));
  L.pon('navicular', 'hueso', y(A), en('navicular'));
  L.pon('cunas', 'hueso', y(A), en('cunas'));
  L.pon('metatarso-1', 'hueso', y(A), en('metatarso-1'));
  L.pon('falange-1', 'hueso', y(D1), en('falange-1'));
  L.pon('falange-2', 'hueso', y(D2), en('falange-2'));
  // Por debajo del arco: el músculo corto, del talón a la base del dedo gordo, y el largo, que viene de la pierna hasta la punta.
  const a = H([-2.6, -6.6]), b: Vec = [C[0] + 0.4, C[1] - 0.2], alto = Math.max(H(J)[1], -2.4);
  const vientre = 0.75 + 0.55 * arco;
  L.pon('corto', 'musculo', F, [a, [2.4, alto - 1.9], [6.4 + dx * 0.5, alto - 2.1], b, [6 + dx * 0.5, alto - 2.1 - 1.5 * vientre], [1.6, alto - 2.4 - 1.5 * vientre]]);
  L.pon('tendon-corto', 'tendon', F, [a, [2, alto - 2.6], [6.4 + dx * 0.5, alto - 2.9], b, D1([14.2, -7])], { g: 0.42 });
  L.pon('tendon-largo', 'tendon', F, [[tob[0] - 2.2, tob[1] + 13], [tob[0] - 2.5, tob[1] + 2], H([-1.8, -2.6]), H([1.6, -3.9]), [C[0] - 4, C[1] - 0.5], [C[0], C[1] - 0.75], D1([15, -7.3]), D2([17.6, -7.4])], { g: 0.3 });
  L.pon('fascia', 'ligamento', F, [H([-3.4, -7.1]), [4 + dx * 0.5, -7.05 + 0.5 * arco], [C[0], C[1] - 0.4]], { g: 0.28 });
  const m = F([4 + dx * 0.5, alto - 3.3]);
  const efectos: Efecto[] = [
    { id: 'corto', t: 'tira', en: m, dir: ang(F(a), F(b)), r: 2.2, fuerza: tope(0.14 + 0.78 * arco) },
    { id: 'dedos', t: 'tira', en: F([C[0] + 3.4, C[1] + 0.4]), dir: ang(F(a), F(b)), r: 1.6, fuerza: tope(0.1 + 0.8 * garra) },
  ];
  return { formas: L.formas, efectos, camara: { c: F([5.6, -1.2]), g: 0, r: 13 }, piel: [] };
}
