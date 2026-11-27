import {
  APLICA_A, CONFIANZAS, ESTADOS, FUENTE_PENDIENTE, FUENTE_TERAPIA, ORIGENES,
} from './listas';

type Candidato = Partial<Record<string, unknown>>;

/** Devuelve la lista de problemas de trazabilidad de un registro (vacía si está bien). */
export function validarTrazabilidad(r: Candidato): string[] {
  const e: string[] = [];
  const fuente = r.fuente;
  if (typeof fuente !== 'string' || fuente.trim() === '') {
    e.push('falta fuente');
  } else if (fuente === FUENTE_PENDIENTE) {
    if (r.estado !== 'borrador') e.push('solo un borrador puede tener la fuente pendiente');
  } else if (fuente !== FUENTE_TERAPIA && !/^https?:\/\//.test(fuente)) {
    e.push('la fuente debe ser una URL, "terapia personal" o "por completar"');
  }
  if (!ORIGENES.includes(r.origen as never)) e.push('origen inválido o ausente');
  if (!ESTADOS.includes(r.estado as never)) e.push('estado inválido o ausente');
  if (!CONFIANZAS.includes(r.confianza as never)) e.push('nivel de confianza inválido o ausente');
  if (!APLICA_A.includes(r.aplicaA as never)) e.push('"aplica a" inválido o ausente');
  if (!('revisadoPor' in r) || !('fechaRevision' in r)) e.push('faltan campos de revisión');
  if (r.estado === 'borrador' && (r.revisadoPor || r.fechaRevision)) {
    e.push('un borrador no puede tener revisor ni fecha de revisión');
  }
  if (r.generadoPorModelo === true && r.estado !== 'borrador') {
    e.push('el contenido generado por un modelo debe seguir en borrador hasta contrastarlo con fuentes');
  }
  if (r.origen === 'terapia personal' && r.aplicaA !== 'personal') {
    e.push('el contenido de terapia personal solo aplica a la capa personal');
  }
  return e;
}
