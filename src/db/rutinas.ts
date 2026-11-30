import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { guardarPlanDia, validarItems } from './semana';
import { TIPOS_CONSIDERACION } from '../domain/listas';
import { validarConsideracion } from '../domain/consideraciones';
import type { Consideracion, ItemPlan, PlanDia, Rutina } from '../domain/types';

/** Líneas con ids nuevos: cada día y cada rutina tienen las suyas, y se cambian sin tocar las de otra. */
const copiarItems = (items: readonly ItemPlan[]): ItemPlan[] => items.map((i) => ({ ...i, id: uid() }));

export function validarRutina(r: Rutina): void {
  if (!r.nombre.trim()) throw new Error('La rutina necesita un nombre.');
  validarItems(r.items);
  const vistos = new Set<string>();
  for (const it of r.items) {
    const clave = `${it.tipo}:${it.refId}`;
    // Las series se registran por ejercicio y día: el mismo ejercicio dos veces en un día mezclaría sus series.
    if (vistos.has(clave)) throw new Error(`«${it.nombre}» está dos veces en la rutina.`);
    vistos.add(clave);
  }
}

export function nuevaRutina(ahora = new Date()): Rutina {
  return { id: uid(), nombre: '', enfoque: '', items: [], creada: ahora.toISOString() };
}

/** Guarda (crea o cambia) una rutina y la marca para subir. */
export async function guardarRutina(db: MasterTrainerDB, r: Rutina) {
  const limpia: Rutina = { ...r, nombre: r.nombre.trim(), enfoque: r.enfoque.trim(), items: r.items.map((i) => ({ ...i, nota: i.nota?.trim() || undefined })) };
  validarRutina(limpia);
  await db.transaction('rw', [db.rutinas, db.cola], async () => {
    await db.rutinas.put(limpia);
    await marcarSucio(db, 'rutinas', limpia.id);
  });
}

export async function borrarRutina(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.rutinas, db.cola], async () => {
    await db.rutinas.delete(id);
    await marcarSucio(db, 'rutinas', id);
  });
}

/** Copia de una rutina con otro nombre. */
export async function duplicarRutina(db: MasterTrainerDB, id: string, ahora = new Date()): Promise<Rutina> {
  const base = await db.rutinas.get(id);
  if (!base) throw new Error('Esa rutina ya no existe.');
  const copia: Rutina = { ...base, id: uid(), nombre: `${base.nombre} (copia)`, items: copiarItems(base.items), creada: ahora.toISOString() };
  await guardarRutina(db, copia);
  return copia;
}

/** Guarda como rutina lo que hay hoy en un día de la semana. */
export async function rutinaDesdeDia(db: MasterTrainerDB, dia: number, nombre: string, enfoque = '', ahora = new Date()): Promise<Rutina> {
  const plan = await db.planDias.where('dia').equals(dia).first();
  if (!plan || plan.items.length === 0) throw new Error('Ese día no tiene rutina que guardar.');
  const r: Rutina = { id: uid(), nombre, enfoque, items: copiarItems(plan.items), creada: ahora.toISOString() };
  await guardarRutina(db, r);
  return r;
}

export type ModoAplicar = 'reemplazar' | 'anadir';

export interface ResultadoAplicar {
  dia: number;
  /** Líneas que quedaron en el día por esta rutina. */
  puestas: number;
  /** Ejercicios que no se añadieron porque el día ya los tenía. */
  omitidas: number;
}

/**
 * Pone una rutina guardada en uno o varios días de la semana. Como toda la rutina semanal, vale para ese día de todas
 * las semanas; lo ya registrado no se modifica. «Reemplazar» deja el día igual a la rutina (con su nombre) y «añadir»
 * agrega sus líneas al final, sin repetir ejercicios.
 */
