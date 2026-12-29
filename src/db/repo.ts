import { TABLAS, db as dbGlobal, type MasterTrainerDB } from './db';
import { esDropValido, formaLimpia } from '../domain/carga';
import { sonExtrasValidos } from '../domain/extras';
import { CUALIDADES, LARGO_CONTEXTO, MOMENTOS, LADOS, LADOS_SERIE, SENALES_ALARMA } from '../domain/listas';
import type { Cualidad, Lado, LadoSerie, Momento, Senal } from '../domain/listas';
import type { Molestia, Serie, Sesion } from '../domain/types';

/** UUID v4 (Supabase guarda los ids de datos de la usuaria como uuid). */
export function uid(): string {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0'));
  return `${h.slice(0, 4).join('')}-${h.slice(4, 6).join('')}-${h.slice(6, 8).join('')}-${h.slice(8, 10).join('')}-${h.slice(10).join('')}`;
}

// ---------- Cola de cambios para la sincronización ----------

let reloj = 0;
const oyentes = new Set<() => void>();

/** Avisa (por ejemplo, para sincronizar) cuando hay un cambio local nuevo. */
export function alHaberCambios(cb: () => void): () => void {
  oyentes.add(cb);
  return () => oyentes.delete(cb);
}

/** Marca un registro como pendiente de subir. Debe llamarse dentro de la misma transacción del cambio. */
export async function marcarSucio(db: MasterTrainerDB, tabla: string, registroId: string) {
  reloj += 1;
  await db.cola.put({ tabla, registroId, t: Date.now() * 1000 + (reloj % 1000) });
  queueMicrotask(() => oyentes.forEach((cb) => cb()));
}

/** Fecha local en formato YYYY-MM-DD (no UTC: la sesión de las 11 pm cuenta como de ese día). */
export function fechaLocal(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// ---------- Sesiones y series ----------

export async function sesionActiva(db: MasterTrainerDB = dbGlobal): Promise<Sesion | undefined> {
  const todas = await db.sesiones.toArray();
  return todas.filter((s) => s.fin === null).sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
}

export async function iniciarSesion(db: MasterTrainerDB = dbGlobal, ahora = new Date()): Promise<Sesion> {
  const existente = await sesionActiva(db);
  if (existente) return existente;
  const s: Sesion = {
    id: uid(), fecha: fechaLocal(ahora), inicio: ahora.toISOString(),
    fin: null, duracionMin: null, rpeGlobal: null, ejercicioIds: [], movilidadIds: [], sustituciones: {},
  };
  await db.transaction('rw', [db.sesiones, db.cola], async () => {
    await db.sesiones.add(s);
    await marcarSucio(db, 'sesiones', s.id);
  });
  return s;
}

export async function agregarEjercicio(db: MasterTrainerDB, sesionId: string, ejercicioId: string) {
  await db.transaction('rw', [db.sesiones, db.cola], async () => {
    const s = await db.sesiones.get(sesionId);
    if (!s) throw new Error('Sesión no encontrada');
    if (s.ejercicioIds.includes(ejercicioId)) return;
    await db.sesiones.update(sesionId, { ejercicioIds: [...s.ejercicioIds, ejercicioId] });
    await marcarSucio(db, 'sesiones', sesionId);
  });
}

/**
 * Cambia un ejercicio de la sesión por otro, en el mismo lugar de la lista. Solo si todavía no tiene series:
 * lo ya registrado no se mueve de ejercicio.
 */
export async function reemplazarEjercicioDeSesion(db: MasterTrainerDB, sesionId: string, viejoId: string, nuevoId: string) {
  await db.transaction('rw', [db.sesiones, db.series, db.cola], async () => {
    const s = await db.sesiones.get(sesionId);
    if (!s) throw new Error('Sesión no encontrada');
    if (!s.ejercicioIds.includes(viejoId)) throw new Error('Ese ejercicio ya no está en la sesión.');
    if (viejoId === nuevoId) return;
    if ((await db.series.where('[sesionId+ejercicioId]').equals([sesionId, viejoId]).count()) > 0) {
      throw new Error('Ya registraste series de este ejercicio. Quítalas para poder reemplazarlo.');
    }
    const ids = s.ejercicioIds.includes(nuevoId)
      ? s.ejercicioIds.filter((id) => id !== viejoId)
      : s.ejercicioIds.map((id) => (id === viejoId ? nuevoId : id));
    await db.sesiones.update(sesionId, { ejercicioIds: ids });
    await marcarSucio(db, 'sesiones', sesionId);
  });
}

export interface DatosSerie {
  sesionId: string;
  ejercicioId: string;
  lado: LadoSerie;
  repeticiones: number;
  carga: number;
  rpe: number | null;
}

export async function agregarSerie(db: MasterTrainerDB, d: DatosSerie): Promise<Serie> {
  if (!LADOS_SERIE.includes(d.lado)) throw new Error('Lado inválido');
  if (!Number.isInteger(d.repeticiones) || d.repeticiones < 1) throw new Error('Repeticiones inválidas');
  if (!Number.isFinite(d.carga) || d.carga < 0) throw new Error('Carga inválida');
  if (d.rpe !== null && (!Number.isInteger(d.rpe) || d.rpe < 1 || d.rpe > 10)) throw new Error('RPE inválido');
  return db.transaction('rw', [db.series, db.formasCarga, db.cola], async () => {
    const previas = await db.series.where('[sesionId+ejercicioId]').equals([d.sesionId, d.ejercicioId]).count();
    // La serie guarda cómo se anotó: si luego cambia la forma del ejercicio, lo ya registrado no se reinterpreta solo.
    const f = await db.formasCarga.where('ejercicioId').equals(d.ejercicioId).first();
    const serie: Serie = { id: uid(), orden: previas + 1, ...d, ...(f ? { forma: formaLimpia(f) } : {}) };
    await db.series.add(serie);
    await marcarSucio(db, 'series', serie.id);
    return serie;
  });
}

/** Quita una serie y vuelve a numerar las que quedan, para que `orden` no tenga huecos. */
export async function eliminarSerie(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.series, db.cola], async () => {
    const s = await db.series.get(id);
    await db.series.delete(id);
    await marcarSucio(db, 'series', id);
    if (!s) return;
    const resto = (await db.series.where('[sesionId+ejercicioId]').equals([s.sesionId, s.ejercicioId]).toArray())
      .sort((a, b) => a.orden - b.orden);
    for (let i = 0; i < resto.length; i++) {
      if (resto[i].orden !== i + 1) {
        await db.series.update(resto[i].id, { orden: i + 1 });
        await marcarSucio(db, 'series', resto[i].id);
      }
    }
  });
}

