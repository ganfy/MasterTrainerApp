// Patrones entre ejercicios y molestias. Las cifras salen de la regla «pat-ejercicio-molestia» (src/seed/reglas.json);
// si falta en el catálogo, se usan los mismos valores por defecto.
//
// Para cada ejercicio E y cada zona Z con molestias recientes:
//  - Cada sesión con E es una «exposición». Su resultado para Z es:
//      «molestia»       si hay un registro > 0 en Z (o en una zona contenida en Z) en esa sesión o en las 48 h siguientes;
//      «sin molestia»   si solo hay registros a 0 en ese plazo (evidencia, como el atajo «Sin molestia»);
//      «sin registro»   si no hay nada: no se toma como 0, solo se cuenta aparte;
//      «pendiente»      si todavía no han pasado las 48 h: no cuenta.
//  - Se compara con las sesiones sin E (la línea base). Un patrón necesita coincidir a menudo y bastante más que la base.
//  - Se avisa si otro ejercicio va casi siempre en las mismas sesiones (no se pueden separar) y si la carga de E era mayor
//    las veces con molestia.
// No diagnostica: un patrón es una coincidencia en tus registros («posible contribuyente»), no una causa.

import { repsConDrops, volumenSerie } from './carga';
import { categoriaDe } from './prehab';
import { DIA_MS, sugerirMovilidad, type ResultadoZona, type SugerenciaMovilidad } from './semaforo';
import { CATEGORIAS_PREHAB, type CategoriaPrehab } from './listas';
import type { Arista, Ejercicio, Molestia, Movilidad, PlanDia, Regla, Serie, Sesion, Zona } from './types';

export const ID_REGLA_PATRONES = 'pat-ejercicio-molestia';

export type NivelPatron = 'posible contribuyente' | 'a vigilar';
export type ResultadoExposicion = 'molestia' | 'sin molestia' | 'sin registro' | 'pendiente';

interface Umbral { minCoincidencias: number; tasaMin: number; diferenciaMin: number }

export interface ParametrosPatrones {
  ventanaDias: number;
  horasTras: number;
  minExposiciones: number;
  posibleContribuyente: Umbral;
  aVigilar: Umbral;
  minSesionesComparacion: number;
  solapeAcompanante: number;
  subidaCarga: number;
  prehab: { maximo: number; categorias: CategoriaPrehab[] };
}

export const PATRONES_POR_DEFECTO: ParametrosPatrones = {
  ventanaDias: 56,
  horasTras: 48,
  minExposiciones: 4,
  posibleContribuyente: { minCoincidencias: 3, tasaMin: 0.5, diferenciaMin: 0.3 },
  aVigilar: { minCoincidencias: 2, tasaMin: 0.34, diferenciaMin: 0.15 },
  minSesionesComparacion: 3,
  solapeAcompanante: 0.8,
  subidaCarga: 1.25,
  prehab: { maximo: 3, categorias: ['activación', 'movilidad'] },
};

const num = (v: unknown, min: number, max: number, def: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : def);

function umbral(v: unknown, def: Umbral): Umbral {
  const o = (v ?? {}) as Record<string, unknown>;
  return {
    minCoincidencias: num(o.minCoincidencias, 1, 50, def.minCoincidencias),
    tasaMin: num(o.tasaMin, 0, 1, def.tasaMin),
    diferenciaMin: num(o.diferenciaMin, 0, 1, def.diferenciaMin),
  };
}

