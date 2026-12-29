import type {
  AplicaA, CategoriaPrehab, Confianza, Cualidad, Estado, EstadoHipotesis, GrupoDoms, GrupoPrehab, Lado, LadoSerie, Momento,
  Medida, MomentoPrehab, Origen, OrigenDato, Patron, Senal, TipoArista, TipoCarga, TipoConsideracion, TipoItemPlan, TipoRegla, UnidadTest,
} from './listas';
import type { Drop, FormaCarga } from './carga';
import type { ExtraSerie } from './extras';

export interface Trazabilidad {
  fuente: string; // URL, "terapia personal" o "por completar" (solo en borrador)
  origen: Origen;
  estado: Estado;
  confianza: Confianza;
  aplicaA: AplicaA;
  revisadoPor: string | null; // vacío hasta la validación profesional
  fechaRevision: string | null;
  /** Contenido redactado por un modelo de lenguaje: siempre entra como borrador y se contrasta con fuentes. */
  generadoPorModelo?: boolean;
}

export interface Zona {
  id: string;
  nombre: string;
  region: string;
  padreId: string | null;
  lado: Lado;
}

export interface Ejercicio extends Trazabilidad {
  id: string;
  nombre: string;
  patron: Patron; // patrón de movimiento
  musculosPrimarios: string[];
  musculosSecundarios: string[];
  zonasCargadas: string[]; // ids de zona
  tipoCarga: TipoCarga;
  equipo: string[];
  contraindicadoEn: string[]; // ids de zona
  progresion: string[]; // ids de ejercicio
  regresion: string[];
  sustitutos: string[];
  unilateral: boolean;
  /** Cómo se mide una serie: repeticiones o segundos (plancha, isométricos). Ausente en datos antiguos = repeticiones. */
  medida: Medida;
  instrucciones: string; // redactadas con palabras propias
  /**
   * Otra forma de hacer el mismo ejercicio (con otro equipo: mancuernas en vez de máquina, Smith en vez de barra):
   * el id del ejercicio principal de su familia. Ausente o null = es el principal (o no tiene otras ejecuciones).
   * Cada ejecución lleva su propio historial, porque los pesos no se comparan entre equipos.
   */
  ejecucionDe?: string | null;
}

/** Ejercicio que se hace en lugar del que dice la rutina, solo en la fecha de la sesión. Guarda lo que se muestra, así no depende del catálogo. */
export interface Sustitucion {
  refId: string;
  nombre: string;
  repeticiones: string;
  carga: string;
}

export interface Sesion {
  id: string;
  fecha: string; // YYYY-MM-DD (local)
  inicio: string; // ISO
  fin: string | null;
  duracionMin: number | null;
  rpeGlobal: number | null;
  ejercicioIds: string[]; // ejercicios de la sesión, en orden
  /** Movilidades marcadas como hechas en esta sesión (no llevan carga ni series). */
  movilidadIds: string[];
  /** Reemplazos solo de este día: id de la línea de la rutina → ejercicio que se hizo en su lugar. */
  sustituciones: Record<string, Sustitucion>;
  /** Orden de las líneas de la rutina solo de este día (ids de línea). Vacío o ausente = el de la rutina. */
  orden?: string[];
}

export interface Serie {
  id: string;
  sesionId: string;
  ejercicioId: string;
  orden: number;
  lado: LadoSerie;
  repeticiones: number;
  /** Lo anotado (kg). Cuánto es en total depende de `forma`. */
  carga: number;
  rpe: number | null;
  /** Cómo se anotó la carga (por lado, por mancuerna…). Ausente en las series anteriores = el total. */
  forma?: FormaCarga | null;
  /** Dropset: tramos que siguieron sin descanso, con menos peso (misma forma). Ausente o vacío = serie normal. */
  drops?: Drop[] | null;
  /** Pulsos o isométrico al final de las repeticiones, con el mismo peso y sin descanso. Ausente o vacío = serie normal. */
  extras?: ExtraSerie[] | null;
}

export interface Molestia {
  id: string;
  fecha: string; // ISO
  zonaId: string;
  lado: Lado; // "central" = sin lado específico / ambos
  intensidad: number; // 0 = sin molestia (evidencia negativa)
  cualidad: Cualidad | null;
  momento: Momento | null;
  empeoraCon: string[];
  aliviaCon: string[];
  sesionId: string | null;
  ejercicioId: string | null;
  /** Señales de alarma marcadas al registrar (lista cerrada). Ausente en los registros anteriores a esta versión. */
  senales?: Senal[];
  /** Seguimiento: el registro anterior de la misma molestia («¿cómo va ahora?»). */
  previaId?: string | null;
  /** Seguimiento: lo que hiciste desde el registro anterior (ids de prehab o de ejercicios). Vacío = nada en particular. */
  trasHacer?: string[] | null;
  /** Qué estabas haciendo cuando apareció (en el auto, de pie mucho rato…). Opcional; ausente en registros anteriores. */
  contexto?: string | null;
}

/**
 * DOMS (agujetas) de un grupo muscular en una fecha. Va aparte de las molestias a propósito: es solo seguimiento y
 * ninguna regla (semáforo, patrones, recomendaciones) lo lee. 0 = ese día no hubo; sin fila = sin registro.
 */
export interface Doms {
  id: string;
  fecha: string; // AAAA-MM-DD
  grupo: GrupoDoms;
  intensidad: number;
}

/** Criterio estructurado de un test (ver `src/domain/tests.ts`). */
export type Criterio =
  | { tipo: 'minimo'; valor: number }
  | { tipo: 'maximo'; valor: number }
  | { tipo: 'simetria'; minPct: number }
  | { tipo: 'si-no' };

