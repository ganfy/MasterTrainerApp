import { ERRORES_CASA } from './errores/casa';
import { ERRORES_CURL } from './errores/curl';
import { ERRORES_FRENTE } from './errores/frente';
import { ERRORES_LAXITUD } from './errores/laxitud';
import { ERRORES_MUNECA, MUNECA_DE } from './errores/muneca';
import { ERRORES_PIE } from './errores/pie';
import { ERRORES_PIERNA } from './errores/pierna';
import { ERRORES_PRUEBAS } from './errores/pruebas';
import { ERRORES_SUPERIOR } from './errores/superior';
import type { ErrorRX, PorAgarre } from './errores/tipos';
import { sinAcentos } from './prehab';

export type { ErrorRX } from './errores/tipos';

const PROPIOS: Record<string, PorAgarre> = { ...ERRORES_CURL, ...ERRORES_SUPERIOR, ...ERRORES_PIERNA, ...ERRORES_PIE, ...ERRORES_CASA, ...ERRORES_PRUEBAS };
/** A los de cada ejercicio se suman la muñeca, los que solo se ven de frente y los que cuidan las articulaciones que ceden de más. */
const TANDAS = [PROPIOS, ERRORES_MUNECA, ERRORES_FRENTE, ERRORES_LAXITUD];
/** Donde la muñeca es lo que más cambia, va primero. */
const MUNECA_PRIMERO = new Set(['ej-jalon', 'ej-remo-polea', 'ej-triceps-polea', 'ej-extension-muneca']);
const conMuneca = (x: ErrorRX): ErrorRX => (MUNECA_DE[x.id] ? { ...x, muneca: MUNECA_DE[x.id] } : x);
const ERRORES: Record<string, PorAgarre> = Object.fromEntries(
  [...new Set(TANDAS.flatMap(Object.keys))].map((id) => {
    const tandas = MUNECA_PRIMERO.has(id) ? [ERRORES_MUNECA, PROPIOS, ERRORES_FRENTE, ERRORES_LAXITUD] : TANDAS;
    return [id, (enfoque) => tandas.flatMap((m) => m[id]?.(enfoque) ?? []).map(conMuneca)];
  }),
);
/** Ejercicios que se ven igual y comparten errores. */
const IGUAL_QUE: Record<string, string> = {
  'ej-jalon-neutro': 'ej-jalon', 'ej-curl-femoral-tumbado': 'ej-curl-femoral', 'ej-extension-cuadriceps-unilateral': 'ej-extension-cuadriceps',
};

export const IDS_CON_ERRORES = [...Object.keys(ERRORES), ...Object.keys(IGUAL_QUE)];

/** Errores comparados de un ejercicio, según el agarre elegido. Los ejercicios propios se buscan por nombre, como sus dibujos. */
export const erroresRXDe = (ejercicioId: string, enfoque?: string, nombre = ''): ErrorRX[] =>
  ERRORES[ejercicioId.startsWith('ej-propio-') ? sinAcentos(nombre).trim() : IGUAL_QUE[ejercicioId] ?? ejercicioId]?.(enfoque) ?? [];
