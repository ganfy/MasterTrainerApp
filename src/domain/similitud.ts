// Similitud entre ejercicios, para ofrecer reemplazos. Es una regla, no una opinión de un modelo:
// compara los músculos que trabaja cada ejercicio, su patrón de movimiento y las alternativas que el
// propio catálogo indica. Cada resultado trae las razones con las que se calculó (explicación obligatoria).

import type { Ejercicio, Zona } from './types';
import { mismaFamilia } from './ejecuciones';

/** Un ejercicio que nombra "deltoides" a secas trabaja sus tres partes. */
const PARTES_DELTOIDES = ['deltoides anterior', 'deltoides medio', 'deltoides posterior'];

/** Un músculo secundario pesa menos que uno principal. */
export const PESO_SECUNDARIO = 0.4;

/** Cuánto aporta cada criterio a la nota (suman 1). */
export const PESOS = {
  musculos: 0.4, // mismos músculos, con más peso los principales
  grupo: 0.2, // mismo grupo muscular (glúteos, espalda…), aunque sea otro músculo del grupo
  patron: 0.1,
  alternativa: 0.15, // el catálogo lo indica como sustituto
  variante: 0.05, // el catálogo lo indica como versión más fácil o difícil
  tipoCarga: 0.04,
  unilateral: 0.01,
  zonas: 0.05,
} as const;

/** Un ejercicio que no comparte grupo muscular principal (ni lo enlaza el catálogo) nunca pasa de aquí. */
export const TOPE_SIN_GRUPO = 0.29;

/** Estos patrones no dicen nada del movimiento: "aislamiento" agrupa ejercicios que no se parecen. */
const PATRONES_SIN_SENAL: string[] = ['aislamiento'];

/** Lo que baja la nota de un ejercicio contraindicado en una zona con molestia reciente. */
export const PENALIZACION_MOLESTIA = 0.25;

/** Con el semáforo: lo que baja la nota de un ejercicio que carga una zona en amarillo (más si el catálogo lo contraindica allí) o en rojo. */
export const PENALIZACION_AMARILLO = 0.15;
export const PENALIZACION_AMARILLO_CONTRAINDICADO = 0.25;
export const PENALIZACION_ROJO = 0.5;

export type Etiqueta = 'muy parecido' | 'parecido' | 'algo parecido';
const CORTES: Array<[number, Etiqueta]> = [[0.72, 'muy parecido'], [0.5, 'parecido'], [0.3, 'algo parecido']];

export interface Candidato {
  ejercicio: Ejercicio;
  /** De 0 a 1; solo sirve para ordenar. */
  puntaje: number;
  etiqueta: Etiqueta | null;
  /** Por qué se sugiere, de lo más a lo menos importante. */
  razones: string[];
  /** Advertencias que salen de la contraindicación del catálogo y las molestias recientes. */
  avisos: string[];
  /** ¿Comparte algún músculo principal con el ejercicio que se reemplaza? */
  mismoGrupo: boolean;
  /** Carga una zona en rojo del semáforo: no se recomienda (va al final y no se ofrece entre los primeros). */
  bloqueado: boolean;
}

export interface OpcionesSimilitud {
  /** Ejercicios que no se ofrecen (los que ya están ese día). El propio ejercicio nunca se ofrece. */
  excluir?: Iterable<string>;
  /** Zonas con molestia reciente: id de zona → días desde el último registro. */
  molestias?: Map<string, number>;
  /** Zonas en alerta del semáforo (estado efectivo de cada zona; ver semaforo.ts): id de zona → color. */
  alertas?: ReadonlyMap<string, 'rojo' | 'amarillo'>;
  /** Para dar nombre a las zonas en los avisos y reconocer zonas hijas (rótula dentro de rodilla). */
  zonas?: Zona[];
}

// ---------- Grupos musculares ----------

