import type { Vec } from './figura';
import type { Agarre } from './ejecucion';
import { escenaDe, grupoEnfoquesDe } from './enfoques';
import { ESCENAS_SUP, type EscenaSupId } from './escenasSup';
import { proyector, type Camara, type V3 } from './primeraPersona';
import { derechaDe, dibujarSup, hombroDe, resolverBrazo, v3, type Brazo3D, type CuadroSup, type DibujoSup, type Implemento, type Torso } from './superior3d';

/**
 * El esquema del agarre, dibujado con el mismo cuerpo 3D que el resto de vistas (no un icono): la postura del
 * propio ejercicio (o, si no tiene escena, de pie sosteniendo el agarre delante de los muslos), vista de frente con
 * la línea de cada hombro, y la mano de cerca tal como la ves desde tus ojos.
 */

const { sum, res, esc, uni, norma, mez3, cruz, sinComponente } = v3;
const V = (x: number, y: number, z: number): V3 => [x, y, z];

/** Momento del movimiento en el que se muestra el agarre en cada escena. */
const K_AGARRE: Partial<Record<EscenaSupId, number>> = { triceps: 0.6, remo: 0.2 };
/** Medio ancho de las manos en la postura de referencia: dentro, sobre o fuera de los hombros (que están a 17 cm). */
const MEDIO_ANCHO = { estrecho: 9, hombros: 18, ancho: 28 } as const;

/** De pie, sosteniendo el agarre delante de los muslos con los brazos sueltos: la postura de referencia. */
function deReferencia(g: Agarre): CuadroSup {
  const t: Torso = { centro: V(0, 0, 0), arriba: V(0, 0, 1), delante: V(0, 1, 0) };
  const der = derechaDe(t);
  const m = MEDIO_ANCHO[g.ancho];
  const brazos: Brazo3D[] = ([0, 1] as const).map((lado) => {
    const s = lado === 0 ? 1 : -1;
    const palma = g.orientacion === 'prono' ? esc(t.delante, -1) : g.orientacion === 'supino' ? t.delante : esc(der, -s);
    return { lado, agarre: V(s * m, 9, -53), dedos: V(0, 0.15, -1), palma, polo: V(s * 0.2, -1, 0) };
  });
  const r = brazos.map((b) => resolverBrazo(t, b));
  const eje = (i: number) => cruz(uni(r[i].dedos), uni(sinComponente(r[i].palma, uni(r[i].dedos))));
  let implementos: Implemento[];
  if (g.con === 'barra') implementos = [{ t: 'barra', de: sum(r[1].agarre, V(-24, 0, 0)), a: sum(r[0].agarre, V(24, 0, 0)), r: 1.4 }];
  else if (g.con === 'mancuernas') implementos = r.map((b, i) => ({ t: 'mancuerna', centro: b.agarre, eje: eje(i) }));
  else implementos = r.map((b, i) => ({ t: 'asa', centro: b.agarre, eje: eje(i), largo: 11 }));
  return { camara: { ojo: V(0, 200, -10), mira: V(0, 0, -20), focal: 200 }, torso: t, brazos, implementos };
}

/** El cuadro del agarre de un ejercicio: su propia escena 3D si la tiene; si no, la postura de referencia. */
export function cuadroAgarre(g: Agarre, ejercicioId?: string, enfoque?: string): CuadroSup {
  const grupo = ejercicioId ? grupoEnfoquesDe(ejercicioId) : undefined;
  const esc0 = grupo && ejercicioId ? escenaDe(grupo) : undefined;
  if (esc0 && esc0 in ESCENAS_SUP && enfoque) {
    const id = esc0 as EscenaSupId;
    return ESCENAS_SUP[id].cuadro(K_AGARRE[id] ?? 0, { enfoque, error: null, ejercicioId: ejercicioId! });
  }
  return deReferencia(g);
}

