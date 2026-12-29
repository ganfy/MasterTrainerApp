import type { MasterTrainerDB } from './db';
import { fechaLocal, marcarSucio, uid } from './repo';
import { guardarPlanDia, planDelDia, sesionDelDia, validarItems } from './semana';
import { TIPOS_CONSIDERACION } from '../domain/listas';
import { validarConsideracion } from '../domain/consideraciones';
import { ETIQUETA_CATEGORIA } from '../domain/prehab';
import type { Consideracion, ItemPlan, Movilidad, PlanDia, Rutina, RutinaPrehab } from '../domain/types';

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

export type ModoAplicar = 'reemplazar' | 'anadir' | 'inicio';

export interface ResultadoAplicar {
  dia: number;
  /** Líneas que quedaron en el día por esta rutina. */
  puestas: number;
  /** Líneas que no se añadieron porque el día ya las tenía. */
  omitidas: number;
}

/**
 * Pone una lista de líneas en uno o varios días de la semana. Como toda la rutina semanal, vale para ese día de todas
 * las semanas; lo ya registrado no se modifica. «Reemplazar» deja el día igual a la rutina (con su nombre); «añadir» y
 * «inicio» agregan sus líneas al final o antes de las que ya hay (el calentamiento va al inicio), sin repetir ejercicios
 * ni movilidades que el día ya tiene: se marcan por entrada y día, y repetirlas mezclaría sus marcas.
 */
export async function aplicarItems(db: MasterTrainerDB, nombre: string, items: readonly ItemPlan[], dias: number[], modo: ModoAplicar): Promise<ResultadoAplicar[]> {
  const elegidos = [...new Set(dias)].sort((a, b) => a - b);
  if (elegidos.length === 0) throw new Error('Elige al menos un día.');
  if (elegidos.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) throw new Error('Día inválido.');
  const resultados: ResultadoAplicar[] = [];
  for (const dia of elegidos) {
    const plan = await db.planDias.where('dia').equals(dia).first();
    const base: PlanDia = plan ?? { id: uid(), dia, titulo: nombre, items: [] };
    const existentes = modo === 'reemplazar' ? [] : base.items;
    const usados = new Set(existentes.map((i) => `${i.tipo}:${i.refId}`));
    const nuevas: ItemPlan[] = [];
    let omitidas = 0;
    for (const it of copiarItems(items)) {
      const clave = `${it.tipo}:${it.refId}`;
      if (usados.has(clave)) { omitidas += 1; continue; }
      usados.add(clave);
      nuevas.push(it);
    }
    await guardarPlanDia(db, {
      ...base,
      titulo: modo === 'reemplazar' ? nombre : base.titulo,
      items: modo === 'inicio' ? [...nuevas, ...existentes] : [...existentes, ...nuevas],
    });
    resultados.push({ dia, puestas: nuevas.length, omitidas });
  }
  return resultados;
}

