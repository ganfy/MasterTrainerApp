import type {
  AplicaA, Confianza, Cualidad, Estado, EstadoHipotesis, Lado, LadoSerie, Momento,
  Origen, OrigenDato, Patron, TipoArista, TipoCarga, TipoRegla,
} from './listas';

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
  instrucciones: string; // redactadas con palabras propias
}

export interface Sesion {
  id: string;
  fecha: string; // YYYY-MM-DD (local)
  inicio: string; // ISO
  fin: string | null;
  duracionMin: number | null;
  rpeGlobal: number | null;
  ejercicioIds: string[]; // ejercicios de la sesión, en orden
}

export interface Serie {
  id: string;
  sesionId: string;
  ejercicioId: string;
  orden: number;
  lado: LadoSerie;
  repeticiones: number;
  carga: number; // kg
  rpe: number | null;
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
}

export interface Test extends Trazabilidad {
  id: string;
  nombre: string;
  evaluaId: string; // zona o capacidad
  procedimiento: string;
  unidad: string;
  criterioReferencia: string;
  conLado: boolean;
}

export interface ResultadoTest {
  id: string;
  testId: string;
  fecha: string;
  lado: Lado;
  valor: number;
  pasa: boolean;
}

export interface Movilidad extends Trazabilidad {
  id: string;
  nombre: string;
  zonasQueTrabaja: string[];
  duracion: string;
  instrucciones: string;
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

export interface Meta {
  clave: string;
  valor: unknown;
}
