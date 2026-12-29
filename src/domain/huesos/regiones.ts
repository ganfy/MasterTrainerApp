import { conPelvis, enColumna, type Esqueleto, type Vec } from '../figura';
import { puntos as P } from '../cuerpo/geometria';
import type { FormaHueso } from './armar';
import { ang, arco, campana, hueso, Lamina, marco, mundo, polar, RAD, S, tope, vuelta, type Marco } from './lamina';
import { codoLado, munecaLado } from './brazoLado';
import { tobilloFrente } from './pieFrente';
import { arcoPie, tobilloLado } from './pieLado';

/**
 * Regiones que se amplían con rayos X en los ejercicios: hombro de frente, rodilla de lado y de frente, y muñeca. Cada una
 * dibuja sus huesos y partes blandas ya colocados sobre el esqueleto, y dice qué se comprime, qué se estira y qué roza en
 * cada momento. Es una ilustración de la anatomía general, con medidas de un adulto medio: enseña qué cambia de una forma
 * de hacerlo a otra, no lo que pasa en una articulación concreta.
 */
export type NombreRegion = 'hombro' | 'hombro-arriba' | 'rodilla' | 'cadera' | 'rodilla-frente' | 'muneca' | 'muneca-lado' | 'codo' | 'tobillo' | 'tobillo-frente' | 'arco';

export interface Efecto {
  id: string;
  t: 'comprime' | 'estira' | 'roza' | 'tira';
  en: Vec;
  /** Dirección en la que aprieta, tira o resbala (radianes). */
  dir: number;
  r: number;
  /** De 0 a 1. */
  fuerza: number;
}

export interface Region {
  formas: FormaHueso[];
  efectos: Efecto[];
  /** Centro del zoom y giro de la cámara (radianes): la muñeca se mira siempre con el antebrazo tumbado. */
  camara: { c: Vec; g: number; r: number; /** Dónde va la lupa sobre el cuerpo, si el zoom se mira desde otro lado. */ en?: Vec };
  /** Grupos de la silueta que se transparentan. */
  piel: string[];
}

/** Lo que no se ve en el esqueleto 2D: giros fuera del plano del dibujo. */
export interface ContextoRX {
  /** Giro del brazo: 1 = pulgar hacia arriba, −1 = hacia abajo. */
  pulgar?: number;
  /** Cuánto se cierra la rodilla hacia dentro y cuánto está doblada (0–1), en la vista de frente. */
  cierre?: number;
  flexionada?: number;
  /** Giro del brazo sobre su eje, en grados: 0 = antebrazo al frente, positivo = hacia fuera. */
  rotacion?: number;
  /** Rodilla con el pie empujando una superficie (prensa, sentadilla): la presión de la rótula sube al doblar, no al estirar. */
  cerrada?: boolean;
  /** Cuánto se separa el codo del costado (0–1). */
  separa?: number;
  /** Brazo levantado a los lados, visto desde arriba: grados que queda por detrás (+) o por delante (−) de la línea de los hombros. */
  brazoAtras?: number;
  /** Muñeca de lado: 1 = palma hacia arriba con el antebrazo al frente, −1 = palma hacia abajo. */
  palma?: 1 | -1;
  /** Con qué brusquedad se frena el peso al estirar el codo (0–1). */
  tiron?: number;
  /** Mano apoyada con la palma abierta, en vez de cerrada sobre un mango. */
  abierta?: boolean;
  /** Rodilla de lado: enseña la tela que la cierra por detrás, para ver qué pasa si se va más allá de recta. */
  bloqueo?: boolean;
  /** Pie corto: cuánto sube el arco y cuánto se encogen los dedos (0–1). */
  arco?: number;
  garra?: number;
}


// ---------- Hombro, de frente ----------

/**
 * El centro de la cabeza del húmero es el hombro del esqueleto. La escápula gira lo que dice el ritmo escapulohumeral y el
 * acromion queda a 1 cm de la cabeza, que es lo que mide de media ese espacio con el brazo abajo.
 */