export async function aplicarRutina(db: MasterTrainerDB, rutinaId: string, dias: number[], modo: ModoAplicar): Promise<ResultadoAplicar[]> {
  const rutina = await db.rutinas.get(rutinaId);
  if (!rutina) throw new Error('Esa rutina ya no existe.');
  const elegidos = [...new Set(dias)].sort((a, b) => a - b);
  if (elegidos.length === 0) throw new Error('Elige al menos un día.');
  if (elegidos.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) throw new Error('Día inválido.');
  const resultados: ResultadoAplicar[] = [];
  for (const dia of elegidos) {
    const plan = await db.planDias.where('dia').equals(dia).first();
    const base: PlanDia = plan ?? { id: uid(), dia, titulo: rutina.nombre, items: [] };
    const existentes = modo === 'anadir' ? base.items : [];
    const usados = new Set(existentes.filter((i) => i.tipo === 'ejercicio').map((i) => i.refId));
    const nuevas: ItemPlan[] = [];
    let omitidas = 0;
    for (const it of copiarItems(rutina.items)) {
      if (it.tipo === 'ejercicio') {
        if (usados.has(it.refId)) { omitidas += 1; continue; }
        usados.add(it.refId);
      }
      nuevas.push(it);
    }
    await guardarPlanDia(db, { ...base, titulo: modo === 'reemplazar' ? rutina.nombre : base.titulo, items: [...existentes, ...nuevas] });
    resultados.push({ dia, puestas: nuevas.length, omitidas });
  }
  return resultados;
}

// ---------- Archivo con rutinas y consideraciones ----------

export const FORMATO_PAQUETE = 'master-trainer/rutinas';
export const VERSION_PAQUETE = 1;

export interface Paquete {
  formato: typeof FORMATO_PAQUETE;
  version: number;
  rutinas: Rutina[];
  consideraciones: Consideracion[];
}

export async function exportarPaquete(db: MasterTrainerDB): Promise<Paquete> {
  return {
    formato: FORMATO_PAQUETE, version: VERSION_PAQUETE,
    rutinas: await db.rutinas.toArray(), consideraciones: await db.consideraciones.toArray(),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ResultadoImportar {
  rutinas: number;
  consideraciones: number;
  /** Líneas de rutinas o consideraciones que nombran ejercicios o movilidades que este catálogo no tiene. */
  desconocidos: string[];
}

/**
 * Suma las rutinas y consideraciones de un archivo a las que ya hay. Las que traen el mismo id se actualizan (así se
 * puede volver a importar sin duplicar); las demás no se tocan. Valida todo antes de escribir nada.
 */
export async function importarPaquete(db: MasterTrainerDB, datos: unknown): Promise<ResultadoImportar> {
  const p = datos as Partial<Paquete> | null;
  if (!p || p.formato !== FORMATO_PAQUETE || typeof p.version !== 'number') throw new Error('El archivo no es de rutinas de Master Trainer.');
  if (p.version > VERSION_PAQUETE) throw new Error('El archivo viene de una versión más nueva de la app.');
  const rutinas = p.rutinas ?? [];
  const consideraciones = p.consideraciones ?? [];
  if (!Array.isArray(rutinas) || !Array.isArray(consideraciones)) throw new Error('El archivo no tiene rutinas ni consideraciones válidas.');
  for (const r of rutinas) {
    if (!r || !UUID.test(String(r.id))) throw new Error(`La rutina «${r?.nombre ?? '?'}» no tiene un id válido.`);
    if (!Array.isArray(r.items)) throw new Error(`La rutina «${r.nombre}» no tiene líneas válidas.`);
    r.enfoque ??= '';
    r.creada ??= new Date().toISOString();
    validarRutina(r);
  }
  for (const c of consideraciones) {
    if (!c || !UUID.test(String(c.id))) throw new Error(`La consideración «${c?.titulo ?? '?'}» no tiene un id válido.`);
    c.texto ??= ''; c.condicionId ??= null; c.ejercicioIds ??= []; c.zonaIds ??= []; c.activa ??= true;
    c.creada ??= new Date().toISOString();
    validarConsideracion(c, TIPOS_CONSIDERACION);
  }
  const ej = new Set((await db.ejercicios.toCollection().primaryKeys()).map(String));
  const mov = new Set((await db.movilidades.toCollection().primaryKeys()).map(String));
  const desconocidos = new Set<string>();
  for (const r of rutinas) for (const it of r.items) if (!(it.tipo === 'ejercicio' ? ej : mov).has(it.refId)) desconocidos.add(it.refId);
  for (const c of consideraciones) for (const id of c.ejercicioIds) if (!ej.has(id)) desconocidos.add(id);
  await db.transaction('rw', [db.rutinas, db.consideraciones, db.cola], async () => {
    for (const r of rutinas) { await db.rutinas.put(r); await marcarSucio(db, 'rutinas', r.id); }
    for (const c of consideraciones) { await db.consideraciones.put(c); await marcarSucio(db, 'consideraciones', c.id); }
  });
  return { rutinas: rutinas.length, consideraciones: consideraciones.length, desconocidos: [...desconocidos].sort() };
}