/** Cada músculo del catálogo pertenece a un grupo, el que se usa al hablar de una rutina. */
export const GRUPO_DE_MUSCULO: Record<string, string> = {
  'glúteo mayor': 'glúteos',
  'glúteo medio': 'glúteos',
  'glúteo menor': 'glúteos',
  'rotadores externos de cadera': 'glúteos',
  'tensor de la fascia lata': 'glúteos',
  'cuádriceps': 'cuádriceps',
  'isquiotibiales': 'isquiotibiales',
  'aductores': 'aductores',
  'gemelos': 'pantorrillas y tobillo',
  'sóleo': 'pantorrillas y tobillo',
  'tibial anterior': 'pantorrillas y tobillo',
  'estabilizadores del tobillo': 'pantorrillas y tobillo',
  'pectoral mayor': 'pecho',
  'dorsal ancho': 'espalda',
  'redondo mayor': 'espalda',
  'romboides': 'espalda',
  'trapecio medio': 'espalda',
  'trapecio inferior': 'espalda',
  'trapecio superior': 'hombros',
  'deltoides': 'hombros',
  'deltoides anterior': 'hombros',
  'deltoides medio': 'hombros',
  'deltoides posterior': 'hombros',
  'manguito rotador': 'hombros',
  'bíceps': 'bíceps',
  'braquial': 'bíceps',
  'tríceps': 'tríceps',
  'antebrazo': 'antebrazos',
  'abdominales': 'core',
  'oblicuos': 'core',
  'erectores espinales': 'core',
  'flexores de cadera': 'core',
};

export const grupoDe = (musculo: string): string => GRUPO_DE_MUSCULO[musculo] ?? musculo;

type Musculos = Pick<Ejercicio, 'musculosPrimarios' | 'musculosSecundarios'>;

/** Grupos que trabaja un ejercicio como principales (sin repetir, en el orden en que aparecen). */
export function gruposPrincipales(e: Musculos): string[] {
  return [...new Set(e.musculosPrimarios.map(grupoDe))];
}

/** Peso de cada grupo: principal 1, secundario 0.4. */
function vectorDeGrupos(e: Musculos): Map<string, number> {
  const v = new Map<string, number>();
  for (const m of e.musculosSecundarios) v.set(grupoDe(m), Math.max(v.get(grupoDe(m)) ?? 0, PESO_SECUNDARIO));
  for (const m of e.musculosPrimarios) v.set(grupoDe(m), 1);
  return v;
}

// ---------- Músculos ----------

/** Peso de cada músculo: principal 1, secundario 0.4 (si está en las dos listas vale el mayor). */
export function vectorMuscular(e: Musculos): Map<string, number> {
  const v = new Map<string, number>();
  const poner = (nombre: string, peso: number) => {
    for (const m of nombre === 'deltoides' ? PARTES_DELTOIDES : [nombre]) v.set(m, Math.max(v.get(m) ?? 0, peso));
  };
  for (const m of e.musculosSecundarios) poner(m, PESO_SECUNDARIO);
  for (const m of e.musculosPrimarios) poner(m, 1);
  return v;
}

const norma = (v: Map<string, number>) => Math.sqrt([...v.values()].reduce((t, x) => t + x * x, 0));

/** Coseno entre dos vectores de pesos: 1 = lo mismo con el mismo peso, 0 = nada en común. */
function coseno(va: Map<string, number>, vb: Map<string, number>): number {
  const na = norma(va);
  const nb = norma(vb);
  if (na === 0 || nb === 0) return 0;
  let punto = 0;
  for (const [m, p] of va) punto += p * (vb.get(m) ?? 0);
  return punto / (na * nb);
}

/** Parecido entre los músculos de dos ejercicios, de 0 a 1. */
export const similitudMuscular = (a: Musculos, b: Musculos): number => coseno(vectorMuscular(a), vectorMuscular(b));

/** Parecido entre los grupos musculares de dos ejercicios, de 0 a 1. */
export const similitudDeGrupos = (a: Musculos, b: Musculos): number => coseno(vectorDeGrupos(a), vectorDeGrupos(b));

/** Músculos principales (con "deltoides" abierto en sus partes). */
function principales(e: Musculos): string[] {
  return [...vectorMuscular(e)].filter(([, p]) => p === 1).map(([m]) => m);
}