/** Lee los parámetros de la regla; lo que falte o esté fuera de rango toma el valor por defecto. */
export function parametrosPatrones(reglas: Regla[]): ParametrosPatrones {
  const r = reglas.find((x) => x.id === ID_REGLA_PATRONES);
  const c = (r?.condicion ?? {}) as Record<string, unknown>;
  const a = (r?.accion ?? {}) as Record<string, unknown>;
  const d = PATRONES_POR_DEFECTO;
  const pre = (a.prehab ?? {}) as Record<string, unknown>;
  const cats = Array.isArray(pre.categorias) ? pre.categorias.filter((x): x is CategoriaPrehab => (CATEGORIAS_PREHAB as readonly string[]).includes(x as string)) : [];
  return {
    ventanaDias: num(c.ventanaDias, 7, 365, d.ventanaDias),
    horasTras: num(c.horasTras, 1, 168, d.horasTras),
    minExposiciones: num(c.minExposiciones, 1, 50, d.minExposiciones),
    posibleContribuyente: umbral(a.posibleContribuyente, d.posibleContribuyente),
    aVigilar: umbral(a.aVigilar, d.aVigilar),
    minSesionesComparacion: num(a.minSesionesComparacion, 1, 50, d.minSesionesComparacion),
    solapeAcompanante: num(a.solapeAcompanante, 0.5, 1, d.solapeAcompanante),
    subidaCarga: num(a.subidaCarga, 1, 5, d.subidaCarga),
    prehab: { maximo: num(pre.maximo, 1, 10, d.prehab.maximo), categorias: cats.length ? cats : d.prehab.categorias },
  };
}

// ---------- Resultado ----------

export interface Exposicion {
  sesionId: string;
  fecha: string;
  resultado: ResultadoExposicion;
  /** Intensidad máxima registrada en la zona en el plazo (null si no hubo registro > 0). */
  intensidad: number | null;
  /** Volumen del ejercicio en esa sesión (repeticiones × kg; solo repeticiones si no hay carga). Null sin series. */
  volumen: number | null;
  /** La molestia se registró en el propio ejercicio. */
  directa: boolean;
}

export interface Conteo { molestia: number; sinMolestia: number; sinRegistro: number; total: number }

export interface Patron {
  id: string;
  ejercicioId: string;
  zonaId: string;
  nivel: NivelPatron;
  /** Para ordenar: diferencia de tasas, coincidencias y plausibilidad. Entre 0 y 1. */
  puntaje: number;
  exposiciones: Exposicion[];
  con: Conteo;
  /** Sesiones sin el ejercicio, en la misma ventana. */
  resto: Conteo;
  /** Proporción de sesiones con el ejercicio seguidas de molestia (sobre todas, contando «sin registro»). */
  tasa: number;
  /** Lo mismo tras las sesiones sin el ejercicio; null si hay muy pocas para comparar. */
  tasaResto: number | null;
  plausibilidad: { tipo: 'carga la zona' | 'contribuye' | 'ninguna'; texto: string };
  /** Ejercicios que van casi siempre en las mismas sesiones. */
  acompanantes: string[];
  /** Alguno va exactamente en las mismas sesiones: no se pueden separar. */
  inseparable: boolean;
  carga: { conMolestia: number; sinMolestia: number; razon: number } | null;
  /** Veces que la molestia siguió a una subida brusca de carga respecto a las sesiones anteriores. */
  subidas: number;
  directas: number;
  confianza: 'baja' | 'media';
  explicacion: string[];
}

export interface ZonaSinPatron {
  zonaId: string;
  molestias: number;
  motivo: string;
}

export interface ResumenPatrones {
  parametros: ParametrosPatrones;
  desde: string;
  sesiones: number;
  patrones: Patron[];
  zonasSinPatron: ZonaSinPatron[];
}

export interface ArgsPatrones {
  sesiones: Sesion[];
  series: Serie[];
  molestias: Molestia[];
  ejercicios: Ejercicio[];
  zonas: Zona[];
  aristas: Arista[];
  reglas: Regla[];
  ahora?: Date;
}

// ---------- Cálculo ----------

const pct = (x: number) => `${Math.round(x * 100)} %`;

/** Z misma o antepasada de la zona del registro (una molestia de rótula cuenta para rodilla, no al revés). */
function contenidaEn(zonaRegistro: string, z: string, porId: Map<string, Zona>): boolean {
  let actual: string | null | undefined = zonaRegistro;
  for (let i = 0; actual && i < 10; i++) {
    if (actual === z) return true;
    actual = porId.get(actual)?.padreId;
  }
  return false;
}

