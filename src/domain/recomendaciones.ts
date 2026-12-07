// Recomendaciones de ejercicios personalizadas. Parten del parecido de similitud.ts (que sigue mandando) y lo ajustan
// con tu historial, con lo que dicen los patrones y con el equipo que ya usas. Las cifras salen de la regla
// «rec-historial-personal» (src/seed/reglas.json); si falta, se usan los mismos valores por defecto.
// Cada ajuste deja su razón o su aviso: nada cambia el orden sin explicarlo.

import { kgTotales } from './carga';
import type { NivelPatron, Patron } from './patrones';
import { DIA_MS } from './semaforo';
import { etiquetaDe, type Candidato } from './similitud';
import type { Ejercicio, Molestia, Regla, Serie, Sesion, Zona } from './types';

export const ID_REGLA_RECOMENDACIONES = 'rec-historial-personal';

export interface ParametrosRecomendaciones {
  ventanaDias: number;
  /** Bono por haberlo hecho ya (técnica conocida). */
  familiaridad: number;
  /** Bono si lo hiciste al menos `minSesiones` veces sin molestia en las zonas que cuidas. */
  historialLimpio: { bono: number; minSesiones: number; horasTras: number };
  /** Penalización si el propio candidato es un patrón con alguna zona. */
  patron: Record<NivelPatron, number>;
  /** Bono si no carga la zona del patrón del ejercicio que se reemplaza; penalización si la carga sin historial limpio. */
  evitaZonaPatron: number;
  cargaZonaPatron: number;
  /** Bono si todo su equipo es equipo que ya usas. */
  equipoConocido: number;
}

export const RECOMENDACIONES_POR_DEFECTO: ParametrosRecomendaciones = {
  ventanaDias: 56,
  familiaridad: 0.05,
  historialLimpio: { bono: 0.06, minSesiones: 3, horasTras: 48 },
  patron: { 'posible contribuyente': 0.2, 'a vigilar': 0.1 },
  evitaZonaPatron: 0.08,
  cargaZonaPatron: 0.06,
  equipoConocido: 0.03,
};

const num = (v: unknown, min: number, max: number, def: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : def);

export function parametrosRecomendaciones(reglas: Regla[]): ParametrosRecomendaciones {
  const r = reglas.find((x) => x.id === ID_REGLA_RECOMENDACIONES);
  const c = (r?.condicion ?? {}) as Record<string, unknown>;
  const a = (r?.accion ?? {}) as Record<string, unknown>;
  const d = RECOMENDACIONES_POR_DEFECTO;
  const hl = (a.historialLimpio ?? {}) as Record<string, unknown>;
  const pa = (a.patron ?? {}) as Record<string, unknown>;
  return {
    ventanaDias: num(c.ventanaDias, 7, 365, d.ventanaDias),
    familiaridad: num(a.familiaridad, 0, 0.3, d.familiaridad),
    historialLimpio: {
      bono: num(hl.bono, 0, 0.3, d.historialLimpio.bono),
      minSesiones: num(hl.minSesiones, 1, 50, d.historialLimpio.minSesiones),
      horasTras: num(hl.horasTras, 1, 168, d.historialLimpio.horasTras),
    },
    patron: {
      'posible contribuyente': num(pa.posibleContribuyente, 0, 1, d.patron['posible contribuyente']),
      'a vigilar': num(pa.aVigilar, 0, 1, d.patron['a vigilar']),
    },
    evitaZonaPatron: num(a.evitaZonaPatron, 0, 0.3, d.evitaZonaPatron),
    cargaZonaPatron: num(a.cargaZonaPatron, 0, 0.3, d.cargaZonaPatron),
    equipoConocido: num(a.equipoConocido, 0, 0.3, d.equipoConocido),
  };
}

// ---------- Equipo ----------

/** Equipo que se da por disponible en cualquier sitio. */
const EQUIPO_COMUN = new Set(['colchoneta', 'pared', 'toalla', 'escalon bajo', 'escalon', 'apoyo para la mano']);

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** «Mancuernas opcionales» → null (no hace falta); «cajón o banco» → ['cajon', 'banco']; plurales al singular. */
export function alternativasDeEquipo(item: string): string[] | null {
  const t = sinAcentos(item.toLowerCase()).replace(/\(.*?\)/g, '').trim();
  if (/\bopcional(es)?\b/.test(t)) return null;
  return t.split(/\s+o\s+/).map((x) => x.trim().split(/\s+/).map((w) => (w.length > 4 ? w.replace(/(es|s)$/, '') : w)).join(' ')).filter(Boolean);
}