const lista = (xs: string[], max = 3) => (xs.length <= max ? xs : [...xs.slice(0, max), 'otros']).join(', ');

// ---------- Zonas ----------

function ascendientes(id: string, porId: Map<string, Zona>): string[] {
  const r: string[] = [];
  for (let z = porId.get(id); z?.padreId && !r.includes(z.padreId); z = porId.get(z.padreId)) r.push(z.padreId);
  return r;
}

/** Misma zona, o una dentro de la otra (la rótula está dentro de la rodilla). */
export function zonasRelacionadas(a: string, b: string, porId: Map<string, Zona>): boolean {
  return a === b || ascendientes(a, porId).includes(b) || ascendientes(b, porId).includes(a);
}

function jaccard(a: string[], b: string[]): number {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return 0;
  let comunes = 0;
  for (const x of A) if (B.has(x)) comunes += 1;
  return comunes / (A.size + B.size - comunes);
}

// ---------- Resultado ----------

export function etiquetaDe(puntaje: number): Etiqueta | null {
  return CORTES.find(([corte]) => puntaje >= corte)?.[1] ?? null;
}

/** ¿`otro` es una versión de `base`? Mira las dos direcciones, porque el catálogo no siempre las pone a ambas. */
function variante(base: Ejercicio, otro: Ejercicio): 'más fácil' | 'más difícil' | null {
  if (base.regresion.includes(otro.id) || otro.progresion.includes(base.id)) return 'más fácil';
  if (base.progresion.includes(otro.id) || otro.regresion.includes(base.id)) return 'más difícil';
  return null;
}