function cargaZona(e: Ejercicio, z: string, porId: Map<string, Zona>): boolean {
  return e.zonasCargadas.some((c) => contenidaEn(z, c, porId) || contenidaEn(c, z, porId));
}

function volumenDe(series: Serie[]): number | null {
  if (series.length === 0) return null;
  const conCarga = series.some((s) => s.carga > 0);
  return series.reduce((t, s) => t + (conCarga ? volumenSerie(s) : repsConDrops(s)), 0);
}

function contar(xs: Exposicion[]): Conteo {
  const c = { molestia: 0, sinMolestia: 0, sinRegistro: 0, total: 0 };
  for (const x of xs) {
    if (x.resultado === 'pendiente') continue;
    c.total++;
    if (x.resultado === 'molestia') c.molestia++;
    else if (x.resultado === 'sin molestia') c.sinMolestia++;
    else c.sinRegistro++;
  }
  return c;
}

export function detectarPatrones(a: ArgsPatrones): ResumenPatrones {
  const par = parametrosPatrones(a.reglas);
  const ahora = a.ahora ?? new Date();
  const desdeMs = ahora.getTime() - par.ventanaDias * DIA_MS;
  const plazo = par.horasTras * 3_600_000;
  const porId = new Map(a.zonas.map((z) => [z.id, z]));
  const ejPorId = new Map(a.ejercicios.map((e) => [e.id, e]));
  const nombreZ = (id: string) => (porId.get(id)?.nombre ?? id).toLowerCase();
  const nombreE = (id: string) => ejPorId.get(id)?.nombre ?? id;

  const sesiones = a.sesiones
    .filter((s) => new Date(s.inicio).getTime() >= desdeMs && new Date(s.inicio).getTime() <= ahora.getTime())
    .sort((x, y) => x.inicio.localeCompare(y.inicio));
  const molestias = a.molestias.filter((m) => {
    const t = new Date(m.fecha).getTime();
    return t >= desdeMs && t <= ahora.getTime();
  });
  const seriesPor = new Map<string, Serie[]>();
  for (const s of a.series) {
    const k = `${s.sesionId}|${s.ejercicioId}`;
    seriesPor.set(k, [...(seriesPor.get(k) ?? []), s]);
  }
  const ejerciciosDe = (s: Sesion) => new Set([...s.ejercicioIds, ...a.series.filter((x) => x.sesionId === s.id).map((x) => x.ejercicioId)]);
  const enSesion = new Map(sesiones.map((s) => [s.id, ejerciciosDe(s)]));

  /** Resultado para la zona Z tras la sesión S (y si la molestia se apuntó en el ejercicio E). */
  function resultado(s: Sesion, z: string, ejercicioId?: string): Omit<Exposicion, 'volumen'> {
    const t0 = new Date(s.inicio).getTime();
    const base = { sesionId: s.id, fecha: s.inicio };
    const enPlazo = molestias.filter((m) => {
      if (!contenidaEn(m.zonaId, z, porId)) return false;
      if (m.sesionId === s.id) return true;
      const t = new Date(m.fecha).getTime();
      return t >= t0 && t <= t0 + plazo;
    });
    const positivas = enPlazo.filter((m) => m.intensidad > 0);
    if (positivas.length > 0) {
      return {
        ...base, resultado: 'molestia', intensidad: Math.max(...positivas.map((m) => m.intensidad)),
        directa: ejercicioId != null && positivas.some((m) => m.ejercicioId === ejercicioId && m.sesionId === s.id),
      };
    }
    if (t0 + plazo > ahora.getTime()) return { ...base, resultado: 'pendiente', intensidad: null, directa: false };
    if (enPlazo.length > 0) return { ...base, resultado: 'sin molestia', intensidad: null, directa: false };
    return { ...base, resultado: 'sin registro', intensidad: null, directa: false };
  }

  // Zonas a estudiar: las que tienen molestias > 0 en la ventana, más las que las contienen solo si se registraron ellas.
  const zonasConMolestia = [...new Set(molestias.filter((m) => m.intensidad > 0).map((m) => m.zonaId))];
  const ejercicioIds = [...new Set(sesiones.flatMap((s) => [...(enSesion.get(s.id) ?? [])]))].filter((id) => ejPorId.has(id));

  // Solape entre ejercicios (Jaccard de las sesiones en que aparecen).
  const sesionesDe = new Map(ejercicioIds.map((id) => [id, new Set(sesiones.filter((s) => enSesion.get(s.id)?.has(id)).map((s) => s.id))]));
  const solape = (x: string, y: string) => {
    const A = sesionesDe.get(x)!, B = sesionesDe.get(y)!;
    let i = 0;
    for (const v of A) if (B.has(v)) i++;
    return i / (A.size + B.size - i || 1);
  };

  const patrones: Patron[] = [];
  const zonasSinPatron: ZonaSinPatron[] = [];

  for (const z of zonasConMolestia) {
    const restoTodas = (id: string) => sesiones.filter((s) => !enSesion.get(s.id)?.has(id)).map((s) => ({ ...resultado(s, z), volumen: null }));
    let alguno = false;
    let mejorMotivo = '';
    for (const id of ejercicioIds) {
      const e = ejPorId.get(id)!;
      const exps: Exposicion[] = sesiones
        .filter((s) => enSesion.get(s.id)?.has(id))
        .map((s) => ({ ...resultado(s, z, id), volumen: volumenDe(seriesPor.get(`${s.id}|${id}`) ?? []) }));
      const con = contar(exps);
      if (con.molestia === 0) continue;
      const restoExps = restoTodas(id);
      const resto = contar(restoExps);
      const tasa = con.total ? con.molestia / con.total : 0;
      const tasaResto = resto.total >= par.minSesionesComparacion ? resto.molestia / resto.total : null;
      const diferencia = tasa - (tasaResto ?? 0);

      // Plausibilidad: carga la zona, o carga una zona que contribuye a ella.
      let plaus: Patron['plausibilidad'];
      if (cargaZona(e, z, porId)) plaus = { tipo: 'carga la zona', texto: `${e.nombre} carga ${nombreZ(z)}` };
      else {
        const arista = a.aristas
          .filter((x) => x.tipo === 'contribuye a' && contenidaEn(z, x.destinoId, porId) && e.zonasCargadas.includes(x.origenId))
          .sort((p, q) => q.peso - p.peso)[0];
        plaus = arista
          ? { tipo: 'contribuye', texto: `${e.nombre} carga ${nombreZ(arista.origenId)}, que puede contribuir a ${nombreZ(z)} (peso ${arista.peso})` }
          : { tipo: 'ninguna', texto: `${e.nombre} no carga ${nombreZ(z)}: la coincidencia puede ser casual` };
      }

      const cumple = (u: Umbral) =>
        con.total >= par.minExposiciones && con.molestia >= u.minCoincidencias && tasa >= u.tasaMin
        && (tasaResto === null ? true : diferencia >= u.diferenciaMin);
      let nivel: NivelPatron | null = cumple(par.posibleContribuyente) ? 'posible contribuyente' : cumple(par.aVigilar) ? 'a vigilar' : null;
      // Sin comparación posible o sin relación con la zona, como mucho «a vigilar».
      if (nivel === 'posible contribuyente' && (tasaResto === null || plaus.tipo === 'ninguna')) nivel = 'a vigilar';
      if (!nivel) {
        if (con.total < par.minExposiciones) mejorMotivo ||= `Pocas sesiones con el mismo ejercicio (hace falta un mínimo de ${par.minExposiciones}).`;
        else mejorMotivo = 'Las molestias aparecen igual tras sesiones con y sin cada ejercicio.';
        continue;
      }
      alguno = true;

      const acompanantes = ejercicioIds.filter((o) => o !== id && solape(id, o) >= par.solapeAcompanante);
      const inseparable = acompanantes.some((o) => solape(id, o) === 1);

      // Carga: media del volumen las veces con molestia frente a las demás.
      const vCon = exps.filter((x) => x.resultado === 'molestia' && x.volumen != null).map((x) => x.volumen!);
      const vSin = exps.filter((x) => (x.resultado === 'sin molestia' || x.resultado === 'sin registro') && x.volumen != null).map((x) => x.volumen!);
      const media = (xs: number[]) => xs.reduce((t, v) => t + v, 0) / xs.length;
      const carga = vCon.length && vSin.length ? { conMolestia: media(vCon), sinMolestia: media(vSin), razon: media(vCon) / (media(vSin) || 1) } : null;
      let subidas = 0;
      exps.forEach((x, i) => {
        if (x.resultado !== 'molestia' || x.volumen == null) return;
        const previas = exps.slice(Math.max(0, i - 3), i).map((p) => p.volumen).filter((v): v is number => v != null);
        if (previas.length && x.volumen >= media(previas) * par.subidaCarga) subidas++;
      });
      const directas = exps.filter((x) => x.directa).length;

      const conocidas = con.molestia + con.sinMolestia;
      const confianza: Patron['confianza'] = con.total >= 8 && conocidas / con.total >= 0.6 && tasaResto !== null && !inseparable ? 'media' : 'baja';

      const explicacion = [
        `De ${con.total} sesiones con ${e.nombre}, ${con.molestia} fueron seguidas de molestia en ${nombreZ(z)} en las ${par.horasTras} h siguientes (${pct(tasa)})`
          + (con.sinRegistro ? `; en ${con.sinRegistro} no registraste nada sobre esa zona` : '') + '.',
        tasaResto === null
          ? `Hay muy pocas sesiones sin ${e.nombre} para comparar (${resto.total}).`
          : `Tras las sesiones sin ${e.nombre}: ${resto.molestia} de ${resto.total} (${pct(tasaResto)}).`,
        plaus.texto + '.',
      ];
      if (directas) explicacion.push(`${directas} de las molestias las apuntaste en el propio ejercicio.`);
      if (carga && carga.razon >= par.subidaCarga) explicacion.push(`Las veces con molestia el volumen de ${e.nombre} fue un ${pct(carga.razon - 1)} mayor que el resto.`);
      if (subidas) explicacion.push(`${subidas} ${subidas === 1 ? 'vez' : 'veces'} la molestia siguió a una subida brusca de carga.`);
      if (acompanantes.length) {
        explicacion.push(`${inseparable ? 'Va siempre' : 'Va casi siempre'} en las mismas sesiones que ${acompanantes.map(nombreE).join(', ')}: ${inseparable ? 'no se pueden separar' : 'es difícil separarlos'}.`);
      }

      const puntaje = Math.max(0, Math.min(1,
        0.6 * Math.max(0, diferencia) + 0.25 * Math.min(con.molestia, 5) / 5 + (plaus.tipo === 'carga la zona' ? 0.15 : plaus.tipo === 'contribuye' ? 0.08 : 0)));
      patrones.push({
        id: `${id}|${z}`, ejercicioId: id, zonaId: z, nivel, puntaje, exposiciones: exps, con, resto, tasa, tasaResto,
        plausibilidad: plaus, acompanantes, inseparable, carga, subidas, directas, confianza, explicacion,
      });
    }
    if (!alguno) {
      zonasSinPatron.push({
        zonaId: z,
        molestias: molestias.filter((m) => m.intensidad > 0 && contenidaEn(m.zonaId, z, porId)).length,
        motivo: mejorMotivo || 'Las molestias no coinciden con sesiones de entrenamiento.',
      });
    }
  }

  const orden: Record<NivelPatron, number> = { 'posible contribuyente': 0, 'a vigilar': 1 };
  patrones.sort((x, y) => orden[x.nivel] - orden[y.nivel] || y.puntaje - x.puntaje || nombreE(x.ejercicioId).localeCompare(nombreE(y.ejercicioId), 'es'));
  return { parametros: par, desde: new Date(desdeMs).toISOString(), sesiones: sesiones.length, patrones, zonasSinPatron };
}

