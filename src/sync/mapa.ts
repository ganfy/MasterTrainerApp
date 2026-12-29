/** Correspondencia entre las tablas locales (IndexedDB) y las remotas (Postgres). */

export interface ConfigTabla {
  local: string;
  remota: string;
  /** Columnas timestamptz: Postgres las devuelve con otro formato; se normalizan a ISO con "Z". */
  tiempos: string[];
}

/** Catálogo: se baja desde la nube (solo lectura en esta versión). */
export const TABLAS_CATALOGO: ConfigTabla[] = [
  { local: 'zonas', remota: 'zonas', tiempos: [] },
  { local: 'ejercicios', remota: 'ejercicios', tiempos: [] },
  { local: 'tests', remota: 'tests', tiempos: [] },
  { local: 'movilidades', remota: 'movilidades', tiempos: [] },
  { local: 'rutinasPrehab', remota: 'rutinas_prehab', tiempos: [] },
  { local: 'reglas', remota: 'reglas', tiempos: [] },
  { local: 'aristas', remota: 'aristas', tiempos: [] },
];

/**
 * Tablas del catálogo donde la usuaria también escribe filas personales (`aplicaA: 'personal'`): su criterio propio de
 * un test y los ejercicios que crea. Esas filas suben como los datos; las generales nunca entran en la cola. Van antes
 * que los datos (los resultados pueden apuntar a un test personal y las series, a un ejercicio propio).
 */
export const TABLAS_PERSONALES: ConfigTabla[] = [
  { local: 'ejercicios', remota: 'ejercicios', tiempos: [] },
  { local: 'tests', remota: 'tests', tiempos: [] },
];

/** Datos de la usuaria: suben y bajan. El orden respeta las claves foráneas (sesiones antes que series). */
export const TABLAS_DATOS: ConfigTabla[] = [
  { local: 'sesiones', remota: 'sesiones', tiempos: ['inicio', 'fin'] },
  { local: 'series', remota: 'series', tiempos: [] },
  { local: 'molestias', remota: 'molestias', tiempos: ['fecha'] },
  { local: 'resultadosTest', remota: 'resultados_test', tiempos: ['fecha'] },
  { local: 'hipotesis', remota: 'hipotesis', tiempos: ['fecha'] },
  { local: 'planDias', remota: 'plan_dias', tiempos: [] },
  { local: 'planFechas', remota: 'plan_fechas', tiempos: [] },
  { local: 'rutinas', remota: 'rutinas', tiempos: ['creada'] },
  { local: 'consideraciones', remota: 'consideraciones', tiempos: ['creada'] },
  { local: 'formasCarga', remota: 'formas_carga', tiempos: [] },
  { local: 'ajustesDieta', remota: 'ajustes_dieta', tiempos: [] },
  { local: 'registrosDieta', remota: 'registros_dieta', tiempos: ['creada'] },
  { local: 'pesosCorporales', remota: 'pesos_corporales', tiempos: [] },
  { local: 'perfiles', remota: 'perfiles', tiempos: [] },
  { local: 'nivelesFuerza', remota: 'niveles_fuerza', tiempos: [] },
  { local: 'doms', remota: 'doms', tiempos: [] },
];

/** Columnas que solo existen en el servidor. */
const SOLO_SERVIDOR = ['user_id', 'created_at', 'updated_at', 'deleted_at'];

type Fila = Record<string, unknown>;

export const aSnake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const aCamel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

/** Fila local → fila remota. Solo se convierten las claves de primer nivel (el contenido jsonb queda igual). */
export function aRemoto(fila: Fila): Fila {
  const r: Fila = {};
  for (const [k, v] of Object.entries(fila)) r[aSnake(k)] = v === undefined ? null : v;
  r.deleted_at = null; // si el registro estaba marcado como borrado en la nube, se reactiva
  return r;
}

/** Fila remota → fila local. */
export function aLocal(fila: Fila, cfg: ConfigTabla): Fila {
  const r: Fila = {};
  for (const [k, v] of Object.entries(fila)) {
    if (SOLO_SERVIDOR.includes(k)) continue;
    r[aCamel(k)] = cfg.tiempos.includes(k) && typeof v === 'string' ? new Date(v).toISOString() : v;
  }
  return r;
}
