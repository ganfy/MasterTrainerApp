// Listas cerradas: ninguna entrada que influya en una decisión es texto libre.

export const CUALIDADES = [
  'tensión',
  'ardor',
  'punzada',
  'dolor sordo',
  'pulsátil',
  'hormigueo o entumecimiento',
  'rigidez',
  'fatiga muscular',
] as const;
export type Cualidad = (typeof CUALIDADES)[number];

export const MOMENTOS = ['durante el ejercicio', 'después', 'a la mañana siguiente', 'fuera del entrenamiento'] as const;
/** Largo máximo de la nota de contexto de una molestia (igual que el CHECK de la migración 019). */
export const LARGO_CONTEXTO = 120;
export type Momento = (typeof MOMENTOS)[number];

/**
 * Señales de alarma que se pueden marcar al registrar una molestia. Lista cerrada: la lista inicial
 * es de ejemplo y debe validarla un profesional antes de darla por buena.
 */
export const SENALES_ALARMA = [
  'hormigueo o entumecimiento que se irradia',
  'dolor nocturno o en reposo que aumenta',
  'golpe o lesión reciente',
] as const;
export type Senal = (typeof SENALES_ALARMA)[number];

// Semáforo de seguridad
export const COLORES_SEMAFORO = ['rojo', 'amarillo', 'verde'] as const;
export type ColorSemaforo = (typeof COLORES_SEMAFORO)[number];

/** Lo que el semáforo pide hacer; cada regla elige de esta lista. */
export const ACCIONES_SEMAFORO = [
  'no recomendar ejercicios de la zona',
  'consultar a un profesional',
  'regresar o sustituir el ejercicio',
  'reducir carga o volumen',
  'priorizar movilidad',
  'continuar y registrar',
] as const;
export type AccionSemaforo = (typeof ACCIONES_SEMAFORO)[number];

// Prehab: categorías, grupos y momento de cada rutina (listas cerradas).
export const CATEGORIAS_PREHAB = ['calentamiento', 'movilidad', 'activación', 'rehabilitación'] as const;
export type CategoriaPrehab = (typeof CATEGORIAS_PREHAB)[number];

/** Los grupos son los del catálogo de ejercicios (bíceps, tríceps y antebrazos van juntos en «brazos»). */
export const GRUPOS_PREHAB = [
  'cuerpo completo', 'glúteos', 'cuádriceps', 'isquiotibiales', 'aductores', 'pantorrillas y tobillo',
  'pecho', 'espalda', 'hombros', 'brazos', 'core',
] as const;
export type GrupoPrehab = (typeof GRUPOS_PREHAB)[number];

/** Grupos musculares donde se anota el DOMS (agujetas). Mismos nombres que en prehab; igual que el CHECK de la migración 020. */
export const GRUPOS_DOMS = [
  'glúteos', 'cuádriceps', 'isquiotibiales', 'aductores', 'pantorrillas y tobillo',
  'pecho', 'espalda', 'hombros', 'brazos', 'core',
] as const;
export type GrupoDoms = (typeof GRUPOS_DOMS)[number];

export const MOMENTOS_PREHAB = ['antes de entrenar', 'después de entrenar o en un día libre'] as const;
export type MomentoPrehab = (typeof MOMENTOS_PREHAB)[number];

export const LADOS = ['izquierdo', 'derecho', 'central'] as const;
export type Lado = (typeof LADOS)[number];

// En una serie, "ambos" significa que se trabajó con los dos lados a la vez.
export const LADOS_SERIE = ['ambos', 'izquierdo', 'derecho'] as const;
export type LadoSerie = (typeof LADOS_SERIE)[number];

export const INTENSIDADES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

// Catálogo de ejercicios
export const PATRONES = [
  'dominante de rodilla',
  'bisagra de cadera',
  'empuje horizontal',
  'empuje vertical',
  'tracción horizontal',
  'tracción vertical',
  'impacto',
  'core',
  'aislamiento',
] as const;
export type Patron = (typeof PATRONES)[number];

export const TIPOS_CARGA = ['peso corporal', 'externa libre', 'máquina o polea', 'banda'] as const;
export type TipoCarga = (typeof TIPOS_CARGA)[number];

// Metadatos de trazabilidad
export const ORIGENES = ['investigación', 'app de referencia', 'terapia personal'] as const;
export type Origen = (typeof ORIGENES)[number];

export const ESTADOS = ['borrador', 'revisado', 'validado'] as const;
export type Estado = (typeof ESTADOS)[number];

export const CONFIANZAS = ['bajo', 'medio', 'alto'] as const;
export type Confianza = (typeof CONFIANZAS)[number];

export const APLICA_A = ['general', 'personal'] as const;
export type AplicaA = (typeof APLICA_A)[number];

export const TIPOS_ARISTA = [
  'carga',
  'evalúa',
  'contribuye a',
  'trabaja',
  'sustituye o progresa a',
  'provocó',
] as const;
export type TipoArista = (typeof TIPOS_ARISTA)[number];

export const ORIGEN_DATO = ['conocimiento', 'observada'] as const;
export type OrigenDato = (typeof ORIGEN_DATO)[number];

export const TIPOS_REGLA = ['semáforo', 'sustitución', 'ajuste', 'movilidad', 'hipótesis'] as const;
export type TipoRegla = (typeof TIPOS_REGLA)[number];

export const ESTADOS_HIPOTESIS = ['abierta', 'reforzada', 'debilitada', 'descartada'] as const;
export type EstadoHipotesis = (typeof ESTADOS_HIPOTESIS)[number];

// Valor explícito cuando todavía no se ha conseguido la fuente de un contenido borrador.
export const FUENTE_PENDIENTE = 'por completar';
export const FUENTE_TERAPIA = 'terapia personal';

export const MEDIDAS = ['repeticiones', 'segundos'] as const;
export type Medida = (typeof MEDIDAS)[number];

export const TIPOS_ITEM_PLAN = ['ejercicio', 'movilidad'] as const;
export type TipoItemPlan = (typeof TIPOS_ITEM_PLAN)[number];

/** Qué es una consideración especial: una condición que ya tienes, algo que no haces por ahora, un rango de movimiento o un principio de progresión. */
export const TIPOS_CONSIDERACION = ['condicion', 'restriccion', 'rango', 'principio'] as const;
export type TipoConsideracion = (typeof TIPOS_CONSIDERACION)[number];

// Tests
/** Unidad en que se mide un test. «sí/no» guarda 1 (sí) o 0 (no). */
export const UNIDADES_TEST = ['cm', 'repeticiones', 'segundos', 'sí/no'] as const;
export type UnidadTest = (typeof UNIDADES_TEST)[number];

/**
 * Tipos de criterio de un test: un mínimo o un máximo por lado, la simetría entre lados (lado peor / lado mejor × 100)
 * o un sí/no. Un test puede llevar varios y pasa solo si cumple todos.
 */
export const TIPOS_CRITERIO = ['minimo', 'maximo', 'simetria', 'si-no'] as const;
export type TipoCriterio = (typeof TIPOS_CRITERIO)[number];