/** Corrige la carga, las repeticiones (o segundos), el RPE, los drops o los extras (pulsos, isométrico) de una serie ya registrada. */
export async function actualizarSerie(
  db: MasterTrainerDB, id: string, cambios: Partial<Pick<Serie, 'carga' | 'repeticiones' | 'rpe' | 'drops' | 'extras'>>,
) {
  if (cambios.drops != null && (!Array.isArray(cambios.drops) || cambios.drops.length > 6 || !cambios.drops.every(esDropValido))) throw new Error('Drop inválido');
  if (cambios.extras != null && !sonExtrasValidos(cambios.extras)) throw new Error('Extra inválido');
  if (cambios.repeticiones !== undefined && (!Number.isInteger(cambios.repeticiones) || cambios.repeticiones < 1)) throw new Error('Repeticiones inválidas');
  if (cambios.carga !== undefined && (!Number.isFinite(cambios.carga) || cambios.carga < 0)) throw new Error('Carga inválida');
  if (cambios.rpe != null && (!Number.isInteger(cambios.rpe) || cambios.rpe < 1 || cambios.rpe > 10)) throw new Error('RPE inválido');
  await db.transaction('rw', [db.series, db.cola], async () => {
    if (!(await db.series.get(id))) throw new Error('Serie no encontrada');
    await db.series.update(id, cambios);
    await marcarSucio(db, 'series', id);
  });
}

/** Última serie registrada de un ejercicio en sesiones anteriores (para prellenar). */
export async function ultimaSerie(
  db: MasterTrainerDB, ejercicioId: string, excluirSesionId?: string,
): Promise<Serie | undefined> {
  const series = await db.series.where('ejercicioId').equals(ejercicioId).toArray();
  const candidatas = series.filter((s) => s.sesionId !== excluirSesionId);
  if (!candidatas.length) return undefined;
  const sesiones = new Map((await db.sesiones.bulkGet([...new Set(candidatas.map((s) => s.sesionId))]))
    .filter((s): s is Sesion => !!s).map((s) => [s.id, s]));
  candidatas.sort((a, b) =>
    (sesiones.get(b.sesionId)?.inicio ?? '').localeCompare(sesiones.get(a.sesionId)?.inicio ?? '') || b.orden - a.orden);
  return candidatas[0];
}

