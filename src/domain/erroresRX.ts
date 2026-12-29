import { ERRORES_CASA } from './errores/casa';
import { ERRORES_CURL } from './errores/curl';
import { ERRORES_FRENTE } from './errores/frente';
import { ERRORES_LAXITUD } from './errores/laxitud';
import { ERRORES_PIE } from './errores/pie';
import { ERRORES_PIERNA } from './errores/pierna';
import { ERRORES_PRUEBAS } from './errores/pruebas';
import { ERRORES_SUPERIOR } from './errores/superior';
import type { ErrorRX, PorAgarre } from './errores/tipos';
import { sinAcentos } from './prehab';

export type { ErrorRX } from './errores/tipos';

const PROPIOS: Record<string, PorAgarre> = { ...ERRORES_CURL, ...ERRORES_SUPERIOR, ...ERRORES_PIERNA, ...ERRORES_PIE, ...ERRORES_CASA, ...ERRORES_PRUEBAS };
/** A los de cada ejercicio se suman los que solo se ven de frente y los que cuidan las articulaciones que ceden de más. */
const ERRORES: Record<string, PorAgarre> = Object.fromEntries(
  [...new Set([PROPIOS, ERRORES_FRENTE, ERRORES_LAXITUD].flatMap(Object.keys))].map((id) => [id, (enfoque) => [PROPIOS, ERRORES_FRENTE, ERRORES_LAXITUD].flatMap((m) => m[id]?.(enfoque) ?? [])]),
);
/** Ejercicios que se ven igual y comparten errores. */
const IGUAL_QUE: Record<string, string> = {
  'ej-jalon-neutro': 'ej-jalon', 'ej-curl-femoral-tumbado': 'ej-curl-femoral', 'ej-extension-cuadriceps-unilateral': 'ej-extension-cuadriceps',
};

export const IDS_CON_ERRORES = [...Object.keys(ERRORES), ...Object.keys(IGUAL_QUE)];

/** Errores comparados de un ejercicio, según el agarre elegido. Los ejercicios propios se buscan por nombre, como sus dibujos. */
export const erroresRXDe = (ejercicioId: string, enfoque?: string, nombre = ''): ErrorRX[] =>
  ERRORES[ejercicioId.startsWith('ej-propio-') ? sinAcentos(nombre).trim() : IGUAL_QUE[ejercicioId] ?? ejercicioId]?.(enfoque) ?? [];