export async function aplicarRutina(db: MasterTrainerDB, rutinaId: string, dias: number[], modo: ModoAplicar): Promise<ResultadoAplicar[]> {
  const rutina = await db.rutinas.get(rutinaId);
  if (!rutina) throw new Error('Esa rutina ya no existe.');
  return aplicarItems(db, rutina.nombre, rutina.items, dias, modo);
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Deja sin orden ni reemplazos propios la sesión de esa fecha: se referían a las líneas de la rutina anterior. */
async function limpiarCambiosDelDia(db: MasterTrainerDB, sesion: { id: string; orden?: string[]; sustituciones?: Record<string, unknown> } | undefined) {
  if (!sesion || (!sesion.orden?.length && !Object.keys(sesion.sustituciones ?? {}).length)) return;
  await db.sesiones.update(sesion.id, { orden: [], sustituciones: {} });
  await marcarSucio(db, 'sesiones', sesion.id);
}

/**
 * Pone una lista de líneas como la rutina de una fecha concreta: se ve en lugar de la del día de la semana solo ese día,
 * y esa rutina semanal no cambia. Vale para hoy o para una fecha que todavía no llega, y solo si ese día aún no tiene
 * series registradas (lo ya hecho no cambia de rutina). Si la fecha ya tenía rutina propia, la reemplaza.
 */
export async function aplicarItemsAFecha(db: MasterTrainerDB, nombre: string, items: readonly ItemPlan[], fecha: string, ahora = new Date()): Promise<{ fecha: string; puestas: number }> {
  if (!FECHA.test(fecha) || Number.isNaN(new Date(`${fecha}T00:00:00`).getTime())) throw new Error('Fecha inválida.');
  if (fecha < fechaLocal(ahora)) throw new Error('Solo se puede poner la rutina de hoy o de una fecha que todavía no llega.');
  const lineas = copiarItems(items);
  if (lineas.length === 0) throw new Error('La rutina no tiene líneas.');
  validarRutina({ id: uid(), nombre: nombre.trim() || 'x', enfoque: '', items: lineas, creada: ahora.toISOString() });
  const titulo = nombre.trim();
  if (!titulo) throw new Error('La rutina necesita un nombre.');
  await db.transaction('rw', [db.planFechas, db.sesiones, db.series, db.cola], () => escribirPlanFecha(db, fecha, titulo, lineas));
  return { fecha, puestas: lineas.length };
}

/** Dentro de una transacción: deja `lineas` como la rutina propia de la fecha, si ese día no tiene series registradas. */
export async function escribirPlanFecha(db: MasterTrainerDB, fecha: string, titulo: string, lineas: ItemPlan[]) {
  const sesion = await sesionDelDia(db, fecha);
  if (sesion && (await db.series.where('sesionId').equals(sesion.id).count()) > 0) {
    throw new Error('Ese día ya tiene series registradas: su rutina ya no se cambia.');
  }
  const existentes = (await db.planFechas.where('fecha').equals(fecha).toArray()).sort((a, b) => a.id.localeCompare(b.id));
  const id = existentes[0]?.id ?? uid();
  for (const extra of existentes.slice(1)) {
    await db.planFechas.delete(extra.id);
    await marcarSucio(db, 'planFechas', extra.id);
  }
  await db.planFechas.put({ id, fecha, titulo, items: lineas });
  await marcarSucio(db, 'planFechas', id);
  await limpiarCambiosDelDia(db, sesion);
}

const fechaCorta = (f: string) => new Date(`${f}T00:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric' });

export function comprobarFecha(fecha: string, ahora: Date) {
  if (!FECHA.test(fecha) || Number.isNaN(new Date(`${fecha}T00:00:00`).getTime())) throw new Error('Fecha inválida.');
  if (fecha < fechaLocal(ahora)) throw new Error('Solo se puede cambiar la rutina de hoy o de una fecha que todavía no llega.');
}

export const TITULO_DESCANSO = 'Descanso';

/**
 * Deja una fecha como descanso (un feriado, un viaje): solo ese día, sin tocar la rutina de su día de la semana.
 * Se deshace con «Volver a la rutina» (`quitarPlanFecha`).
 */
export async function ponerDescanso(db: MasterTrainerDB, fecha: string, ahora = new Date()) {
  comprobarFecha(fecha, ahora);
  await db.transaction('rw', [db.planFechas, db.sesiones, db.series, db.cola], () => escribirPlanFecha(db, fecha, TITULO_DESCANSO, []));
}

/**
 * Pasa la rutina de una fecha a otra (el viernes es feriado: lo del viernes se hace el sábado). La fecha de destino
 * toma esa rutina, solo ese día, y la de origen queda como descanso. Las rutinas semanales no cambian. No se puede si
 * alguna de las dos ya tiene series registradas. Devuelve el título que tenía el destino (lo que se reemplazó).
 */
export async function moverDia(db: MasterTrainerDB, desde: string, hasta: string, ahora = new Date()): Promise<{ reemplazado: string | null }> {
  comprobarFecha(desde, ahora);
  comprobarFecha(hasta, ahora);
  if (desde === hasta) throw new Error('Elige otro día.');
  const origen = await planDelDia(db, desde);
  if (!origen || origen.items.length === 0) throw new Error('Ese día no tiene rutina que mover.');
  const destino = await planDelDia(db, hasta);
  for (const f of [desde, hasta]) {
    const sesion = await sesionDelDia(db, f);
    if (sesion && (await db.series.where('sesionId').equals(sesion.id).count()) > 0) {
      throw new Error(`El ${fechaCorta(f)} ya tiene series registradas: su rutina ya no se cambia.`);
    }
  }
  const lineas = copiarItems(origen.items);
  validarItems(lineas);
  await db.transaction('rw', [db.planFechas, db.sesiones, db.series, db.cola], async () => {
    await escribirPlanFecha(db, hasta, origen.titulo, lineas);
    await escribirPlanFecha(db, desde, TITULO_DESCANSO, []);
  });
  return { reemplazado: destino && destino.items.length > 0 ? destino.titulo : null };
}

export async function aplicarRutinaAFecha(db: MasterTrainerDB, rutinaId: string, fecha: string, ahora = new Date()) {
  const rutina = await db.rutinas.get(rutinaId);
  if (!rutina) throw new Error('Esa rutina ya no existe.');
  return aplicarItemsAFecha(db, rutina.nombre, rutina.items, fecha, ahora);
}

/** Quita la rutina propia de una fecha: vuelve a verse la del día de la semana. No se puede si ese día ya tiene series registradas. */
export async function quitarPlanFecha(db: MasterTrainerDB, fecha: string): Promise<void> {
  await db.transaction('rw', [db.planFechas, db.sesiones, db.series, db.cola], async () => {
    const propias = await db.planFechas.where('fecha').equals(fecha).toArray();
    if (propias.length === 0) return;
    const sesion = await sesionDelDia(db, fecha);
    if (sesion && (await db.series.where('sesionId').equals(sesion.id).count()) > 0) {
      throw new Error('Ese día ya tiene series registradas: su rutina ya no se cambia.');
    }
    for (const p of propias) {
      await db.planFechas.delete(p.id);
      await marcarSucio(db, 'planFechas', p.id);
    }
    await limpiarCambiosDelDia(db, sesion);
  });
}

/** Una rutina de prehab es la que solo tiene movilidades: se pone al inicio del día. */
export const esDePrehab = (r: Pick<Rutina, 'items'>): boolean => r.items.length > 0 && r.items.every((i) => i.tipo === 'movilidad');

/**
 * Una rutina de prehab del catálogo como rutina (sin guardarla): una línea por entrada, en bloques con el nombre de su
 * categoría, para ponerla en los días. Las entradas que ya no están en el catálogo se dejan fuera.
 */
export function rutinaDesdePrehab(r: RutinaPrehab, catalogo: ReadonlyMap<string, Movilidad>): Rutina {
  const items: ItemPlan[] = [];
  for (const b of r.bloques) {
    for (const id of b.movilidadIds) {
      const m = catalogo.get(id);
      if (m) items.push({ id: uid(), tipo: 'movilidad', refId: m.id, nombre: m.nombre, bloque: ETIQUETA_CATEGORIA[b.categoria], series: 0, repeticiones: m.duracion, carga: '' });
    }
  }
  return { id: `prehab:${r.id}`, nombre: r.nombre, enfoque: r.objetivo, items, creada: '' };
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
