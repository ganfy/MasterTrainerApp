import { calcular, MANO, type Pose, type Vec } from '../figura';
import type { NivelMusculo } from '../silueta';
import { armarCuerpo, type FormaCuerpo, type GrupoCuerpo } from './armar';
import { puntos as P, trazo, type PuntoArte } from './geometria';

/**
 * El cuerpo visto desde arriba, para comparar los ángulos que de lado y de frente no se ven: si el codo va por delante o
 * por detrás de la línea de los hombros. En cm: x hacia los lados, y hacia delante (arriba en la pantalla), con el centro
 * entre los dos hombros. Un brazo separado del cuerpo enseña desde arriba la misma cara que de lado cuando cuelga, así que
 * brazos y manos son los del muñeco de lado, girados; el tronco y la cabeza se dibujan aquí.
 */
export interface PoseArriba {
  /** Hacia dónde va el brazo: 0° = recto al lado, 90° = al frente, negativo = por detrás. */
  u: number;
  /** Parte del brazo que se ve (1 = horizontal; si cuelga o sube, se ve más corto). */
  zu: number;
  /** Hacia dónde va el antebrazo, con la misma medida, y la parte que se ve. */
  f: number;
  zf: number;
  /** Hacia dónde apunta la mano, si no sigue al antebrazo. */
  mu?: number;
  /** Lo que se mueve el hombro: hacia fuera y hacia delante. */
  hombro?: Vec;
  /** Sentada: dónde queda cada rodilla (la derecha). */
  rodilla?: Vec;
}

const QUIETA = { giro: 0, sube: 0, junta: 0 };
const HOMBRO = 17, BRAZO = 28, ANTEBRAZO = 26;
const dir = (g: number): Vec => [Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180)];

export interface PuntosArriba { hombro: Vec; codo: Vec; mano: Vec; puno: Vec }

/** Las articulaciones del lado derecho; las del izquierdo son su espejo. */
export function puntosArriba(p: PoseArriba): PuntosArriba {
  const h: Vec = [HOMBRO + (p.hombro?.[0] ?? 0), p.hombro?.[1] ?? 0];
  const du = dir(p.u), df = dir(p.f), dm = dir(p.mu ?? p.f);
  const codo: Vec = [h[0] + du[0] * BRAZO * p.zu, h[1] + du[1] * BRAZO * p.zu];
  const mano: Vec = [codo[0] + df[0] * ANTEBRAZO * p.zf, codo[1] + df[1] * ANTEBRAZO * p.zf];
  return { hombro: h, codo, mano, puno: [mano[0] + dm[0] * MANO.puno, mano[1] + dm[1] * MANO.puno] };
}

/** Refleja un trazo a izquierda y derecha (los arcos cambian también de sentido). */
export function espejoTrazo(d: string): string {
  return d.replace(/([MLCaA])([^MLCaAZz]*)/g, (_, c: string, r: string) => {
    const n = r.trim().split(/[\s,]+/).map(Number);
    if (c === 'a' || c === 'A') return `${c}${n[0]},${n[1]} ${n[2]} ${n[3]} ${n[4] ? 0 : 1} ${-n[5]},${n[6]}`;
    const q: string[] = [];
    for (let i = 0; i < n.length; i += 2) q.push(`${-n[i]},${n[i + 1]}`);
    return c + q.join(' ');
  });
}

interface PiezaArriba { id: string; t: FormaCuerpo['t']; m?: string; p: PuntoArte[]; abierta?: boolean; profundo?: boolean }
/** Mitad derecha; la otra es su espejo. Lo que queda cerca del hombro va con él. */
const TRONCO: PuntoArte[] = P('0,11.2 3.4,12.2 8,12.6 12.6,10.2 16,6 18,2.6 18.4,0 18,-3.4 15.6,-7 11,-9.8 5.4,-10.2 1.6,-9.2 0,-8.8');
const PIEZAS: PiezaArriba[] = [
  { id: 'pectoral', t: 'm', m: 'pectoral mayor', p: P('0.8,10.6 3.6,11.6 8,12 12.4,9.7 16,5.6 17.4,2.6 14.6,3 10.4,5.4 5.6,7.4 1,7.6') },
  { id: 'fibras-pectoral', t: 'l', abierta: true, p: P('2,9.4 8,9.4 14.6,4.8') },
  { id: 'fibras-pectoral-2', t: 'l', abierta: true, p: P('4,10.8 9.4,10.6 14.8,6') },
  { id: 'clavicula', t: 't', p: P('0.9,7.4 4,7.3 8,6.2 11,4.6 15.4,2.9 15.8,1.8 11,3.4 7.6,4.8 4,5.8 1,6') },
  { id: 'infraespinoso', t: 'm', m: 'manguito rotador', p: P('16.4,-3.2 12,-3 7,-4.8 5.4,-7.2 6,-9.6 10.6,-9.2 14.6,-7') },
  { id: 'romboides', t: 'm', m: 'romboides', profundo: true, p: P('0.6,-8.4 1.2,-5.4 5.6,-5.4 5.2,-7.4 5.6,-9.6 2,-8.8') },
  { id: 'trapecio-medio', t: 'm', m: 'trapecio medio', p: P('0.4,-8.6 0.4,-4 4,-3 9,-2.4 15.4,-1.8 14.4,-3 8,-4.2 4.8,-6 2.6,-8.8') },
  { id: 'trapecio-superior', t: 'm', m: 'trapecio superior', p: P('3,4.8 7,4.4 11,3 15.6,1.4 16,-1.2 12,-1.8 7,-2 3,-3 0.6,-4.4 0.6,2') },
  { id: 'fibras-trapecio', t: 'l', abierta: true, p: P('3.4,2 8.6,1.6 14.6,0.4') },
  { id: 'fibras-trapecio-2', t: 'l', abierta: true, p: P('2,-1.6 8,-0.6 14.6,-0.4') },
];
const CABEZA: PuntoArte[] = P('0,13.6 1.1,13.2 1.7,11.6 4,10.9 6.2,8.6 7.3,5 7.4,1 6.2,-3 3.6,-5.8 0,-6.8');
const OREJA: PuntoArte[] = P('7,3.6 8.3,3.4 8.5,1.6 7.8,-0.2 7,0');

