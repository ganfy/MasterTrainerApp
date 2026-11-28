// Qué te alivia: a partir de los seguimientos «¿cómo va ahora?» (un registro que continúa a otro de la misma molestia y
// guarda lo que hiciste entre ambos), cuenta cuántas veces bajó la molestia después de cada entrada de prehab o ejercicio.
// Las cifras salen de la regla «ali-seguimiento-molestia» (src/seed/reglas.json); si falta, valores por defecto.
//
// Honestidad: muchas molestias bajan solas con las horas. Por eso se compara con los seguimientos en los que no hiciste
// nada en particular, se dice cuándo se hicieron varias cosas a la vez (no se puede saber cuál ayudó) y con una sola vez
// no se afirma nada. No es un tratamiento ni un diagnóstico.

import { DIA_MS, type ResultadoZona, type SugerenciaMovilidad } from './semaforo';
import type { Ejercicio, Molestia, Movilidad, Regla, Zona } from './types';

export const ID_REGLA_ALIVIO = 'ali-seguimiento-molestia';

export interface ParametrosAlivio {
  ventanaDias: number;
  /** Más horas entre los dos registros y el tramo no cuenta (pasaron demasiadas cosas). */
  horasMax: number;
  minVeces: number;
  /** Puntos que tiene que bajar para contar como mejora. */
  mejoraMin: number;
  proporcionMin: number;
  /** Cuánto sube o baja una sugerencia de prehab según lo que te ha aliviado o empeorado. */
  bono: number;
  penalizacion: number;
}

export const ALIVIO_POR_DEFECTO: ParametrosAlivio = {
  ventanaDias: 90, horasMax: 24, minVeces: 2, mejoraMin: 1, proporcionMin: 0.67, bono: 0.5, penalizacion: 0.5,
};

const num = (v: unknown, min: number, max: number, def: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : def);

export function parametrosAlivio(reglas: Regla[]): ParametrosAlivio {
  const r = reglas.find((x) => x.id === ID_REGLA_ALIVIO);
  const c = (r?.condicion ?? {}) as Record<string, unknown>;
  const a = (r?.accion ?? {}) as Record<string, unknown>;
  const d = ALIVIO_POR_DEFECTO;
  return {
    ventanaDias: num(c.ventanaDias, 7, 365, d.ventanaDias),
    horasMax: num(c.horasMax, 1, 72, d.horasMax),
    minVeces: num(a.minVeces, 1, 20, d.minVeces),
    mejoraMin: num(a.mejoraMin, 1, 10, d.mejoraMin),
    proporcionMin: num(a.proporcionMin, 0, 1, d.proporcionMin),
    bono: num(a.bono, 0, 2, d.bono),
    penalizacion: num(a.penalizacion, 0, 2, d.penalizacion),
  };
}

// ---------- Tramos ----------

/** Un seguimiento: de un registro al siguiente de la misma molestia, con lo hecho entre ambos. */
export interface Tramo {
  previa: Molestia;
  actual: Molestia;
  zonaId: string;
  /** Diferencia de intensidad (negativa = bajó). */
  delta: number;
  horas: number;
  hecho: string[];
}

export function tramosDe(molestias: Molestia[], par: ParametrosAlivio, ahora: Date): Tramo[] {
  const porId = new Map(molestias.map((m) => [m.id, m]));
  const desde = ahora.getTime() - par.ventanaDias * DIA_MS;
  const r: Tramo[] = [];
  for (const m of molestias) {
    if (!m.previaId) continue;
    const p = porId.get(m.previaId);
    if (!p || new Date(m.fecha).getTime() < desde) continue;
    const horas = (new Date(m.fecha).getTime() - new Date(p.fecha).getTime()) / 3_600_000;
    if (horas < 0 || horas > par.horasMax) continue;
    r.push({ previa: p, actual: m, zonaId: m.zonaId, delta: m.intensidad - p.intensidad, horas, hecho: m.trasHacer ?? [] });
  }
  return r.sort((a, b) => a.actual.fecha.localeCompare(b.actual.fecha));
}

/** La cadena de una molestia: del primer registro al último seguimiento. */
export function cadenaDe(molestias: Molestia[], ultimaId: string): Molestia[] {
  const porId = new Map(molestias.map((m) => [m.id, m]));
  const r: Molestia[] = [];
  let m = porId.get(ultimaId);
  for (let i = 0; m && i < 50; i++) {
    r.unshift(m);
    m = m.previaId ? porId.get(m.previaId) : undefined;
  }
  return r;
}

