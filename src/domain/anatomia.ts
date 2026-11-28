/**
 * Figura anatómica de frente y de espalda, basada en la lámina de referencia del atlas muscular
 * (ver tools/atlas). Cada músculo es una región recortada de esa lámina; la app dibuja el cuerpo en gris
 * y, encima, la región del músculo con su color y su textura originales.
 *
 * Las coordenadas están en las unidades de la lámina recortada (y crece hacia abajo): cada vista tiene
 * su propio tamaño (`TAMANO`). Es una referencia ilustrada para orientarse, no anatomía exacta:
 * la lámina original es una ilustración (con algún error de dibujo) y varias regiones son aproximadas
 * (braquial, romboides, glúteo menor, flexores de cadera, erectores espinales).
 */
import atlas from './atlas.json';

export type Vista = 'frente' | 'espalda';
export interface Caja { x0: number; y0: number; x1: number; y1: number }
/** Un músculo en una vista: trazo SVG (relleno `evenodd`) con su caja envolvente. */
export interface Capa { musculo: string; d: string; caja: Caja }

type CapaJson = { id: string; musculo: string; d: string; caja: [number, number, number, number] };
type ZonaJson = { id: string; puntos: [number, number][]; tipo: 'c' | 'e'; r?: number; rx?: number; ry?: number };
type VistaJson = { ancho: number; alto: number; capas: CapaJson[]; zonas: ZonaJson[] };
const DATOS = atlas as Record<Vista, VistaJson>;

export const VISTAS: readonly Vista[] = ['frente', 'espalda'];

/** Tamaño del lienzo de cada vista (la imagen del cuerpo ocupa todo el lienzo). */
export const TAMANO: Record<Vista, { ancho: number; alto: number }> = {
  frente: { ancho: DATOS.frente.ancho, alto: DATOS.frente.alto },
  espalda: { ancho: DATOS.espalda.ancho, alto: DATOS.espalda.alto },
};

/** Eje del cuerpo en cada vista (el centro de la figura no coincide con el del lienzo). */
export const EJE_X: Record<Vista, number> = { frente: 106, espalda: 104 };

/** Las dos vistas una junto a la otra, con el rótulo debajo: lienzo total, posición de cada vista y línea del rótulo. */
export const PAR = { ancho: 428, alto: 486, x: { frente: 0, espalda: 224 } as Record<Vista, number>, rotuloY: 478 };

export function caja(capas: Capa[]): Caja | null {
  if (capas.length === 0) return null;
  return {
    x0: Math.min(...capas.map((c) => c.caja.x0)), y0: Math.min(...capas.map((c) => c.caja.y0)),
    x1: Math.max(...capas.map((c) => c.caja.x1)), y1: Math.max(...capas.map((c) => c.caja.y1)),
  };
}

export const CAPAS: Record<Vista, Capa[]> = {
  frente: DATOS.frente.capas.map(convertir),
  espalda: DATOS.espalda.capas.map(convertir),
};
function convertir(c: CapaJson): Capa {
  const [x0, y0, x1, y1] = c.caja;
  return { musculo: c.musculo, d: c.d, caja: { x0, y0, x1, y1 } };
}

/** Músculos que se pueden resaltar (con su región en cada vista). */
export const MUSCULOS: Record<string, Partial<Record<Vista, Capa>>> = (() => {
  const r: Record<string, Partial<Record<Vista, Capa>>> = {};
  for (const vista of VISTAS) for (const c of CAPAS[vista]) (r[c.musculo] ??= {})[vista] = c;
  return r;
})();

// ---------- Zonas (articulaciones y regiones) ----------

export type FormaZona = { tipo: 'c'; x: number; y: number; r: number } | { tipo: 'e'; x: number; y: number; rx: number; ry: number };
export interface ZonaDibujo { id: string; formas: FormaZona[] }