export interface Test extends Trazabilidad {
  id: string;
  nombre: string;
  evaluaId: string; // zona principal que evalúa (las demás, en las aristas «evalúa»)
  procedimiento: string;
  unidad: UnidadTest | string;
  /** Texto del criterio, para leerlo; el que decide es `criterios`. */
  criterioReferencia: string;
  conLado: boolean;
  /** Pasa si cumple todos. Ausente o vacío en filas de versiones anteriores: sin criterio, no pasa. */
  criterios?: Criterio[];
  /** Condiciones del catálogo de adaptaciones a las que se vincula. */
  condicionIds?: string[];
  /** Ejercicio o entrada de prehab cuyo dibujo sirve de demostración. */
  demoId?: string | null;
  /** Fila personal que sustituye el criterio de un test general (manda sobre él). */
  sustituyeId?: string | null;
}

export interface ResultadoTest {
  id: string;
  testId: string;
  fecha: string;
  lado: Lado;
  valor: number;
  /** Lo calcula `evaluarToma` al guardar (nunca se teclea); al mostrar se recalcula con el criterio vigente. */
  pasa: boolean;
  /** Agrupa los lados de una misma toma. */
  toma?: string | null;
  /** Molestia (o «sin molestia») registrada al hacer el test. */
  molestiaId?: string | null;
}

/**
 * Entrada del catálogo de prehab: calentamiento, movilidad, activación o rehabilitación.
 * `categoria` falta en filas de versiones anteriores: se lee como «movilidad» (ver `categoriaDe`).
 */
export interface Movilidad extends Trazabilidad {
  id: string;
  nombre: string;
  categoria: CategoriaPrehab;
  zonasQueTrabaja: string[];
  duracion: string;
  instrucciones: string;
}

/** Un tramo de una rutina de prehab: todas sus entradas son de la misma categoría. */
export interface BloquePrehab {
  categoria: CategoriaPrehab;
  movilidadIds: string[];
}

/** Rutina de prehab para un grupo muscular: bloques en el orden calentamiento, movilidad, activación y rehabilitación. */
export interface RutinaPrehab extends Trazabilidad {
  id: string;
  nombre: string;
  grupo: GrupoPrehab;
  cuando: MomentoPrehab;
  /** Duración aproximada, en minutos. */
  duracionMin: number;
  objetivo: string;
  bloques: BloquePrehab[];
}

export interface Regla extends Trazabilidad {
  id: string;
  tipo: TipoRegla;
  condicion: Record<string, unknown>;
  accion: Record<string, unknown>;
  peso: number;
  explicacion: string;
}

export interface Hipotesis {
  id: string;
  zonaSintomaId: string;
  zonaContribuyenteId: string;
  puntaje: number;
  evidencias: Record<string, unknown>[];
  estado: EstadoHipotesis;
  fecha: string;
}

export interface Arista extends Trazabilidad {
  id: string;
  origenId: string;
  destinoId: string;
  tipo: TipoArista;
  peso: number; // 0 a 1
  origenDato: OrigenDato;
}

/** Una línea de la rutina de un día: un ejercicio con series o una movilidad que solo se marca. */
export interface ItemPlan {
  id: string;
  tipo: TipoItemPlan;
  refId: string; // ejercicio o movilidad del catálogo
  nombre: string; // como ella lo llama
  bloque: string;
  series: number; // 0 en las movilidades
  repeticiones: string; // objetivo en texto: "12-16", "30-45 s", "8 por lado"
  carga: string; // referencia en texto: "40 kg por lado"
  /** Indicación propia de la línea («arco 90°→45°, sin bloquear»). Ausente en las rutinas anteriores. */
  nota?: string;
  /** Descanso entre series, en segundos. Ausente = el general del reloj; 0 = sin descanso. */
  descanso?: number;
}

/** Rutina de un día de la semana (0 = lunes … 6 = domingo). */
export interface PlanDia {
  id: string;
  dia: number;
  titulo: string;
  items: ItemPlan[];
}

/**
 * Rutina de una fecha concreta: se ve en lugar de la del día de la semana solo ese día y no la modifica.
 * Es de la usuaria y se sincroniza. No es una sesión: no cuenta como entrenamiento hasta que se registre algo.
 */
export interface PlanFecha {
  id: string;
  fecha: string; // YYYY-MM-DD (local)
  titulo: string;
  items: ItemPlan[];
}

/** Rutina guardada: una plantilla de día (ejercicios, series y notas) que se puede poner en cualquier día de la semana. */
export interface Rutina {
  id: string;
  nombre: string;
  /** En qué se centra («Pierna: glúteo y cuádriceps»). Puede ir vacío. */
  enfoque: string;
  items: ItemPlan[];
  creada: string; // ISO
}

/**
 * Algo que el entrenamiento debe tener en cuenta y que ella misma registra: una condición, un ejercicio que no hace
 * por ahora, un rango de movimiento o un principio de progresión. Es una nota personal, no un diagnóstico.
 */
export interface Consideracion {
  id: string;
  tipo: TipoConsideracion;
  titulo: string;
  texto: string;
  /** Condición del catálogo de adaptaciones a la que se asocia (para ver sus consejos). */
  condicionId: string | null;
  /** Ejercicios a los que afecta. Vacío = general (o por zona, si hay zonas). */
  ejercicioIds: string[];
  /** Zonas a las que afecta; solo cuenta cuando no se nombran ejercicios. */
  zonaIds: string[];
  activa: boolean;
  creada: string; // ISO
}

export interface Meta {
  clave: string;
  valor: unknown;
}