/** El último registro de cada molestia abierta (> 0) de las últimas `horas`, para preguntar «¿cómo va ahora?». */
export function molestiasAbiertas(molestias: Molestia[], ahora: Date, horas = 24): Molestia[] {
  const desde = ahora.getTime() - horas * 3_600_000;
  const continuadas = new Set(molestias.map((m) => m.previaId).filter(Boolean));
  const ultimas = new Map<string, Molestia>();
  for (const m of molestias) {
    if (new Date(m.fecha).getTime() < desde || continuadas.has(m.id)) continue;
    const k = `${m.zonaId}|${m.lado}`;
    const previa = ultimas.get(k);
    if (!previa || previa.fecha < m.fecha) ultimas.set(k, m);
  }
  return [...ultimas.values()].filter((m) => m.intensidad > 0).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// ---------- Efectos ----------

export type NivelAlivio = 'te ayuda' | 'parece ayudar' | 'sin efecto claro' | 'parece empeorar';

export interface EfectoAlivio {
  zonaId: string;
  /** Entrada de prehab o ejercicio. */
  id: string;
  nombre: string;
  nivel: NivelAlivio;
  veces: number;
  mejoro: number;
  igual: number;
  peor: number;
  deltaMedio: number;
  /** Veces en que se hizo junto con otras cosas. */
  conOtras: number;
  explicacion: string[];
}

export interface ResumenAlivio {
  parametros: ParametrosAlivio;
  tramos: Tramo[];
  efectos: EfectoAlivio[];
  /** Por zona: cómo evolucionó sin hacer nada en particular (para comparar). */
  sinHacer: Map<string, { veces: number; deltaMedio: number }>;
}

const fmt = (x: number) => (x > 0 ? `+${x.toFixed(1)}` : x.toFixed(1)).replace('.0', '').replace('.', ',');

export function analizarAlivio(a: { molestias: Molestia[]; movilidades: Movilidad[]; ejercicios: Ejercicio[]; zonas: Zona[]; reglas: Regla[]; ahora?: Date }): ResumenAlivio {
  const par = parametrosAlivio(a.reglas);
  const ahora = a.ahora ?? new Date();
  const tramos = tramosDe(a.molestias, par, ahora);
  const nombres = new Map<string, string>([...a.movilidades.map((m) => [m.id, m.nombre] as const), ...a.ejercicios.map((e) => [e.id, e.nombre] as const)]);
  const nombreZ = (id: string) => (a.zonas.find((z) => z.id === id)?.nombre ?? id).toLowerCase();
  const media = (xs: number[]) => xs.reduce((t, v) => t + v, 0) / (xs.length || 1);

  const sinHacer = new Map<string, { veces: number; deltaMedio: number }>();
  for (const z of new Set(tramos.map((t) => t.zonaId))) {
    const ts = tramos.filter((t) => t.zonaId === z && t.hecho.length === 0);
    if (ts.length) sinHacer.set(z, { veces: ts.length, deltaMedio: media(ts.map((t) => t.delta)) });
  }

  const grupos = new Map<string, Tramo[]>();
  for (const t of tramos) for (const id of t.hecho) grupos.set(`${t.zonaId}|${id}`, [...(grupos.get(`${t.zonaId}|${id}`) ?? []), t]);

  const efectos: EfectoAlivio[] = [];
  for (const [k, ts] of grupos) {
    const [zonaId, id] = k.split('|');
    const nombre = nombres.get(id) ?? id;
    const mejoro = ts.filter((t) => t.delta <= -par.mejoraMin).length;
    const peor = ts.filter((t) => t.delta >= par.mejoraMin).length;
    const igual = ts.length - mejoro - peor;
    const deltaMedio = media(ts.map((t) => t.delta));
    const conOtras = ts.filter((t) => t.hecho.length > 1).length;
    const base = sinHacer.get(zonaId);
    const superaBase = !base || deltaMedio <= base.deltaMedio - 0.5;

    let nivel: NivelAlivio;
    if (peor / ts.length >= 0.5 && deltaMedio >= par.mejoraMin) nivel = 'parece empeorar';
    else if (ts.length >= par.minVeces && mejoro / ts.length >= par.proporcionMin && deltaMedio <= -par.mejoraMin && superaBase) nivel = 'te ayuda';
    else if (mejoro > 0 && deltaMedio <= -par.mejoraMin) nivel = 'parece ayudar';
    else nivel = 'sin efecto claro';

    const explicacion = [
      `Después de ${nombre}, la molestia de ${nombreZ(zonaId)} bajó ${mejoro} de ${ts.length} ${ts.length === 1 ? 'vez' : 'veces'}`
        + (peor ? ` y subió ${peor}` : '') + ` (${fmt(deltaMedio)} puntos de media).`,
    ];
    if (ts.length < par.minVeces) explicacion.push(`Con ${ts.length === 1 ? 'una sola vez' : `${ts.length} veces`} todavía no se puede afirmar nada.`);
    if (base) {
      explicacion.push(`Sin hacer nada en particular, cambió ${fmt(base.deltaMedio)} de media (${base.veces} ${base.veces === 1 ? 'vez' : 'veces'})`
        + (superaBase ? '.' : ': la diferencia es pequeña, puede que bajara sola.'));
    } else {
      explicacion.push('Todavía no hay seguimientos sin hacer nada para comparar: parte de la mejora puede ser el paso de las horas.');
    }
    if (conOtras) {
      const otras = [...new Set(ts.flatMap((t) => t.hecho).filter((x) => x !== id))].map((x) => nombres.get(x) ?? x);
      explicacion.push(`${conOtras === ts.length ? 'Siempre' : `${conOtras} ${conOtras === 1 ? 'vez' : 'veces'}`} lo hiciste junto con ${otras.join(', ')}: no se puede separar cuál ayudó.`);
    }
    efectos.push({ zonaId, id, nombre, nivel, veces: ts.length, mejoro, igual, peor, deltaMedio, conOtras, explicacion });
  }

  const orden: Record<NivelAlivio, number> = { 'te ayuda': 0, 'parece ayudar': 1, 'sin efecto claro': 2, 'parece empeorar': 3 };
  efectos.sort((x, y) => orden[x.nivel] - orden[y.nivel] || x.deltaMedio - y.deltaMedio || y.veces - x.veces || x.nombre.localeCompare(y.nombre, 'es'));
  return { parametros: par, tramos, efectos, sinHacer };
}

// ---------- Sugerencias ----------

const contenidaEn = (zonaRegistro: string, z: string, porId: Map<string, Zona>) => {
  let a: string | null | undefined = zonaRegistro;
  for (let i = 0; a && i < 10; i++) { if (a === z) return true; a = porId.get(a)?.padreId; }
  return false;
};

/**
 * Ajusta sugerencias de prehab para unas zonas con lo que te ha aliviado: sube (y añade si faltaba) lo que «te ayuda» o
 * «parece ayudar», y baja lo que «parece empeorar». Nunca añade una entrada que trabaje una zona en rojo.
 */
export function conLoQueTeAlivia(a: {
  sugerencias: SugerenciaMovilidad[]; objetivos: string[]; resumen: ResumenAlivio; movilidades: Movilidad[]; zonas: Zona[];
  semaforos: ReadonlyMap<string, ResultadoZona>; max?: number;
}): SugerenciaMovilidad[] {
  const par = a.resumen.parametros;
  const porId = new Map(a.zonas.map((z) => [z.id, z]));
  const porMov = new Map(a.sugerencias.map((s) => [s.movilidad.id, { ...s, razones: [...s.razones] }]));
  for (const e of a.resumen.efectos) {
    if (!a.objetivos.some((o) => contenidaEn(e.zonaId, o, porId) || contenidaEn(o, e.zonaId, porId))) continue;
    const mov = a.movilidades.find((m) => m.id === e.id);
    if (!mov) continue;
    if (mov.zonasQueTrabaja.some((z) => a.semaforos.get(z)?.estado === 'rojo')) continue;
    const s = porMov.get(mov.id);
    const zona = (porId.get(e.zonaId)?.nombre ?? e.zonaId).toLowerCase();
    if (e.nivel === 'te ayuda' || e.nivel === 'parece ayudar') {
      const razon = `Te alivió ${zona} ${e.mejoro} de ${e.veces} ${e.veces === 1 ? 'vez' : 'veces'} (${fmt(e.deltaMedio)} de media)`;
      const bono = e.nivel === 'te ayuda' ? par.bono : par.bono / 2;
      if (s) { s.puntaje += bono; s.razones.unshift(razon); }
      else porMov.set(mov.id, { movilidad: mov, puntaje: 0.5 + bono, razones: [razon] });
    } else if (e.nivel === 'parece empeorar' && s) {
      s.puntaje -= par.penalizacion;
      s.razones.push(`Ojo: después de hacerla, ${zona} subió ${e.peor} de ${e.veces} veces`);
    }
  }
  return [...porMov.values()]
    .sort((x, y) => y.puntaje - x.puntaje || x.movilidad.nombre.localeCompare(y.movilidad.nombre, 'es'))
    .slice(0, a.max ?? Math.max(3, a.sugerencias.length));
}