export async function finalizarSesion(
  db: MasterTrainerDB, id: string, rpeGlobal: number | null, ahora = new Date(),
) {
  if (rpeGlobal !== null && (!Number.isInteger(rpeGlobal) || rpeGlobal < 1 || rpeGlobal > 10)) {
    throw new Error('RPE inválido');
  }
  await db.transaction('rw', [db.sesiones, db.cola], async () => {
    const s = await db.sesiones.get(id);
    if (!s) throw new Error('Sesión no encontrada');
    const duracionMin = Math.max(0, Math.round((ahora.getTime() - new Date(s.inicio).getTime()) / 60000));
    await db.sesiones.update(id, { fin: ahora.toISOString(), duracionMin, rpeGlobal });
    await marcarSucio(db, 'sesiones', id);
  });
}

/**
 * Cierra el día. Si es de hoy, la duración sale del reloj; si es un día pasado que se
 * registró después (a mano), no se inventa una duración.
 */
export async function cerrarDia(db: MasterTrainerDB, id: string, rpeGlobal: number | null, ahora = new Date()) {
  const s = await db.sesiones.get(id);
  if (!s) throw new Error('Sesión no encontrada');
  if (s.fecha === fechaLocal(ahora)) return finalizarSesion(db, id, rpeGlobal, ahora);
  if (rpeGlobal !== null && (!Number.isInteger(rpeGlobal) || rpeGlobal < 1 || rpeGlobal > 10)) throw new Error('RPE inválido');
  await db.transaction('rw', [db.sesiones, db.cola], async () => {
    await db.sesiones.update(id, { fin: s.inicio, duracionMin: null, rpeGlobal });
    await marcarSucio(db, 'sesiones', id);
  });
}

/** Una sesión que quedó abierta de un día anterior se cierra sin duración, para que no se confunda con la de hoy. */
export async function cerrarSesionesAbandonadas(db: MasterTrainerDB, ahora = new Date()) {
  const hoy = fechaLocal(ahora);
  const viejas = (await db.sesiones.toArray()).filter((s) => s.fin === null && s.fecha < hoy);
  if (!viejas.length) return 0;
  await db.transaction('rw', [db.sesiones, db.cola], async () => {
    for (const s of viejas) {
      await db.sesiones.update(s.id, { fin: s.inicio, duracionMin: null });
      await marcarSucio(db, 'sesiones', s.id);
    }
  });
  return viejas.length;
}

export async function eliminarSesion(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.sesiones, db.series, db.molestias, db.cola], async () => {
    for (const k of await db.series.where('sesionId').equals(id).primaryKeys()) await marcarSucio(db, 'series', k);
    for (const k of await db.molestias.where('sesionId').equals(id).primaryKeys()) await marcarSucio(db, 'molestias', k);
    await db.series.where('sesionId').equals(id).delete();
    await db.molestias.where('sesionId').equals(id).delete();
    await db.sesiones.delete(id);
    await marcarSucio(db, 'sesiones', id);
  });
}

// ---------- Molestias ----------

export interface DatosMolestia {
  zonaId: string;
  lado: Lado;
  intensidad: number;
  cualidad: Cualidad | null;
  momento: Momento | null;
  sesionId: string | null;
  ejercicioId: string | null;
  /** Señales de alarma marcadas (solo valen con molestia: un 0 no las lleva). */
  senales?: Senal[];
  /** Qué estabas haciendo (opcional, solo con molestia). */
  contexto?: string | null;
}

export async function registrarMolestia(db: MasterTrainerDB, d: DatosMolestia, ahora = new Date()): Promise<Molestia> {
  if (!Number.isInteger(d.intensidad) || d.intensidad < 0 || d.intensidad > 10) throw new Error('Intensidad inválida');
  if (!LADOS.includes(d.lado)) throw new Error('Lado inválido');
  if (!(await db.zonas.get(d.zonaId))) throw new Error('Zona desconocida');
  if (d.intensidad > 0) {
    if (!d.cualidad || !CUALIDADES.includes(d.cualidad)) throw new Error('Falta la cualidad de la molestia');
    if (!d.momento || !MOMENTOS.includes(d.momento)) throw new Error('Falta el momento de la molestia');
  }
  for (const s of d.senales ?? []) if (!SENALES_ALARMA.includes(s)) throw new Error('Señal de alarma inválida');
  const contexto = d.intensidad > 0 ? (d.contexto ?? '').trim() : '';
  if (contexto.length > LARGO_CONTEXTO) throw new Error(`La nota de contexto admite hasta ${LARGO_CONTEXTO} caracteres`);
  const m: Molestia = {
    id: uid(), fecha: ahora.toISOString(), zonaId: d.zonaId, lado: d.lado, intensidad: d.intensidad,
    cualidad: d.intensidad > 0 ? d.cualidad : null, momento: d.intensidad > 0 ? d.momento : null,
    empeoraCon: [], aliviaCon: [], sesionId: d.sesionId, ejercicioId: d.ejercicioId,
    senales: d.intensidad > 0 ? [...new Set(d.senales ?? [])] : [],
    contexto: contexto || null,
  };
  await db.transaction('rw', [db.molestias, db.cola], async () => {
    // Una molestia real reemplaza al "sin molestia" previo de la misma zona en ese ejercicio y sesión.
    if (m.intensidad > 0 && m.sesionId && m.ejercicioId) {
      const previas = await db.molestias.where('[sesionId+ejercicioId]').equals([m.sesionId, m.ejercicioId]).toArray();
      const ceros = previas.filter((p) => p.zonaId === m.zonaId && p.intensidad === 0).map((p) => p.id);
      if (ceros.length) {
        await db.molestias.bulkDelete(ceros);
        for (const id of ceros) await marcarSucio(db, 'molestias', id);
      }
    }
    await db.molestias.add(m);
    await marcarSucio(db, 'molestias', m.id);
  });
  return m;
}

