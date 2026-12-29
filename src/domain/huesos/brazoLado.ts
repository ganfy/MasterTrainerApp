import type { Esqueleto, Vec } from '../figura';
import type { ContextoRX, Efecto, Region } from './regiones';
import { ang, arco, hueso, Lamina, marco, mundo, polar, RAD, S, tope, vuelta, type Marco } from './lamina';

/**
 * Muñeca y codo vistos de lado, para los curls. Son cortes por el medio: así se ve lo que de frente no se ve, la muñeca que
 * se dobla hacia atrás o hacia dentro y el tendón del bíceps que se clava en el radio.
 */

// ---------- Muñeca, de lado ----------

/** Cuánto se dobla la muñeca de lado (grados): positivo hacia el dorso (extensión), negativo hacia la palma (flexión). */
export const extensionMuneca = (e: Esqueleto, palma: 1 | -1 = 1): number => {
  const b = e.brazos[0];
  return (-palma * vuelta(e.manos[0].dir * RAD - ang(b.articulacion, b.extremo))) / RAD;
};

/** Ángulos con los que la presión del túnel carpiano llega a 30 mmHg en una de cada cuatro personas (Keir y otros, 2007). */
export const LIMITE_TUNEL = { extension: 32.7, flexion: 48.6 } as const;

/**
 * En el marco del antebrazo, x va hacia la mano e y hacia la palma. La primera fila de huesos (el semilunar) hace algo menos
 * de la mitad del giro y la segunda va con la mano; el centro está en la cabeza del hueso grande.
 */