// ---------- Prehab según los patrones ----------

export interface PrehabPorPatron {
  movilidad: Movilidad;
  /** Patrones (ejercicio|zona) por los que se propone. */
  patrones: string[];
  razones: string[];
  /** Antes de qué ejercicios hacerla. */
  antesDe: string[];
  /** Días de la semana (0 = lunes, como en la rutina) en que toca alguno de esos ejercicios. */
  dias: number[];
  puntaje: number;
}

export interface ArgsPrehabPatrones {
  patrones: Patron[];
  movilidades: Movilidad[];
  aristas: Arista[];
  zonas: Zona[];
  semaforos: ReadonlyMap<string, ResultadoZona>;
  reglas: Regla[];
  ejercicios: Ejercicio[];
  plan?: PlanDia[];
}

/**
 * Para cada patrón, hasta `prehab.maximo` entradas de activación o movilidad que trabajan la zona o sus zonas
 * contribuyentes (la misma selección que el semáforo amarillo: nunca una que trabaje una zona en rojo). Se juntan las
 * repetidas y se indica antes de qué ejercicio hacerlas y en qué días de la rutina toca.
 */
export function prehabPorPatrones(a: ArgsPrehabPatrones): PrehabPorPatron[] {
  const par = parametrosPatrones(a.reglas);
  const nombreE = (id: string) => a.ejercicios.find((e) => e.id === id)?.nombre ?? id;
  const porMov = new Map<string, PrehabPorPatron>();
  for (const p of a.patrones) {
    const candidatas: SugerenciaMovilidad[] = sugerirMovilidad({
      objetivos: [p.zonaId], movilidades: a.movilidades, aristas: a.aristas, zonas: a.zonas, semaforos: a.semaforos,
      reglas: a.reglas, max: 50, categorias: par.prehab.categorias,
    });
    // Primero la mejor de cada categoría (activación y movilidad), luego el resto por puntaje.
    const sugeridas: SugerenciaMovilidad[] = [];
    for (const c of par.prehab.categorias) {
      const mejor = candidatas.find((x) => categoriaDe(x.movilidad) === c);
      if (mejor && sugeridas.length < par.prehab.maximo) sugeridas.push(mejor);
    }
    for (const x of candidatas) if (sugeridas.length < par.prehab.maximo && !sugeridas.includes(x)) sugeridas.push(x);
    const peso = p.nivel === 'posible contribuyente' ? 1 : 0.6;
    for (const s of sugeridas) {
      const x = porMov.get(s.movilidad.id) ?? { movilidad: s.movilidad, patrones: [], razones: [], antesDe: [], dias: [], puntaje: 0 };
      x.patrones.push(p.id);
      for (const r of s.razones) if (!x.razones.includes(r)) x.razones.push(r);
      if (!x.antesDe.includes(p.ejercicioId)) x.antesDe.push(p.ejercicioId);
      x.puntaje += s.puntaje * peso;
      porMov.set(s.movilidad.id, x);
    }
  }
  for (const x of porMov.values()) {
    x.dias = (a.plan ?? [])
      .filter((d) => d.items.some((i) => i.tipo === 'ejercicio' && x.antesDe.includes(i.refId)))
      .map((d) => d.dia)
      .filter((d, i, xs) => xs.indexOf(d) === i)
      .sort((p, q) => p - q);
    x.antesDe = x.antesDe.map(nombreE);
  }
  return [...porMov.values()].sort((p, q) =>
    q.puntaje - p.puntaje
    || (categoriaDe(p.movilidad) === 'activación' ? -1 : 0) - (categoriaDe(q.movilidad) === 'activación' ? -1 : 0)
    || p.movilidad.nombre.localeCompare(q.movilidad.nombre, 'es'));
}
