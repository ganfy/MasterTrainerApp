// Semáforo de seguridad. Las reglas son datos (src/seed/reglas.json): este archivo solo las interpreta.
// Cada resultado trae su explicación: qué regla se cumplió, con qué registros y de dónde sale (fuente, estado).
// No diagnostica: habla de molestias y de ajustes de entrenamiento, y ante la duda deriva a un profesional.
//
// Lectura de los registros de una zona:
//  - «Sin registro» no es «sin molestia»: un 0 registrado es evidencia (verde); no haber registrado nada reciente, no.
//  - Gana el color más grave entre las reglas que se cumplen dentro de su ventana de días.
//  - Una zona contenida en otra (rótula en rodilla) se relaciona con ella: lo grave de la zona grande pasa a la pequeña
//    y una señal roja de la pequeña pone en amarillo a la grande. Entre hermanas no se pasa nada.

import {
  ACCIONES_SEMAFORO, COLORES_SEMAFORO, CUALIDADES, LADOS, MOMENTOS, SENALES_ALARMA,
  type AccionSemaforo, type CategoriaPrehab, type ColorSemaforo, type Cualidad, type Lado, type Momento, type Senal,
} from './listas';
import { categoriaDe } from './prehab';
import { comparar, zonasRelacionadas } from './similitud';
import type { Arista, Ejercicio, Molestia, Movilidad, Regla, Zona } from './types';

export const DIA_MS = 86_400_000;

export type EstadoZona = ColorSemaforo | 'sin registro';

const GRAVEDAD: Record<EstadoZona, number> = { 'sin registro': 0, verde: 1, amarillo: 2, rojo: 3 };
export const gravedad = (e: EstadoZona) => GRAVEDAD[e];

export const ETIQUETA_ESTADO: Record<EstadoZona, string> = {
  rojo: 'Rojo · no recomendado',
  amarillo: 'Amarillo · precaución',
  verde: 'Verde · continuar',
  'sin registro': 'Sin registro reciente',
};

export const AVISO_PROFESIONAL =
  'Consulta a un profesional de la salud antes de volver a cargar esta zona. Esta app no diagnostica ni sustituye su valoración.';

// ---------- Lectura de las reglas ----------

export interface CondicionRegistro {
  tipo: 'registro';
  senal?: Senal;
  intensidadMin?: number;
  intensidadMax?: number;
  momentoEn?: Momento[];
  cualidad?: Cualidad;
  /** Las intensidades máximas de los últimos `registros` días con registro suben cada día (de ahí hacia atrás). */
  tendencia?: { registros: number };
  /** Cuántos días cuenta un registro para esta regla. */
  ventanaDias: number;
}

export interface CondicionRelacion {
  tipo: 'relacion';
  relacion: 'zona contenida' | 'zona contenedora';
  /** Desde qué color de la otra zona se aplica. */
  colorMin: 'amarillo' | 'rojo';
}

export interface ReglaSemaforo {
  id: string;
  regla: Regla;
  condicion: CondicionRegistro | CondicionRelacion;
  /** «igual» (solo en las relaciones): mismo color y mismas medidas que la otra zona. */
  color: ColorSemaforo | 'igual';
  medidas: AccionSemaforo[];
}

const CLAVES_REGISTRO = ['senal', 'intensidadMin', 'intensidadMax', 'momentoEn', 'cualidad', 'tendencia', 'registros', 'ventanaDias'];
const CLAVES_RELACION = ['relacion', 'colorMin'];
const CRITERIOS = ['senal', 'intensidadMin', 'intensidadMax', 'momentoEn', 'cualidad', 'tendencia'];

