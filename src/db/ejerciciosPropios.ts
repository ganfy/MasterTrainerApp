import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { PATRONES, TIPOS_CARGA, type Medida, type Patron, type TipoCarga } from '../domain/listas';
import { GRUPO_DE_MUSCULO } from '../domain/similitud';
import type { Ejercicio } from '../domain/types';

/**
 * Ejercicios propios: los que la usuaria crea cuando el catálogo no tiene el que hizo. Son filas personales del
 * catálogo (`aplicaA: 'personal'`), se sincronizan con su nube y nunca van a la semilla ni al repositorio.
 * Se piden pocos datos (nombre, grupo, zonas, cómo se mide); lo demás sale del grupo y se puede ajustar.
 */

/** Grupos musculares que se eligen al crear un ejercicio (los mismos que usa la app al hablar de una rutina). */
export const GRUPOS_EJERCICIO = [
  'core', 'glúteos', 'cuádriceps', 'isquiotibiales', 'aductores', 'pantorrillas y tobillo',
  'pecho', 'espalda', 'hombros', 'bíceps', 'tríceps', 'antebrazos',
] as const;
export type GrupoEjercicio = (typeof GRUPOS_EJERCICIO)[number];

/**
 * Lo que se propone al elegir un grupo: músculo principal, zonas que suele cargar y patrón. Son puntos de partida
 * para que el semáforo pueda avisar; la usuaria los cambia si su ejercicio carga otra cosa.
 */
export const PROPUESTA_DE_GRUPO: Record<GrupoEjercicio, { musculos: string[]; zonas: string[]; patron: Patron }> = {
  core: { musculos: ['abdominales'], zonas: ['z-lumbar'], patron: 'core' },
  glúteos: { musculos: ['glúteo mayor'], zonas: ['z-cadera'], patron: 'bisagra de cadera' },
  cuádriceps: { musculos: ['cuádriceps'], zonas: ['z-rodilla'], patron: 'dominante de rodilla' },
  isquiotibiales: { musculos: ['isquiotibiales'], zonas: ['z-isquiotibial'], patron: 'bisagra de cadera' },
  aductores: { musculos: ['aductores'], zonas: ['z-ingle'], patron: 'aislamiento' },
  'pantorrillas y tobillo': { musculos: ['gemelos'], zonas: ['z-tobillo'], patron: 'aislamiento' },
  pecho: { musculos: ['pectoral mayor'], zonas: ['z-hombro'], patron: 'empuje horizontal' },
  espalda: { musculos: ['dorsal ancho'], zonas: ['z-hombro', 'z-escapula'], patron: 'tracción horizontal' },
  hombros: { musculos: ['deltoides'], zonas: ['z-hombro'], patron: 'empuje vertical' },
  bíceps: { musculos: ['bíceps'], zonas: ['z-codo'], patron: 'aislamiento' },
  tríceps: { musculos: ['tríceps'], zonas: ['z-codo'], patron: 'aislamiento' },
  antebrazos: { musculos: ['antebrazo'], zonas: ['z-muneca'], patron: 'aislamiento' },
};

/** Músculos del catálogo que pertenecen a un grupo (para afinar). */
export function musculosDeGrupo(g: GrupoEjercicio): string[] {
  return Object.entries(GRUPO_DE_MUSCULO).filter(([, grupo]) => grupo === g).map(([m]) => m);
}

/** Grupos de una lista de músculos, sin repetir y en el orden de la lista cerrada. */
export function gruposDe(musculos: readonly string[]): GrupoEjercicio[] {
  const gs = new Set(musculos.map((m) => GRUPO_DE_MUSCULO[m]));
  return GRUPOS_EJERCICIO.filter((g) => gs.has(g));
}

/** Propuesta completa para un conjunto de grupos: unión de músculos y zonas; el patrón, el del primer grupo. */
export function propuesta(grupos: readonly GrupoEjercicio[]): { musculos: string[]; zonas: string[]; patron: Patron } {
  const musculos = [...new Set(grupos.flatMap((g) => PROPUESTA_DE_GRUPO[g].musculos))];
  const zonas = [...new Set(grupos.flatMap((g) => PROPUESTA_DE_GRUPO[g].zonas))];
  return { musculos, zonas, patron: grupos.length ? PROPUESTA_DE_GRUPO[grupos[0]].patron : 'aislamiento' };
}

export interface DatosEjercicioPropio {
  nombre: string;
  musculosPrimarios: string[];
  zonasCargadas: string[];
  patron: Patron;
  tipoCarga: TipoCarga;
  unilateral: boolean;
  medida: Medida;
  instrucciones: string;
  /** Es otra forma de hacer este ejercicio (id de cualquiera de su familia; se guarda el principal). */
  ejecucionDe?: string | null;
}