export function munecaLado(e: Esqueleto, x: ContextoRX): Region {
  const L = new Lamina();
  const palma = x.palma ?? 1;
  const W = e.brazos[0].extremo, ga = ang(e.brazos[0].articulacion, W);
  const ext = extensionMuneca(e, palma), d = -ext * RAD;
  const base = marco(W, ga);
  const A: Marco = ([a, b]) => base([a, b * palma]);
  const gira = (c: Vec, g: number): Marco => { const M = marco(c, g); return (p) => A(M([p[0] - c[0], p[1] - c[1]])); };
  const F1 = gira([0.75, 0.1], d * 0.45), M = gira([0.85, 0.1], d);
  const atras = tope(ext / 60), dentro = tope(-ext / 60);

  // La mancuerna, de punta, y los dedos que la rodean.
  const abierta = x.abierta ?? false;
  if (!abierta) L.pon('pesa', 'mango', M, arco(5, 0, 350, 24, [7.4, 2.5]));
  if (!abierta) L.pon('mango', 'mango', M, arco(1.45, 0, 350, 16, [7.4, 2.5]));
  // Detrás del corte: escafoides, trapecio y pulgar.
  L.pon('escafoides', 'hueso', F1, '-0.35,0.95 0.4,1.35 1.5,1.75 2.05,1.55 1.7,0.95 0.7,0.5 -0.2,0.35', { tenue: true });
  L.pon('trapecio', 'hueso', M, '1.9,1.95 2.8,2.25 3.3,1.75 2.9,1.05 2,1.05', { tenue: true });
  L.pon('metacarpo-1', 'hueso', M, hueso([3, 1.9], [6.3, 4.3], 1), { tenue: true });
  L.pon('pulgar-1', 'hueso', M, hueso([6.5, 4.5], [9, 4.7], 0.85), { tenue: true });
  // Radio, con el borde del dorso algo más largo que el de la palma.
  L.pon('radio', 'hueso', A, '-18,0.55 -9,0.55 -5,0.7 -2.6,1.15 -1.2,1.4 -0.7,1.2 -0.78,0.55 -0.72,-0.1 -0.42,-0.75 -0.1,-1.1 -0.45,-1.4 -1.5,-1.45 -3,-1 -6,-0.75 -18,-0.75');
  L.pon('cartilago-radio', 'cartilago', A, '-0.62,1.1 -0.68,0.5 -0.62,-0.1 -0.3,-0.75', { g: 0.18 });
  L.pon('semilunar', 'hueso', F1, '0.35,1.1 -0.2,0.95 -0.52,0.45 -0.5,-0.2 -0.15,-0.7 0.35,-0.85 0.6,-0.6 0.3,-0.3 0.16,0.1 0.3,0.55 0.65,0.85');
  L.pon('grande', 'hueso', M, '0.3,0.1 0.45,-0.35 0.95,-0.5 1.6,-0.4 2.3,-0.75 3.3,-0.75 3.45,0 3.3,0.75 2.3,0.7 1.6,0.55 0.95,0.65 0.45,0.5');
  L.pon('metacarpo-3', 'hueso', M, hueso([3.6, 0], [9.2, 0], 1.25));
  const dedos: Array<[Vec, Vec, number]> = abierta ? [[[9.5, 0.1], [13.2, 0.4], 0.95], [[13.5, 0.4], [15.8, 0.6], 0.8], [[16.1, 0.6], [17.6, 0.7], 0.7]] : [[[9.6, 0.4], [10.1, 4], 0.95], [[9.9, 4.5], [7.7, 5], 0.8], [[7.2, 4.9], [5.7, 4], 0.7]];
  dedos.forEach(([a, b, w], i) => L.pon(`dedo-${i + 1}`, 'hueso', M, hueso(a, b, w)));

  // Con la muñeca hacia atrás los flexores se apoyan en los huesos; hacia la palma, en la cinta que cierra el túnel.
  const tension = 0.42 * dentro - 0.3 * atras;
  const arcoTunel: Vec[] = [M([0.7, 2.55]), M([1.7, 2.75]), M([2.9, 2.7]), M([3.7, 2.45])];
  const flexor = (dy: number): Vec[] => [A([-18, 1.35 + dy * 0.4]), A([-7, 1.45 + dy * 0.6]), A([-2.4, 1.75 + dy + tension * 0.5]), F1([0.3, 1.75 + dy + tension]), M([1.9, 1.35 + dy + tension]), M([3.6, 1.2 + dy + tension * 0.5]), M([6, 0.95 + dy * 0.5]), M([8.6, 1.05 + dy * 0.4]), M([9.2, 2.2]), M([9.2, 3.7])];
  L.pon('flexores-vientre', 'musculo', A, '-18,1.1 -18,3.3 -13,3.2 -9,2.4 -6,1.9 -6,1.35 -10,1.1');
  L.pon('extensores-vientre', 'musculo', A, '-18,-1.1 -18,-2.9 -13,-2.7 -9,-2 -6,-1.6 -6,-1.15 -10,-1.05');
  L.pon('tendon-flexor-2', 'tendon', mundo, flexor(0), { g: 0.34 });
  L.pon('tendon-flexor', 'tendon', mundo, flexor(0.42), { g: 0.34 });
  const aprieta = tope(ext > 0 ? ext / LIMITE_TUNEL.extension : -ext / LIMITE_TUNEL.flexion);
  const nerv = M([1.9, 2.33 + 0.05 * dentro]);
  L.pon('nervio', 'nervio', mundo, [A([-18, 2.1]), A([-7, 2.05]), A([-2.2, 2.5]), F1([0.4, 2.45]), nerv, M([3.6, 2.15]), M([5, 1.95])], { g: 0.42 - 0.14 * aprieta });
  L.pon('retinaculo', 'ligamento', mundo, arcoTunel, { g: 0.42 });
  const extensor: Vec[] = [A([-18, -1.2]), A([-7, -1.15]), A([-2.6, -1.75]), A([-0.6, -1.85 - 0.12 * dentro]), F1([0.9, -1.35 - 0.3 * dentro]), M([3.4, -1.15]), M([6, -0.85]), M([9, -1]), M([10.6, 0.4]), M([10.9, 2.6])];
  L.pon('tendon-extensor', 'tendon', mundo, extensor, { g: 0.36 });
  L.pon('retinaculo-dorso', 'ligamento', A, '-2.4,-2.1 -1.5,-2.25 -0.6,-2.2', { g: 0.34 });

  const dirMano = ga + palma * d;
  const efectos: Efecto[] = [
    { id: 'recta', t: 'comprime', en: A([-0.62, 0.35]), dir: ga, r: 1.3, fuerza: 0.34 * (1 - 0.5 * Math.max(atras, dentro)) },
    { id: 'tunel', t: 'comprime', en: M([1.8, 1.95]), dir: dirMano + Math.PI / 2, r: 1.7, fuerza: tope(0.1 + 0.6 * tope(Math.abs(ext) / (ext > 0 ? LIMITE_TUNEL.extension : LIMITE_TUNEL.flexion)) + 0.3 * S(Math.abs(ext), 30, 60)) },
    { id: 'flexores', t: 'estira', en: A([-3.4, 1.85]), dir: ga, r: 2, fuerza: 0.12 + 0.75 * atras },
    { id: 'dorso', t: 'comprime', en: A([0.05, -1.1]), dir: ga, r: 1.2, fuerza: 0.9 * S(ext, 20, 60) },
    { id: 'antebrazo', t: 'tira', en: A([-10, palma * 0 + 2.4]), dir: ga, r: 2.2, fuerza: 0.2 + 0.7 * dentro },
    { id: 'extensores', t: 'estira', en: A([-3.6, -1.7]), dir: ga, r: 2, fuerza: 0.1 + 0.8 * dentro },
    { id: 'roce', t: 'roza', en: M([1.2, 2.5]), dir: dirMano, r: 1.3, fuerza: 0.85 * S(-ext, 15, 50) },
  ];
  return { formas: L.formas, efectos, camara: { c: A([1.6, 1.2]), g: ga, r: 10.6 }, piel: ['brazo0'] };
}