const entero = (x: unknown, min: number, max: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;

/** Lee una regla del semáforo; con una lista de errores en vez de adivinar si algo no cuadra (una regla de seguridad no se ignora en silencio). */
export function leerReglaSemaforo(r: Regla): { regla: ReglaSemaforo | null; errores: string[] } {
  const errores: string[] = [];
  const c = (r.condicion ?? {}) as Record<string, unknown>;
  const a = (r.accion ?? {}) as Record<string, unknown>;

  const color = a.color;
  const medidas = a.medidas;
  const esRelacion = 'relacion' in c;
  if (esRelacion) {
    for (const k of Object.keys(c)) if (!CLAVES_RELACION.includes(k)) errores.push(`criterio desconocido «${k}»`);
    if (c.relacion !== 'zona contenida' && c.relacion !== 'zona contenedora') errores.push('relacion debe ser «zona contenida» o «zona contenedora»');
    if (c.colorMin !== 'amarillo' && c.colorMin !== 'rojo') errores.push('colorMin debe ser «amarillo» o «rojo»');
    if (color !== 'igual' && !COLORES_SEMAFORO.includes(color as ColorSemaforo)) errores.push('color inválido');
  } else {
    for (const k of Object.keys(c)) if (!CLAVES_REGISTRO.includes(k)) errores.push(`criterio desconocido «${k}»`);
    if (!entero(c.ventanaDias, 1, 90)) errores.push('ventanaDias debe ser un entero de 1 a 90');
    if (!CRITERIOS.some((k) => k in c)) errores.push('sin ningún criterio: coincidiría con todo');
    if ('senal' in c && !SENALES_ALARMA.includes(c.senal as Senal)) errores.push('señal fuera de la lista cerrada');
    if ('cualidad' in c && !CUALIDADES.includes(c.cualidad as Cualidad)) errores.push('cualidad fuera de la lista cerrada');
    if ('momentoEn' in c && (!Array.isArray(c.momentoEn) || !c.momentoEn.length || !c.momentoEn.every((m) => MOMENTOS.includes(m as Momento)))) {
      errores.push('momentoEn debe ser una lista no vacía de momentos válidos');
    }
    for (const k of ['intensidadMin', 'intensidadMax'] as const) if (k in c && !entero(c[k], 0, 10)) errores.push(`${k} debe ser un entero de 0 a 10`);
    if (entero(c.intensidadMin, 0, 10) && entero(c.intensidadMax, 0, 10) && c.intensidadMin > c.intensidadMax) errores.push('intensidadMin mayor que intensidadMax');
    if ('tendencia' in c || 'registros' in c) {
      if (c.tendencia !== 'empeora') errores.push('tendencia solo puede ser «empeora»');
      if (!entero(c.registros, 2, 7)) errores.push('registros debe ser un entero de 2 a 7');
      for (const k of ['senal', 'intensidadMax', 'momentoEn', 'cualidad']) if (k in c) errores.push(`la tendencia no se combina con «${k}»`);
    }
    if (color !== 'rojo' && color !== 'amarillo' && color !== 'verde') errores.push('color inválido');
  }
  if (!Array.isArray(medidas) || !medidas.every((m) => ACCIONES_SEMAFORO.includes(m as AccionSemaforo))) errores.push('medidas fuera de la lista cerrada');
  if (color === 'rojo' && Array.isArray(medidas)) {
    // Ante la duda se deriva: toda salida roja pide consultar y no recomendar ejercicios de la zona.
    for (const obligatoria of ['consultar a un profesional', 'no recomendar ejercicios de la zona'] as const) {
      if (!medidas.includes(obligatoria)) errores.push(`una regla roja debe incluir «${obligatoria}»`);
    }
  }
  if (!r.explicacion?.trim()) errores.push('falta la explicación');
  if (errores.length) return { regla: null, errores };

  const condicion: CondicionRegistro | CondicionRelacion = esRelacion
    ? { tipo: 'relacion', relacion: c.relacion as CondicionRelacion['relacion'], colorMin: c.colorMin as CondicionRelacion['colorMin'] }
    : {
        tipo: 'registro', ventanaDias: c.ventanaDias as number,
        ...('senal' in c ? { senal: c.senal as Senal } : {}),
        ...('intensidadMin' in c ? { intensidadMin: c.intensidadMin as number } : {}),
        ...('intensidadMax' in c ? { intensidadMax: c.intensidadMax as number } : {}),
        ...('momentoEn' in c ? { momentoEn: c.momentoEn as Momento[] } : {}),
        ...('cualidad' in c ? { cualidad: c.cualidad as Cualidad } : {}),
        ...('tendencia' in c ? { tendencia: { registros: c.registros as number } } : {}),
      };
  return { regla: { id: r.id, regla: r, condicion, color: color as ReglaSemaforo['color'], medidas: medidas as AccionSemaforo[] }, errores: [] };
}

/**
 * Errores de las reglas del semáforo (vacío si están bien). Además de la forma de cada regla exige que
 * cada señal de alarma de la lista tenga una regla roja: añadir una señal sin su regla dejaría un hueco de seguridad.
 */
export function validarReglasSemaforo(reglas: Regla[]): string[] {
  const errores: string[] = [];
  const leidas: ReglaSemaforo[] = [];
  for (const r of reglas.filter((x) => x.tipo === 'semáforo')) {
    const { regla, errores: e } = leerReglaSemaforo(r);
    for (const x of e) errores.push(`regla ${r.id}: ${x}`);
    if (regla) leidas.push(regla);
  }
  for (const s of SENALES_ALARMA) {
    const cubierta = leidas.some((r) => r.color === 'rojo' && r.condicion.tipo === 'registro' && r.condicion.senal === s);
    if (!cubierta) errores.push(`ninguna regla roja cubre la señal «${s}»`);
  }
  return errores;
}

/** Reglas del semáforo listas para usar. Lanza si alguna está mal formada: no se evalúa con reglas a medias. */
export function reglasDeSemaforo(reglas: Regla[]): ReglaSemaforo[] {
  const errores = validarReglasSemaforo(reglas);
  if (errores.length) throw new Error('Reglas del semáforo inválidas: ' + errores.join('; '));
  return reglas.filter((r) => r.tipo === 'semáforo').map((r) => leerReglaSemaforo(r).regla!);
}

// ---------- Resultado ----------

export interface ReglaAplicada {
  reglaId: string;
  color: ColorSemaforo;
  explicacion: string;
  /** Los datos con los que se cumplió, en frases. */
  evidencias: string[];
  medidas: AccionSemaforo[];
  fuente: string;
  estado: string;
  confianza: string;
  /** Hasta cuándo cuenta si no hay registros nuevos (ISO). */
  vence: string | null;
}

export interface ResultadoZona {
  zonaId: string;
  /** El que vale: el de sus registros o el que le llega de una zona relacionada. */
  estado: EstadoZona;
  /** El que sale solo de los registros de esta zona. */
  propio: EstadoZona;
  /** El color viene solo de una zona relacionada. */
  heredado: boolean;
  /** Reglas que determinan el estado (las de su mismo color). */
  reglas: ReglaAplicada[];
  /** Otras reglas cumplidas, de menor gravedad. */
  otras: ReglaAplicada[];
  medidas: AccionSemaforo[];
  consultarProfesional: boolean;
  /** Registros de esta zona en el horizonte de las reglas. */
  registros: number;
  ultimoRegistro: string | null;
  /** Alguna regla que cuenta sigue en borrador: los umbrales no los ha validado un profesional. */
  pendienteValidacion: boolean;
}

/** La condición de una regla en una frase, para mostrar las reglas tal como están en los datos. */
export function describirCondicion(c: CondicionRegistro | CondicionRelacion): string {
  if (c.tipo === 'relacion') {
    const color = c.colorMin === 'rojo' ? 'rojo' : 'amarillo o rojo';
    return c.relacion === 'zona contenida' ? `Una zona que forma parte de esta está en ${color}` : `Una zona que contiene a esta está en ${color}`;
  }
  const p: string[] = [];
  if (c.senal) p.push(`señal marcada «${c.senal}»`);
  if (c.intensidadMin !== undefined && c.intensidadMax !== undefined) p.push(`intensidad de ${c.intensidadMin} a ${c.intensidadMax}`);
  else if (c.intensidadMin !== undefined) p.push(`intensidad de ${c.intensidadMin} o más`);
  else if (c.intensidadMax !== undefined) p.push(`intensidad de ${c.intensidadMax} o menos`);
  if (c.momentoEn) p.push(c.momentoEn.join(' o '));
  if (c.cualidad) p.push(`cualidad «${c.cualidad}»`);
  if (c.tendencia) p.push(`la intensidad máxima sube cada día durante ${c.tendencia.registros} días con registro`);
  const texto = p.join(', ');
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)} · cuenta ${c.ventanaDias} días`;
}

const diaLocal = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const edadMs = (iso: string, ahora: Date) => Math.max(0, ahora.getTime() - new Date(iso).getTime());

export function haceTexto(iso: string, ahora: Date): string {
  const d = Math.floor(edadMs(iso, ahora) / DIA_MS);
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`;
}

