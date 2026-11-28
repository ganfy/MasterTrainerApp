import { CATEGORIAS_PREHAB, GRUPOS_PREHAB, MOMENTOS_PREHAB, type CategoriaPrehab } from './listas';
import type { EstadoMovilidad } from './semaforo';
import type { Movilidad, RutinaPrehab } from './types';
import { validarTrazabilidad } from './trazabilidad';

export const ETIQUETA_CATEGORIA: Record<CategoriaPrehab, string> = {
  calentamiento: 'Calentamiento',
  movilidad: 'Movilidad',
  'activación': 'Activación',
  'rehabilitación': 'Rehabilitación',
};

export const AYUDA_CATEGORIA: Record<CategoriaPrehab, string> = {
  calentamiento: 'Subir la temperatura y ensayar el movimiento antes de entrenar.',
  movilidad: 'Ganar o mantener rango de movimiento con estiramientos y movimientos suaves.',
  'activación': 'Despertar músculos que cuesta sentir o que estabilizan una articulación, antes de cargarla.',
  'rehabilitación': 'Carga suave y progresiva, a menudo isométrica o excéntrica, para volver a entrenar una zona. Con molestia, úsala con indicación de un profesional.',
};

/** Las filas de versiones anteriores no traen categoría: son movilidad. */
export const categoriaDe = (m: { categoria?: CategoriaPrehab }): CategoriaPrehab => m.categoria ?? 'movilidad';

/**
 * Con una zona en amarillo la movilidad y la activación se priorizan (el semáforo pide «priorizar movilidad»);
 * el calentamiento y la rehabilitación se hacen con precaución.
 */
export const sePriorizaEnAmarillo = (c: CategoriaPrehab): boolean => c === 'movilidad' || c === 'activación';

export const sinAcentos = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ---------- Rutinas ----------

export interface ItemVista {
  movilidad: Movilidad;
  estado: EstadoMovilidad;
}

export interface BloqueVista {
  categoria: CategoriaPrehab;
  items: ItemVista[];
}

export interface VistaRutina {
  bloques: BloqueVista[];
  /** Zonas que trabaja la rutina, sin repetir. */
  zonas: string[];
  total: number;
  /** Entradas que trabajan una zona en rojo: no se recomiendan. */
  bloqueadas: number;
  /** Entradas que trabajan una zona en amarillo. */
  conPrecaucion: number;
  /** Ids de la rutina que ya no están en el catálogo. */
  faltantes: string[];
}

/** La rutina con cada entrada resuelta y con lo que dice el semáforo de las zonas que trabaja. */
export function vistaDeRutina(
  r: RutinaPrehab,
  catalogo: ReadonlyMap<string, Movilidad>,
  estadoDe: (m: Movilidad) => EstadoMovilidad,
): VistaRutina {
  const faltantes: string[] = [];
  const zonas = new Set<string>();
  let total = 0;
  let bloqueadas = 0;
  let conPrecaucion = 0;
  const bloques: BloqueVista[] = [];
  for (const b of r.bloques) {
    const items: ItemVista[] = [];
    for (const id of b.movilidadIds) {
      const m = catalogo.get(id);
      if (!m) { faltantes.push(id); continue; }
      const estado = estadoDe(m);
      items.push({ movilidad: m, estado });
      for (const z of m.zonasQueTrabaja) zonas.add(z);
      total += 1;
      if (estado.nivel === 'rojo') bloqueadas += 1;
      else if (estado.nivel === 'amarillo') conPrecaucion += 1;
    }
    if (items.length) bloques.push({ categoria: b.categoria, items });
  }
  return { bloques, zonas: [...zonas], total, bloqueadas, conPrecaucion, faltantes };
}

// ---------- Catálogo ----------

export interface FiltroCatalogo {
  categoria?: CategoriaPrehab | null;
  zonaId?: string | null;
  texto?: string;
}

const ORDEN_CATEGORIA = new Map(CATEGORIAS_PREHAB.map((c, i) => [c, i]));