const espejados = (p: PuntoArte[]): PuntoArte[] => p.slice(1, -1).reverse().map((q) => (q.length === 3 ? [-q[0], q[1], 1] : [-q[0], q[1]]) as PuntoArte);

export interface CuerpoArriba { piernas: GrupoCuerpo[]; cuerpo: GrupoCuerpo[]; cabeza: GrupoCuerpo }

const nivelDe = (r: Record<string, NivelMusculo>, m?: string) => (m ? r[m] : undefined);

export function cuerpoArriba(p: PoseArriba, resaltados: Record<string, NivelMusculo> = {}, agarra = true): CuerpoArriba {
  const d = p.hombro ?? [0, 0];
  // El tronco se estira hacia el hombro: junto a la columna no se mueve.
  const cede = (q: PuntoArte): Vec => { const k = Math.min(1, Math.max(0, (Math.abs(q[0]) - 4) / 11)) ** 1.4; return [q[0] + Math.sign(q[0]) * d[0] * k, q[1] + d[1] * k]; };
  const cerrado = (q: PuntoArte[], f: (x: PuntoArte) => Vec) => trazo(q.map(f), q.map((x) => x.length === 3), true);
  const piezas = PIEZAS.flatMap((z): FormaCuerpo[] => {
    const t = trazo(z.p.map(cede), z.p.map((x) => x.length === 3), !z.abierta);
    const nivel = nivelDe(resaltados, z.m);
    const una = (id: string, s: string): FormaCuerpo => ({ id, t: z.t, d: s, ...(z.m ? { m: z.m, nivel } : {}), ...(z.profundo ? { profundo: true } : {}) });
    return [una(`${z.id}0`, t), una(`${z.id}1`, espejoTrazo(t))];
  });
  const tronco: GrupoCuerpo = { id: 'tronco', lejano: false, base: [cerrado([...TRONCO, ...espejados(TRONCO)], cede)], lineasBase: [], piezas };

  // El brazo, como el del muñeco de lado: «colgando» de un tronco que apunta hacia el cuello.
  const { hombro, codo, mano } = puntosArriba(p);
  const pose: Pose = { s: hombro, T: 180, P1: { t: 0, s: 0 }, B1: { codo, m: mano, mu: p.mu ?? p.f } };
  // El hombro ya está puesto: aquí no lo mueve la escápula.
  const e = { ...calcular(pose, 'lateral'), hombro: [hombro, hombro] as Vec[], escapula: [QUIETA, QUIETA] };
  const brazo = armarCuerpo(e, resaltados, false, agarra).find((g) => g.id === 'brazo0')!;
  const otro: GrupoCuerpo = { ...brazo, id: 'brazo1', base: brazo.base.map(espejoTrazo), lineasBase: [], piezas: brazo.piezas.map((z) => ({ ...z, d: espejoTrazo(z.d) })) };

  const cabeza: GrupoCuerpo = {
    id: 'cabeza', lejano: false, lineasBase: [],
    base: [cerrado([...CABEZA, ...espejados(CABEZA)], (q) => [q[0], q[1]]), cerrado(OREJA, (q) => [q[0], q[1]]), cerrado(OREJA, (q) => [-q[0], q[1]])],
    piezas: [
      { id: 'coronilla', t: 'r', d: trazo(P('-0.4,1.4 0.8,0.6 0.2,-0.8 -1.6,-0.4 -1.8,1.6 0,2.8 2.4,2').map((q) => [q[0], q[1]] as Vec), [], false) },
      { id: 'frente', t: 'r', d: trazo(P('-5,8.4 -2.6,9.8 0,10.2 2.6,9.8 5,8.4').map((q) => [q[0], q[1]] as Vec), [], false) },
    ],
  };
  // Las piernas de quien está sentado: los muslos, vistos por su cara de delante.
  let piernas: GrupoCuerpo[] = [];
  if (p.rodilla) {
    const [x, y] = p.rodilla;
    const de = (s: 1 | -1) => ({ a: [s * (x + 0.6), -y - 5] as Vec, rodilla: [s * x, -y] as Vec, empeine: 15 });
    const f = calcular({ h: [0, 0], T: 90, P1: de(1), P2: de(-1), B1: { u: -90, f: -90 }, B2: { u: -90, f: -90 } }, 'frontal');
    piernas = armarCuerpo(f, resaltados).filter((g) => g.id.startsWith('pierna'));
  }
  return { piernas, cuerpo: [tronco, brazo, otro], cabeza };
}