const ETIQUETA_LADO: Record<Lado, string> = { izquierdo: 'izquierdo', derecho: 'derecho', central: '' };

/** «hace 2 días: 6/10 después del ejercicio, punzada (izquierdo)» */
export function describirRegistro(m: Molestia, ahora: Date): string {
  const partes = [`${haceTexto(m.fecha, ahora)}: ${m.intensidad}/10`];
  if (m.intensidad === 0) return `${partes[0]} (sin molestia)`;
  if (m.momento) partes[0] += ` ${m.momento}`;
  if (m.cualidad) partes.push(m.cualidad);
  if (m.contexto) partes.push(m.contexto);
  const lado = ETIQUETA_LADO[m.lado];
  return partes.join(', ') + (lado ? ` (${lado})` : '');
}

function cumple(c: CondicionRegistro, m: Molestia): boolean {
  if (c.senal && !(m.senales ?? []).includes(c.senal)) return false;
  if (c.intensidadMin !== undefined && m.intensidad < c.intensidadMin) return false;
  if (c.intensidadMax !== undefined && m.intensidad > c.intensidadMax) return false;
  if (c.momentoEn && (m.momento === null || !c.momentoEn.includes(m.momento))) return false;
  if (c.cualidad && m.cualidad !== c.cualidad) return false;
  return true;
}