/** Filtra el catálogo y lo deja en orden: por categoría (calentamiento primero) y por nombre. */
export function filtrarCatalogo(movilidades: Movilidad[], f: FiltroCatalogo = {}): Movilidad[] {
  const q = sinAcentos((f.texto ?? '').trim());
  return movilidades
    .filter((m) => !f.categoria || categoriaDe(m) === f.categoria)
    .filter((m) => !f.zonaId || m.zonasQueTrabaja.includes(f.zonaId))
    .filter((m) => !q || sinAcentos(`${m.nombre} ${m.instrucciones}`).includes(q))
    .sort((a, b) => (ORDEN_CATEGORIA.get(categoriaDe(a)) ?? 0) - (ORDEN_CATEGORIA.get(categoriaDe(b)) ?? 0) || a.nombre.localeCompare(b.nombre, 'es'));
}

// ---------- Validación de la semilla ----------

/**
 * Comprueba el catálogo de prehab: trazabilidad, listas cerradas, zonas que existen y rutinas bien formadas
 * (bloques en orden, sin repetir entradas y con cada entrada en un bloque de su categoría).
 */
export function validarPrehab(movilidades: Movilidad[], rutinas: RutinaPrehab[], zonaIds: Iterable<string>): string[] {
  const errores: string[] = [];
  const zonas = new Set(zonaIds);
  const porId = new Map<string, Movilidad>();
  for (const m of movilidades) {
    if (porId.has(m.id)) errores.push(`movilidad ${m.id}: id repetido`);
    porId.set(m.id, m);
    if (!(CATEGORIAS_PREHAB as readonly string[]).includes(m.categoria)) errores.push(`movilidad ${m.id}: categoría inválida «${String(m.categoria)}»`);
    for (const z of m.zonasQueTrabaja) if (!zonas.has(z)) errores.push(`movilidad ${m.id}: zona desconocida ${z}`);
    if (!m.duracion.trim() || !m.instrucciones.trim()) errores.push(`movilidad ${m.id}: falta duración o instrucciones`);
  }
  const ids = new Set<string>();
  for (const r of rutinas) {
    const donde = `rutina ${r.id}`;
    if (ids.has(r.id)) errores.push(`${donde}: id repetido`);
    ids.add(r.id);
    for (const e of validarTrazabilidad(r as unknown as Record<string, unknown>)) errores.push(`${donde}: ${e}`);
    if (!(GRUPOS_PREHAB as readonly string[]).includes(r.grupo)) errores.push(`${donde}: grupo inválido «${String(r.grupo)}»`);
    if (!(MOMENTOS_PREHAB as readonly string[]).includes(r.cuando)) errores.push(`${donde}: momento inválido «${String(r.cuando)}»`);
    if (!Number.isInteger(r.duracionMin) || r.duracionMin < 3 || r.duracionMin > 30) errores.push(`${donde}: duración fuera de 3 a 30 minutos`);
    if (!r.nombre.trim() || !r.objetivo.trim()) errores.push(`${donde}: falta nombre u objetivo`);
    if (r.bloques.length === 0) errores.push(`${donde}: no tiene bloques`);
    let ultima = -1;
    const vistos = new Set<string>();
    for (const b of r.bloques) {
      const orden = ORDEN_CATEGORIA.get(b.categoria);
      if (orden === undefined) { errores.push(`${donde}: categoría de bloque inválida «${String(b.categoria)}»`); continue; }
      if (orden <= ultima) errores.push(`${donde}: bloques fuera de orden o repetidos (${b.categoria})`);
      ultima = orden;
      if (b.movilidadIds.length === 0) errores.push(`${donde}: bloque ${b.categoria} vacío`);
      for (const id of b.movilidadIds) {
        const m = porId.get(id);
        if (!m) { errores.push(`${donde}: ${id} no está en el catálogo`); continue; }
        if (categoriaDe(m) !== b.categoria) errores.push(`${donde}: ${id} es de ${categoriaDe(m)} y está en el bloque ${b.categoria}`);
        if (vistos.has(id)) errores.push(`${donde}: ${id} repetido`);
        vistos.add(id);
      }
    }
  }
  return errores;
}
