// Listas cerradas: ninguna entrada que influya en una decisión es texto libre.

export const CUALIDADES = [
  'tensión',
  'ardor',
  'punzada',
  'pulsátil',
  'hormigueo o entumecimiento',
  'rigidez',
  'fatiga muscular',
] as const;
export type Cualidad = (typeof CUALIDADES)[number];

export const MOMENTOS = ['durante el ejercicio', 'después', 'a la mañana siguiente'] as const;
export type Momento = (typeof MOMENTOS)[number];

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