interface SerieTendencia { lado: Lado; serie: { dia: string; max: number; iso: string }[] }

/** Empeoramiento en N registros seguidos: la intensidad máxima de cada día sube día tras día (por lado, para no mezclar izquierda y derecha). */
function tendenciaEmpeora(c: CondicionRegistro, rs: Molestia[]): SerieTendencia | null {
  const n = c.tendencia!.registros;
  for (const lado of LADOS) {
    const porDia = new Map<string, { max: number; iso: string }>();
    for (const m of rs) {
      if (m.lado !== lado) continue;
      const dia = diaLocal(m.fecha);
      const previo = porDia.get(dia);
      if (!previo || m.intensidad > previo.max) porDia.set(dia, { max: m.intensidad, iso: m.fecha });
    }
    const dias = [...porDia.keys()].sort();
    if (dias.length < n) continue;
    const serie = dias.slice(-n).map((dia) => ({ dia, ...porDia.get(dia)! }));
    if (!serie.every((x, i) => i === 0 || x.max > serie[i - 1].max)) continue;
    if (c.intensidadMin !== undefined && serie[serie.length - 1].max < c.intensidadMin) continue;
    return { lado, serie };
  }
  return null;
}

function aplicar(r: ReglaSemaforo, rs: Molestia[], ahora: Date): ReglaAplicada | null {
  const c = r.condicion as CondicionRegistro;
  const enVentana = rs.filter((m) => edadMs(m.fecha, ahora) <= c.ventanaDias * DIA_MS);
  if (!enVentana.length) return null;
  let evidencias: string[];
  let ultima: string;
  if (c.tendencia) {
    const t = tendenciaEmpeora(c, enVentana);
    if (!t) return null;
    evidencias = [`La intensidad máxima de cada día subió: ${t.serie.map((x) => `${x.max}/10 (${haceTexto(x.iso, ahora)})`).join(' → ')}${t.lado === 'central' ? '' : ` · lado ${t.lado}`}.`];
    ultima = t.serie[t.serie.length - 1].iso;
  } else {
    const coinciden = enVentana.filter((m) => cumple(c, m));
    if (!coinciden.length) return null;
    const recientes = [...coinciden].sort((a, b) => b.fecha.localeCompare(a.fecha));
    evidencias = recientes.slice(0, 3).map((m) => describirRegistro(m, ahora));
    if (recientes.length > 3) evidencias.push(`y ${recientes.length - 3} registro${recientes.length - 3 === 1 ? '' : 's'} más`);
    ultima = recientes[0].fecha;
  }
  return {
    reglaId: r.id, color: r.color as ColorSemaforo, explicacion: r.regla.explicacion, evidencias, medidas: r.medidas,
    fuente: r.regla.fuente, estado: r.regla.estado, confianza: r.regla.confianza,
    vence: new Date(new Date(ultima).getTime() + c.ventanaDias * DIA_MS).toISOString(),
  };
}