// ---------- Codo, de lado ----------

/** Flexión del codo cercano (grados): 0 = estirado del todo. */
export const flexionCodo = (e: Esqueleto): number => {
  const b = e.brazos[0];
  return vuelta(ang(b.articulacion, b.extremo) - ang(e.hombro[0], b.articulacion)) / RAD;
};

/** Brazo de palanca del peso sobre el codo (0–1): lo que hay de lado entre el codo y la mano. */
export const palancaCodo = (e: Esqueleto): number => {
  const b = e.brazos[0];
  return tope((b.extremo[0] - b.articulacion[0]) / Math.hypot(b.extremo[0] - b.articulacion[0], b.extremo[1] - b.articulacion[1]));
};

/**
 * El húmero manda en su marco (y hacia el hombro, x hacia delante) y el antebrazo en el suyo (x hacia la mano, y hacia
 * delante). El tendón del bíceps salta por delante del codo y se clava en el bulto del radio, que con la palma arriba mira
 * hacia él.
 */
export function codoLado(e: Esqueleto, x: ContextoRX): Region {
  const L = new Lamina();
  const E = e.brazos[0].articulacion;
  const H = marco(E, ang(e.hombro[0], E) + Math.PI / 2), A = marco(E, ang(E, e.brazos[0].extremo));
  const flex = flexionCodo(e), lleno = S(flex, 10, 110);
  // Músculos del brazo: el bíceps engorda al doblar; el tríceps va por detrás hasta el olécranon.
  const g = 1.3 * lleno;
  L.pon('triceps', 'musculo', H, '-1,22 -4.4,22 -4.5,14 -3.4,7 -2.3,3 -1.6,3 -1.2,8 -1,14');
  L.pon('braquial', 'musculo', mundo, [H([1, 15]), H([2.4, 11]), H([3 + g * 0.4, 6]), H([2.6, 2.6]), A([2.6, 1]), A([1.4, 1.4]), H([1.4, 2.4]), H([1, 6])]);
  const vientre: Vec[] = [H([1.5, 22]), H([2.6, 15]), H([2.7 + g * 0.2, 9 + lleno]), H([3, 6.6 + 1.4 * lleno]), H([4.3 + g * 0.7, 9.5 + lleno]), H([5.2 + g, 14 + lleno]), H([4.8, 22])];
  L.pon('biceps', 'musculo', mundo, vientre);
  L.pon('extensores', 'musculo', A, '0.4,-1.6 3,-2.4 9,-2.6 17,-1.7 17,-0.9 8,-1.4', {});
  // Cúbito: abraza la polea del húmero, con el olécranon por detrás.
  L.pon('cubito', 'hueso', A, [...arco(1.42, 48, -152, 12), [-2.1, -1.1], [-2.35, -1.9], [-1.4, -2.75], [0.6, -2.7], [3, -1.95], [7, -1.35], [18, -1.05], [18, -0.15], [7, -0.3], [3.4, 0], [1.9, 0.6], [1.35, 1.35]] as Vec[]);
  L.pon('cartilago-cubito', 'cartilago', A, arco(1.5, 40, -145, 12), { g: 0.2 });
  L.pon('humero', 'hueso', H, [[-0.95, 22], [-0.95, 8], [-1.05, 4], [-0.75, 2.7], [-0.35, 1.7], ...arco(1.28, 125, 400, 16), [0.95, 1.5], [0.75, 2.4], [1.15, 4], [1, 8], [1, 22]] as Vec[]);
  L.pon('fosa', 'linea', H, '-0.95,3.4 -0.3,2.8 0.05,2 -0.3,1.35');
  // Radio, por delante del cúbito: cabeza, cuello y el bulto donde tira el bíceps.
  L.pon('radio', 'hueso', A, '1.45,1.25 1.4,-0.75 1.75,-0.95 2.3,-0.85 2.5,-0.45 3.4,-0.3 5,-0.2 9,-0.5 18,-0.4 18,0.75 9,0.75 6,1 5.3,1.35 4.5,1.3 3.8,0.85 2.6,0.85 2.35,1.3 1.9,1.45');
  const inserta = A([4.8, 1.25]), sale = H([3, 7 + 1.4 * lleno]);
  // Estirado, el tendón pasa pegado al braquial; doblado, va recto.
  const medio: Vec = [(inserta[0] + sale[0]) / 2, (inserta[1] + sale[1]) / 2];
  const roce = H([2.75, 1.4]), pega = 1 - S(flex, 25, 70);
  const paso: Vec = [medio[0] + (roce[0] - medio[0]) * pega * 0.8, medio[1] + (roce[1] - medio[1]) * pega * 0.8];
  L.pon('tendon-triceps', 'tendon', mundo, [H([-2, 6]), H([-2, 3.6]), A(polar(2.6, -145 * RAD))], { g: 0.6 });
  L.pon('tendon-biceps', 'tendon', mundo, [H([3.4, 10 + 1.4 * lleno]), sale, paso, inserta], { g: 0.75 });
  L.pon('capsula-codo', 'ligamento', mundo, [H([1, 2.9]), H([1.9, 0.6]), A([1.6, 1.6])], { g: 0.28 });

  const carga = x.tiron ?? 0, recto = 1 - S(flex, 2, 22), pasado = S(-flex, 2, 16);
  const efectos: Efecto[] = [
    { id: 'biceps', t: 'tira', en: H([4 + g * 0.5, 13 + lleno]), dir: ang(H([3.6, 8]), H([3.6, 18])), r: 2.6, fuerza: tope(0.06 + 0.84 * Math.max(0, palancaCodo(e))) },
    { id: 'tendon', t: 'estira', en: paso, dir: ang(inserta, sale), r: 2, fuerza: tope(0.16 + 0.2 * palancaCodo(e) + 0.8 * carga) },
    { id: 'tope', t: 'comprime', en: H([-1.05, 1.75]), dir: ang(A([-2, -1.2]), H([-0.4, 2.2])), r: 1.4, fuerza: tope(recto * (0.25 + 0.6 * carga) + 0.55 * pasado) },
    { id: 'delante', t: 'estira', en: H([1.9, 0.6]), dir: ang(A([1.6, 1.6]), H([1, 2.9])), r: 1.8, fuerza: 0.1 + 0.75 * pasado },
  ];
  return { formas: L.formas, efectos, camara: { c: H([1.6, 3.4]), g: 0, r: 13 }, piel: ['brazo0'] };
}
