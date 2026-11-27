/**
 * Dónde cae cada músculo sobre la silueta (coordenadas de una figura de 300 de alto, centrada en x = 0, y hacia abajo).
 * Son dibujos esquemáticos para orientarse, no anatomía exacta. Los nombres son los de la semilla de ejercicios;
 * la prueba de dominio exige que todo músculo de la semilla tenga región.
 */

export type Forma = { x: number; y: number; rx: number; ry: number; rot?: number };
export type Vista = 'frente' | 'espalda';
export type Nivel = 'principal' | 'secundario';

interface Region { frente?: Forma[]; espalda?: Forma[] }

const e = (x: number, y: number, rx: number, ry: number, rot = 0): Forma => ({ x, y, rx, ry, ...(rot ? { rot } : {}) });
/** Región simétrica: una forma por lado; la inclinación se refleja. */
const par = (f: (lado: 1 | -1) => Forma): Forma[] => [f(-1), f(1)];

export const MUSCULOS: Record<string, Region> = {
  // Tren superior, frente
  'pectoral mayor': { frente: par((l) => e(13 * l, 68, 12, 9)) },
  'deltoides anterior': { frente: par((l) => e(31 * l, 59, 6, 9)) },
  'deltoides medio': { frente: par((l) => e(38 * l, 60, 5, 9)), espalda: par((l) => e(38 * l, 60, 5, 9)) },
  'deltoides posterior': { espalda: par((l) => e(31 * l, 60, 6, 9)) },
  'bíceps': { frente: par((l) => e(40 * l, 80, 5, 13, -13 * l)) },
  'braquial': { frente: par((l) => e(43 * l, 91, 4, 8, -13 * l)) },
  'abdominales': { frente: [e(0, 106, 11, 22)] },
  'oblicuos': { frente: par((l) => e(19 * l, 110, 6, 19, -6 * l)) },
  // Tren superior, espalda
  'trapecio superior': { espalda: par((l) => e(15 * l, 53, 12, 5, 12 * l)) },
  'trapecio medio': { espalda: par((l) => e(9 * l, 68, 9, 8)) },
  'trapecio inferior': { espalda: par((l) => e(5 * l, 90, 5, 11)) },
  'romboides': { espalda: par((l) => e(14 * l, 80, 6, 7)) },
  'manguito rotador': { espalda: par((l) => e(26 * l, 66, 7, 6)) },
  'dorsal ancho': { espalda: par((l) => e(18 * l, 100, 8, 24, 18 * l)) },
  'tríceps': { espalda: par((l) => e(40 * l, 80, 5.5, 14, -13 * l)) },
  'erectores espinales': { espalda: par((l) => e(5.5 * l, 126, 4.5, 17)) },
  // Cadera y muslo
  'flexores de cadera': { frente: par((l) => e(10 * l, 152, 6, 9)) },
  'tensor de la fascia lata': { frente: par((l) => e(21 * l, 164, 3.5, 8)) },
  'aductores': { frente: par((l) => e(5.5 * l, 178, 3.5, 19)) },
  'cuádriceps': { frente: par((l) => e(15 * l, 186, 8, 26)) },
  'glúteo mayor': { espalda: par((l) => e(13 * l, 163, 11.5, 12)) },
  'glúteo medio': { espalda: par((l) => e(19 * l, 152, 7, 7)) },
  'glúteo menor': { espalda: par((l) => e(21 * l, 150, 4.5, 4.5)) },
  'rotadores externos de cadera': { espalda: par((l) => e(14 * l, 172, 6, 3.5)) },
  'isquiotibiales': { espalda: par((l) => e(14 * l, 194, 8.5, 21)) },
  // Pierna y pie
  'tibial anterior': { frente: par((l) => e(14 * l, 242, 5, 19)) },
  'gemelos': { espalda: par((l) => e(14 * l, 235, 7, 16)) },
  'sóleo': { espalda: par((l) => e(14 * l, 258, 5, 9)) },
  'estabilizadores del tobillo': { frente: par((l) => e(14 * l, 272, 7, 8)), espalda: par((l) => e(14 * l, 272, 7, 8)) },
};

/** «deltoides» a secas es el hombro entero. */
const SINONIMOS: Record<string, string[]> = {
  'deltoides': ['deltoides anterior', 'deltoides medio', 'deltoides posterior'],
};

const expandir = (nombres: string[]) => nombres.flatMap((n) => SINONIMOS[n] ?? [n]);

export interface CapaMuscular { nombre: string; nivel: Nivel; formas: Forma[] }

/** Músculos que no tienen región dibujada (para avisar en vez de callarlos). */
export function sinRegion(nombres: string[]): string[] {
  return expandir(nombres).filter((n) => !(n in MUSCULOS));
}

/** Capas a dibujar en una vista. Un músculo que es principal y secundario cuenta como principal. Los secundarios van primero. */
export function capasMusculares(primarios: string[], secundarios: string[], vista: Vista): CapaMuscular[] {
  const pri = new Set(expandir(primarios));
  const sec = new Set(expandir(secundarios).filter((n) => !pri.has(n)));
  const hacer = (nombres: Set<string>, nivel: Nivel): CapaMuscular[] =>
    [...nombres].flatMap((nombre) => {
      const formas = MUSCULOS[nombre]?.[vista];
      return formas ? [{ nombre, nivel, formas }] : [];
    });
  return [...hacer(sec, 'secundario'), ...hacer(pri, 'principal')];
}

/** Vista donde más se ve el trabajo (principal pesa el doble). Con empate, frente. */
export function vistaPrincipal(primarios: string[], secundarios: string[]): Vista {
  const peso = (vista: Vista) => capasMusculares(primarios, secundarios, vista)
    .reduce((s, c) => s + (c.nivel === 'principal' ? 2 : 1), 0);
  return peso('espalda') > peso('frente') ? 'espalda' : 'frente';
}

/** Tramo vertical de la silueta que conviene mostrar en la miniatura: mitad superior, inferior o completa. */
export function recorteVertical(capas: CapaMuscular[]): { y0: number; y1: number } {
  const ys = capas.flatMap((c) => c.formas.flatMap((f) => [f.y - f.ry, f.y + f.ry]));
  if (ys.length === 0) return { y0: 0, y1: 300 };
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  if (max <= 178) return { y0: 0, y1: 182 };
  if (min >= 118) return { y0: 118, y1: 298 };
  return { y0: 0, y1: 300 };
}