const unir = (listas: AccionSemaforo[][]): AccionSemaforo[] => ACCIONES_SEMAFORO.filter((a) => listas.some((l) => l.includes(a)));
const peorColor = (xs: ReglaAplicada[]): EstadoZona => xs.reduce<EstadoZona>((p, r) => (GRAVEDAD[r.color] > GRAVEDAD[p] ? r.color : p), 'sin registro');

/**
 * Estado del semáforo de cada zona. `reglas` son todas las reglas del catálogo (se usan las de tipo «semáforo»).
 */
export function evaluarZonas(zonas: Zona[], molestias: Molestia[], reglas: Regla[], ahora = new Date()): Map<string, ResultadoZona> {
  const todas = reglasDeSemaforo(reglas);
  const deRegistro = todas.filter((r) => r.condicion.tipo === 'registro');
  const deRelacion = todas.filter((r) => r.condicion.tipo === 'relacion');
  const horizonte = Math.max(0, ...deRegistro.map((r) => (r.condicion as CondicionRegistro).ventanaDias));

  const porZona = new Map<string, Molestia[]>();
  for (const m of molestias) (porZona.get(m.zonaId) ?? porZona.set(m.zonaId, []).get(m.zonaId)!).push(m);

  const porId = new Map(zonas.map((z) => [z.id, z]));
  const nombre = (id: string) => porId.get(id)?.nombre ?? id;
  const ancestros = (id: string): string[] => {
    const r: string[] = [];
    for (let z = porId.get(id); z?.padreId && !r.includes(z.padreId); z = porId.get(z.padreId)) r.push(z.padreId);
    return r;
  };

  // 1) Cada zona con sus propios registros.
  interface Propio { aplicadas: ReglaAplicada[]; estado: EstadoZona; registros: number; ultimo: string | null }
  const propios = new Map<string, Propio>();
  for (const z of zonas) {
    const rs = [...(porZona.get(z.id) ?? [])].sort((a, b) => a.fecha.localeCompare(b.fecha));
    const aplicadas = deRegistro.map((r) => aplicar(r, rs, ahora)).filter((x): x is ReglaAplicada => x !== null);
    propios.set(z.id, {
      aplicadas, estado: peorColor(aplicadas),
      registros: rs.filter((m) => edadMs(m.fecha, ahora) <= horizonte * DIA_MS).length,
      ultimo: rs.length ? rs[rs.length - 1].fecha : null,
    });
  }
  const medidasDe = (p: Propio) => unir(p.aplicadas.filter((a) => a.color === p.estado).map((a) => a.medidas));

  // 2) Lo que llega de las zonas relacionadas (siempre desde el estado propio de la otra: sin cadenas ni rebotes entre hermanas).
  const resultados = new Map<string, ResultadoZona>();
  for (const z of zonas) {
    const p = propios.get(z.id)!;
    const aplicadas = [...p.aplicadas];
    for (const rel of deRelacion) {
      const cond = rel.condicion as CondicionRelacion;
      const otras = cond.relacion === 'zona contenedora'
        ? ancestros(z.id)
        : zonas.filter((o) => ancestros(o.id).includes(z.id)).map((o) => o.id);
      for (const otraId of otras) {
        const po = propios.get(otraId)!;
        if (GRAVEDAD[po.estado] < GRAVEDAD[cond.colorMin]) continue;
        const color = (rel.color === 'igual' ? po.estado : rel.color) as ColorSemaforo;
        aplicadas.push({
          reglaId: rel.id, color, explicacion: rel.regla.explicacion,
          evidencias: [cond.relacion === 'zona contenedora'
            ? `«${nombre(otraId)}», que contiene a esta zona, está en ${po.estado} por sus registros.`
            : `«${nombre(otraId)}», dentro de esta zona, está en ${po.estado} por sus registros.`],
          medidas: rel.color === 'igual' ? medidasDe(po) : rel.medidas,
          fuente: rel.regla.fuente, estado: rel.regla.estado, confianza: rel.regla.confianza, vence: null,
        });
      }
    }
    const estado = peorColor(aplicadas);
    const reglasEstado = aplicadas.filter((a) => a.color === estado);
    const medidas = unir(reglasEstado.map((a) => a.medidas));
    resultados.set(z.id, {
      zonaId: z.id, estado, propio: p.estado, heredado: GRAVEDAD[estado] > GRAVEDAD[p.estado],
      reglas: reglasEstado, otras: aplicadas.filter((a) => a.color !== estado),
      medidas, consultarProfesional: medidas.includes('consultar a un profesional'),
      registros: p.registros, ultimoRegistro: p.ultimo,
      pendienteValidacion: aplicadas.some((a) => a.estado !== 'validado'),
    });
  }
  return resultados;
}

