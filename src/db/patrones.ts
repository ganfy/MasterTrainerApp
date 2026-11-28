import { DIA_MS } from '../domain/semaforo';
import { detectarPatrones, parametrosPatrones, prehabPorPatrones, type PrehabPorPatron, type ResumenPatrones } from '../domain/patrones';
import type { PlanDia, Serie, Sesion } from '../domain/types';
import type { MasterTrainerDB } from './db';
import { leerSemaforos, type LecturaSemaforo } from './semaforo';

export interface LecturaPatrones {
  lectura: LecturaSemaforo;
  resumen: ResumenPatrones;
  prehab: PrehabPorPatron[];
  plan: PlanDia[];
  /** Sesiones y series de la ventana (para el historial de las recomendaciones). */
  sesiones: Sesion[];
  series: Serie[];
}

/** Lee sesiones, series, molestias y la rutina de la ventana de la regla, y calcula patrones y prehab. */
export async function leerPatrones(db: MasterTrainerDB, ahora = new Date()): Promise<LecturaPatrones> {
  const lectura = await leerSemaforos(db, ahora);
  const par = parametrosPatrones(lectura.reglas);
  const desde = new Date(ahora.getTime() - par.ventanaDias * DIA_MS).toISOString();
  const [sesiones, plan, molestias] = await Promise.all([
    db.sesiones.where('fecha').aboveOrEqual(desde.slice(0, 10)).toArray(),
    db.planDias.orderBy('dia').toArray(),
    db.molestias.where('fecha').above(desde).toArray(),
  ]);
  const ids = sesiones.map((s) => s.id);
  const series: Serie[] = ids.length ? await db.series.where('sesionId').anyOf(ids).toArray() : [];
  const resumen = detectarPatrones({
    sesiones, series, molestias, ejercicios: lectura.ejercicios, zonas: lectura.zonas, aristas: lectura.aristas, reglas: lectura.reglas, ahora,
  });
  const prehab = prehabPorPatrones({
    patrones: resumen.patrones, movilidades: lectura.movilidades, aristas: lectura.aristas, zonas: lectura.zonas,
    semaforos: lectura.semaforos, reglas: lectura.reglas, ejercicios: lectura.ejercicios, plan,
  });
  return { lectura, resumen, prehab, plan, sesiones, series };
}