export interface DatosSeguimiento {
  /** La intensidad ahora (0 = ya no hay molestia). */
  intensidad: number;
  /** Si cambió el tipo de sensación; por defecto, el del registro anterior. */
  cualidad?: Cualidad | null;
  /** Lo que hiciste desde el registro anterior (ids de prehab o de ejercicios). Vacío: nada en particular. */
  trasHacer: string[];
}

/**
 * «¿Cómo va ahora?»: un registro nuevo que continúa a otro (misma zona y lado). Guarda lo hecho entre ambos y, según
 * haya bajado o subido, lo copia también en «alivia con» o «empeora con». Con molestia, el momento es «después».
 */
export async function registrarSeguimiento(db: MasterTrainerDB, previaId: string, d: DatosSeguimiento, ahora = new Date()): Promise<Molestia> {
  const previa = await db.molestias.get(previaId);
  if (!previa) throw new Error('No encuentro el registro anterior');
  if (!Number.isInteger(d.intensidad) || d.intensidad < 0 || d.intensidad > 10) throw new Error('Intensidad inválida');
  const hecho = [...new Set(d.trasHacer)];
  for (const id of hecho) {
    if (!(await db.movilidades.get(id)) && !(await db.ejercicios.get(id))) throw new Error(`No conozco «${id}»`);
  }
  const cualidad = d.intensidad > 0 ? (d.cualidad ?? previa.cualidad ?? 'tensión') : null;
  if (cualidad && !CUALIDADES.includes(cualidad)) throw new Error('Cualidad inválida');
  const m: Molestia = {
    id: uid(), fecha: ahora.toISOString(), zonaId: previa.zonaId, lado: previa.lado, intensidad: d.intensidad,
    cualidad, momento: d.intensidad > 0 ? 'después' : null,
    aliviaCon: d.intensidad < previa.intensidad ? hecho : [],
    empeoraCon: d.intensidad > previa.intensidad ? hecho : [],
    sesionId: null, ejercicioId: null, senales: [], previaId: previa.id, trasHacer: hecho,
  };
  await db.transaction('rw', [db.molestias, db.cola], async () => {
    await db.molestias.add(m);
    await marcarSucio(db, 'molestias', m.id);
  });
  return m;
}

/**
 * Un toque: registra 0 ("sin molestia") en cada zona que carga el ejercicio y todavía
 * no tiene registro en esta sesión. Es evidencia negativa; distinto de "sin registro".
 */
export async function registrarSinMolestia(
  db: MasterTrainerDB, sesionId: string, ejercicioId: string, ahora = new Date(),
): Promise<Molestia[]> {
  const ej = await db.ejercicios.get(ejercicioId);
  if (!ej) throw new Error('Ejercicio no encontrado');
  const existentes = await db.molestias.where('[sesionId+ejercicioId]').equals([sesionId, ejercicioId]).toArray();
  const yaRegistradas = new Set(existentes.map((m) => m.zonaId));
  const nuevas: Molestia[] = [];
  for (const zonaId of ej.zonasCargadas) {
    if (yaRegistradas.has(zonaId)) continue;
    nuevas.push(await registrarMolestia(db, {
      zonaId, lado: 'central', intensidad: 0, cualidad: null, momento: null, sesionId, ejercicioId,
    }, ahora));
  }
  return nuevas;
}

export async function eliminarMolestia(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.molestias, db.cola], async () => {
    await db.molestias.delete(id);
    await marcarSucio(db, 'molestias', id);
  });
}