export const sinAcentos = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Comprueba los datos; devuelve el primer problema en palabras, o null. */
export function problemaDe(d: DatosEjercicioPropio, catalogo: readonly Pick<Ejercicio, 'id' | 'nombre' | 'ejecucionDe'>[], idPropio?: string): string | null {
  const nombre = d.nombre.trim();
  if (!nombre) return 'Ponle un nombre.';
  if (nombre.length > 80) return 'El nombre es demasiado largo (máximo 80 caracteres).';
  const igual = catalogo.find((e) => e.id !== idPropio && sinAcentos(e.nombre) === sinAcentos(nombre));
  if (igual) return `Ya existe «${igual.nombre}». Búscalo en la lista.`;
  if (d.musculosPrimarios.length === 0) return 'Elige al menos un grupo muscular.';
  if (d.musculosPrimarios.some((m) => !(m in GRUPO_DE_MUSCULO))) return 'Hay un músculo que no está en la lista.';
  if (d.zonasCargadas.length === 0) return 'Elige al menos una zona que carga: así el semáforo puede avisarte si te molesta.';
  if (!PATRONES.includes(d.patron)) return 'El patrón no está en la lista.';
  if (!TIPOS_CARGA.includes(d.tipoCarga)) return 'El tipo de carga no está en la lista.';
  if (d.medida !== 'repeticiones' && d.medida !== 'segundos') return 'La medida no es válida.';
  if (d.ejecucionDe) {
    if (d.ejecucionDe === idPropio) return 'Un ejercicio no puede ser otra ejecución de sí mismo.';
    if (!catalogo.some((e) => e.id === d.ejecucionDe)) return 'El ejercicio del que es otra ejecución ya no está en el catálogo.';
  }
  return null;
}

/** El principal de la familia del ejercicio elegido (las ejecuciones apuntan siempre al principal). */
function principalDe(id: string | null | undefined, catalogo: readonly Pick<Ejercicio, 'id' | 'ejecucionDe'>[]): string | null {
  if (!id) return null;
  return catalogo.find((e) => e.id === id)?.ejecucionDe || id;
}

/** «hip thrust en fitball» → «Hip thrust en fitball», como el resto del catálogo. */
export const capitalizar = (t: string) => { const x = t.trim(); return x.charAt(0).toLocaleUpperCase('es') + x.slice(1); };

function aEjercicio(id: string, d: DatosEjercicioPropio, catalogo: readonly Pick<Ejercicio, 'id' | 'ejecucionDe'>[]): Ejercicio {
  const principal = principalDe(d.ejecucionDe, catalogo);
  return {
    id,
    nombre: capitalizar(d.nombre),
    patron: d.patron,
    musculosPrimarios: [...d.musculosPrimarios],
    musculosSecundarios: [],
    zonasCargadas: [...d.zonasCargadas],
    tipoCarga: d.tipoCarga,
    equipo: [],
    contraindicadoEn: [],
    progresion: [],
    regresion: [],
    sustitutos: [],
    unilateral: d.unilateral,
    medida: d.medida,
    instrucciones: d.instrucciones.trim(),
    // Lo crea la usuaria: es personal y queda en borrador, sin fuente; no lo generó un modelo.
    fuente: 'por completar',
    origen: 'investigación',
    estado: 'borrador',
    confianza: 'bajo',
    aplicaA: 'personal',
    revisadoPor: null,
    fechaRevision: null,
    generadoPorModelo: false,
    ejecucionDe: principal === id ? null : principal,
  };
}

export const esPropio = (e: Pick<Ejercicio, 'aplicaA'>) => e.aplicaA === 'personal';

/** Crea un ejercicio propio y lo deja listo para subir. */
export async function crearEjercicioPropio(db: MasterTrainerDB, d: DatosEjercicioPropio): Promise<Ejercicio> {
  const catalogo = await db.ejercicios.toArray();
  const problema = problemaDe(d, catalogo);
  if (problema) throw new Error(problema);
  const e = aEjercicio(`ej-propio-${uid()}`, d, catalogo);
  await db.transaction('rw', [db.ejercicios, db.cola], async () => {
    await db.ejercicios.add(e);
    await marcarSucio(db, 'ejercicios', e.id);
  });
  return e;
}

/** Cambia un ejercicio propio. Los del catálogo general no se tocan. Lo registrado sigue apuntando a él. */
export async function editarEjercicioPropio(db: MasterTrainerDB, id: string, d: DatosEjercicioPropio): Promise<Ejercicio> {
  const actual = await db.ejercicios.get(id);
  if (!actual) throw new Error('Ese ejercicio ya no existe.');
  if (!esPropio(actual)) throw new Error('Solo se pueden editar los ejercicios que creaste tú.');
  const catalogo = await db.ejercicios.toArray();
  const problema = problemaDe(d, catalogo, id);
  if (problema) throw new Error(problema);
  const e = aEjercicio(id, d, catalogo);
  await db.transaction('rw', [db.ejercicios, db.cola], async () => {
    await db.ejercicios.put(e);
    await marcarSucio(db, 'ejercicios', id);
  });
  return e;
}