// ---------- Ejercicios ----------

export interface EstadoEjercicio {
  /** «rojo»: no se recomienda; «amarillo»: con precaución; null: nada que avisar. */
  nivel: 'rojo' | 'amarillo' | null;
  /** Las zonas que carga el ejercicio y están en rojo o amarillo. */
  zonas: ResultadoZona[];
}

export function estadoDeEjercicio(e: Pick<Ejercicio, 'zonasCargadas'>, semaforos: ReadonlyMap<string, ResultadoZona>): EstadoEjercicio {
  const zonas = e.zonasCargadas
    .map((id) => semaforos.get(id))
    .filter((r): r is ResultadoZona => !!r && (r.estado === 'rojo' || r.estado === 'amarillo'));
  const nivel = zonas.some((z) => z.estado === 'rojo') ? 'rojo' : zonas.length ? 'amarillo' : null;
  return { nivel, zonas };
}

/** Lo mismo para una entrada de prehab: según las zonas que trabaja. */
export type EstadoMovilidad = EstadoEjercicio;

export function estadoDeMovilidad(m: Pick<Movilidad, 'zonasQueTrabaja'>, semaforos: ReadonlyMap<string, ResultadoZona>): EstadoMovilidad {
  return estadoDeEjercicio({ zonasCargadas: m.zonasQueTrabaja }, semaforos);
}

/** Zonas en alerta (rojo o amarillo): de la más grave a la menos y, a igual gravedad, primero las que salen de sus propios registros. */
export function zonasEnAlerta(semaforos: ReadonlyMap<string, ResultadoZona>): ResultadoZona[] {
  return [...semaforos.values()]
    .filter((r) => r.estado === 'rojo' || r.estado === 'amarillo')
    .sort((a, b) => GRAVEDAD[b.estado] - GRAVEDAD[a.estado] || Number(a.heredado) - Number(b.heredado) || a.zonaId.localeCompare(b.zonaId));
}

/** Para ordenar y avisar en los reemplazos (ver `OpcionesSimilitud.alertas`). */
export function alertasDe(semaforos: ReadonlyMap<string, ResultadoZona>): Map<string, 'rojo' | 'amarillo'> {
  const m = new Map<string, 'rojo' | 'amarillo'>();
  for (const r of semaforos.values()) if (r.estado === 'rojo' || r.estado === 'amarillo') m.set(r.zonaId, r.estado);
  return m;
}

// ---------- Sustitución ----------