/** Equipo que ya usas: el de los ejercicios de tus sesiones. */
export function equipoUsado(ejercicios: Ejercicio[], hechos: Iterable<string>): Set<string> {
  const porId = new Map(ejercicios.map((e) => [e.id, e]));
  const usado = new Set<string>(EQUIPO_COMUN);
  for (const id of hechos) {
    for (const item of porId.get(id)?.equipo ?? []) for (const alt of alternativasDeEquipo(item) ?? []) usado.add(alt);
  }
  return usado;
}

/** Lo que falta para hacerlo con el equipo que ya usas (vacío si no falta nada). */
export function equipoQueFalta(e: Ejercicio, usado: ReadonlySet<string>): string[] {
  const falta: string[] = [];
  for (const item of e.equipo) {
    const alts = alternativasDeEquipo(item);
    if (!alts) continue;
    if (!alts.some((a) => usado.has(a) || [...usado].some((u) => u.includes(a) || a.includes(u)))) falta.push(item);
  }
  return falta;
}

// ---------- Historial ----------

export interface HistorialEjercicio {
  sesiones: number;
  ultima: string | null;
  /** Mejor serie de la última sesión (para orientar la carga). */
  ultimaSerie: { carga: number; repeticiones: number } | null;
}

export function historialPorEjercicio(sesiones: Sesion[], series: Serie[], ahora: Date, ventanaDias: number): Map<string, HistorialEjercicio> {
  const desde = ahora.getTime() - ventanaDias * DIA_MS;
  const r = new Map<string, HistorialEjercicio>();
  const ordenadas = [...sesiones].filter((s) => new Date(s.inicio).getTime() >= desde).sort((a, b) => a.inicio.localeCompare(b.inicio));
  for (const s of ordenadas) {
    const ids = new Set([...s.ejercicioIds, ...series.filter((x) => x.sesionId === s.id).map((x) => x.ejercicioId)]);
    for (const id of ids) {
      const h = r.get(id) ?? { sesiones: 0, ultima: null, ultimaSerie: null };
      h.sesiones++;
      h.ultima = s.inicio;
      const sus = series.filter((x) => x.sesionId === s.id && x.ejercicioId === id);
      if (sus.length) {
        const mejor = sus.reduce((m, x) => (kgTotales(x) * x.repeticiones > kgTotales(m) * m.repeticiones ? x : m));
        h.ultimaSerie = { carga: mejor.carga, repeticiones: mejor.repeticiones };
      }
      r.set(id, h);
    }
  }
  return r;
}

/** Sesiones con el ejercicio en que la zona quedó sin molestia (registro a 0) y sin ninguna > 0 en las horas siguientes. */
function sesionesLimpias(id: string, zonaId: string, sesiones: Sesion[], molestias: Molestia[], horas: number, contenida: (m: string, z: string) => boolean): number {
  let n = 0;
  for (const s of sesiones) {
    if (!s.ejercicioIds.includes(id)) continue;
    const t0 = new Date(s.inicio).getTime();
    const enPlazo = molestias.filter((m) => contenida(m.zonaId, zonaId)
      && (m.sesionId === s.id || (new Date(m.fecha).getTime() >= t0 && new Date(m.fecha).getTime() <= t0 + horas * 3_600_000)));
    if (enPlazo.length && enPlazo.every((m) => m.intensidad === 0)) n++;
  }
  return n;
}

// ---------- Ajuste ----------

export interface Recomendacion extends Candidato {
  /** Cuánto cambió la nota por el historial y los patrones (para mostrarlo si se quiere). */
  ajuste: number;
  /** Ya lo hiciste en la ventana. */
  historial: HistorialEjercicio | null;
  /** Equipo que no aparece en tus sesiones. */
  falta: string[];
}

export interface ContextoPersonal {
  reglas: Regla[];
  ejercicios: Ejercicio[];
  zonas: Zona[];
  sesiones: Sesion[];
  series: Serie[];
  molestias: Molestia[];
  patrones: Patron[];
  ahora?: Date;
}

/**
 * Reordena los candidatos de similitud con tu historial. `base` es el ejercicio que se reemplaza: si es un patrón con
 * una zona, se prefieren los que no la cargan (o la cargan con historial limpio).
 */
