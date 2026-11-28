import type { GuiaTecnica } from '../alineacion';
import { BISAGRA, CURL_FEMORAL, HIP_THRUST_GUIA, PLANCHA, PUENTE_GLUTEO } from './cadera';
import { EXTENSION_CUADRICEPS, PRENSA_PIERNAS, SENTADILLA } from './piernas';
import { FLEXIONES, PRESS_PECHO } from './press';
import { ELEVACIONES, JALON_GUIA, PRESS_HOMBRO, REMO_GUIA } from './tiron';
import { ATERRIZAJE, UNIPODAL, ZANCADA } from './unipodal';

/** Todas las guías de técnica. */
export const GUIAS: GuiaTecnica[] = [
  PRESS_PECHO, FLEXIONES, PRESS_HOMBRO, ELEVACIONES, JALON_GUIA, REMO_GUIA,
  PRENSA_PIERNAS, SENTADILLA, EXTENSION_CUADRICEPS, CURL_FEMORAL, ZANCADA, UNIPODAL, ATERRIZAJE,
  BISAGRA, HIP_THRUST_GUIA, PUENTE_GLUTEO, PLANCHA,
];

const POR_EJERCICIO = new Map<string, GuiaTecnica[]>();
for (const g of GUIAS) {
  for (const id of g.ejercicioIds) POR_EJERCICIO.set(id, [...(POR_EJERCICIO.get(id) ?? []), g]);
}

/** Guías de técnica que sirven a un ejercicio (vacío si todavía no tiene). */
export function guiasDe(ejercicioId: string): GuiaTecnica[] {
  return POR_EJERCICIO.get(ejercicioId) ?? [];
}
