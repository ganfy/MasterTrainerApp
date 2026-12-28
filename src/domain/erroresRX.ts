import { ERRORES_CASA } from './errores/casa';
import { ERRORES_CURL } from './errores/curl';
import { ERRORES_PIE } from './errores/pie';
import { ERRORES_PIERNA } from './errores/pierna';
import { ERRORES_PRUEBAS } from './errores/pruebas';
import { ERRORES_SUPERIOR } from './errores/superior';
import type { ErrorRX, PorAgarre } from './errores/tipos';
import { sinAcentos } from './prehab';

export type { ErrorRX } from './errores/tipos';

const ERRORES: Record<string, PorAgarre> = { ...ERRORES_CURL, ...ERRORES_SUPERIOR, ...ERRORES_PIERNA, ...ERRORES_PIE, ...ERRORES_CASA, ...ERRORES_PRUEBAS };
/** Ejercicios que se ven igual y comparten errores. */
const IGUAL_QUE: Record<string, string> = {
  'ej-jalon-neutro': 'ej-jalon', 'ej-prensa-trineo': 'ej-prensa-piernas', 'ej-curl-femoral-tumbado': 'ej-curl-femoral', 'ej-extension-cuadriceps-unilateral': 'ej-extension-cuadriceps',
};

export const IDS_CON_ERRORES = [...Object.keys(ERRORES), ...Object.keys(IGUAL_QUE)];

/** Errores comparados de un ejercicio, según el agarre elegido. Los ejercicios propios se buscan por nombre, como sus dibujos. */
export const erroresRXDe = (ejercicioId: string, enfoque?: string, nombre = ''): ErrorRX[] =>
  ERRORES[ejercicioId.startsWith('ej-propio-') ? sinAcentos(nombre).trim() : IGUAL_QUE[ejercicioId] ?? ejercicioId]?.(enfoque) ?? [];