export interface SugerenciaEjercicio {
  ejercicio: Ejercicio;
  puntaje: number;
  razones: string[];
  avisos: string[];
  /** Carga la zona, pero con historial limpio en ella. */
  limpio: boolean;
}

interface ParametrosSustitucion { maximo: number; minExposiciones: number; intensidadMaxLimpia: number }
const SUSTITUCION_POR_DEFECTO: ParametrosSustitucion = { maximo: 3, minExposiciones: 5, intensidadMaxLimpia: 3 };

function parametrosSustitucion(reglas: Regla[]): ParametrosSustitucion {
  const a = reglas.find((r) => r.tipo === 'sustitución')?.accion as Record<string, unknown> | undefined;
  const limpio = (a?.historialLimpio ?? {}) as Record<string, unknown>;
  return {
    maximo: entero(a?.maximo, 1, 10) ? a.maximo : SUSTITUCION_POR_DEFECTO.maximo,
    minExposiciones: entero(limpio.minExposiciones, 1, 50) ? limpio.minExposiciones : SUSTITUCION_POR_DEFECTO.minExposiciones,
    intensidadMaxLimpia: entero(limpio.intensidadMax, 0, 10) ? limpio.intensidadMax : SUSTITUCION_POR_DEFECTO.intensidadMaxLimpia,
  };
}

export interface ArgsSustitucion {
  /** El ejercicio tras el que apareció la molestia. */
  ejercicio: Ejercicio;
  /** La zona en amarillo. */
  zonaId: string;
  catalogo: Ejercicio[];
  zonas: Zona[];
  molestias: Molestia[];
  semaforos: ReadonlyMap<string, ResultadoZona>;
  reglas: Regla[];
  excluir?: Iterable<string>;
}

/**
 * Ante una molestia amarilla en la zona Z tras el ejercicio E:
 * 1) candidatos: sustitutos y regresiones de E; 2) se quitan los que cargan Z, salvo que tengan historial limpio en Z;
 * 3) se ordenan por parecido de movimiento y, a igualdad, por historial sin molestia; 4) se proponen los primeros.
 * Nunca propone un ejercicio que cargue una zona en rojo.
 */
export function sugerirSustitutos(a: ArgsSustitucion): SugerenciaEjercicio[] {
  const par = parametrosSustitucion(a.reglas);
  const porId = new Map(a.zonas.map((z) => [z.id, z]));
  const nombre = (id: string) => {
    const n = porId.get(id)?.nombre ?? id;
    return n.charAt(0).toLowerCase() + n.slice(1);
  };
  const fuera = new Set<string>([a.ejercicio.id, ...(a.excluir ?? [])]);
  const ids = [...new Set([...a.ejercicio.sustitutos, ...a.ejercicio.regresion])];
  const catalogo = new Map(a.catalogo.map((e) => [e.id, e]));
  const resultado: SugerenciaEjercicio[] = [];

  for (const id of ids) {
    const c = catalogo.get(id);
    if (!c || fuera.has(id)) continue;
    const estado = estadoDeEjercicio(c, a.semaforos);
    if (estado.nivel === 'rojo') continue;
    const expuestas = a.molestias.filter((m) => m.ejercicioId === c.id && zonasRelacionadas(m.zonaId, a.zonaId, porId));
    const limpio = expuestas.length >= par.minExposiciones && expuestas.every((m) => m.intensidad <= par.intensidadMaxLimpia);
    const cargaZona = c.zonasCargadas.some((z) => zonasRelacionadas(z, a.zonaId, porId));
    if (cargaZona && !limpio) continue;

    const cmp = comparar(a.ejercicio, c, { zonas: a.zonas });
    const razones = cmp.razones.slice(0, 2);
    razones.push(cargaZona
      ? `Carga ${nombre(a.zonaId)}, pero con historial limpio: ${expuestas.length} registros sin pasar de ${par.intensidadMaxLimpia}/10`
      : `No carga ${nombre(a.zonaId)}`);
    const avisos = estado.zonas.map((z) => `Carga ${nombre(z.zonaId)}, que también está en amarillo.`);
    resultado.push({ ejercicio: c, puntaje: cmp.puntaje, razones, avisos, limpio: cargaZona && limpio });
  }
  const limpias = (s: SugerenciaEjercicio) => a.molestias.filter((m) => m.ejercicioId === s.ejercicio.id && m.intensidad <= par.intensidadMaxLimpia).length;
  return resultado
    .sort((x, y) => y.puntaje - x.puntaje || limpias(y) - limpias(x) || x.ejercicio.nombre.localeCompare(y.ejercicio.nombre, 'es'))
    .slice(0, par.maximo);
}