// ---------- Exportar, importar y borrar ----------

/** Claves de `meta` que son de este dispositivo (cursores, cuenta): no se exportan ni se importan. */
export const PREFIJO_LOCAL = 'local:';
export const PREFIJO_CURSOR = `${PREFIJO_LOCAL}cursor:`;

/** Tablas con datos de la usuaria que se sincronizan con la nube. */
export const TABLAS_USUARIO = ['sesiones', 'series', 'molestias', 'resultadosTest', 'hipotesis', 'planDias', 'planFechas', 'rutinas', 'consideraciones',
  'formasCarga', 'ajustesDieta', 'registrosDieta', 'pesosCorporales', 'perfiles', 'nivelesFuerza', 'doms'] as const;

export const FORMATO_EXPORTACION = 'master-trainer/exportacion';
export const VERSION_EXPORTACION = 1;

export interface Exportacion {
  formato: typeof FORMATO_EXPORTACION;
  version: number;
  exportadoEn: string;
  tablas: Record<string, unknown[]>;
}

export async function exportarTodo(db: MasterTrainerDB = dbGlobal): Promise<Exportacion> {
  const tablas: Record<string, unknown[]> = {};
  for (const t of TABLAS) tablas[t] = await db.table(t).toArray();
  // Los cursores de sincronización y la cuenta son de este dispositivo: no se exportan.
  tablas.meta = (tablas.meta as { clave: string }[]).filter((m) => !m.clave.startsWith(PREFIJO_LOCAL));
  return { formato: FORMATO_EXPORTACION, version: VERSION_EXPORTACION, exportadoEn: new Date().toISOString(), tablas };
}

function esExportacion(x: unknown): x is Exportacion {
  const e = x as Exportacion;
  return !!e && e.formato === FORMATO_EXPORTACION && typeof e.version === 'number'
    && !!e.tablas && typeof e.tablas === 'object';
}

/** Reemplaza todos los datos por los del archivo. Valida antes de borrar nada. */
export async function importarTodo(db: MasterTrainerDB, datos: unknown) {
  if (!esExportacion(datos)) throw new Error('El archivo no es una exportación de Master Trainer.');
  if (datos.version > VERSION_EXPORTACION) throw new Error('El archivo viene de una versión más nueva de la app.');
  for (const t of TABLAS) {
    if (datos.tablas[t] !== undefined && !Array.isArray(datos.tablas[t])) {
      throw new Error(`La tabla "${t}" del archivo no es válida.`);
    }
  }
  await db.transaction('rw', [...TABLAS.map((t) => db.table(t)), db.cola], async () => {
    // Lo propio del dispositivo (la cuenta) se conserva; los cursores se reinician para volver a bajar todo.
    const delDispositivo = (await db.meta.toArray()).filter((m) => m.clave.startsWith(PREFIJO_LOCAL) && !m.clave.startsWith(PREFIJO_CURSOR));
    for (const t of TABLAS) {
      await db.table(t).clear();
      const filas = (datos.tablas[t] ?? [])
        .filter((f) => !(t === 'meta' && String((f as { clave?: string }).clave).startsWith(PREFIJO_LOCAL)))
        // Los archivos de versiones anteriores no traen los campos que se añadieron después.
        .map((f) => (t === 'sesiones' ? { movilidadIds: [], sustituciones: {}, ...(f as object) } : t === 'molestias' ? { senales: [], ...(f as object) } : f));
      if (filas.length) await db.table(t).bulkAdd(filas);
    }
    if (delDispositivo.length) await db.meta.bulkPut(delDispositivo);
    // Lo importado manda: se sube todo en la próxima sincronización.
    await db.cola.clear();
    for (const t of TABLAS_USUARIO) {
      for (const id of await db.table(t).toCollection().primaryKeys()) await marcarSucio(db, t, String(id));
    }
    // Las filas personales del catálogo (ejercicios propios, criterio propio de un test) también son de la usuaria.
    for (const t of ['ejercicios', 'tests'] as const) {
      for (const id of await db.table(t).filter((f: { aplicaA?: string }) => f.aplicaA === 'personal').primaryKeys()) await marcarSucio(db, t, String(id));
    }
  });
}

/** Borrado completo de todos los datos, incluida la semilla (se reimporta al iniciar). */
export async function borrarTodo(db: MasterTrainerDB = dbGlobal) {
  await db.transaction('rw', [...TABLAS.map((t) => db.table(t)), db.cola], async () => {
    for (const t of TABLAS) await db.table(t).clear();
    await db.cola.clear();
  });
}
