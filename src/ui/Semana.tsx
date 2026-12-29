import { Fragment, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { actualizarSerie, agregarSerie, cerrarDia, eliminarSerie, fechaLocal, reemplazarEjercicioDeSesion } from '../db/repo';
import { moverDia, ponerDescanso, quitarPlanFecha } from '../db/rutinas';
import {
  DIAS, DIAS_CORTOS, asegurarSesionDelDia, planDelDia, cargaPorZona, diaDeSemana, elegirPlanFecha, elegirSesion, fechasSemana, filasDeItem,
  lunesDe, marcarMovilidad, medidaDe, planDeFecha, planEfectivo, planPorZona, prepararEjercicio, primerNumero, reemplazarEnRutina,
  diaEnPlural, extrasDelDia, quitarEjercicioDelDia, resumenDia, seriesAnteriores, sustituirEjercicioDelDia, textoSerie,
  añadirEjercicioAlDia, type ItemEfectivo,
} from '../db/semana';
import { aplicanA } from '../domain/consideraciones';
import type { Consideracion, Ejercicio, ItemPlan, Molestia, Movilidad, PlanDia, Serie, Sesion, Zona } from '../domain/types';
import { Chips, Hoja } from './Chips';
import { descansoDe, formatoTiempo, segundosDeTexto, tocaDescanso } from '../domain/reloj';
import { MedirHoja } from './Reloj';
import { descansoGeneral, iniciarDescanso, useDescansoGeneral } from './relojStore';
import { FormaCargaHoja } from './FormaCarga';
import { formaDe } from '../db/formas';
import { MAX_EXTRAS, TIPOS_EXTRA, textoExtra, type ExtraSerie, type TipoExtra } from '../domain/extras';
import { FORMA_TOTAL, encabezadoKg, etiquetaForma, factorDe, kgTotales, totalDe, unidadDe, type Drop, type FormaCarga } from '../domain/carga';
import { Cuerpo } from './Cuerpo';
import { EditorDia } from './EditorDia';
import { ElegirEjercicioHoja } from './ElegirEjercicio';
import { EjercicioHoja, MovilidadHoja } from './EjercicioHoja';
import { NotasLinea } from './NotasLinea';
import { BotonGuia, MusculosMini } from './Musculos';
import { MolestiasEjercicio } from './MolestiasEjercicio';
import { ReemplazarHoja, type Alcance } from './Reemplazar';
import { ReordenarDiaHoja } from './ReordenarDia';
import { CopiarDiaHoja } from './CopiarDia';
import { AvisoEjercicio, AvisoMovilidad, BannerAlertas, useSemaforo } from './Semaforo';
import { categoriaDe } from '../domain/prehab';
import type { ResultadoZona } from '../domain/semaforo';

const fmtCorto = (f: string) =>
  new Date(`${f}T00:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' });
const fmtLargo = (f: string) =>
  new Date(`${f}T00:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

/** «3 × 40 kg × 12» si todas las series son iguales; si no, cada una («40 kg × 12 · 35 kg × 10»). */
export function resumenSeries(series: Pick<Serie, 'carga' | 'repeticiones' | 'forma' | 'drops' | 'extras'>[], medida: 'repeticiones' | 'segundos'): string {
  if (!series.length) return '';
  const textos = series.map((s) => textoSerie(s, medida));
  return textos.every((t) => t === textos[0]) ? `${series.length} × ${textos[0]}` : textos.join(' · ');
}

export function Semana() {
  const hoy = fechaLocal();
  const [offset, setOffset] = useState(0);
  const [dia, setDia] = useState(diaDeSemana(hoy));
  const [editando, setEditando] = useState(false);
  const fechas = useMemo(() => fechasSemana(lunesDe(new Date(), offset)), [offset, hoy]);

  const datos = useLiveQuery(async () => {
    const sesiones = await db.sesiones.where('fecha').anyOf(fechas).toArray();
    const series = sesiones.length ? await db.series.where('sesionId').anyOf(sesiones.map((s) => s.id)).toArray() : [];
    return {
      plan: (await db.planDias.toArray()).sort((a, b) => a.dia - b.dia),
      planFechas: await db.planFechas.where('fecha').anyOf(fechas).toArray(),
      ejercicios: await db.ejercicios.toArray(),
      movilidades: await db.movilidades.toArray(),
      zonas: await db.zonas.toArray(),
      consideraciones: await db.consideraciones.toArray(),
      sesiones, series,
    };
  }, [fechas]);
  // El semáforo se calcula una vez y se reparte: la franja de alertas y el aviso de cada ejercicio leen lo mismo.
  const { lectura: semaforo, error: errorSemaforo } = useSemaforo();

  const calc = useMemo(() => {
    if (!datos) return null;
    const ejercicios = new Map(datos.ejercicios.map((e) => [e.id, e]));
    const movilidades = new Map(datos.movilidades.map((m) => [m.id, m]));
    const sesionDe = (f: string) => elegirSesion(datos.sesiones.filter((s) => s.fecha === f));
    const seriesDe = (s?: Sesion) => (s ? datos.series.filter((x) => x.sesionId === s.id) : []);
    // Lo que vale cada fecha: su rutina propia («solo esta fecha») si la tiene, o la del día de la semana.
    const propioDe = (f: string) => elegirPlanFecha(datos.planFechas.filter((p) => p.fecha === f));
    const planDe = (i: number) => planDeFecha(datos.plan[i], propioDe(fechas[i]), fechas[i]);
    const resumenes = fechas.map((f, i) => {
      const s = sesionDe(f);
      return resumenDia(f, planDe(i), ejercicios, s, seriesDe(s));
    });
    return { ejercicios, movilidades, sesionDe, seriesDe, resumenes, propioDe, planDe };
  }, [datos, fechas]);

  if (!datos || !calc) return <p className="suave">Cargando…</p>;

  const { resumenes } = calc;
  const planDia = calc.planDe(dia);
  const fecha = fechas[dia];
  const sesion = calc.sesionDe(fecha);
  const series = calc.seriesDe(sesion);

  /** Muestra esa fecha, aunque sea de otra semana. */
  function irA(f: string) {
    const [a, m, d] = f.split('-').map(Number);
    // Entre dos lunes puede haber un cambio de hora: se redondea a semanas enteras.
    setOffset(Math.round((lunesDe(new Date(a, m - 1, d)).getTime() - lunesDe(new Date()).getTime()) / (7 * 86_400_000)));
    setDia(diaDeSemana(f));
  }

  return (
    <section>
      <div className="fila-split semana-nav">
        <button type="button" className="icono" aria-label="Semana anterior" onClick={() => setOffset(offset - 1)}>‹</button>
        <span className="suave">{fmtCorto(fechas[0])} – {fmtCorto(fechas[6])}</span>
        {offset !== 0
          ? <button type="button" className="ghost" onClick={() => { setOffset(0); setDia(diaDeSemana(hoy)); }}>Hoy</button>
          : <button type="button" className="icono" aria-label="Semana siguiente" onClick={() => setOffset(offset + 1)}>›</button>}
      </div>

      <div className="dias" role="group" aria-label="Días de la semana">
        {fechas.map((f, i) => {
          const r = resumenes[i];
          const esHoy = f === hoy;
          const estado = r.conActividad ? (r.planificadas > 0 && r.hechas >= r.planificadas ? 'completo' : 'parcial') : r.planificadas > 0 ? 'previsto' : 'libre';
          return (
            <button key={f} type="button" className={'dia' + (esHoy ? ' hoy' : '')} aria-pressed={dia === i}
              aria-label={`${DIAS[i]} ${Number(f.slice(8))}${esHoy ? ' (hoy)' : ''}: ${calc.planDe(i)?.titulo ?? ''}, ${r.hechas} de ${r.planificadas} hechas`}
              onClick={() => setDia(i)}>
              <span className="dl">{DIAS_CORTOS[i]}</span>
              <span className="dn">{Number(f.slice(8))}</span>
              <span className={`punto ${estado}`} />
            </button>
          );
        })}
      </div>

      {errorSemaforo && (
        <p className="aviso-rojo" role="alert">
          No pude evaluar el semáforo de seguridad ({errorSemaforo}). Hasta que se arregle, no hay avisos por zona: ante una señal de alarma, consulta a un profesional.
        </p>
      )}
      {semaforo && <BannerAlertas semaforos={semaforo.semaforos} zonas={datos.zonas} />}

      {planDia && (
        <DiaVista
          key={fecha}
          fecha={fecha} diaIdx={dia} plan={planDia} soloFecha={!!calc.propioDe(fecha)} hoy={hoy}
          sesion={sesion} series={series}
          ejercicios={calc.ejercicios} movilidades={calc.movilidades} zonas={datos.zonas} consideraciones={datos.consideraciones}
          semaforos={semaforo?.semaforos ?? null}
          planSemana={datos.plan.map((p, i) => planEfectivo(calc.planDe(i) ?? p, calc.sesionDe(fechas[i])))} seriesSemana={datos.series}
          onEditar={() => setEditando(true)} onIr={irA}
        />
      )}

      {editando && datos.plan[dia] && (
        <EditorDia dia={datos.plan[dia]} ejercicios={datos.ejercicios} movilidades={datos.movilidades} onCerrar={() => setEditando(false)} />
      )}
    </section>
  );
}

// ---------- Un día ----------

function DiaVista({ fecha, diaIdx, plan, soloFecha, hoy, sesion, series, ejercicios, movilidades, zonas, consideraciones, semaforos, planSemana, seriesSemana, onEditar, onIr }: {
  fecha: string; diaIdx: number; plan: PlanDia; /** La rutina es solo de esta fecha, no la del día de la semana. */ soloFecha: boolean;
  hoy: string; sesion: Sesion | undefined; series: Serie[];
  ejercicios: Map<string, Ejercicio>; movilidades: Map<string, Movilidad>; zonas: Zona[]; consideraciones: Consideracion[];
  semaforos: ReadonlyMap<string, ResultadoZona> | null; planSemana: PlanDia[]; seriesSemana: Serie[]; onEditar: () => void;
  /** Pasa a ver otra fecha. */ onIr: (fecha: string) => void;
}) {
  const [cerrando, setCerrando] = useState(false);
  const [reordenando, setReordenando] = useState(false);
  const [opciones, setOpciones] = useState(false);
  const [añadiendo, setAñadiendo] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  const [copiando, setCopiando] = useState(false);
  const [errorFecha, setErrorFecha] = useState<string | null>(null);
  const [avisoFecha, setAvisoFecha] = useState<string | null>(null);
  const futuro = fecha > hoy;
  const esHoy = fecha === hoy;
  const r = resumenDia(fecha, plan, ejercicios, sesion, series);
  const pct = r.planificadas ? Math.min(100, Math.round((r.hechas / r.planificadas) * 100)) : 0;
  // Lo que se hace ese día: la rutina con los reemplazos de esa fecha, y lo añadido fuera de ella.
  const delDia = planEfectivo(plan, sesion);
  const extras = extrasDelDia(plan, sesion, series);
  const idsDelDia = [...delDia.items.filter((x) => x.tipo === 'ejercicio').map((x) => x.refId), ...extras];
  // Un encabezado de bloque solo ayuda si hay más de uno y no repite el nombre del día.
  const bloques = new Set(delDia.items.map((i) => i.bloque).filter(Boolean));
  const conBloques = bloques.size > 1 || (bloques.size === 1 && ![...bloques][0].trim().toLowerCase().startsWith(plan.titulo.trim().toLowerCase()));

  async function volverALaSemanal() {
    try { await quitarPlanFecha(db, fecha); setErrorFecha(null); setAvisoFecha(null); }
    catch (e) { setErrorFecha((e as Error).message); }
  }

  async function descansar() {
    try { await ponerDescanso(db, fecha); setErrorFecha(null); setAvisoFecha(null); }
    catch (e) { setErrorFecha((e as Error).message); }
  }

  // Se puede cambiar la rutina de esta fecha (descanso, mover) si es hoy o futura y aún no tiene series.
  const cambiable = fecha >= hoy && series.length === 0;
  const esDescanso = soloFecha && plan.items.length === 0;

  async function añadir(e: Ejercicio) {
    await añadirEjercicioAlDia(db, fecha, e.id);
    setAñadiendo(false);
  }

  const tarjetaEjercicio = (it: ItemEfectivo, e: Ejercicio, extra: boolean) => (
    <ItemEjercicio key={`${fecha}-${it.id}-${e.id}`} item={it} ejercicio={e} fecha={fecha} sesion={sesion}
      series={series.filter((s) => s.ejercicioId === e.id).sort((a, b) => a.orden - b.orden)}
      zonas={zonas} bloqueado={futuro} semaforos={semaforos} consideraciones={aplicanA(e, consideraciones)}
      original={it.sustituidoDe ? ejercicios.get(it.sustituidoDe.refId) : undefined}
      excluirIds={idsDelDia.filter((id) => id !== e.id)}
      planId={plan.id} dia={diaIdx} esHoy={esHoy} soloFecha={soloFecha} extra={extra} />
  );

  let bloqueAnterior: string | null = null;
  return (
    <>
      <div className="fila-split dia-cab">
        <div>
          <p className="suave cap">{fmtLargo(fecha)}{soloFecha && <span className="etiqueta">Solo esta fecha</span>}</p>
          <h2 className="titulo-dia">{plan.titulo}</h2>
        </div>
        <button type="button" className="secundario chico" aria-haspopup="dialog" onClick={() => setOpciones(true)}>Editar</button>
      </div>
      {errorFecha && <p className="error" role="alert">{errorFecha}</p>}
      {avisoFecha && <p className="ok-texto" role="status">{avisoFecha}</p>}

      {r.planificadas > 0 && (
        <div className="progreso en-linea" aria-label={`Avance del día: ${r.hechas} de ${r.planificadas}`}>
          <div className="barra" role="progressbar" aria-valuemin={0} aria-valuemax={r.planificadas} aria-valuenow={Math.min(r.hechas, r.planificadas)}><i style={{ width: `${pct}%` }} /></div>
          <span className="suave">{Math.min(r.hechas, r.planificadas)}/{r.planificadas}</span>
        </div>
      )}
      {futuro && !esDescanso && <p className="suave">Vista previa: podrás registrar cuando llegue el día.</p>}

      {plan.items.length === 0 && extras.length === 0 && (
        <p className="suave vacio-dia">
          {esDescanso
            ? `Descanso solo este día. La rutina de los ${diaEnPlural(diaIdx)} sigue igual; para recuperarla, «Editar» → «Volver a la rutina».`
            : futuro ? 'Día sin rutina.' : 'Día sin rutina. Si entrenaste igual, añade lo que hiciste.'}
        </p>
      )}

      {delDia.items.map((it) => {
        const encabezado = conBloques && it.bloque && it.bloque !== bloqueAnterior ? <h3 className="bloque-titulo">{it.bloque}</h3> : null;
        bloqueAnterior = it.bloque;
        if (it.tipo === 'movilidad') {
          const m = movilidades.get(it.refId);
          return (
            <div key={it.id}>
              {encabezado}
              <ItemMovilidad item={it} movilidad={m} fecha={fecha} sesion={sesion} bloqueado={futuro} semaforos={semaforos} zonas={zonas} />
            </div>
          );
        }
        const e = ejercicios.get(it.refId);
        return (
          <div key={it.id}>
            {encabezado}
            {e ? tarjetaEjercicio(it, e, false) : (
              <article className="tarjeta"><strong>{it.nombre}</strong><p className="error">Este ejercicio ya no está en el catálogo. Cámbialo en «Editar».</p></article>
            )}
          </div>
        );
      })}

      {extras.length > 0 && <h3 className="bloque-titulo">Añadido {esHoy ? 'hoy' : 'este día'}</h3>}
      {extras.map((id) => {
        const e = ejercicios.get(id);
        if (!e) return null;
        const it: ItemEfectivo = { id: `extra-${id}`, tipo: 'ejercicio', refId: id, nombre: e.nombre, bloque: '', series: 3, repeticiones: '', carga: '' };
        return tarjetaEjercicio(it, e, true);
      })}

      {!futuro && (
        <button type="button" className="añadir-ej" onClick={() => setAñadiendo(true)}>＋ Añadir ejercicio</button>
      )}

      {!futuro && (r.hechas > 0 || sesion) && (
        <div className="cierre">
          {sesion?.fin && <p className="ok-texto">Día cerrado{sesion.rpeGlobal !== null ? ` · RPE ${sesion.rpeGlobal}` : ''}{sesion.duracionMin ? ` · ${sesion.duracionMin} min` : ''}</p>}
          <button type="button" className={sesion?.fin ? 'secundario grande' : 'principal grande'} disabled={r.hechas === 0 && !sesion}
            onClick={() => setCerrando(true)}>
            {sesion?.fin ? 'Cambiar el RPE del día' : 'Cerrar el día'}
          </button>
        </div>
      )}

      <ZonasCargadas zonas={zonas} dia={{ plan: delDia, series, nombre: DIAS[diaIdx] }} semana={{ plan: planSemana, series: seriesSemana }} ejercicios={ejercicios} />

      {opciones && (
        <Hoja titulo={`${DIAS[diaIdx]} · ${plan.titulo}`} onCerrar={() => setOpciones(false)}>
          {plan.items.length > 1 && (
            <button type="button" className="opcion" onClick={() => { setOpciones(false); setReordenando(true); }}>
              <strong>Reordenar</strong><span className="suave">Solo este día o en la rutina.</span>
            </button>
          )}
          {(plan.items.length > 0 || extras.length > 0 || (sesion?.movilidadIds?.length ?? 0) > 0) && (
            <button type="button" className="opcion" onClick={() => { setOpciones(false); setCopiando(true); }}>
              <strong>Copiar a otro día</strong><span className="suave">Repite lo de este día en otra fecha, con sus cambios y lo añadido. Este día no cambia.</span>
            </button>
          )}
          {cambiable && plan.items.length > 0 && (
            <>
              <button type="button" className="opcion" onClick={() => { setOpciones(false); setMoviendo(true); }}>
                <strong>Mover a otro día</strong><span className="suave">Esta rutina pasa a otra fecha y este día queda de descanso. Solo esas dos fechas.</span>
              </button>
              <button type="button" className="opcion" onClick={() => { setOpciones(false); void descansar(); }}>
                <strong>Descanso solo este día</strong><span className="suave">Un feriado o un viaje: no cambia la rutina de los {diaEnPlural(diaIdx)}.</span>
              </button>
            </>
          )}
          {soloFecha ? (
            <button type="button" className="opcion" onClick={() => { setOpciones(false); void volverALaSemanal(); }}>
              <strong>Volver a la rutina de los {diaEnPlural(diaIdx)}</strong><span className="suave">Quita la rutina que pusiste solo para esta fecha.</span>
            </button>
          ) : (
            <button type="button" className="opcion" onClick={() => { setOpciones(false); onEditar(); }}>
              <strong>Editar la rutina de los {diaEnPlural(diaIdx)}</strong><span className="suave">Ejercicios, series, notas. Vale para todas las semanas.</span>
            </button>
          )}
          <p className="suave">Para cambiar un ejercicio solo este día, usa «Cambiar» en su tarjeta. Para hacer algo más, «Añadir ejercicio».</p>
        </Hoja>
      )}
      {añadiendo && (
        <ElegirEjercicioHoja titulo={`Añadir · ${esHoy ? 'hoy' : fmtCorto(fecha)}`}
          ayuda="Solo para este día: tu rutina no cambia." excluirIds={idsDelDia}
          onElegir={añadir} onCerrar={() => setAñadiendo(false)} />
      )}
      {moviendo && (
        <MoverDiaHoja fecha={fecha} hoy={hoy} titulo={plan.titulo} onCerrar={() => setMoviendo(false)}
          onMovido={(destino, reemplazado) => {
            setMoviendo(false); setErrorFecha(null);
            setAvisoFecha(`«${plan.titulo}» pasa al ${fmtLargo(destino)}${reemplazado ? ` (en lugar de «${reemplazado}»)` : ''}. Este día queda de descanso.`);
          }} />
      )}
      {copiando && <CopiarDiaHoja fecha={fecha} hoy={hoy} onIr={onIr} onCerrar={() => setCopiando(false)} />}
      {reordenando && <ReordenarDiaHoja planId={plan.id} fecha={fecha} nombreDia={DIAS[diaIdx]} lineas={delDia.items} futuro={futuro} soloFecha={soloFecha} onCerrar={() => setReordenando(false)} />}
      {cerrando && <CerrarDiaHoja fecha={fecha} sesion={sesion} onCerrar={() => setCerrando(false)} />}
    </>
  );
}

/** Elegir a qué fecha (de hoy a dos semanas) se pasa la rutina de un día. */
function MoverDiaHoja({ fecha, hoy, titulo, onMovido, onCerrar }: {
  fecha: string; hoy: string; titulo: string;
  onMovido: (destino: string, reemplazado: string | null) => void; onCerrar: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const opciones = useLiveQuery(async () => {
    const [a, m, d] = hoy.split('-').map(Number);
    const fechas = Array.from({ length: 15 }, (_, i) => fechaLocal(new Date(a, m - 1, d + i))).filter((f) => f !== fecha);
    return Promise.all(fechas.map(async (f) => {
      const [p, s] = await Promise.all([planDelDia(db, f), db.sesiones.where('fecha').equals(f).toArray()]);
      const conSeries = s.length ? (await db.series.where('sesionId').anyOf(s.map((x) => x.id)).count()) > 0 : false;
      return { fecha: f, titulo: p && p.items.length ? p.titulo : null, conSeries };
    }));
  }, [fecha, hoy]);

  async function mover(destino: string) {
    setOcupado(true); setError(null);
    try { const r = await moverDia(db, fecha, destino); onMovido(destino, r.reemplazado); }
    catch (e) { setError((e as Error).message); setOcupado(false); }
  }

  return (
    <Hoja titulo={`Mover «${titulo}»`} onCerrar={onCerrar}>
      <p className="suave">El {fmtLargo(fecha)} queda de descanso y la rutina pasa al día que elijas, solo esa vez. Se deshace con «Volver a la rutina» en cada día.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {!opciones ? <p className="suave">Cargando…</p> : (
        <ul className="lista-mover">
          {opciones.map((o) => (
            <li key={o.fecha}>
              <button type="button" className="opcion" disabled={ocupado || o.conSeries} onClick={() => void mover(o.fecha)}>
                <strong className="cap">{fmtLargo(o.fecha)}</strong>
                <span className="suave">{o.conSeries ? 'Ya tiene series registradas' : o.titulo ? `Tiene «${o.titulo}»: se reemplaza` : 'Libre'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Hoja>
  );
}

function LeyendaZonas({ zonas, hecho, previsto }: { zonas: Zona[]; hecho: Map<string, number>; previsto: Map<string, number> }) {
  const ids = [...new Set([...previsto.keys(), ...hecho.keys()])];
  ids.sort((a, b) => (previsto.get(b) ?? 0) - (previsto.get(a) ?? 0));
  return (
    <ul className="leyenda-zonas">
      {ids.map((id) => (
        <li key={id} className={(hecho.get(id) ?? 0) === 0 ? 'plan' : ''}>
          {zonas.find((z) => z.id === id)?.nombre ?? id}: {hecho.get(id) ?? 0}{previsto.has(id) ? ` de ${previsto.get(id)}` : ''} series
        </li>
      ))}
    </ul>
  );
}

/** Un solo plegable para las zonas cargadas, del día o de la semana. */
function ZonasCargadas({ zonas, dia, semana, ejercicios }: {
  zonas: Zona[]; dia: { plan: PlanDia; series: Serie[]; nombre: string }; semana: { plan: PlanDia[]; series: Serie[] }; ejercicios: Map<string, Ejercicio>;
}) {
  const [vista, setVista] = useState<'dia' | 'semana'>('dia');
  const fuente = vista === 'dia' ? { plan: [dia.plan], series: dia.series } : semana;
  const hecho = cargaPorZona(fuente.series, ejercicios);
  const previsto = planPorZona(fuente.plan, ejercicios);
  const valores: Record<string, number> = {};
  const planificado: Record<string, number> = {};
  for (const [z, n] of previsto) { planificado[z] = 1; valores[z] = Math.min(1, (hecho.get(z) ?? 0) / n); }
  for (const [z] of hecho) if (!(z in valores)) { valores[z] = 1; planificado[z] = 0; }
  return (
    <details className="tarjeta">
      <summary>Zonas cargadas</summary>
      <Chips nombre="Zonas de" opciones={['dia', 'semana'] as const} valor={vista} onElegir={setVista}
        etiqueta={(v) => (v === 'dia' ? `Este ${dia.nombre.toLowerCase()}` : 'Toda la semana')} />
      <Cuerpo zonas={zonas} valores={valores} planificado={planificado} titulo={vista === 'dia' ? `Zonas cargadas el ${dia.nombre}` : 'Zonas cargadas en la semana'} />
      <p className="suave">Relleno: lo hecho. Contorno punteado: lo previsto en la rutina.</p>
      <LeyendaZonas zonas={zonas} hecho={hecho} previsto={previsto} />
    </details>
  );
}

function CerrarDiaHoja({ fecha, sesion, onCerrar }: { fecha: string; sesion: Sesion | undefined; onCerrar: () => void }) {
  const [rpe, setRpe] = useState<number | null>(sesion?.rpeGlobal ?? null);
  async function guardar() {
    const s = sesion ?? await asegurarSesionDelDia(db, fecha);
    await cerrarDia(db, s.id, rpe);
    onCerrar();
  }
  return (
    <Hoja titulo="Cerrar el día" onCerrar={onCerrar}>
      <h3>¿Qué tan dura fue? (RPE global)</h3>
      <Chips nombre="RPE global" opciones={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const} valor={rpe} onElegir={setRpe} />
      <button type="button" className="principal" onClick={() => void guardar()}>{rpe === null ? 'Cerrar sin RPE' : 'Guardar y cerrar'}</button>
    </Hoja>
  );
}

// ---------- Movilidad (solo se marca) ----------

function ItemMovilidad({ item, movilidad, fecha, sesion, bloqueado, semaforos, zonas }: {
  item: ItemPlan; movilidad: Movilidad | undefined; fecha: string; sesion: Sesion | undefined; bloqueado: boolean;
  semaforos: ReadonlyMap<string, ResultadoZona> | null; zonas: Zona[];
}) {
  const [ver, setVer] = useState(false);
  const [contando, setContando] = useState(false);
  const segundos = segundosDeTexto(item.repeticiones);
  const hecha = !!sesion?.movilidadIds?.includes(item.refId);
  async function alternar() {
    const s = sesion ?? await asegurarSesionDelDia(db, fecha);
    await marcarMovilidad(db, s.id, item.refId, !hecha);
  }
  return (
    <div className={'item-movilidad' + (hecha ? ' hecha' : '')}>
      <button type="button" className={'tick' + (hecha ? ' on' : '')} aria-pressed={hecha} disabled={bloqueado}
        aria-label={`Marcar ${item.nombre} como hecha`} onClick={() => void alternar()}>{hecha ? '✓' : ''}</button>
      <div className="item-texto">
        <strong>{item.nombre}</strong>
        <span className="suave">{item.repeticiones}</span>
        {movilidad && semaforos && <AvisoMovilidad movilidad={movilidad} categoria={categoriaDe(movilidad)} semaforos={semaforos} zonas={zonas} modo="linea" />}
      </div>
      {segundos !== null && !bloqueado && (
        <button type="button" className="icono" aria-label={`Temporizador de ${item.nombre}`} onClick={() => setContando(true)}>⏱</button>
      )}
      {movilidad && <BotonGuia nombre={item.nombre} onClick={() => setVer(true)} />}
      {contando && (
        <MedirHoja titulo={item.nombre} objetivo={segundos} cuentaAtras accion="Cerrar"
          onListo={() => setContando(false)} onCerrar={() => setContando(false)} />
      )}
      {ver && movilidad && <MovilidadHoja movilidad={movilidad} onCerrar={() => setVer(false)} />}
    </div>
  );
}

// ---------- Ejercicio con series ----------

interface Borrador { kg: string; reps: string }

const SIN_MOLESTIAS: Molestia[] = [];

function ItemEjercicio({ item, ejercicio, fecha, sesion, series, zonas, bloqueado, semaforos, consideraciones, original, excluirIds, planId, dia, esHoy, soloFecha, extra }: {
  item: ItemEfectivo; ejercicio: Ejercicio; fecha: string; sesion: Sesion | undefined; series: Serie[]; zonas: Zona[]; bloqueado: boolean;
  semaforos: ReadonlyMap<string, ResultadoZona> | null; consideraciones: Consideracion[];
  /** El ejercicio de la rutina, cuando hoy se hace otro en su lugar. */
  original: Ejercicio | undefined; excluirIds: string[]; planId: string; dia: number; esHoy: boolean; soloFecha: boolean;
  /** Añadido solo a este día, fuera de la rutina. */
  extra: boolean;
}) {
  const medida = medidaDe(ejercicio);
  const anteriores = useLiveQuery(() => seriesAnteriores(db, ejercicio.id, sesion?.id), [ejercicio.id, sesion?.id]);
  const molestias = useLiveQuery(
    async () => (sesion ? db.molestias.where('[sesionId+ejercicioId]').equals([sesion.id, ejercicio.id]).toArray() : []),
    [sesion?.id, ejercicio.id], SIN_MOLESTIAS);
  const [borrador, setBorrador] = useState<Record<number, Borrador>>({});
  const [edicion, setEdicion] = useState<Record<string, Borrador>>({});
  const [adicionales, setAdicionales] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState(false);
  const [reemplazando, setReemplazando] = useState(false);
  /** null: se pliega sola al terminar; true/false: la usuaria la abrió o la plegó. */
  const [abierta, setAbierta] = useState<boolean | null>(null);
  const [kgAMano, setKgAMano] = useState(false);
  const [ajustandoForma, setAjustandoForma] = useState(false);
  const [midiendo, setMidiendo] = useState(false);
  const general = useDescansoGeneral();
  const descanso = descansoDe(item, general);
  /** Serie a la que se le está anotando un drop nuevo (dropset). */
  const [dropDe, setDropDe] = useState<string | null>(null);
  const [dropBorrador, setDropBorrador] = useState<Borrador>({ kg: '', reps: '' });
  const [edicionDrop, setEdicionDrop] = useState<Record<string, Borrador>>({});
  /** Serie a la que se le están anotando pulsos o isométrico (extras). */
  const [extraDe, setExtraDe] = useState<string | null>(null);
  const [extraTipo, setExtraTipo] = useState<TipoExtra>('pulsos');
  const [extraCant, setExtraCant] = useState('');
  const [edicionExtra, setEdicionExtra] = useState<Record<string, string>>({});
  const formaGuardada = useLiveQuery(() => formaDe(db, ejercicio.id), [ejercicio.id]);
  const forma = formaGuardada ?? FORMA_TOTAL;

  const planeadas = filasDeItem(item, ejercicio.unilateral);
  const total = Math.max(planeadas.length + adicionales, series.length);
  const hechas = series.length;
  const completo = hechas >= planeadas.length && planeadas.length > 0;
  const molestiaAnotada = molestias.length > 0;
  const plegada = !bloqueado && completo && (abierta === null ? molestiaAnotada : !abierta);
  const refKg = primerNumero(item.carga);
  const refReps = primerNumero(item.repeticiones);
  // Sin peso (rueda, plancha, crunch…) la columna de kilos sobra, salvo que ya se haya usado carga.
  const conKg = kgAMano || ejercicio.tipoCarga !== 'peso corporal' || (refKg ?? 0) > 0
    || series.some((s) => s.carga > 0) || !!anteriores?.series.some((s) => s.carga > 0);

  const ladoDe = (i: number) => planeadas[i]?.lado ?? (ejercicio.unilateral ? (i % 2 === 0 ? 'izquierdo' : 'derecho') : 'ambos');
  const etiquetaLado = (l: string) => (l === 'izquierdo' ? 'Izq' : l === 'derecho' ? 'Der' : '');

  function sugerido(i: number): { kg: number | null; reps: number | null } {
    const previa = anteriores?.series[i];
    const antes = i > 0 ? series[i - 1] : undefined;
    return {
      kg: previa?.carga ?? antes?.carga ?? refKg,
      reps: previa?.repeticiones ?? antes?.repeticiones ?? (refReps !== null ? Math.round(refReps) : null),
    };
  }

  /** Solo hoy: al anotar un día pasado no hay nada que descansar. */
  const descansar = (seriesHechas: number) => {
    if (esHoy && tocaDescanso(ejercicio.unilateral, seriesHechas)) iniciarDescanso(descansoDe(item, descansoGeneral()), item.nombre);
  };

  async function marcar(i: number, medido?: number) {
    setError(null);
    const b = borrador[i] ?? { kg: '', reps: '' };
    const sug = sugerido(i);
    const carga = b.kg.trim() !== '' ? Number(b.kg.replace(',', '.')) : (sug.kg ?? 0);
    const reps = medido ?? (b.reps.trim() !== '' ? Number(b.reps) : sug.reps);
    if (reps === null || !Number.isInteger(reps) || reps < 1) { setError(medida === 'segundos' ? 'Indica los segundos.' : 'Indica las repeticiones.'); return; }
    if (!Number.isFinite(carga) || carga < 0) { setError('La carga no es válida.'); return; }
    try {
      const s = await prepararEjercicio(db, fecha, ejercicio.id);
      await agregarSerie(db, { sesionId: s.id, ejercicioId: ejercicio.id, lado: ladoDe(i), carga, repeticiones: reps, rpe: null });
      setBorrador(({ [i]: _quitada, ...resto }) => resto);
      descansar(series.length + 1);
    } catch (e) { setError((e as Error).message); }
  }

  async function confirmarEdicion(s: Serie) {
    const e = edicion[s.id];
    if (!e) return;
    setEdicion(({ [s.id]: _quitada, ...resto }) => resto);
    const carga = e.kg.trim() !== '' ? Number(e.kg.replace(',', '.')) : s.carga;
    const reps = e.reps.trim() !== '' ? Number(e.reps) : s.repeticiones;
    if (carga === s.carga && reps === s.repeticiones) return;
    try { await actualizarSerie(db, s.id, { carga, repeticiones: reps }); setError(null); }
    catch (err) { setError((err as Error).message); }
  }

  /** Peso sugerido para un drop: un 20 % menos que el tramo anterior, redondeado a 2.5 kg o 5 lb. */
  function kgDrop(s: Serie): number | null {
    const previo = s.drops?.at(-1)?.carga ?? s.carga;
    if (previo <= 0) return null;
    const paso = unidadDe(s.forma) === 'lb' ? 5 : 2.5;
    return Math.max(0, Math.round((previo * 0.8) / paso) * paso);
  }

  async function marcarDrop(s: Serie) {
    const sug = kgDrop(s);
    const carga = dropBorrador.kg.trim() !== '' ? Number(dropBorrador.kg.replace(',', '.')) : sug;
    const reps = Number(dropBorrador.reps);
    if (carga === null || !Number.isFinite(carga) || carga < 0) { setError('Indica el peso del drop.'); return; }
    if (!Number.isInteger(reps) || reps < 1) { setError(medida === 'segundos' ? 'Indica los segundos del drop.' : 'Indica las repeticiones del drop.'); return; }
    try {
      await actualizarSerie(db, s.id, { drops: [...(s.drops ?? []), { carga, repeticiones: reps }] });
      setDropDe(null); descansar(series.length); setDropBorrador({ kg: '', reps: '' }); setError(null);
    } catch (e) { setError((e as Error).message); }
  }

  async function cambiarDrop(s: Serie, j: number, quitar = false) {
    const clave = `${s.id}:${j}`;
    const e = edicionDrop[clave];
    setEdicionDrop(({ [clave]: _q, ...resto }) => resto);
    const drops = [...(s.drops ?? [])];
    if (quitar) drops.splice(j, 1);
    else {
      if (!e) return;
      const d: Drop = {
        carga: e.kg.trim() !== '' ? Number(e.kg.replace(',', '.')) : drops[j].carga,
        repeticiones: e.reps.trim() !== '' ? Number(e.reps) : drops[j].repeticiones,
      };
      if (d.carga === drops[j].carga && d.repeticiones === drops[j].repeticiones) return;
      drops[j] = d;
    }
    try { await actualizarSerie(db, s.id, { drops }); setError(null); }
    catch (err) { setError((err as Error).message); }
  }

  async function marcarExtra(s: Serie) {
    const cantidad = Number(extraCant);
    if (!Number.isInteger(cantidad) || cantidad < 1) { setError(extraTipo === 'pulsos' ? 'Indica cuántos pulsos.' : 'Indica los segundos del isométrico.'); return; }
    if ((s.extras ?? []).length >= MAX_EXTRAS) { setError(`Máximo ${MAX_EXTRAS} extras por serie.`); return; }
    try {
      await actualizarSerie(db, s.id, { extras: [...(s.extras ?? []), { tipo: extraTipo, cantidad }] });
      setExtraDe(null); setExtraCant(''); setError(null);
    } catch (e) { setError((e as Error).message); }
  }

  async function cambiarExtra(s: Serie, j: number, quitar = false) {
    const clave = `${s.id}:${j}`;
    const e = edicionExtra[clave];
    setEdicionExtra(({ [clave]: _q, ...resto }) => resto);
    const extras: ExtraSerie[] = [...(s.extras ?? [])];
    if (quitar) extras.splice(j, 1);
    else {
      if (e === undefined || e.trim() === '') return;
      const cantidad = Number(e);
      if (cantidad === extras[j].cantidad) return;
      extras[j] = { ...extras[j], cantidad };
    }
    try { await actualizarSerie(db, s.id, { extras }); setError(null); }
    catch (err) { setError((err as Error).message); }
  }

  async function volverAlOriginal() {
    if (!item.sustituidoDe) return;
    try { await sustituirEjercicioDelDia(db, fecha, item.id, item.sustituidoDe.refId); setError(null); }
    catch (e) { setError((e as Error).message); }
  }

  async function quitar() {
    if (!sesion) return;
    try { await quitarEjercicioDelDia(db, sesion.id, ejercicio.id); setError(null); }
    catch (e) { setError((e as Error).message); }
  }

  async function reemplazar(nuevo: Ejercicio, alcance: Alcance | null) {
    if (extra) { if (sesion) await reemplazarEjercicioDeSesion(db, sesion.id, ejercicio.id, nuevo.id); }
    else if (alcance === 'rutina') await reemplazarEnRutina(db, planId, item.id, nuevo.id, fecha);
    else await sustituirEjercicioDelDia(db, fecha, item.id, nuevo.id);
    setReemplazando(false);
  }

  const resumenMolestia = molestias.some((m) => m.intensidad > 0)
    ? `molestia ${Math.max(...molestias.map((m) => m.intensidad))}/10`
    : molestiaAnotada ? 'sin molestia' : 'molestia sin anotar';

  if (plegada) {
    return (
      <article className="tarjeta completa plegada">
        <button type="button" className="pliegue" aria-expanded="false" onClick={() => setAbierta(true)}>
          <span className="pl-check" aria-hidden="true">✓</span>
          <span className="pl-texto">
            <strong>{item.nombre}</strong>
            <span className="suave">{resumenSeries(series, medida)} · <span className={molestias.some((m) => m.intensidad > 0) ? 'alerta-texto' : ''}>{resumenMolestia}</span></span>
          </span>
          <span className="pl-flecha" aria-hidden="true">›</span>
        </button>
      </article>
    );
  }

  const diaTexto = diaEnPlural(dia);
  // La serie que toca, para medir su aguante (solo en lo que se mide en segundos).
  const siguiente = series.length < total ? series.length : null;
  const ladoSiguiente = siguiente !== null && ejercicio.unilateral ? ' ' + etiquetaLado(ladoDe(siguiente)) : '';
  const numeroSiguiente = siguiente !== null ? (ejercicio.unilateral ? Math.floor(siguiente / 2) + 1 : siguiente + 1) : 0;
  const sinSeries = series.length === 0;
  const objetivo = extra
    ? (anteriores ? `${anteriores.series.length} series la última vez` : '')
    : item.repeticiones.trim() ? `${item.series} × ${item.repeticiones}` : `${item.series} ${item.series === 1 ? 'serie' : 'series'}`;
  return (
    <article className={'tarjeta ejercicio' + (completo ? ' completa' : '')}>
      <header className="cab-ej">
        <MusculosMini primarios={ejercicio.musculosPrimarios} secundarios={ejercicio.musculosSecundarios} alto={52} />
        <div className="cab-ej-texto">
          <div className="nombre-fila">
            <h3 className="nombre-ej">{item.nombre}</h3>
            <BotonGuia nombre={item.nombre} onClick={() => setDetalle(true)} />
          </div>
          <span className="suave linea-obj">
            {objetivo && <strong className="objetivo">{objetivo}</strong>}
            {descanso > 0 && item.descanso !== undefined && <> · descanso {formatoTiempo(descanso * 1000)}</>}
            {anteriores
              ? <> Antes ({fmtCorto(anteriores.fecha)}): {resumenSeries(anteriores.series, medida)}</>
              : item.carga ? <> Ref.: {item.carga}</> : !objetivo ? <> Primera vez</> : null}
          </span>
          {item.sustituidoDe && (
            <span className="reemplazo-tag">⇄ Solo {esHoy ? 'hoy' : 'este día'} · en la rutina: {item.sustituidoDe.nombre}</span>
          )}
        </div>
      </header>

      <NotasLinea nota={item.nota} consideraciones={consideraciones} />

      {semaforos && (
        <AvisoEjercicio ejercicio={ejercicio} semaforos={semaforos} zonas={zonas}
          onAlternativas={!bloqueado && sinSeries ? () => setReemplazando(true) : undefined} />
      )}

      {bloqueado ? (
        <p className="suave">{planeadas.length} series previstas.</p>
      ) : (
        <div className={'filas-serie' + (conKg ? '' : ' sin-kg')}>
          <span className="h" aria-hidden="true" />{conKg && <span className="h">{encabezadoKg(forma)}</span>}<span className="h">{medida === 'segundos' ? 'seg' : 'reps'}</span><span className="h" aria-hidden="true" />
          {Array.from({ length: total }, (_, i) => {
            const s = series[i];
            const lado = s?.lado ?? ladoDe(i);
            const numero = ejercicio.unilateral ? Math.floor(i / 2) + 1 : i + 1;
            const rotulo = <span className="n">{numero}{etiquetaLado(lado) ? <small>{etiquetaLado(lado)}</small> : null}</span>;
            if (s) {
              const e = edicion[s.id];
              const sugDrop = dropDe === s.id ? kgDrop(s) : null;
              return (
                <Fragment key={s.id}>
                  <FilaHecha rotulo={rotulo} serie={s} medida={medida} conKg={conKg}
                    kg={e?.kg ?? String(s.carga)} reps={e?.reps ?? String(s.repeticiones)}
                    onCambiar={(kg, reps) => setEdicion({ ...edicion, [s.id]: { kg, reps } })}
                    onConfirmar={() => void confirmarEdicion(s)}
                    onQuitar={() => void eliminarSerie(db, s.id)} />
                  {(s.drops ?? []).map((d, j) => {
                    const ed = edicionDrop[`${s.id}:${j}`];
                    return (
                      <FilaDrop key={`${s.id}-d${j}`} n={j + 1} serie={s.orden} conKg={conKg}
                        kg={ed?.kg ?? String(d.carga)} reps={ed?.reps ?? String(d.repeticiones)}
                        onCambiar={(kg, reps) => setEdicionDrop({ ...edicionDrop, [`${s.id}:${j}`]: { kg, reps } })}
                        onConfirmar={() => void cambiarDrop(s, j)} onQuitar={() => void cambiarDrop(s, j, true)} />
                    );
                  })}
                  {(s.extras ?? []).map((x, j) => {
                    const ed = edicionExtra[`${s.id}:${j}`];
                    return (
                      <FilaExtra key={`${s.id}-x${j}`} extra={x} serie={s.orden} conKg={conKg}
                        cantidad={ed ?? String(x.cantidad)}
                        onCambiar={(c) => setEdicionExtra({ ...edicionExtra, [`${s.id}:${j}`]: c })}
                        onConfirmar={() => void cambiarExtra(s, j)} onQuitar={() => void cambiarExtra(s, j, true)} />
                    );
                  })}
                  {extraDe === s.id && (
                    <FilaExtraNueva tipo={extraTipo} cantidad={extraCant} conKg={conKg} serie={s.orden}
                      onTipo={setExtraTipo} onCambiar={setExtraCant} onMarcar={() => void marcarExtra(s)} />
                  )}
                  {dropDe === s.id && (
                    <FilaPendiente rotulo={<span className="n drop" aria-hidden="true">↘</span>} kg={dropBorrador.kg} reps={dropBorrador.reps} turno conKg={conKg}
                      phKg={sugDrop !== null ? String(sugDrop) : unidadDe(s.forma)} phReps={medida === 'segundos' ? 'seg' : 'reps'}
                      nombre={`${item.nombre}, drop de la serie ${s.orden}`}
                      onCambiar={(kg, reps) => setDropBorrador({ kg, reps })}
                      onMarcar={() => void marcarDrop(s)} />
                  )}
                </Fragment>
              );
            }
            const sug = sugerido(i);
            const b = borrador[i] ?? { kg: '', reps: '' };
            const turno = i === series.length; // las series se registran en orden
            return (
              <FilaPendiente key={`p${i}`} rotulo={rotulo} kg={b.kg} reps={b.reps} turno={turno} conKg={conKg}
                phKg={sug.kg !== null ? String(sug.kg) : unidadDe(forma)} phReps={sug.reps !== null ? String(sug.reps) : medida === 'segundos' ? 'seg' : 'reps'}
                nombre={`${item.nombre}, serie ${numero}${etiquetaLado(lado) ? ' ' + lado : ''}`}
                onCambiar={(kg, reps) => setBorrador({ ...borrador, [i]: { kg, reps } })}
                onMarcar={() => void marcar(i)} />
            );
          })}
        </div>
      )}
      {!bloqueado && conKg && <LineaTotal series={series} forma={forma} />}
      {!bloqueado && medida === 'segundos' && siguiente !== null && (
        <button type="button" className="secundario" onClick={() => setMidiendo(true)}>⏱ Medir serie {numeroSiguiente}{ladoSiguiente}</button>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {!bloqueado && (
        <div className="pie-ej">
          <div className="acciones">
            <button type="button" className="ghost" onClick={() => setAdicionales(adicionales + (ejercicio.unilateral ? 2 : 1))}>＋ Serie</button>
            {conKg && series.length > 0 && dropDe === null && (
              <button type="button" className="ghost" title="Dropset: baja el peso sin descansar y sigue"
                onClick={() => { setExtraDe(null); setDropDe(series[series.length - 1].id); setDropBorrador({ kg: '', reps: '' }); }}>↘ Drop</button>
            )}
            {dropDe !== null && <button type="button" className="ghost" onClick={() => setDropDe(null)}>Cancelar drop</button>}
            {series.length > 0 && extraDe === null && (
              <button type="button" className="ghost" title="Pulsos o isométrico al final de la serie, sin descansar"
                onClick={() => { setDropDe(null); setExtraDe(series[series.length - 1].id); setExtraTipo('pulsos'); setExtraCant(''); }}>＋ Pulsos / isométrico</button>
            )}
            {extraDe !== null && <button type="button" className="ghost" onClick={() => setExtraDe(null)}>Cancelar extra</button>}
            {!conKg && <button type="button" className="ghost" onClick={() => setKgAMano(true)}>＋ Peso</button>}
            {conKg && <button type="button" className="ghost" onClick={() => setAjustandoForma(true)} aria-label={`Cómo anotas el peso: ${etiquetaForma(forma)}`}>⚖ {etiquetaForma(forma)}</button>}
            {/* Con series registradas el ejercicio ya no se cambia: lo hecho no se mueve a otro ejercicio. */}
            {sinSeries && <button type="button" className="ghost" onClick={() => setReemplazando(true)}>⇄ Cambiar</button>}
            {sinSeries && item.sustituidoDe && <button type="button" className="ghost" onClick={() => void volverAlOriginal()}>Volver al de la rutina</button>}
            {extra && sinSeries && molestias.length === 0 && <button type="button" className="ghost peligro-texto" onClick={() => void quitar()}>Quitar</button>}
            {completo && <button type="button" className="ghost suave-btn" onClick={() => setAbierta(false)}>Plegar</button>}
          </div>
          {series.length > 0 && <AyudaTiposDeSerie />}
          <MolestiasEjercicio sesionId={sesion?.id ?? null} ejercicio={ejercicio} zonas={zonas} pedir={completo && !molestiaAnotada}
            asegurarSesion={async () => (await prepararEjercicio(db, fecha, ejercicio.id)).id} />
        </div>
      )}
      {midiendo && siguiente !== null && (
        <MedirHoja titulo={`${item.nombre} · serie ${numeroSiguiente}${ladoSiguiente}`} objetivo={segundosDeTexto(item.repeticiones) ?? refReps}
          onListo={(s) => { setMidiendo(false); void marcar(siguiente, s); }} onCerrar={() => setMidiendo(false)} />
      )}
      {detalle && <EjercicioHoja ejercicio={ejercicio} onCerrar={() => setDetalle(false)} />}
      {ajustandoForma && (
        <FormaCargaHoja ejercicio={ejercicio} nombre={item.nombre} forma={forma} guardada={!!formaGuardada} onCerrar={() => setAjustandoForma(false)}
          ejemplo={series.at(-1)?.carga ?? anteriores?.series.at(-1)?.carga ?? refKg} />
      )}
      {reemplazando && (
        <ReemplazarHoja base={original ?? ejercicio} actual={ejercicio} excluirIds={excluirIds}
          alcances={extra ? undefined : {
            hoy: esHoy ? 'Solo hoy' : `Solo el ${fmtCorto(fecha)}`,
            rutina: soloFecha ? 'En la rutina de esta fecha' : `En la rutina (todos los ${diaTexto})`,
            ayudaHoy: `${esHoy ? 'Hoy' : 'Ese día'} haces el nuevo; tu rutina no cambia.`,
            ayudaRutina: soloFecha
              ? `Cambia la rutina de esta fecha, no la de los ${diaTexto}. Lo ya registrado no cambia.`
              : `Cambia la rutina de todos los ${diaTexto}. Lo ya registrado no cambia.`,
          }}
          onElegir={reemplazar} onCerrar={() => setReemplazando(false)} />
      )}
    </article>
  );
}

/**
 * Total movido en cada serie hecha, cuando lo anotado no es el total (por lado, por mancuerna o con base).
 * Sin series, recuerda la cuenta que se hará.
 */
function LineaTotal({ series, forma }: { series: Serie[]; forma: FormaCarga }) {
  const conCuenta = (f: FormaCarga | null | undefined) => !!f && (factorDe(f) !== 1 || f.base !== 0 || unidadDe(f) === 'lb');
  const hechas = series.filter((s) => s.carga > 0 && conCuenta(s.forma));
  if (hechas.length) {
    const totales = hechas.map((s) => kgTotales(s));
    const iguales = totales.every((t) => t === totales[0]);
    const falta = hechas.some((s) => totalDe(s.carga, s.forma!).faltaBase);
    // En libras, el total en lb solo se muestra si todas se anotaron igual (si no, mezclaría unidades).
    const lb = hechas.every((s) => unidadDe(s.forma) === 'lb') ? hechas.map((s) => totalDe(s.carga, s.forma!).enUnidad) : null;
    const enLb = lb && (lb.every((t) => t === lb[0]) ? `${lb[0]} lb = ` : `${lb.join(' · ')} lb = `);
    return (
      <p className="linea-total">
        Total {iguales ? `${enLb ?? ''}${totales[0]} kg${hechas.length > 1 ? ' por serie' : ''}` : `${enLb ?? ''}${totales.join(' · ')} kg`}
        {falta && <span className="suave"> + base sin anotar</span>}
      </p>
    );
  }
  if (!conCuenta(forma)) return null;
  const factor = factorDe(forma);
  const partes = [forma.base ? `${forma.base} de base` : null, factor === 1 ? null : `${factor} × lo anotado`].filter(Boolean).join(' + ');
  const enKg = unidadDe(forma) === 'lb' ? ', en lb (se pasa a kg)' : '';
  return <p className="linea-total suave">Total = {partes || 'lo anotado'}{forma.base === null && forma.modo === 'lado' ? ' + base (sin anotar)' : ''}{enKg}</p>;
}

function FilaHecha({ rotulo, serie, medida, conKg, kg, reps, onCambiar, onConfirmar, onQuitar }: {
  rotulo: React.ReactNode; serie: Serie; medida: string; conKg: boolean; kg: string; reps: string;
  onCambiar: (kg: string, reps: string) => void; onConfirmar: () => void; onQuitar: () => void;
}) {
  return (
    <>
      {rotulo}
      {conKg && (
        <input className="campo num" inputMode="decimal" value={kg} aria-label={`Serie ${serie.orden}, kilos`}
          onChange={(e) => onCambiar(e.target.value, reps)} onBlur={onConfirmar} />
      )}
      <input className="campo num" inputMode="numeric" value={reps} aria-label={`Serie ${serie.orden}, ${medida === 'segundos' ? 'segundos' : 'repeticiones'}`}
        onChange={(e) => onCambiar(kg, e.target.value.replace(/\D/g, ''))} onBlur={onConfirmar} />
      <button type="button" className="tick on" aria-pressed="true" aria-label={`Quitar la serie ${serie.orden}`} onClick={onQuitar}>✓</button>
    </>
  );
}

/** Un tramo de un dropset, debajo de su serie: se corrige igual que una serie, y ✕ lo quita. */
function FilaDrop({ n, serie, conKg, kg, reps, onCambiar, onConfirmar, onQuitar }: {
  n: number; serie: number; conKg: boolean; kg: string; reps: string;
  onCambiar: (kg: string, reps: string) => void; onConfirmar: () => void; onQuitar: () => void;
}) {
  return (
    <>
      <span className="n drop" aria-hidden="true">↘</span>
      {conKg && (
        <input className="campo num" inputMode="decimal" value={kg} aria-label={`Serie ${serie}, drop ${n}, kilos`}
          onChange={(e) => onCambiar(e.target.value, reps)} onBlur={onConfirmar} />
      )}
      <input className="campo num" inputMode="numeric" value={reps} aria-label={`Serie ${serie}, drop ${n}, repeticiones`}
        onChange={(e) => onCambiar(kg, e.target.value.replace(/\D/g, ''))} onBlur={onConfirmar} />
      <button type="button" className="tick quitar-drop" aria-label={`Quitar el drop ${n} de la serie ${serie}`} onClick={onQuitar}>✕</button>
    </>
  );
}

/** Un extra (pulsos o isométrico) debajo de su serie: se corrige la cantidad, y ✕ lo quita. */
function FilaExtra({ extra, serie, conKg, cantidad, onCambiar, onConfirmar, onQuitar }: {
  extra: ExtraSerie; serie: number; conKg: boolean; cantidad: string;
  onCambiar: (c: string) => void; onConfirmar: () => void; onQuitar: () => void;
}) {
  const info = TIPOS_EXTRA.find((t) => t.tipo === extra.tipo)!;
  return (
    <>
      <span className="n drop" aria-hidden="true">＋</span>
      {conKg && <span className="etiqueta-extra">{info.nombre}</span>}
      <input className="campo num" inputMode="numeric" value={cantidad} placeholder={info.unidad}
        aria-label={`Serie ${serie}, ${textoExtra({ ...extra, cantidad: Number(cantidad) || extra.cantidad })}: ${extra.tipo === 'pulsos' ? 'pulsos' : 'segundos de isométrico'}`}
        onChange={(e) => onCambiar(e.target.value.replace(/\D/g, ''))} onBlur={onConfirmar} />
      <button type="button" className="tick quitar-drop" aria-label={`Quitar ${info.nombre.toLowerCase()} de la serie ${serie}`} onClick={onQuitar}>✕</button>
    </>
  );
}

/** Fila para anotar un extra nuevo: se elige el tipo (pulsos o isométrico) y la cantidad. */
function FilaExtraNueva({ tipo, cantidad, conKg, serie, onTipo, onCambiar, onMarcar }: {
  tipo: TipoExtra; cantidad: string; conKg: boolean; serie: number;
  onTipo: (t: TipoExtra) => void; onCambiar: (c: string) => void; onMarcar: () => void;
}) {
  const info = TIPOS_EXTRA.find((t) => t.tipo === tipo)!;
  return (
    <>
      <div className="selector-extra" role="group" aria-label={`Tipo de extra de la serie ${serie}`}>
        {TIPOS_EXTRA.map((t) => (
          <button key={t.tipo} type="button" className={'chip' + (t.tipo === tipo ? ' on' : '')} aria-pressed={t.tipo === tipo}
            onClick={() => onTipo(t.tipo)}>{t.nombre}</button>
        ))}
        <span className="suave">{info.ayuda}</span>
      </div>
      <span className="n drop" aria-hidden="true">＋</span>
      {conKg && <span className="etiqueta-extra">{tipo === 'pulsos' ? 'Pulsos' : 'Segundos'}</span>}
      <input className="campo num" inputMode="numeric" value={cantidad} placeholder={tipo === 'pulsos' ? 'pulsos' : 'seg'}
        aria-label={`Serie ${serie}, ${tipo === 'pulsos' ? 'cuántos pulsos' : 'segundos de isométrico'}`}
        onChange={(e) => onCambiar(e.target.value.replace(/\D/g, ''))} />
      <button type="button" className="tick turno" aria-pressed="false"
        aria-label={`Anotar ${info.nombre.toLowerCase()} en la serie ${serie}`} onClick={onMarcar} />
    </>
  );
}

/** Cómo se anotan los dropsets, los pulsos y el isométrico. */
function AyudaTiposDeSerie() {
  return (
    <details className="ayuda-series">
      <summary>¿Cómo anoto dropsets, pulsos o isométrico?</summary>
      <p><strong>↘ Drop (dropset).</strong> Terminas la serie, bajas el peso sin descansar y haces más repeticiones. Marca la serie normal, pulsa
        «↘ Drop», anota el peso nuevo (te sugiero un 20 % menos) y las repeticiones. Puedes encadenar hasta 6 y se anotan debajo de la serie.</p>
      <p><strong>＋ Pulsos / isométrico.</strong> Se hacen al final de las repeticiones, con el mismo peso y sin descansar. Marca la serie, pulsa
        «＋ Pulsos / isométrico», elige el tipo y anota cuántos pulsos o cuántos segundos. Ejemplo: 10 reps + 10 pulsos + 10 s de isométrico es <em>una</em> serie.</p>
      <p>Si en otra serie solo haces repeticiones + isométrico, o solo repeticiones, anótala sin los extras que no hiciste: cada serie lleva los suyos.
        Los pulsos y el isométrico no suman al volumen (kg × repeticiones).</p>
    </details>
  );
}

function FilaPendiente({ rotulo, kg, reps, phKg, phReps, turno, conKg, nombre, onCambiar, onMarcar }: {
  rotulo: React.ReactNode; kg: string; reps: string; phKg: string; phReps: string; turno: boolean; conKg: boolean; nombre: string;
  onCambiar: (kg: string, reps: string) => void; onMarcar: () => void;
}) {
  return (
    <>
      {rotulo}
      {conKg && (
        <input className="campo num" inputMode="decimal" value={kg} placeholder={phKg} aria-label={`${nombre}, kilos`}
          onChange={(e) => onCambiar(e.target.value, reps)} />
      )}
      <input className="campo num" inputMode="numeric" value={reps} placeholder={phReps} aria-label={`${nombre}, repeticiones`}
        onChange={(e) => onCambiar(kg, e.target.value.replace(/\D/g, ''))} />
      <button type="button" className={'tick' + (turno ? ' turno' : '')} aria-pressed="false" disabled={!turno}
        title={turno ? undefined : 'Registra las series en orden'} aria-label={`Marcar ${nombre} como hecha`} onClick={onMarcar} />
    </>
  );
}