// ---------- Movilidad ----------

export interface SugerenciaMovilidad {
  movilidad: Movilidad;
  puntaje: number;
  razones: string[];
}

interface ParametrosMovilidad { maximo: number; pesoMinimo: number }
const MOVILIDAD_POR_DEFECTO: ParametrosMovilidad = { maximo: 3, pesoMinimo: 0.6 };

export function parametrosMovilidad(reglas: Regla[]): ParametrosMovilidad {
  const a = reglas.find((r) => r.tipo === 'movilidad')?.accion as Record<string, unknown> | undefined;
  return {
    maximo: entero(a?.maximoPorSesion, 1, 10) ? a.maximoPorSesion : MOVILIDAD_POR_DEFECTO.maximo,
    pesoMinimo: typeof a?.pesoMinimo === 'number' && a.pesoMinimo >= 0 && a.pesoMinimo <= 1 ? a.pesoMinimo : MOVILIDAD_POR_DEFECTO.pesoMinimo,
  };
}

export interface ArgsMovilidad {
  /** Zonas con molestia (amarillo) que se quieren atender. */
  objetivos: string[];
  movilidades: Movilidad[];
  aristas: Arista[];
  zonas: Zona[];
  semaforos: ReadonlyMap<string, ResultadoZona>;
  reglas: Regla[];
  /** Por defecto, el máximo por sesión que fije la regla. */
  max?: number;
  /** Solo estas categorías de prehab. Por defecto, todas. */
  categorias?: readonly CategoriaPrehab[];
}

/**
 * Movilizaciones que trabajan la zona con molestia o sus zonas contribuyentes de peso alto, con un máximo por sesión.
 * No propone ninguna que trabaje una zona en rojo.
 */
export function sugerirMovilidad(a: ArgsMovilidad): SugerenciaMovilidad[] {
  const par = parametrosMovilidad(a.reglas);
  const porId = new Map(a.zonas.map((z) => [z.id, z]));
  const nombre = (id: string) => porId.get(id)?.nombre ?? id;
  const contribuye = a.aristas.filter((x) => x.tipo === 'contribuye a' && x.peso >= par.pesoMinimo);
  const salida: SugerenciaMovilidad[] = [];

  for (const m of a.movilidades) {
    if (a.categorias && !a.categorias.includes(categoriaDe(m))) continue;
    if (m.zonasQueTrabaja.some((z) => a.semaforos.get(z)?.estado === 'rojo')) continue;
    let puntaje = 0;
    const razones: string[] = [];
    for (const objetivo of a.objetivos) {
      if (m.zonasQueTrabaja.some((z) => zonasRelacionadas(z, objetivo, porId))) {
        puntaje += 1;
        razones.push(`Trabaja ${nombre(objetivo)}, la zona con molestia`);
        continue;
      }
      const mejor = contribuye
        .filter((x) => x.destinoId === objetivo && m.zonasQueTrabaja.includes(x.origenId))
        .sort((p, q) => q.peso - p.peso)[0];
      if (mejor) {
        puntaje += mejor.peso * 0.8;
        razones.push(`Trabaja ${nombre(mejor.origenId)}, que contribuye a ${nombre(objetivo)} (peso ${mejor.peso})`);
      }
    }
    if (puntaje > 0) salida.push({ movilidad: m, puntaje, razones });
  }
  return salida
    .sort((x, y) => y.puntaje - x.puntaje || x.movilidad.nombre.localeCompare(y.movilidad.nombre, 'es'))
    .slice(0, a.max ?? par.maximo);
}