export const ZONAS_DIBUJO: Record<Vista, ZonaDibujo[]> = {
  frente: DATOS.frente.zonas.map(zonaDibujo),
  espalda: DATOS.espalda.zonas.map(zonaDibujo),
};
function zonaDibujo(z: ZonaJson): ZonaDibujo {
  return {
    id: z.id,
    formas: z.puntos.map(([x, y]): FormaZona => (z.tipo === 'c' ? { tipo: 'c', x, y, r: z.r ?? 10 } : { tipo: 'e', x, y, rx: z.rx ?? 10, ry: z.ry ?? 10 })),
  };
}

// ---------- Consultas ----------

export type Nivel = 'principal' | 'secundario';

/** «deltoides» a secas es el hombro entero. */
const SINONIMOS: Record<string, string[]> = {
  deltoides: ['deltoides anterior', 'deltoides medio', 'deltoides posterior'],
};
const expandir = (nombres: string[]) => nombres.flatMap((n) => SINONIMOS[n] ?? [n]);

/** Músculos que no tienen región dibujada (para avisar en vez de callarlos). */
export function sinRegion(nombres: string[]): string[] {
  return [...new Set(expandir(nombres).filter((n) => !(n in MUSCULOS)))];
}

/** Qué resaltar: los principales y los secundarios (quien es ambos cuenta como principal). Solo músculos con región. */
export function resaltar(primarios: string[], secundarios: string[]): Record<string, Nivel> {
  const r: Record<string, Nivel> = {};
  for (const n of expandir(secundarios)) if (n in MUSCULOS) r[n] = 'secundario';
  for (const n of expandir(primarios)) if (n in MUSCULOS) r[n] = 'principal';
  return r;
}

/** Vista donde más se ve el trabajo (principal pesa el doble). Con empate, frente. */
export function vistaPrincipal(resaltados: Record<string, Nivel>): Vista {
  const peso = (vista: Vista) => Object.entries(resaltados)
    .reduce((s, [n, nivel]) => s + (MUSCULOS[n]?.[vista] ? (nivel === 'principal' ? 2 : 1) : 0), 0);
  return peso('espalda') > peso('frente') ? 'espalda' : 'frente';
}

export interface Recorte { x: number; y: number; w: number; h: number }
const ALTO_MAX = 235;
const ALTO_MIN = 112;
const MARGEN = 18;

/** Tramo de la figura que conviene mostrar en una miniatura: lo resaltado con margen, ni muy bajo ni muy alto. */
export function recorte(vista: Vista, resaltados: Record<string, Nivel>): Recorte {
  const { ancho, alto } = TAMANO[vista];
  const capas = CAPAS[vista].filter((c) => resaltados[c.musculo]);
  let cj = caja(capas);
  if (!cj) return { x: 0, y: 0, w: ancho, h: alto };
  if (cj.y1 - cj.y0 + 2 * MARGEN > ALTO_MAX) {
    const principales = capas.filter((c) => resaltados[c.musculo] === 'principal');
    cj = caja(principales.length ? principales : capas)!;
  }
  let y0 = cj.y0 - MARGEN;
  let y1 = cj.y1 + MARGEN;
  const medio = (cj.y0 + cj.y1) / 2;
  if (y1 - y0 > ALTO_MAX) { y0 = medio - ALTO_MAX / 2; y1 = medio + ALTO_MAX / 2; }
  if (y1 - y0 < ALTO_MIN) { y0 = medio - ALTO_MIN / 2; y1 = medio + ALTO_MIN / 2; }
  if (y0 < 0) { y1 -= y0; y0 = 0; }
  if (y1 > alto) { y0 -= y1 - alto; y1 = alto; }
  const h = y1 - y0;
  const w = Math.min(ancho, Math.max(cj.x1 - cj.x0 + 2 * MARGEN, h * 0.7, 110));
  const x = Math.min(Math.max(EJE_X[vista] - w / 2, 0), ancho - w);
  return { x, y: y0, w, h };
}