export function personalizar(base: Ejercicio, candidatos: Candidato[], ctx: ContextoPersonal): Recomendacion[] {
  const par = parametrosRecomendaciones(ctx.reglas);
  const ahora = ctx.ahora ?? new Date();
  const porId = new Map(ctx.zonas.map((z) => [z.id, z]));
  const contenida = (m: string, z: string) => {
    let a: string | null | undefined = m;
    for (let i = 0; a && i < 10; i++) { if (a === z) return true; a = porId.get(a)?.padreId; }
    return false;
  };
  const relacionadas = (a: string, b: string) => contenida(a, b) || contenida(b, a);
  const nombreZ = (id: string) => (porId.get(id)?.nombre ?? id).toLowerCase();
  const desde = ahora.getTime() - par.ventanaDias * DIA_MS;
  const sesiones = ctx.sesiones.filter((s) => new Date(s.inicio).getTime() >= desde);
  const historial = historialPorEjercicio(sesiones, ctx.series, ahora, par.ventanaDias);
  const usado = equipoUsado(ctx.ejercicios, historial.keys());
  const patronesBase = ctx.patrones.filter((p) => p.ejercicioId === base.id);
  const patronesDe = (id: string) => ctx.patrones.filter((p) => p.ejercicioId === id);

  const salida: Recomendacion[] = candidatos.map((c) => {
    const e = c.ejercicio;
    // Las razones personales van tras la principal de parecido, para que se vean en la lista.
    const razones: string[] = [];
    const avisos = [...c.avisos];
    let ajuste = 0;
    const h = historial.get(e.id) ?? null;

    if (h) {
      ajuste += par.familiaridad;
      razones.push(`Ya lo haces: ${h.sesiones} ${h.sesiones === 1 ? 'sesión' : 'sesiones'} en ${Math.round(par.ventanaDias / 7)} semanas`
        + (h.ultimaSerie ? ` (última: ${h.ultimaSerie.carga ? `${h.ultimaSerie.carga} kg × ` : ''}${h.ultimaSerie.repeticiones})` : ''));
    }

    // El ejercicio que se reemplaza coincide con molestias en una zona: mejor uno que no la cargue.
    for (const p of patronesBase) {
      const carga = e.zonasCargadas.some((z) => relacionadas(z, p.zonaId));
      if (!carga) {
        ajuste += par.evitaZonaPatron;
        razones.push(`No carga ${nombreZ(p.zonaId)}, la zona de tu patrón con ${base.nombre}`);
        continue;
      }
      const limpias = sesionesLimpias(e.id, p.zonaId, sesiones, ctx.molestias, par.historialLimpio.horasTras, contenida);
      if (limpias >= par.historialLimpio.minSesiones) {
        ajuste += par.historialLimpio.bono;
        razones.push(`Carga ${nombreZ(p.zonaId)}, pero con historial limpio: ${limpias} sesiones sin molestia`);
      } else {
        ajuste -= par.cargaZonaPatron;
        avisos.push(`También carga ${nombreZ(p.zonaId)}, la zona de tu patrón con ${base.nombre}.`);
      }
    }

    // El propio candidato coincide con molestias.
    const propios = patronesDe(e.id);
    if (propios.length) {
      const peor = propios.some((p) => p.nivel === 'posible contribuyente') ? 'posible contribuyente' : 'a vigilar';
      ajuste -= par.patron[peor];
      avisos.push(`En tus registros coincide con molestias de ${propios.map((p) => nombreZ(p.zonaId)).join(', ')} (${peor}).`);
    }

    const falta = equipoQueFalta(e, usado);
    // Solo si ya hay historial: sin sesiones no se sabe qué equipo tienes.
    if (historial.size > 0 && falta.length === 0 && e.equipo.length && !h) {
      ajuste += par.equipoConocido;
      razones.push('Con equipo que ya usas');
    }

    const puntaje = Math.max(0, Math.min(1, c.puntaje + ajuste));
    const todas = [...c.razones.slice(0, 1), ...razones, ...c.razones.slice(1)];
    return { ...c, puntaje, etiqueta: etiquetaDe(puntaje), razones: todas, avisos, ajuste, historial: h, falta };
  });

  return salida.sort((a, b) => Number(a.bloqueado) - Number(b.bloqueado) || b.puntaje - a.puntaje
    || a.ejercicio.nombre.localeCompare(b.ejercicio.nombre, 'es'));
}

/** Alternativas para el ejercicio de un patrón: parecidas, que no carguen la zona (o con historial limpio), sin bloqueadas. */
export function alternativasParaPatron(p: Patron, recomendaciones: Recomendacion[], zonas: Zona[], max = 3): Recomendacion[] {
  const porId = new Map(zonas.map((z) => [z.id, z]));
  const contenida = (m: string, z: string) => {
    let a: string | null | undefined = m;
    for (let i = 0; a && i < 10; i++) { if (a === z) return true; a = porId.get(a)?.padreId; }
    return false;
  };
  return recomendaciones
    .filter((r) => !r.bloqueado && (r.mismoGrupo || r.etiqueta !== null))
    .filter((r) => !r.avisos.some((a) => a.startsWith('También carga')))
    .filter((r) => !r.ejercicio.zonasCargadas.some((z) => contenida(z, p.zonaId) || contenida(p.zonaId, z))
      || r.razones.some((x) => x.includes('historial limpio')))
    .slice(0, max);
}