function hombro(e: Esqueleto, x: ContextoRX): Region {
  const L = new Lamina();
  const J = e.hombro[0];
  const sube = e.escapula[0].sube;
  const a = ang(J, e.brazos[0].articulacion) + Math.PI / 2;
  const giro = e.escapula[0].giro * RAD;
  const H = marco(J, a), E = marco(J, giro);
  const reposo: Vec = [e.base[0] + 17, e.base[1]];
  const T = marco(reposo, 0);
  // Costillas, al fondo.
  for (let i = 0; i < 5; i++) {
    const y = -1.5 - i * 3.1;
    L.pon(`costilla-${i}`, 'linea', T, [[-17, y + 1.6], [-13, y + 1.9], [-9.4, y + 0.9], [-7.4 + i * 0.35, y - 1], [-7.2 + i * 0.3, y - 2.6]], { tenue: true });
    L.pon(`costilla-b${i}`, 'linea', T, [[-17, y + 0.6], [-13, y + 0.9], [-9.8, y - 0.1], [-8.2 + i * 0.35, y - 1.6], [-7.9 + i * 0.3, y - 2.8]], { tenue: true });
  }
  L.pon('escapula', 'hueso', E, '-2.35,1.95 -2.55,1.05 -2.66,0 -2.5,-1 -2.1,-1.75 -3.1,-2.7 -4.2,-5 -5.4,-8 -6.5,-11 -7.6,-12.3 -8.5,-11.2 -9.3,-7 -9.9,-2.5 -9.8,0.8 -9.1,3 -8.3,3.7 -6.4,3 -4.6,2.2 -3.4,2.2', { tenue: true });
  L.pon('espina-escapula', 'linea', E, '-9.7,0.6 -7.4,1.6 -5,2.5 -2.8,3.3');
  // Deltoides: del borde del acromion al húmero, haciendo vientre por fuera.
  const o = E([3.5, 3.4]), ins = H([2.6, -11.5]);
  const mitad = marco(J, a * 0.62);
  L.pon('deltoides', 'musculo', mundo, [E([0.6, 4.3]), o, mitad([5.6, 0.8]), H([5.1, -4.6]), H([3.7, -9]), ins, H([2.7, -7]), H([3.3, -2]), E([2.6, 3.2])]);
  L.pon('supraespinoso', 'musculo', E, '-9.2,1.8 -7.6,3.2 -5,3.7 -2.6,3.3 -1.5,2.9 -1.8,2.45 -3.6,2.5 -6,1.7 -8.4,0.9');
  L.pon('humero', 'hueso', H, [...arco(2.35, 70, 236, 12), ...P('-0.9,-2.6 0.1,-3.9 0.45,-7 0.2,-14 -0.4,-22 1.9,-22 2.4,-14 2.8,-7 3,-4 3.4,-1.7 3.35,-0.3 2.8,1 1.9,1.75 1.2,2')]);
  // El surco del bíceps se ve más hacia fuera con el pulgar arriba y más hacia dentro con el pulgar abajo.
  const rot = x.pulgar ?? 0;
  L.pon('surco', 'linea', H, [[1.35 + rot * 0.55, 1.3], [1.2 + rot * 0.6, -0.6], [1.4 + rot * 0.35, -3.6]]);
  L.pon('cuello-humero', 'linea', H, '1.2,2 1.5,0.4 0.7,-1.4 -0.8,-2.3');
  L.pon('cartilago-humero', 'cartilago', H, arco(2.43, 82, 225, 10), { g: 0.22 });
  L.pon('cartilago-glenoides', 'cartilago', E, arco(2.62, 146, 214, 6), { g: 0.2 });
  // Tendón del supraespinoso: rodea la cabeza y se clava en el troquíter, que sube con el brazo.
  const troquiter = 34 * RAD + a;
  const arranca = Math.max(128 * RAD + giro, troquiter + 16 * RAD);
  const vuelve = Array.from({ length: 9 }, (_, i) => { const g = arranca + ((troquiter - arranca) * i) / 8; const q = polar(2.72 + 0.1 * Math.sin((Math.PI * i) / 8), g); return [J[0] + q[0], J[1] + q[1]] as Vec; });
  L.pon('tendon-supraespinoso', 'tendon', mundo, [E([-3.4, 3.1]), E([-2.4, 2.75]), ...vuelve], { g: 0.55 });
  L.pon('bolsa', 'bolsa', E, arco(3.12, 118, 38, 8), { g: 0.2 });
  const AC = E([-1.6, 4.3]);
  const Est: Vec = [e.base[0] + 2, e.base[1] - 0.6];
  const cl = Math.hypot(AC[0] - Est[0], AC[1] - Est[1]), C = marco(Est, ang(Est, AC));
  L.pon('clavicula', 'hueso', C, [[-0.6, 0.9], [2, 0.75], [cl * 0.35, 0.75], [cl * 0.7, 0.25], [cl - 0.4, 0.65], [cl + 0.3, 0.2], [cl - 0.2, -0.5], [cl * 0.7, -0.75], [cl * 0.35, -0.3], [2, -0.6], [-0.6, -0.9], [-1.1, 0]]);
  L.pon('acromion', 'hueso', E, '-1.9,3.35 -1.5,4.2 0.4,4.55 2.3,4.3 3.6,3.75 3.95,3.25 3.4,3 1.8,3.3 0.2,3.42 -1.1,3.25');
  L.pon('coracoides', 'hueso', E, '-3.8,1.9 -4,3 -3.1,3.4 -1.9,2.5 -1.25,1.4 -1.6,0.85 -2.3,1.5 -3,1.8', { tenue: true });

  const elevacion = (a / RAD);
  // Con el brazo entre 30° y 90° el tendón pasa lo más cerca del acromion (Lawrence y otros, 2017).
  const cerca = campana(elevacion, 58, 30) * S(elevacion, 8, 26);
  const roce = E(polar(3.05, 72 * RAD));
  // Lo que el hombro sube de más, aparte de lo que acompaña al brazo; y si el brazo está por encima de la cabeza.
  const extra = sube - e.escapula[0].giro * 0.09, arriba = S(elevacion, 110, 160);
  const saco = marco(J, -72 * RAD)([2.75, 0]);
  const efectos: Efecto[] = [
    { id: 'pasa', t: 'roza', en: roce, dir: 162 * RAD + giro, r: 1.5, fuerza: cerca },
    { id: 'tendon', t: 'estira', en: vuelve[3], dir: arranca - 0.55 + Math.PI / 2, r: 1.9, fuerza: Math.sin(tope(elevacion / 90) * (Math.PI / 2)) * 0.75 * (1 - arriba) },
    { id: 'encoge', t: 'comprime', en: C([cl * 0.42, 2.6]), dir: Math.PI / 2, r: 2.2, fuerza: tope((extra - 1.8) / 3) * (1 - arriba) },
    { id: 'capsula', t: 'estira', en: saco, dir: 18 * RAD, r: 1.8, fuerza: arriba * tope(0.38 + extra * 0.18) },
    { id: 'baja', t: 'tira', en: E([-5.6, -5.6]), dir: 68 * RAD + giro, r: 2.6, fuerza: arriba * tope(0.2 - extra * 0.24) },
  ];
  if (arriba > 0) {
    // Parte baja de la cápsula: con el brazo arriba deja de estar plegada y sostiene parte del peso.
    const g0 = ang(J, E([-2.5, -1.9])), g1 = ang(J, H([-1.5, -2.3]));
    const da = ((g1 - g0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    L.pon('capsula-baja', 'ligamento', mundo, [E([-2.7, -2]), ...Array.from({ length: 8 }, (_, i): Vec => { const q = polar(2.72, g0 + da * (0.12 + (0.88 * i) / 7)); return [J[0] + q[0], J[1] + q[1]]; })], { g: 0.5 });
  } else L.pon('capsula-baja', 'ligamento', mundo, [E([-2.5, -1.9]), H([-1.4, -3.6]), H([-0.6, -2.6])], { g: 0.4 });
  return { formas: L.formas, efectos, camara: { c: [reposo[0] - 1.8, reposo[1] + 1.4], g: 0, r: 13 }, piel: ['tronco', 'brazo0'] };
}

// ---------- Hombro, desde arriba ----------

/**
 * El mismo corte con el brazo levantado a los lados (press, aperturas): el húmero sale hacia fuera y se ve entero. Cuando el
 * codo pasa por detrás de la línea de los hombros, la cabeza empuja hacia delante y la cápsula de ese lado se tensa.
 */
function hombroAbierto(e: Esqueleto, atras: number): Region {
  const L = new Lamina();
  // El omóplato acompaña: se junta con la columna cuando el brazo va atrás y se separa cuando va delante.
  const E0 = marco([-1.2 * S(atras, -60, 20), 0], (-30 - 14 * S(-atras, 0, 70)) * RAD);
  const empuja = 0.55 * S(atras, 4, 34), O = E0([0, 0]), C: Vec = [O[0] + 0.2 * empuja, O[1] - empuja];
  const H = marco(C, atras * RAD), E = E0;
  for (let i = 0; i < 3; i++) L.pon(`torax-${i}`, 'linea', mundo, arco(10.2 - i * 0.9, 65, -75, 12, [-15.5, -2.5]), { tenue: true });
  L.pon('escapula', 'hueso', E, '-2.62,1.5 -2.95,0.7 -3.05,0 -2.95,-0.7 -2.62,-1.5 -3.6,-1.6 -4.6,-0.9 -7,-0.55 -11.6,-0.45 -12.6,0 -11.6,0.35 -7,0.5 -4.6,0.9 -3.6,1.6');
  L.pon('coracoides', 'hueso', E, '-3.6,-1.5 -4.4,-1.2 -4,-3.2 -2.6,-4.3 -1.7,-4.2 -2,-3.5 -3,-2.8', { tenue: true });
  L.pon('humero', 'hueso', H, [...arco(2.35, 62, 298, 16), [2.4, -1.75], [4.4, -1.25], [9, -1.05], [16, -1.05], [16, 1.05], [9, 1.05], [4.4, 1.3], [2.4, 2]]);
  L.pon('cartilago-humero', 'cartilago', H, arco(2.44, 100, 262, 12), { g: 0.22 });
  L.pon('cartilago-glenoides', 'cartilago', E, arco(2.72, 150, 210, 6), { g: 0.24 });
  // Pecho por delante y deltoides de atrás por la espalda.
  const pecho = S(-atras, -20, 60);
  L.pon('pectoral', 'musculo', mundo, [[-14, -9.6], [-7, -8.4], E([-1.4, -5.2]), H([4.6, -1.5]), H([6.2, -1.2]), H([3, -2.9 - 0.8 * pecho]), [-5, -10.6 - 0.5 * pecho], [-13, -11.4]]);
  const m = (a: Vec, b: Vec, k: number, sale: number): Vec => {
    const v: Vec = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(v[0], v[1]) || 1;
    return [a[0] + v[0] * k - (v[1] / l) * sale, a[1] + v[1] * k + (v[0] / l) * sale];
  };
  const i0 = E([-7, 0.9]), i1 = H([9.4, 1.1]), gordo = 1 + 0.35 * S(atras, -60, 20), abraza = 1 + 1.6 * S(-atras, 0, 70);
  L.pon('deltoides-atras', 'musculo', mundo, [i0, m(i0, i1, 0.3, 1.9 * abraza), m(i0, i1, 0.52, 1.7 * abraza), i1, m(i0, i1, 0.62, 1.7 * abraza + 1.6 * gordo), m(i0, i1, 0.28, 1.9 * abraza + 1.6 * gordo)]);
  L.pon('capsula-delante', 'ligamento', mundo, [E([-2.7, -1.75]), E([-1.7, -2.75]), H([0.4, -2.8]), H([2.3, -2.1])], { g: 0.36 });
  L.pon('capsula-detras', 'ligamento', mundo, [E([-2.7, 1.75]), E([-1.6, 2.7]), H([0.4, 2.75]), H([2.3, 2.1])], { g: 0.3 });
  const p = (a: Vec, b: Vec): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const delante = p(E([-1.7, -2.75]), H([0.4, -2.9]));
  const efectos: Efecto[] = [
    { id: 'delante', t: 'estira', en: delante, dir: ang(E([-2.7, -1.75]), H([2.3, -2.1])), r: 1.9, fuerza: 0.1 + 0.85 * S(atras, 0, 34) },
    { id: 'pecho', t: 'tira', en: [-4.4, -8.4], dir: 24 * RAD, r: 2.1, fuerza: 0.25 + 0.6 * pecho },
    { id: 'posterior', t: 'tira', en: H([4.4, 3.2]), dir: 158 * RAD, r: 1.9, fuerza: 0.25 + 0.65 * S(atras, -70, 0) },
  ];
  return { formas: L.formas, efectos, camara: { c: [-1.2, -1.6], g: 0, r: 13, en: [e.hombro[0][0], e.hombro[0][1]] }, piel: [] };
}

/**
 * Corte del hombro mirado desde arriba: el pecho queda abajo y la espalda arriba, como si te asomaras por encima de quien
 * tienes de frente. Así se ve girar el húmero: el infraespinoso tira por detrás y el subescapular cede por delante. El
 * omóplato apunta unos 30° hacia delante.
 */
function hombroArriba(e: Esqueleto, x: ContextoRX): Region {
  const L = new Lamina();
  if (x.brazoAtras !== undefined) return hombroAbierto(e, x.brazoAtras);
  const rot = x.rotacion ?? 0, separa = x.separa ?? 0;
  const E = marco([0, 0], -30 * RAD), H = marco([0, 0], rot * RAD);
  const EN = (g: number, r: number): Vec => polar(r, g * RAD);
  // Costillas y columna de fondo.
  for (let i = 0; i < 3; i++) L.pon(`torax-${i}`, 'linea', mundo, arco(10.2 - i * 0.9, 65, -75, 12, [-15.5, -2.5]), { tenue: true });
  // Antebrazo, que sale hacia delante desde el codo, justo debajo del hombro.
  const w = 1 - 0.12 * separa;
  L.pon('antebrazo', 'mango', H, [[-2.5, 0.5], [-2.6, -5], [-2.1, -15], [2.1, -15], [2.7, -5], [2.6, 0.5]].map(([a, b]): Vec => [a * w, b]));
  L.pon('cubito', 'hueso', H, [[-1.5, 0], [-1.6, -4], [-1.3, -15], [-0.3, -15], [-0.4, -4], [-0.4, 0]], { tenue: true });
  L.pon('radio', 'hueso', H, [[0.5, -1.4], [0.6, -5], [0.4, -15], [1.5, -15], [1.7, -5], [1.6, -1.4]], { tenue: true });
  // Omóplato: cavidad, cuello, lámina, y la coracoides por delante.
  L.pon('escapula', 'hueso', E, '-2.62,1.5 -2.95,0.7 -3.05,0 -2.95,-0.7 -2.62,-1.5 -3.6,-1.6 -4.6,-0.9 -7,-0.55 -11.6,-0.45 -12.6,0 -11.6,0.35 -7,0.5 -4.6,0.9 -3.6,1.6');
  L.pon('espina-escapula', 'hueso', E, '-5,0.8 -6.5,0.5 -9,0.5 -7.2,2.6 -4.4,4.5 -2.6,5.1 -2.9,4.2 -4.6,3.1', { tenue: true });
  L.pon('coracoides', 'hueso', E, '-3.6,-1.5 -4.4,-1.2 -4,-3.2 -2.6,-4.3 -1.7,-4.2 -2,-3.5 -3,-2.8', { tenue: true });
  // Deltoides, por fuera, de delante a atrás.
  L.pon('deltoides', 'musculo', mundo, [...arco(5.3 + 0.35 * separa, 112, -78, 14), ...arco(3.9, -78, 112, 14)]);
  // Húmero: cabeza redonda mirando hacia dentro y atrás; troquíter por fuera y troquín por delante, con el surco en medio.
  L.pon('humero', 'hueso', H, [...arco(2.35, 48, 246, 14), EN(-108, 2.75), EN(-98, 3.05), EN(-88, 3), EN(-80, 2.45), EN(-72, 2.45), EN(-62, 3.05), EN(-40, 3.25), EN(-12, 3.2), EN(14, 3), EN(32, 2.65)]);
  L.pon('cartilago-humero', 'cartilago', H, arco(2.44, 62, 232, 12), { g: 0.22 });
  L.pon('cartilago-glenoides', 'cartilago', E, arco(2.72, 150, 210, 6), { g: 0.24 });
  // Infraespinoso: de la espalda del omóplato al troquíter, abrazando la cabeza por detrás.
  const tq = 14 + rot, tn = -96 + rot;
  const desdeAtras = Math.max(128, tq + 14);
  const infra = Array.from({ length: 9 }, (_, i) => EN(desdeAtras + ((tq - desdeAtras) * i) / 8, 2.95 + 0.12 * Math.sin((Math.PI * i) / 8)));
  const gordo = 0.55 * tope((rot + 40) / 90);
  L.pon('infraespinoso', 'musculo', mundo, [E([-11.6, 0.6]), E([-8.4, 1.9 + gordo]), E([-5, 2.6 + gordo]), EN(112, 3.7), EN(100, 3.3), EN(122, 2.75), E([-4, 1.75]), E([-6, 0.8])]);
  L.pon('tendon-infraespinoso', 'tendon', mundo, [E([-5, 2]), E([-3.6, 2.15]), ...infra], { g: 0.6 });
  // Subescapular, por delante.
  const desdeDelante = Math.min(-150, tn - 12);
  const sub = Array.from({ length: 9 }, (_, i) => EN(desdeDelante + ((tn - desdeDelante) * i) / 8, 2.95));
  L.pon('subescapular', 'musculo', mundo, [E([-11.4, -0.7]), E([-8, -2.1]), E([-4.8, -2.4]), EN(-140, 3.6), EN(-128, 3.3), EN(-150, 2.75), E([-4.2, -1.7]), E([-7, -0.8])]);
  L.pon('tendon-subescapular', 'tendon', mundo, [E([-4.8, -1.9]), ...sub], { g: 0.5 });
  L.pon('capsula-delante', 'ligamento', mundo, [E([-2.7, -1.75]), ...Array.from({ length: 7 }, (_, i) => EN(-172 + ((tn - 6 + 172) * i) / 6, 2.62))], { g: 0.3 });
  const final = S(rot, 28, 62), avance = tope((rot + 45) / 90);
  const efectos: Efecto[] = [
    { id: 'infra', t: 'tira', en: E([-6.4, 1.9]), dir: 158 * RAD, r: 1.9, fuerza: 0.3 + 0.55 * avance - 0.25 * separa },
    { id: 'deltoides', t: 'tira', en: EN(72, 4.7), dir: 162 * RAD, r: 1.8, fuerza: separa * (0.35 + 0.55 * avance) },
    { id: 'delante', t: 'estira', en: EN((desdeDelante + tn) / 2, 3.1), dir: ((desdeDelante + tn) / 2 + 90) * RAD, r: 1.8, fuerza: 0.1 + 0.8 * final },
  ];
  return { formas: L.formas, efectos, camara: { c: [-2.6, -1.2], g: 0, r: 11.5, en: [e.hombro[0][0], e.hombro[0][1]] }, piel: [] };
}

// ---------- Cadera y zona lumbar, de lado ----------

/** Vértebras lumbares en el marco del tronco (x hacia delante, y hacia arriba desde la cadera): centro y giro en grados. */
const LUMBARES: Array<[number, number, number]> = [[-4.5, 9.8, -19], [-3.6, 13.3, -10], [-3.3, 16.9, -1], [-3.6, 20.5, 7], [-4.4, 24, 11], [-5.4, 27.4, 13]];

/**
 * El centro es la cabeza del fémur. La pelvis gira lo que dice `pv` y las vértebras la siguen cada vez menos, como el tronco
 * del dibujo; el psoas va de las vértebras al fémur pasando por delante de la pelvis, y las carillas quedan detrás.
 */
function caderaLado(e: Esqueleto): Region {
  const L = new Lamina();
  const J = e.cadera[0];
  const tronco = ang(e.columna[0], e.columna[2]) - Math.PI / 2;
  const muslo = ang(J, e.piernas[0].articulacion) + Math.PI / 2;
  const T = marco(J, tronco), F = marco(J, muslo);
  const recta = marco(J, tronco);
  // Un punto del tronco sigue la curva de la columna y la inclinación de la pelvis.
  const largo = Math.hypot(e.columna[2][0] - J[0], e.columna[2][1] - J[1]);
  const enTorso = ([x, y]: Vec): Vec => {
    const k = tope(y / largo), a = enColumna(e, k), b = recta([0, y]);
    return conPelvis(e, [T([x, y])[0] + a[0] - b[0], T([x, y])[1] + a[1] - b[1]], y);
  };
  const pel = (e.pelvis ?? 0) * RAD, PV = marco(J, tronco + pel);
  L.pon('sacro', 'hueso', PV, '-3.7,6.3 -6.7,8.5 -8.5,7.9 -10.4,4.4 -11.1,0.8 -10.2,-2.6 -9.5,-2.3 -9.6,0.5 -8.4,3 -6.2,4.9');
  L.pon('pelvis', 'hueso', PV, '4.6,8.4 3.4,11.6 0,13.4 -4.2,13 -7.6,10.4 -8.2,8 -6.6,6.6 -4.6,5.6 -3.4,3.2 -3.8,0.6 -4.4,-1.6 -3.9,-4.6 -3,-6.2 -1.6,-5.6 -0.6,-3.4 2,-3.2 4.6,-3.4 6.2,-2 6,-0.2 4.2,1.2 3,2.9 3.7,4.4 4.1,6.4');
  L.pon('agujero-pelvis', 'linea', PV, '-1.6,-3.2 0.4,-2.8 2.6,-2.6 3.6,-1.8 2.2,-0.9');
  L.pon('gluteo', 'musculo', mundo, [PV([-7.8, 10.4]), PV([-10.6, 6]), PV([-12, 1]), marco(J, muslo + vuelta(tronco + pel - muslo) / 2)([-10.4, -4.6]), F([-6, -11]), F([-2.4, -13]), F([-2.6, -8]), PV([-5.4, -2]), PV([-6.4, 5])]);
  const vert = LUMBARES.map(([x, y, g]) => {
    const c = enTorso([x, y]), p = enTorso([x, y + 1]), q = enTorso([x, y - 1]);
    return { c, V: marco(c, ang(q, p) - Math.PI / 2 + g * RAD) };
  });
  vert.forEach(({ V }, i) => {
    L.pon(`carilla-${i}`, 'hueso', V, '-1.7,0.7 -2.6,1.9 -3.3,1.7 -3.1,0.5 -5.6,-0.2 -5.8,-1.4 -3.6,-1.2 -3.3,-2 -2.7,-1.9 -2.4,-0.6 -1.7,-0.4', { tenue: true });
    L.pon(`vertebra-${i}`, 'hueso', V, '-1.75,1.35 0,1.2 1.75,1.4 1.55,0 1.8,-1.4 0,-1.2 -1.75,-1.35 -1.55,0');
    if (i > 0) {
      const a = vert[i - 1].V, d: Vec[] = [a([-1.6, 1.5]), a([1.65, 1.55]), V([1.65, -1.55]), V([-1.6, -1.5])];
      L.pon(`disco-${i}`, 'menisco', mundo, d);
    }
  });
  L.pon('disco-0', 'menisco', mundo, [vert[0].V([-1.6, -1.5]), vert[0].V([1.65, -1.55]), PV([-3.9, 6.5]), PV([-6.6, 8.5])]);
  // Psoas ilíaco: de las lumbares, por delante del borde de la pelvis, hasta el fémur.
  const borde = PV([4.7, 2.6]);
  L.pon('psoas', 'musculo', mundo, [vert[4].V([1.7, 0]), vert[2].V([2.4, 0]), vert[0].V([3.6, 0]), PV([4.9, 5.4]), [borde[0], borde[1]], F([2.6, -4]), F([0.4, -7]), F([-0.4, -5.6]), F([1, -2.4]), PV([3, 3]), vert[0].V([1.6, 0.4]), vert[2].V([1.4, 0])]);
  L.pon('femur', 'hueso', F, '1.2,1.9 -0.4,2.4 -2,1.4 -2.8,-0.4 -3.2,-2.2 -2.6,-4.4 -1.7,-7 -1.3,-13 -1.2,-24 1.6,-24 1.7,-13 1.5,-7 1.4,-4.6 0.9,-3.4 2,-2 2.4,-0.2');
  L.pon('cabeza-femur', 'linea', F, arco(2.35, 0, 350, 16));
  L.pon('tendon-psoas', 'tendon', mundo, [PV([4.2, 4.4]), borde, F([2.4, -3.4]), F([0.2, -6.4])], { g: 0.6 });
  L.pon('recto', 'tendon', mundo, [PV([4, 5]), F([4.6, -4]), F([4.9, -12]), F([4.6, -24])], { g: 0.5 });

  // Extensión de la cadera respecto de la pelvis, y cuánto se arquea la zona lumbar respecto de su curva natural.
  const extension = vuelta(tronco + pel - muslo) / RAD;
  const arqueo = -(e.pelvis ?? 0) - 0.6 * e.curva;
  // Lo contrario: cuánto se redondea, que cierra los discos por delante y estira lo que hay detrás.
  const redondeo = (e.pelvis ?? 0) + 0.6 * e.curva;
  const tension = S(extension, -12, 34), atras = vert[1].V([-3.4, -1.9]);
  const efectos: Efecto[] = [
    { id: 'psoas', t: 'estira', en: PV([4.6, 1.4]), dir: ang(F([1.4, -5]), PV([4.4, 6])), r: 2.4, fuerza: tension },
    { id: 'lumbar', t: 'comprime', en: atras, dir: ang(vert[0].c, vert[2].c), r: 2.1, fuerza: tope((arqueo + 2) / 30) },
    { id: 'disco', t: 'comprime', en: vert[1].V([1.2, -1.45]), dir: ang(vert[0].c, vert[2].c), r: 1.9, fuerza: 0.9 * S(redondeo, 10, 38) },
    { id: 'detras', t: 'estira', en: vert[2].V([-4.6, 0.6]), dir: ang(vert[0].c, vert[4].c), r: 2.6, fuerza: 0.9 * S(redondeo, 8, 34) },
    { id: 'gluteo', t: 'tira', en: F([-6.6, -3.4]), dir: ang(F([-3, -11]), PV([-9, 6])), r: 2.6, fuerza: tope(0.15 + (e.pelvis ?? 0) / 22) },
  ];
  return { formas: L.formas, efectos, camara: { c: T([-1.4, 7]), g: 0, r: 19 }, piel: ['tronco', 'pierna0'] };
}

// ---------- Rodilla, de lado ----------

/** Contorno del fémur por delante y por debajo, en polares desde el centro de la rodilla (grados, cm). */
const TROCLEA: Array<[number, number]> = [[-110, 3.3], [-97, 3.24], [-59, 3.16], [-23, 3.3], [9, 3.76], [35, 4.58], [55, 5.4], [70, 7.2]];
const radioFemur = (g: number): number => {
  const q = TROCLEA;
  if (g <= q[0][0]) return q[0][1];
  for (let i = 1; i < q.length; i++) if (g <= q[i][0]) return q[i - 1][1] + ((q[i][1] - q[i - 1][1]) * (g - q[i - 1][0])) / (q[i][0] - q[i - 1][0]);
  return q[q.length - 1][1];
};

/** Flexión de la rodilla cercana (grados): 0 = estirada. */
export const flexionRodilla = (e: Esqueleto): number => {
  const p = e.piernas[0];
  return Math.abs(vuelta(ang(p.articulacion, p.extremo) - ang(e.cadera[0], p.articulacion))) / RAD;
};

/** Cuánto pasa de recta la rodilla cercana, hacia atrás (grados): 0 si está recta o doblada. */
export const rodillaPasada = (e: Esqueleto): number => {
  const p = e.piernas[0];
  return Math.max(0, vuelta(ang(p.articulacion, p.extremo) - ang(e.cadera[0], p.articulacion)) / RAD);
};

/**
 * Presión media en la articulación de la rótula (MPa) en la extensión de rodilla en máquina y en la sentadilla sin peso, por grados de
 * flexión: Powers y otros, 2014 (tabla del artículo).
 */
export const PRESION_EXTENSION: Array<[number, number]> = [[0, 8.4], [15, 5.6], [30, 4.7], [45, 4.2], [60, 3.6], [75, 2.6], [90, 0.5]];
export const PRESION_SENTADILLA: Array<[number, number]> = [[0, 0.3], [15, 0.9], [30, 1.9], [45, 3.9], [60, 6.7], [75, 10.5], [90, 12.3]];
export function enTabla(t: Array<[number, number]>, x: number): number {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (x - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
  return t[t.length - 1][1];
}

function rodilla(e: Esqueleto, x: ContextoRX): Region {
  const L = new Lamina();
  const R = e.piernas[0].articulacion;
  const F = marco(R, ang(e.cadera[0], R) + Math.PI / 2), B = marco(R, ang(R, e.piernas[0].extremo) + Math.PI / 2);
  const pasada = rodillaPasada(e), flex = pasada > 0 ? 0 : flexionRodilla(e);
  // La rótula cuelga del tendón rotuliano, que no se alarga: resbala por la tróclea hasta que la distancia cuadra.
  const tub = B([3.95, -6.4]);
  const enTroclea = (g: number): { c: Vec; eje: number } => {
    const r = radioFemur(g) + 1.22;
    const p0 = polar(radioFemur(g - 6) + 1.22, (g - 6) * RAD), p1 = polar(radioFemur(g + 6) + 1.22, (g + 6) * RAD);
    return { c: polar(r, g * RAD), eje: ang(p0, p1) - Math.PI / 2 };
  };
  const polo = (g: number): Vec => { const { c, eje } = enTroclea(g); return F(marco(c, eje)([0.15, -2.15])); };
  let lo = -95, hi = 40;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, p = polo(m); if (Math.hypot(p[0] - tub[0], p[1] - tub[1]) > 4.7) hi = m; else lo = m; }
  const g = (lo + hi) / 2;
  const { c, eje } = enTroclea(g);
  const K: Marco = (p) => F(marco(c, eje)(p));

  // Cuádriceps y su tendón, que en flexión se apoya sobre la tróclea.
  const cubre: Vec[] = [];
  for (let q = g + 34; q < 62; q += 12) cubre.push(polar(radioFemur(q) + 0.55, q * RAD));
  const tendon: Vec[] = [K([0, 2]), ...cubre.map(F), F([3.5, 7.5]), F([3.5, 11]), F([3.7, 16])];
  L.pon('cuadriceps', 'musculo', F, '3.1,9 3.7,8.4 4.7,12 6.6,17 7.4,24 2.4,24 2.6,14');
  L.pon('gemelo', 'musculo', B, '-3.6,1 -4.8,-2 -5.6,-7 -5.8,-14 -3.4,-14 -2.8,-7 -3,-2');
  L.pon('isquios', 'musculo', F, '-2.2,8 -4.2,5 -5.2,9 -6.4,16 -6.8,24 -1.8,24 -1.6,14');
  L.pon('tendon-cuadriceps', 'tendon', mundo, tendon, { g: 0.62 });
  L.pon('femur', 'hueso', F, '2.3,26 2.25,14 2.4,8.5 3,5 3.72,2.75 3.72,0.6 3.05,-1.3 1.65,-2.72 -0.4,-3.2 -2.5,-2.75 -3.9,-1.25 -4.05,0.9 -3.1,2.9 -1.7,4.7 -1.05,8 -0.95,15 -1,26');
  L.pon('blumensaat', 'linea', F, '-3,2.6 -0.8,0.9 1.4,-0.5 2.4,-1');
  L.pon('perone', 'hueso', B, '-3.7,-5.3 -2.8,-4.7 -1.8,-5.2 -1.5,-6.4 -2,-9 -1.9,-16 -1.8,-26 -3,-26 -3.1,-16 -3.1,-9 -3.8,-6.8', { tenue: true });
  L.pon('tibia', 'hueso', B, '-3.8,-4 -3.4,-3.62 -1,-3.75 1,-3.75 3.1,-3.6 3.6,-4.1 3.45,-5.2 3.95,-6.4 3.6,-7.9 2.7,-11 2.2,-18 2,-26 -1,-26 -1.2,-18 -1.5,-12 -2.4,-7.6 -3.6,-5.4');
  L.pon('menisco-delante', 'menisco', B, '3.25,-3.5 3.2,-2.5 2.5,-2.75 1.6,-3.5');
  L.pon('menisco-detras', 'menisco', B, '-3.5,-3.5 -3.6,-2.4 -2.6,-2.85 -1.6,-3.55');
  L.pon('cartilago-femur', 'cartilago', F, Array.from({ length: 14 }, (_, i) => { const q = 48 - i * 12; return polar(radioFemur(q) + 0.06, q * RAD); }), { g: 0.26 });
  L.pon('cartilago-tibia', 'cartilago', B, '-3,-3.6 -1,-3.68 1,-3.68 2.8,-3.52', { g: 0.2 });
  if (x.bloqueo) L.pon('capsula', 'ligamento', mundo, [F([-3.2, 3.6]), F([-4.5, 0.6]), ...(flex < 20 ? [B([-4.6, -1.8])] : []), B([-3.7, -4.6])], { g: 0.62 });
  L.pon('grasa', 'bolsa', mundo, [K([-0.7, -2.2]), B([3.3, -2.4]), B([3.2, -4.2])], { g: 0.9 });
  L.pon('tendon-rotuliano', 'tendon', mundo, [K([0.15, -2]), ...[0.5].map((t): Vec => { const p = K([0.15, -2]); return [p[0] + (tub[0] - p[0]) * t, p[1] + (tub[1] - p[1]) * t]; }), tub], { g: 0.6 });
  L.pon('rotula', 'hueso', K, '-0.95,1.35 -0.4,2.05 0.6,1.95 1.15,0.9 1.1,-0.6 0.55,-1.75 0.1,-2.25 -0.35,-1.7 -0.75,-0.9 -1,0.2');
  L.pon('cartilago-rotula', 'cartilago', K, '-0.8,1.4 -1,0.4 -0.86,-0.7 -0.45,-1.5', { g: 0.26 });

  // El contacto empieza por la parte baja de la rótula y sube con la flexión.
  const donde = -1.25 + 2.3 * S(flex, 15, 90);
  const presion = x.cerrada ? enTabla(PRESION_SENTADILLA, flex) / 13 : enTabla(PRESION_EXTENSION, flex) / 8.4;
  const efectos: Efecto[] = [
    { id: 'rotula', t: 'comprime', en: K([-1.05, donde]), dir: ang(K([0, donde]), K([-1, donde])), r: 1.35 + 0.5 * S(flex, 0, 60), fuerza: presion },
    { id: 'rotuliano', t: 'estira', en: [(K([0.15, -2])[0] + tub[0]) / 2, (K([0.15, -2])[1] + tub[1]) / 2], dir: ang(tub, K([0.15, -2])), r: 2.3, fuerza: x.cerrada ? 0.15 + 0.65 * tope(flex / 100) : 0.25 + 0.6 * (1 - tope(flex / 90)) },
    { id: 'detras', t: 'estira', en: B([-4.6, -1.2]), dir: ang(B([-3.7, -4.6]), F([-3.2, 3.6])), r: 2.6, fuerza: x.bloqueo ? 0.12 + 0.78 * S(pasada, 2, 16) : 0 },
    { id: 'delante', t: 'comprime', en: B([2.3, -3.2]), dir: ang(R, e.piernas[0].extremo) + Math.PI, r: 1.6, fuerza: x.bloqueo ? 0.14 + 0.7 * S(pasada, 2, 16) : 0 },
    { id: 'desliza', t: 'roza', en: K([-2.1, 0.2]), dir: ang(K([0, 0]), K([0, 1])), r: 1.4, fuerza: 0 },
  ];
  return { formas: L.formas, efectos: efectos.filter((x) => x.fuerza > 0), camara: { c: [R[0] + 0.6, R[1] - 0.6], g: 0, r: 11 }, piel: ['pierna0'] };
}

// ---------- Rodilla, de frente ----------

/** Cuánto se cierra la rodilla de apoyo hacia dentro (grados), respecto de la línea cadera-tobillo; negativo si se abre. */
export const valgo = (e: Esqueleto): number => {
  const p = e.piernas[0];
  return vuelta(ang(p.extremo, p.articulacion) - ang(p.articulacion, e.cadera[0])) / RAD * -1;
};

function rodillaFrente(e: Esqueleto, x: ContextoRX): Region {
  const L = new Lamina();
  const R = e.piernas[0].articulacion;
  const gt = ang(R, e.piernas[0].extremo) + Math.PI / 2;
  // En cuclillas el muslo apunta hacia quien mira y se ve corto: su inclinación en el papel exagera la de verdad.
  const TOPE = 24 * RAD, gf = gt + Math.max(-TOPE, Math.min(TOPE, vuelta(ang(e.cadera[0], R) + Math.PI / 2 - gt)));
  const B = marco(R, gt);
  // Los cóndilos siguen casi pegados a la tibia (la rodilla no se abre): lo que se inclina es el muslo, desde la cadera.
  const F: Marco = (p) => marco(R, gt + vuelta(gf - gt) * (0.12 + 0.88 * S(p[1], 1.5, 11)))(p);
  // En lo que se dibuja, x positiva es hacia fuera (el peroné) y negativa hacia dentro.
  const cierra = tope(x.cierre ?? 0);
  const flex = tope(x.flexionada ?? 0);
  const giro = -0.75 * cierra;
  L.pon('vasto-lateral', 'musculo', F, '3.2,6 4.6,9 6.2,15 6.6,24 1.8,24 1.8,12');
  L.pon('vasto-medial', 'musculo', F, '-2.2,3.4 -4.2,4.4 -5,8 -4.8,13 -3.6,20 -1.5,20 -1.6,9');
  L.pon('perone', 'hueso', B, '3.2,-5.4 4.2,-4.9 4.8,-5.8 4.4,-7.4 3.9,-12 3.8,-26 2.9,-26 2.9,-12 3.1,-7.6', { tenue: true });
  L.pon('femur', 'hueso', F, '1.55,26 1.5,13 1.75,8 2.7,5 3.85,3 4.35,1 4.05,-1.2 2.9,-2.55 1.5,-2.5 0.6,-1.6 0,-1.15 -0.6,-1.6 -1.5,-2.6 -3,-2.65 -4.2,-1.3 -4.5,1 -4.4,2.9 -3.3,4.7 -1.9,7.8 -1.4,13 -1.35,26');
  L.pon('troclea', 'linea', F, [[-2.3 + giro, 2.9], [-1.1 + giro, 1.4], [-0.1 + giro, 0.6], [1.2 + giro, 1.7], [2.3 + giro, 3.3]]);
  L.pon('tibia', 'hueso', B, '-4.4,-3.9 -3.9,-3.45 -1.3,-3.55 -0.45,-2.75 0,-3.1 0.45,-2.75 1.3,-3.55 3.9,-3.45 4.3,-4 4.1,-5.3 3,-7.5 2.1,-10.5 1.6,-17 1.45,-26 -1.3,-26 -1.45,-17 -2,-10.5 -3.1,-7.4 -4.1,-5.4');
  L.pon('tuberosidad', 'linea', B, '-0.7,-6.2 -0.5,-7.6 0,-8.2 0.5,-7.6 0.7,-6.2');
  L.pon('menisco-externo', 'menisco', B, '4.15,-2.65 4.15,-3.4 2,-3.42 3,-3');
  L.pon('menisco-interno', 'menisco', B, '-4.25,-2.7 -4.25,-3.4 -2,-3.45 -3,-3.05');
  L.pon('cartilago-femur-e', 'cartilago', F, '4,-1.5 2.95,-2.62 1.5,-2.58 0.8,-1.9', { g: 0.24 });
  L.pon('cartilago-femur-i', 'cartilago', F, '-0.8,-1.9 -1.55,-2.68 -3,-2.72 -4.1,-1.6', { g: 0.24 });
  L.pon('cartilago-tibia-e', 'cartilago', B, '1.4,-3.48 2.6,-3.5 3.8,-3.38', { g: 0.2 });
  L.pon('cartilago-tibia-i', 'cartilago', B, '-1.4,-3.48 -2.6,-3.5 -3.8,-3.38', { g: 0.2 });
  L.pon('cruzado', 'ligamento', mundo, [F([0.9, -1.2]), B([-0.2, -3])], { g: 0.55 });
  const lmA = F([-4.5, 1.9]), lmB = B([-3, -8.6]);
  L.pon('ligamento-medial', 'ligamento', mundo, [lmA, B([-4.75, -2.6]), B([-4.2, -5.4]), lmB], { g: 1 });
  L.pon('ligamento-lateral', 'ligamento', mundo, [F([4.35, 1.6]), B([4.75, -2.4]), B([4.2, -5.2])], { g: 0.6 });
  // Pata de ganso: sartorio, grácil y semitendinoso rodean la rodilla por dentro y se clavan unos 5 cm por debajo de ella.
  const cintas: Vec[][] = [];
  ([[-5.7, 12, -5.75, -1.6, -1.5, -7.6], [-5.2, 12, -5.4, -1.9, -1.65, -8.5], [-4.7, 12, -5.05, -2.2, -1.8, -9.4]] as const).forEach(([px, py, mx, my, fx, fy], i) => {
    cintas.push(L.pon(`pata-${i}`, 'tendon', mundo, [F([px, py]), F([px - 0.35, 5]), B([mx, my]), B([mx + 0.8, my - 3.2]), B([fx - 1.2, fy + 0.7]), B([fx, fy])], { g: 0.38 }));
  });
  // El fémur gira por debajo de la rótula, que queda desplazada hacia fuera (Souza y otros, 2010).
  const rx = 0.05 + 0.8 * cierra;
  const K = marco(marco(R, gt * 0.5 + gf * 0.5)([rx, 1.35 - 0.9 * flex]), (gt + gf) * 0.5 - 0.06 * cierra);
  L.pon('tendon-rotuliano', 'tendon', mundo, [K([0, -2.1]), B([0.05, -7.4])], { g: 1.3 });
  L.pon('tendon-cuadriceps', 'tendon', mundo, [K([0, 2]), F([0.5, 9]), F([0.8, 14])], { g: 1.5 });
  L.pon('rotula', 'hueso', K, '-1.5,1.75 0,2.15 1.5,1.75 2.15,0.6 1.8,-0.8 0.8,-1.9 0,-2.35 -0.8,-1.9 -1.8,-0.8 -2.15,0.6');
  const c0 = B([2.75, -3.05]);
  const efectos: Efecto[] = [
    { id: 'lateral', t: 'comprime', en: c0, dir: gt + Math.PI / 2, r: 1.7, fuerza: 0.18 * flex + 0.55 * cierra },
    { id: 'medial', t: 'comprime', en: B([-2.75, -3.05]), dir: gt + Math.PI / 2, r: 1.7, fuerza: 0.3 * flex * (1 - 0.7 * cierra) },
    { id: 'rotula', t: 'comprime', en: K([1.7, 0.2]), dir: gt + Math.PI, r: 1.6, fuerza: 0.2 * flex + 0.65 * cierra },
    { id: 'pata', t: 'estira', en: cintas[1][3], dir: ang(cintas[1][3], cintas[1][2]), r: 3, fuerza: 0.12 * flex + 0.75 * cierra },
    { id: 'ligamento', t: 'estira', en: B([-4.75, -2.6]), dir: ang(lmB, lmA), r: 2.6, fuerza: 0.5 * cierra },
  ];
  return { formas: L.formas, efectos, camara: { c: B([0, -1.8]), g: Math.abs(vuelta(gt)) > Math.PI / 2 ? Math.PI : 0, r: 13.5 }, piel: ['pierna0'] };
}

// ---------- Muñeca, por el dorso, con el pulgar arriba ----------

/** Desviación de la mano respecto del antebrazo (grados): negativa hacia el meñique (cubital). */
export const desviacion = (e: Esqueleto): number => {
  const b = e.brazos[0];
  return vuelta(e.manos[0].dir * RAD - ang(b.articulacion, b.extremo)) / RAD;
};

function muneca(e: Esqueleto): Region {
  const L = new Lamina();
  const W = e.brazos[0].extremo, ga = ang(e.brazos[0].articulacion, W);
  const d = desviacion(e) * RAD;
  const A = marco(W, ga);
  // La fila de huesos pegada al antebrazo gira algo menos de la mitad; la otra va con la mano.
  const gira = (c: Vec, g: number): Marco => { const M = marco(c, g); return (p) => A(M([p[0] - c[0], p[1] - c[1]])); };
  const F1 = gira([0.7, 0.3], d * 0.42), M = gira([1.3, 0.2], d);
  L.pon('mango', 'mango', M, '5,-7.4! 7,-7.4! 7,7.4! 5,7.4!');
  L.pon('pesa-a', 'mango', M, '2,7.4! 10,7.4! 10,11! 2,11!');
  L.pon('pesa-b', 'mango', M, '2,-7.4! 10,-7.4! 10,-11! 2,-11!');
  L.pon('cubito', 'hueso', A, '-16,-2.1 -9,-2 -4,-2.05 -2.1,-2.5 -1.2,-2.55 -0.75,-2.75 -0.85,-2.2 -1.2,-1.9 -1.25,-1.15 -1.6,-0.6 -2.7,-0.6 -5,-0.95 -9,-0.95 -16,-0.9');
  L.pon('radio', 'hueso', A, '-16,2 -9,2 -4.5,2.25 -2.2,2.85 -0.7,3.2 0.15,3.3 -0.15,2.6 -0.62,1.7 -0.72,0.7 -0.62,-0.15 -1.2,-0.42 -2.4,-0.3 -4,0.35 -9,0.65 -16,0.6');
  L.pon('fibrocartilago', 'menisco', A, '-0.6,-0.25 -0.95,-0.7 -1,-1.6 -0.75,-2.55 -0.4,-2.1 -0.42,-1.2');
  L.pon('cartilago-radio', 'cartilago', A, '0,2.7 -0.5,1.7 -0.6,0.7 -0.5,-0.1', { g: 0.18 });
  L.pon('escafoides', 'hueso', F1, '-0.28,2.4 0.2,2.95 1.1,3 1.9,2.6 2,1.9 1.4,1.45 0.7,1.2 0.1,1.15 -0.35,1.6');
  L.pon('semilunar', 'hueso', F1, '-0.42,0.95 0.3,1 0.95,0.75 1.1,0.1 0.8,-0.45 0,-0.5 -0.42,0.1');
  L.pon('piramidal', 'hueso', F1, '0.05,-0.75 0.8,-0.7 1.45,-1.15 1.35,-2 0.8,-2.35 0.15,-2.1 -0.1,-1.4');
  L.pon('trapecio', 'hueso', M, '2.1,2.8 2.5,3.5 3.2,3.5 3.5,2.7 3,2.15 2.3,2.2');
  L.pon('trapezoide', 'hueso', M, '2.25,2 3.1,2 3.5,1.5 3.1,1 2.4,1.05');
  L.pon('grande', 'hueso', M, '1.3,0.35 1.6,1 2.3,0.9 3.5,0.85 3.6,-0.15 2.6,-0.4 1.6,-0.35');
  L.pon('ganchoso', 'hueso', M, '1.6,-0.6 2.5,-0.6 3.5,-0.4 3.55,-1.6 2.8,-1.95 1.8,-1.45');
  const mc: Array<[Vec, Vec, number]> = [[[3.7, 1.6], [9, 2.7], 1.05], [[3.8, 0.35], [9.3, 0.75], 1.05], [[3.7, -0.65], [8.9, -1.25], 0.95], [[3.6, -1.4], [8, -3.05], 0.9]];
  mc.forEach(([a, b, w], i) => L.pon(`metacarpo-${i + 2}`, 'hueso', M, hueso(a, b, w)));
  L.pon('metacarpo-1', 'hueso', M, hueso([3.2, 3.4], [6.5, 4.7], 1.05));
  L.pon('pulgar-1', 'hueso', M, hueso([6.8, 4.5], [8.4, 2.3], 0.9), { tenue: true });
  // Tendones: los del pulgar pasan por la polea junto al borde del radio; el del meñique, por la cabeza del cúbito.
  const pul = A([-0.4, 3.55]);
  L.pon('tendon-pulgar', 'tendon', mundo, [A([-10, 1.5]), A([-4.5, 2.9]), A([-1.8, 3.4]), pul, M([1.6, 3.55]), M([3.3, 4])], { g: 0.42 });
  L.pon('tendon-pulgar-2', 'tendon', mundo, [A([-10, 0.9]), A([-4.5, 2.4]), A([-1.8, 3]), A([-0.4, 3.15]), M([1.7, 3.2]), M([4.6, 4.05]), M([7, 4.9])], { g: 0.32 });
  L.pon('tendon-cubital', 'tendon', mundo, [A([-10, -1.4]), A([-3.5, -2.55]), A([-1.2, -2.85]), F1([0.6, -2.65]), M([3.5, -2])], { g: 0.42 });
  L.pon('polea', 'ligamento', A, '-1.5,3.75 -1.65,3.2 -1.5,2.75', { g: 0.5 });
  const cede = tope(-d / RAD / 26);
  const efectos: Efecto[] = [
    { id: 'cubital', t: 'comprime', en: A([-0.65, -1.6]), dir: ga, r: 1.5, fuerza: 0.12 + 0.78 * cede },
    { id: 'radial', t: 'comprime', en: A([-0.35, 1.3]), dir: ga, r: 1.5, fuerza: 0.28 * (1 - 0.4 * cede) },
    { id: 'pulgar', t: 'estira', en: M([1.6, 3.55]), dir: ang(pul, M([3.3, 4])), r: 2.6, fuerza: 0.85 * cede },
    { id: 'polea', t: 'roza', en: A([-1.5, 4.3]), dir: ga, r: 1.3, fuerza: 0.7 * cede },
  ];
  const C = A([2, 0.2]);
  return { formas: L.formas, efectos, camara: { c: C, g: ga, r: 9.5 }, piel: ['brazo0'] };
}

export const REGIONES_RX: Record<NombreRegion, (e: Esqueleto, x: ContextoRX) => Region> = { hombro, 'hombro-arriba': hombroArriba, rodilla, cadera: caderaLado, 'rodilla-frente': rodillaFrente, muneca, 'muneca-lado': munecaLado, codo: codoLado, tobillo: tobilloLado, 'tobillo-frente': tobilloFrente, arco: arcoPie };