export interface Caja { x: number; y: number; w: number; h: number }
/** Caja en coordenadas de SVG (y hacia abajo) que contiene los puntos de pantalla dados, con margen. */
function caja(pts: Vec[], margen: number, proporcion?: number): Caja {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => -p[1]);
  let x0 = Math.min(...xs) - margen, x1 = Math.max(...xs) + margen;
  let y0 = Math.min(...ys) - margen, y1 = Math.max(...ys) + margen;
  if (proporcion) {
    const w = x1 - x0, h = y1 - y0;
    if (w / h < proporcion) { const d = (h * proporcion - w) / 2; x0 -= d; x1 += d; } else { const d = (w / proporcion - h) / 2; y0 -= d; y1 += d; }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export interface VistaAncho {
  /** Se mira desde la cabeza y solo se ven los brazos (de frente, el agarre se perdería delante del pecho). */
  desdeCabeza: boolean;
  dibujo: DibujoSup;
  /** El cuadro con la cámara desde la que se mira. */
  cuadro: CuadroSup;
  caja: Caja;
  /** Líneas de los hombros (paralelas al tronco), corchetes de manos y hombros y dónde van sus rótulos (en pantalla, y hacia arriba). */
  lineasHombro: Array<[Vec, Vec]>;
  corcheteManos: [Vec, Vec];
  corcheteHombros: [Vec, Vec];
  rotuloManos: Vec;
  rotuloHombros: Vec;
}

/** De frente al pecho (`porDetras`: por la espalda; o desde arriba, si el pecho mira al suelo): el ancho de las manos frente al de los hombros. */
export function vistaAncho(c: CuadroSup, desdeCabeza = false, porDetras = false): VistaAncho {
  const t = c.torso;
  // Solo cuentan las manos que agarran algo (en los ejercicios a una mano, la otra descansa).
  const cerca = (p: V3, im: Implemento) => {
    if (im.t === 'mancuerna' || im.t === 'asa') return norma(res(p, im.centro)) < 4;
    if (im.t === 'barra') {
      const d = res(im.a, im.de);
      const k = Math.max(0, Math.min(1, v3.pto(res(p, im.de), d) / v3.pto(d, d)));
      return norma(res(p, sum(im.de, esc(d, k)))) < 4;
    }
    return false;
  };
  const r = c.brazos.map((b) => resolverBrazo(t, b));
  const conAgarre = r.filter((b) => (c.implementos ?? []).some((im) => cerca(b.agarre, im)));
  const manosR = conAgarre.length ? conAgarre : r;
  const hombros = [hombroDe(t, 0), hombroDe(t, 1)];
  const centroManos = manosR.reduce((a, b) => sum(a, esc(b.agarre, 1 / manosR.length)), V(0, 0, 0));
  const mira = mez3(mez3(hombros[0], hombros[1], 0.5), centroManos, 0.5);
  const lado = porDetras || t.delante[2] < -0.3 ? -1 : 1;
  // Hacia dónde va el alto del dibujo: el tronco, o lo que mira el pecho si se ve desde la cabeza.
  const alto = desdeCabeza ? t.delante : t.arriba;
  const ojo = desdeCabeza ? sum(mira, esc(t.arriba, 240)) : sum(sum(mira, esc(t.delante, 240 * lado)), esc(t.arriba, -8));
  const camara: Camara = { ojo, mira, focal: 240, orto: true, escala: 1, ...(desdeCabeza ? { arriba: t.delante } : {}) };
  const proy = proyector(camara);
  const sinRuido: CuadroSup = { ...c, camara, superficies: desdeCabeza ? undefined : c.superficies?.filter((s) => s.clase === 'banco'), medir: undefined };
  const dibujo = dibujarSup(sinRuido);
  const P = (q: V3) => proy(q).s;
  // Eje del tronco en pantalla (hacia la cadera) y su perpendicular.
  const a0 = P(t.centro), a1 = P(sum(t.centro, esc(alto, -40)));
  const l = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1;
  const eje: Vec = [(a1[0] - a0[0]) / l, (a1[1] - a0[1]) / l];
  const perp: Vec = [-eje[1], eje[0]];
  const S = hombros.map(P);
  const H = manosR.map((b) => P(b.agarre));
  const along = (q: Vec) => (q[0] - S[0][0]) * eje[0] + (q[1] - S[0][1]) * eje[1];
  const across = (q: Vec) => (q[0] - a0[0]) * perp[0] + (q[1] - a0[1]) * perp[1];
  const tManos = H.map(along);
  const sentido = tManos.reduce((a, b) => a + b, 0) >= 0 ? 1 : -1;
  const extremo = sentido > 0 ? Math.max(...tManos) : Math.min(...tManos);
  const punto = (tt: number, cc: number): Vec => [a0[0] + eje[0] * (tt + along(a0)) + perp[0] * cc, a0[1] + eje[1] * (tt + along(a0)) + perp[1] * cc];
  const tM = extremo + sentido * 16;
  const tH = extremo + sentido * 30;
  // A una mano, el corchete va simétrico respecto del centro del cuerpo.
  const xs = H.length === 1 ? [across(H[0]), -across(H[0])] : H.map(across);
  const xsH = S.map(across);
  const lineasHombro = S.map((sp): [Vec, Vec] => {
    const c0 = across(sp);
    return [punto(along(sp) - sentido * 8, c0), punto(tH + sentido * 4, c0)];
  });
  const corcheteManos: [Vec, Vec] = [punto(tM, Math.min(...xs)), punto(tM, Math.max(...xs))];
  const corcheteHombros: [Vec, Vec] = [punto(tH, Math.min(...xsH)), punto(tH, Math.max(...xsH))];
  const rotuloManos = punto(tM + sentido * 7, (Math.min(...xs) + Math.max(...xs)) / 2);
  const rotuloHombros = punto(tH + sentido * 7, (Math.min(...xsH) + Math.max(...xsH)) / 2);
  const pts: Vec[] = [
    ...(desdeCabeza ? [] : [P(sum(t.centro, esc(t.arriba, 36))), P(sum(t.centro, esc(t.arriba, -46)))]),
    ...hombros.map(P), ...H, ...lineasHombro.flat(), rotuloManos, rotuloHombros,
    ...manosR.map((b) => P(b.codo)),
  ];
  // Que quepan las manos con lo que sostienen (sin la barra entera ni los cables).
  for (const b of manosR) for (const d of [-14, 14]) pts.push(P(sum(b.agarre, esc(derechaDe(t), d))));
  return { desdeCabeza, dibujo, cuadro: sinRuido, caja: caja(pts, 10, 1), lineasHombro, corcheteManos, corcheteHombros, rotuloManos, rotuloHombros };
}

const DESDE_CABEZA = new Set<string>(['remo', 'press']);
/** Con las manos por encima de los hombros se mira por detrás: así se ve la misma cara de la mano que te ves tú. */
const POR_DETRAS = new Set<string>(['jalon', 'press-hombro']);
/** El ancho de un ejercicio, desde donde mejor se ven las manos. */
export function anchoDe(g: Agarre, ejercicioId?: string, enfoque?: string): VistaAncho {
  const grupo = ejercicioId ? grupoEnfoquesDe(ejercicioId) : undefined;
  const escena = grupo && ejercicioId && enfoque ? escenaDe(grupo) : undefined;
  return vistaAncho(cuadroAgarre(g, ejercicioId, enfoque), !!escena && DESDE_CABEZA.has(escena), !!escena && POR_DETRAS.has(escena));
}