const diasTexto = (d: number) => (d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`);

/** Compara un ejercicio con otro y explica la nota. */
export function comparar(base: Ejercicio, otro: Ejercicio, opc: OpcionesSimilitud = {}): Candidato {
  const razones: string[] = [];
  const avisos: string[] = [];

  const musculos = similitudMuscular(base, otro);
  const grupos = similitudDeGrupos(base, otro);
  const basePrincipales = principales(base);
  const otroPrincipales = new Set(principales(otro));
  const comunes = basePrincipales.filter((m) => otroPrincipales.has(m));
  const gruposComunes = gruposPrincipales(base).filter((g) => gruposPrincipales(otro).includes(g));
  const mismoGrupo = gruposComunes.length > 0;
  if (comunes.length) {
    razones.push(comunes.length === basePrincipales.length && otroPrincipales.size === basePrincipales.length
      ? `Mismos músculos principales: ${lista(comunes)}`
      : `Comparte músculo principal: ${lista(comunes)}`);
  } else if (mismoGrupo) {
    razones.push(`Mismo grupo muscular: ${lista(gruposComunes)}`);
  } else {
    const baseTodos = new Set(vectorMuscular(base).keys());
    const comoSecundario = [...otroPrincipales].filter((m) => baseTodos.has(m));
    const otroSec = [...vectorMuscular(otro)].filter(([, p]) => p < 1).map(([m]) => m);
    const aquiPrincipal = basePrincipales.filter((m) => otroSec.includes(m));
    if (comoSecundario.length) razones.push(`Trabaja ${lista(comoSecundario)}, que en el original es secundario`);
    else if (aquiPrincipal.length) razones.push(`Trabaja ${lista(aquiPrincipal)} solo como músculo secundario`);
  }

  const mismoPatron = base.patron === otro.patron && !PATRONES_SIN_SENAL.includes(base.patron);
  if (mismoPatron) razones.push(`Mismo patrón: ${base.patron}`);

  const ejecucion = mismaFamilia(base, otro);
  const alternativa = ejecucion || base.sustitutos.includes(otro.id) || otro.sustitutos.includes(base.id);
  if (ejecucion) razones.push('Otra ejecución del mismo ejercicio');
  else if (alternativa) razones.push('Alternativa indicada en el catálogo');

  const v = variante(base, otro);
  if (v) razones.push(`Versión ${v} del ejercicio`);

  let puntaje =
    PESOS.musculos * musculos +
    PESOS.grupo * grupos +
    PESOS.patron * Number(mismoPatron) +
    PESOS.alternativa * Number(alternativa) +
    PESOS.variante * Number(v !== null) +
    PESOS.tipoCarga * Number(base.tipoCarga === otro.tipoCarga) +
    PESOS.unilateral * Number(base.unilateral === otro.unilateral) +
    PESOS.zonas * jaccard(base.zonasCargadas, otro.zonasCargadas);
  if (!mismoGrupo && !alternativa && v === null) puntaje = Math.min(puntaje, TOPE_SIN_GRUPO);

  const porId = new Map((opc.zonas ?? []).map((z) => [z.id, z]));
  // Dentro de la frase el nombre de la zona va en minúscula ("en rodilla"); ninguna zona lleva nombre propio.
  const nombre = (id: string) => {
    const n = porId.get(id)?.nombre ?? id;
    return n.charAt(0).toLowerCase() + n.slice(1);
  };

  // Semáforo: lo que carga una zona en rojo no se recomienda; en amarillo, baja y se avisa.
  let bloqueado = false;
  if (opc.alertas?.size) {
    let penalizacion = 0;
    for (const zona of otro.zonasCargadas) {
      const color = opc.alertas.get(zona);
      if (!color) continue;
      if (color === 'rojo') {
        bloqueado = true;
        penalizacion = Math.max(penalizacion, PENALIZACION_ROJO);
        avisos.push(`Carga ${nombre(zona)}, que está en rojo: no se recomienda.`);
      } else {
        const contra = otro.contraindicadoEn.some((c) => zonasRelacionadas(c, zona, porId));
        penalizacion = Math.max(penalizacion, contra ? PENALIZACION_AMARILLO_CONTRAINDICADO : PENALIZACION_AMARILLO);
        avisos.push(contra
          ? `Carga ${nombre(zona)}, que está en amarillo, y el catálogo lo contraindica en esa zona.`
          : `Carga ${nombre(zona)}, que está en amarillo: úsalo con menos carga o elige una versión más suave.`);
      }
    }
    puntaje -= penalizacion;
  }

  // Contraindicación del catálogo frente a una molestia reciente.
  if (opc.molestias?.size) {
    let aviso = false;
    for (const contra of otro.contraindicadoEn) {
      for (const [zona, dias] of opc.molestias) {
        if (!zonasRelacionadas(contra, zona, porId)) continue;
        avisos.push(`El catálogo lo contraindica en ${nombre(contra)} y registraste molestia en ${nombre(zona)} ${diasTexto(dias)}.`);
        aviso = true;
      }
    }
    if (aviso) puntaje -= PENALIZACION_MOLESTIA;
  }

  puntaje = Math.max(0, Math.min(1, puntaje));
  return { ejercicio: otro, puntaje, etiqueta: etiquetaDe(puntaje), razones, avisos, mismoGrupo, bloqueado };
}

/**
 * Todo el catálogo ordenado de más a menos parecido a `base`. Los empates se resuelven por nombre,
 * así el orden es siempre el mismo.
 */
export function ordenarPorSimilitud(base: Ejercicio, catalogo: Ejercicio[], opc: OpcionesSimilitud = {}): Candidato[] {
  const fuera = new Set<string>([base.id, ...(opc.excluir ?? [])]);
  return catalogo
    .filter((e) => !fuera.has(e.id))
    .map((e) => comparar(base, e, opc))
    .sort((a, b) => Number(a.bloqueado) - Number(b.bloqueado) || b.puntaje - a.puntaje || a.ejercicio.nombre.localeCompare(b.ejercicio.nombre, 'es'));
}

/** Los primeros que se ofrecen al abrir la lista: los del mismo grupo muscular o los que el catálogo enlaza, no más de `max`. */
export function masSimilares(candidatos: Candidato[], max = 6): Candidato[] {
  return candidatos.filter((c) => !c.bloqueado && (c.mismoGrupo || c.etiqueta !== null)).slice(0, max);
}
