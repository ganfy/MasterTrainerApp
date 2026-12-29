import type { Esqueleto, Vec } from '../figura';
import { ang, Lamina, marco, mundo, RAD, S, vuelta, type Marco } from './lamina';
import type { Efecto, Region } from './regiones';

/** Tobillo de frente: la pierna encima del pie, o el pie que se tuerce y deja caer el peso en el borde de fuera. */

/** Cuánto se tuerce el pie bajo la pierna (grados): positivo si la planta mira hacia dentro y el tobillo se va hacia fuera. */
export const torcedura = (e: Esqueleto): number => {
  const p = e.piernas[0], T = p.extremo, base: Vec = [T[0] + (e.abre?.[0] ?? 0), T[1] - (e.empeine?.[0] ?? 8)];
  return -vuelta(ang(T, base) - ang(p.articulacion, T)) / RAD;
};

/** En los marcos, x positiva es hacia fuera (el lado del peroné) y el origen es el tobillo. */
export function tobilloFrente(e: Esqueleto): Region {
  const L = new Lamina();
  const p = e.piernas[0], T = p.extremo;
  const B = marco(T, ang(p.articulacion, T) + Math.PI / 2);
  const g = torcedura(e), dentro = S(g, 3, 24);
  // El astrágalo casi acompaña a la pinza; lo que más gira es el talón, debajo de él.
  const eje = ang(p.articulacion, T) + Math.PI / 2 - g * RAD;
  const A: Marco = (q) => marco(T, ang(p.articulacion, T) + Math.PI / 2 - g * RAD * 0.35)(q), F = marco(T, eje);
  L.pon('tibia', 'hueso', B, '-1.9,22 -1.7,12 -2,6 -2.9,3 -3.2,0.8 -2.9,-0.9 -2.2,-0.6 -1.9,0.9 0.4,1 1.7,1.2 1.8,3 1.2,6 0.9,12 1,22');
  L.pon('perone', 'hueso', B, '2.2,22 2.1,12 2.1,5 1.9,2 2.1,-0.6 2.7,-2 3.4,-1.7 3.7,0.4 3.3,3 3,8 3,22');
  L.pon('astragalo', 'hueso', A, '-1.8,0.6 1.5,0.8 1.8,-0.2 1.9,-1.8 1.2,-2.7 -1.4,-2.6 -2.1,-1.6');
  L.pon('cartilago-astragalo', 'cartilago', A, '-1.8,0.72 -0.2,0.9 1.5,0.9', { g: 0.24 });
  L.pon('calcaneo', 'hueso', F, '-1.9,-3 0,-2.9 1.6,-3.1 2.4,-4.4 2.4,-6.6 1.5,-7.8 -0.6,-7.9 -1.9,-7 -2.1,-5');
  L.pon('metatarsos', 'hueso', F, '-3.3,-6.6 -2.4,-5.6 0,-5.9 2.6,-6.8 4,-7.6 3.6,-8.4 0,-8.4 -3,-8.2', { tenue: true });
  const fuera: Vec[] = [B([2.8, -1.7]), F([2.9, -3.4]), F([2.5, -5])], dentroL: Vec[] = [B([-2.7, -0.7]), A([-2.6, -2]), F([-2.1, -4])];
  L.pon('ligamento-fuera', 'ligamento', mundo, fuera, { g: 0.62 });
  L.pon('ligamento-dentro', 'ligamento', mundo, dentroL, { g: 0.9 });
  L.pon('peroneos', 'tendon', mundo, [B([3.9, 14]), B([4.1, 4]), B([3.9, -1.6]), F([3.6, -4.4]), F([3.7, -6.8])], { g: 0.5 });
  const efectos: Efecto[] = [
    { id: 'fuera', t: 'estira', en: fuera[1], dir: ang(fuera[2], fuera[0]), r: 2.1, fuerza: 0.1 + 0.82 * dentro },
    { id: 'peroneos', t: 'tira', en: B([4.1, 5]), dir: ang(B([4.1, 0]), B([4, 12])), r: 2.2, fuerza: 0.22 + 0.6 * dentro },
    { id: 'dentro', t: 'comprime', en: B([-2.3, -0.4]), dir: 0, r: 1.3, fuerza: 0.1 + 0.55 * dentro },
  ];
  return { formas: L.formas, efectos, camara: { c: [T[0], T[1] - 0.8], g: 0, r: 11.5 }, piel: ['pierna0'] };
}
