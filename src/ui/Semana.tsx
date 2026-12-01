import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { actualizarSerie, agregarSerie, cerrarDia, eliminarSerie, fechaLocal } from '../db/repo';
import { quitarPlanFecha } from '../db/rutinas';
import {
  DIAS, DIAS_CORTOS, asegurarSesionDelDia, cargaPorZona, diaDeSemana, elegirPlanFecha, elegirSesion, fechasSemana, filasDeItem,
  lunesDe, marcarMovilidad, medidaDe, planDeFecha, planEfectivo, planPorZona, prepararEjercicio, primerNumero, reemplazarEnRutina,
  diaEnPlural, resumenDia, seriesAnteriores, sustituirEjercicioDelDia, textoSerie, type ItemEfectivo,
} from '../db/semana';
import { aplicanA } from '../domain/consideraciones';
import type { Consideracion, Ejercicio, ItemPlan, Movilidad, PlanDia, Serie, Sesion, Zona } from '../domain/types';
import { Chips, Hoja } from './Chips';
import { Cuerpo } from './Cuerpo';
import { EditorDia } from './EditorDia';
import { EjercicioHoja, MovilidadHoja } from './EjercicioHoja';
import { NotasLinea } from './NotasLinea';
import { BotonGuia, MusculosMini } from './Musculos';
import { MolestiasEjercicio } from './MolestiasEjercicio';
import { ReemplazarHoja, type Alcance } from './Reemplazar';
import { ReordenarDiaHoja } from './ReordenarDia';
import { AvisoEjercicio, AvisoMovilidad, BannerAlertas, useSemaforo } from './Semaforo';
import { categoriaDe } from '../domain/prehab';
import type { ResultadoZona } from '../domain/semaforo';

const fmtCorto = (f: string) =>
  new Date(`${f}T00:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' });
const fmtLargo = (f: string) =>
  new Date(`${f}T00:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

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
  const totalPlan = resumenes.reduce((t, r) => t + r.planificadas, 0);
  const totalHecho = resumenes.reduce((t, r) => t + Math.min(r.hechas, r.planificadas), 0);

  return (
    <section>
      <div className="fila-split">
        <h1>Semana</h1>
        {offset !== 0 && <button type="button" className="secundario" onClick={() => { setOffset(0); setDia(diaDeSemana(hoy)); }}>Ir a hoy</button>}
      </div>

      <div className="fila-split semana-nav">
        <button type="button" className="icono" aria-label="Semana anterior" onClick={() => setOffset(offset - 1)}>‹</button>
        <span className="suave">{offset === 0 ? 'Esta semana · ' : ''}{fmtCorto(fechas[0])} – {fmtCorto(fechas[6])}</span>
        <button type="button" className="icono" aria-label="Semana siguiente" onClick={() => setOffset(offset + 1)}>›</button>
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
      <p className="suave centro" aria-live="polite">
        {totalPlan > 0 ? `Semana: ${totalHecho} de ${totalPlan} series y movilidades hechas` : 'Semana sin rutina prevista'}
      </p>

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
          onEditar={() => setEditando(true)}
        />
      )}

      <ZonasSemana plan={datos.plan.map((p, i) => planEfectivo(calc.planDe(i) ?? p, calc.sesionDe(fechas[i])))} series={datos.series} ejercicios={calc.ejercicios} zonas={datos.zonas} />

      {editando && datos.plan[dia] && (
        <EditorDia dia={datos.plan[dia]} ejercicios={datos.ejercicios} movilidades={datos.movilidades} onCerrar={() => setEditando(false)} />
      )}
    </section>
  );
}

// ---------- Un día ----------

function DiaVista({ fecha, diaIdx, plan, soloFecha, hoy, sesion, series, ejercicios, movilidades, zonas, consideraciones, semaforos, onEditar }: {
  fecha: string; diaIdx: number; plan: PlanDia; /** La rutina es solo de esta fecha, no la del día de la semana. */ soloFecha: boolean;
  hoy: string; sesion: Sesion | undefined; series: Serie[];
  ejercicios: Map<string, Ejercicio>; movilidades: Map<string, Movilidad>; zonas: Zona[]; consideraciones: Consideracion[];
  semaforos: ReadonlyMap<string, ResultadoZona> | null; onEditar: () => void;
}) {
  const [cerrando, setCerrando] = useState(false);
  const [reordenando, setReordenando] = useState(false);
  const [errorFecha, setErrorFecha] = useState<string | null>(null);
  const futuro = fecha > hoy;
  const r = resumenDia(fecha, plan, ejercicios, sesion, series);
  const pct = r.planificadas ? Math.min(100, Math.round((r.hechas / r.planificadas) * 100)) : 0;
  // Lo que se hace ese día: la rutina con los reemplazos de esa fecha.
  const delDia = planEfectivo(plan, sesion);

  const hecho = cargaPorZona(series, ejercicios);
  const previsto = planPorZona([delDia], ejercicios);
  const valores: Record<string, number> = {};
  const planificado: Record<string, number> = {};
  for (const [z, n] of previsto) { planificado[z] = 1; valores[z] = Math.min(1, (hecho.get(z) ?? 0) / n); }
  for (const [z] of hecho) if (!(z in valores)) { valores[z] = 1; planificado[z] = 0; }

  async function volverALaSemanal() {
    try { await quitarPlanFecha(db, fecha); setErrorFecha(null); }
    catch (e) { setErrorFecha((e as Error).message); }
  }

  let bloqueAnterior: string | null = null;
  return (
    <>
      <div className="fila-split">
        <div>
          <p className="suave cap">{fmtLargo(fecha)}</p>
          <h2 className="titulo-dia">{plan.titulo}</h2>
        </div>
        <div className="fila">
          {plan.items.length > 1 && <button type="button" className="secundario" onClick={() => setReordenando(true)}>Reordenar</button>}
          {soloFecha
            ? <button type="button" className="secundario" onClick={() => void volverALaSemanal()}>Quitar</button>
            : <button type="button" className="secundario" onClick={onEditar}>Editar rutina</button>}
        </div>
      </div>
      {soloFecha && (
        <p className="suave"><span className="etiqueta">Solo esta fecha</span> La rutina de los {diaEnPlural(diaIdx)} no cambió. «Quitar» vuelve a ella.</p>
      )}
      {errorFecha && <p className="error" role="alert">{errorFecha}</p>}

      {plan.items.length === 0 ? (
        <article className="tarjeta">
          <strong>{plan.titulo}</strong>
          <p className="suave">No hay rutina prevista. Si vas a entrenar, edita la rutina de este día o usa la pestaña «Libre».</p>
        </article>
      ) : (
        <>
          <div className="progreso" aria-label={`Avance del día: ${r.hechas} de ${r.planificadas}`}>
            <span className="suave">{r.hechas} de {r.planificadas} hechas</span>
            <div className="barra" role="progressbar" aria-valuemin={0} aria-valuemax={r.planificadas} aria-valuenow={Math.min(r.hechas, r.planificadas)}><i style={{ width: `${pct}%` }} /></div>
          </div>
          {futuro && <p className="aviso">Este día todavía no llega: aquí ves lo previsto. Podrás registrar cuando sea el día.</p>}

          {delDia.items.map((it) => {
            const encabezado = it.bloque && it.bloque !== bloqueAnterior ? <h3 className="bloque-titulo">{it.bloque}</h3> : null;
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
                {e ? (
                  <ItemEjercicio key={`${fecha}-${it.id}-${e.id}`} item={it} ejercicio={e} fecha={fecha} sesion={sesion}
                    series={series.filter((s) => s.ejercicioId === e.id).sort((a, b) => a.orden - b.orden)}
                    zonas={zonas} bloqueado={futuro} semaforos={semaforos} consideraciones={aplicanA(e, consideraciones)}
                    original={it.sustituidoDe ? ejercicios.get(it.sustituidoDe.refId) : undefined}
                    excluirIds={delDia.items.filter((x) => x.tipo === 'ejercicio' && x.id !== it.id).map((x) => x.refId)}
                    planId={plan.id} dia={diaIdx} esHoy={fecha === hoy} soloFecha={soloFecha} />
                ) : (
                  <article className="tarjeta"><strong>{it.nombre}</strong><p className="error">Este ejercicio ya no está en el catálogo. Cámbialo en «Editar rutina».</p></article>
                )}
              </div>
            );
          })}

          <details className="tarjeta">
            <summary>Zonas de este día</summary>
            <Cuerpo zonas={zonas} valores={valores} planificado={planificado} titulo={`Zonas cargadas el ${DIAS[diaIdx]}`} />
            <p className="suave">Relleno: lo que ya hiciste. Contorno punteado: lo previsto en la rutina.</p>
            <LeyendaZonas zonas={zonas} hecho={hecho} previsto={previsto} />
          </details>

          {!futuro && (
            <div className="cierre">
              {sesion?.fin && sesion.rpeGlobal !== null && <p className="ok-texto">Día cerrado · RPE {sesion.rpeGlobal}{sesion.duracionMin ? ` · ${sesion.duracionMin} min` : ''}</p>}
              {sesion?.fin && sesion.rpeGlobal === null && <p className="ok-texto">Día cerrado{sesion.duracionMin ? ` · ${sesion.duracionMin} min` : ''}</p>}
              <button type="button" className="principal grande" disabled={r.hechas === 0 && !sesion}
                onClick={() => setCerrando(true)}>
                {sesion?.fin ? 'Cambiar el RPE del día' : 'Cerrar el día'}
              </button>
            </div>
          )}
        </>
      )}
      {reordenando && <ReordenarDiaHoja planId={plan.id} fecha={fecha} nombreDia={DIAS[diaIdx]} lineas={delDia.items} futuro={futuro} soloFecha={soloFecha} onCerrar={() => setReordenando(false)} />}
      {cerrando && <CerrarDiaHoja fecha={fecha} sesion={sesion} onCerrar={() => setCerrando(false)} />}
    </>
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
      {movilidad && <BotonGuia nombre={item.nombre} onClick={() => setVer(true)} />}
      {ver && movilidad && <MovilidadHoja movilidad={movilidad} onCerrar={() => setVer(false)} />}
    </div>
  );
}

// ---------- Ejercicio con series ----------

interface Borrador { kg: string; reps: string }

function ItemEjercicio({ item, ejercicio, fecha, sesion, series, zonas, bloqueado, semaforos, consideraciones, original, excluirIds, planId, dia, esHoy, soloFecha }: {
  item: ItemEfectivo; ejercicio: Ejercicio; fecha: string; sesion: Sesion | undefined; series: Serie[]; zonas: Zona[]; bloqueado: boolean;
  semaforos: ReadonlyMap<string, ResultadoZona> | null; consideraciones: Consideracion[];
  /** El ejercicio de la rutina, cuando hoy se hace otro en su lugar. */
  original: Ejercicio | undefined; excluirIds: string[]; planId: string; dia: number; esHoy: boolean; soloFecha: boolean;
}) {
  const medida = medidaDe(ejercicio);
  const anteriores = useLiveQuery(() => seriesAnteriores(db, ejercicio.id, sesion?.id), [ejercicio.id, sesion?.id]);
  const [borrador, setBorrador] = useState<Record<number, Borrador>>({});
  const [edicion, setEdicion] = useState<Record<string, Borrador>>({});
  const [adicionales, setAdicionales] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState(false);
  const [reemplazando, setReemplazando] = useState(false);

  const planeadas = filasDeItem(item, ejercicio.unilateral);
  const total = Math.max(planeadas.length + adicionales, series.length);
  const hechas = series.length;
  const completo = hechas >= planeadas.length && planeadas.length > 0;
  const refKg = primerNumero(item.carga);
  const refReps = primerNumero(item.repeticiones);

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

  async function marcar(i: number) {
    setError(null);
    const b = borrador[i] ?? { kg: '', reps: '' };
    const sug = sugerido(i);
    const carga = b.kg.trim() !== '' ? Number(b.kg.replace(',', '.')) : (sug.kg ?? 0);
    const reps = b.reps.trim() !== '' ? Number(b.reps) : sug.reps;
    if (reps === null || !Number.isInteger(reps) || reps < 1) { setError(medida === 'segundos' ? 'Indica los segundos.' : 'Indica las repeticiones.'); return; }
    if (!Number.isFinite(carga) || carga < 0) { setError('La carga no es válida.'); return; }
    try {
      const s = await prepararEjercicio(db, fecha, ejercicio.id);
      await agregarSerie(db, { sesionId: s.id, ejercicioId: ejercicio.id, lado: ladoDe(i), carga, repeticiones: reps, rpe: null });
      setBorrador(({ [i]: _quitada, ...resto }) => resto);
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

  async function volverAlOriginal() {
    if (!item.sustituidoDe) return;
    try { await sustituirEjercicioDelDia(db, fecha, item.id, item.sustituidoDe.refId); setError(null); }
    catch (e) { setError((e as Error).message); }
  }

  async function reemplazar(nuevo: Ejercicio, alcance: Alcance | null) {
    if (alcance === 'rutina') await reemplazarEnRutina(db, planId, item.id, nuevo.id, fecha);
    else await sustituirEjercicioDelDia(db, fecha, item.id, nuevo.id);
    setReemplazando(false);
  }

  const diaTexto = diaEnPlural(dia);
  const encabezadoReps = medida === 'segundos' ? 'Seg' : 'Reps';
  return (
    <article className={'tarjeta' + (completo ? ' completa' : '')}>
      <header className="tarjeta-cab">
        <div className="cab-ej">
          <MusculosMini primarios={ejercicio.musculosPrimarios} secundarios={ejercicio.musculosSecundarios} />
          <div className="cab-ej-texto">
            <div className="fila-split">
              <div className="nombre-fila">
                <h3 className="nombre-ej">{item.nombre}</h3>
                <BotonGuia nombre={item.nombre} onClick={() => setDetalle(true)} />
              </div>
              <span className="objetivo">{item.repeticiones.trim() ? `${item.series} × ${item.repeticiones}` : `${item.series} ${item.series === 1 ? 'serie' : 'series'}`}</span>
            </div>
            {item.sustituidoDe && (
              <span className="reemplazo-tag">⇄ {esHoy ? 'Reemplazo de hoy' : 'Reemplazo de este día'} · en la rutina: {item.sustituidoDe.nombre}</span>
            )}
            {anteriores ? (
              <span className="suave">Última vez ({fmtCorto(anteriores.fecha)}): {anteriores.series.map((s) => textoSerie(s, medida)).join(' · ')}</span>
            ) : item.carga ? <span className="suave">Referencia: {item.carga}</span> : <span className="suave">Primera vez que lo registras</span>}
          </div>
        </div>
      </header>

      <NotasLinea nota={item.nota} consideraciones={consideraciones} />

      {semaforos && (
        <AvisoEjercicio ejercicio={ejercicio} semaforos={semaforos} zonas={zonas}
          onAlternativas={!bloqueado && series.length === 0 ? () => setReemplazando(true) : undefined} />
      )}

      {bloqueado ? (
        <p className="suave">{planeadas.length} series previstas.</p>
      ) : (
        <div className="filas-serie">
          <span className="h">Serie</span><span className="h">Kg</span><span className="h">{encabezadoReps}</span><span className="h">Hecha</span>
          {Array.from({ length: total }, (_, i) => {
            const s = series[i];
            const lado = s?.lado ?? ladoDe(i);
            const numero = ejercicio.unilateral ? Math.floor(i / 2) + 1 : i + 1;
            const rotulo = <span className="n">{numero}{etiquetaLado(lado) ? <small>{etiquetaLado(lado)}</small> : null}</span>;
            if (s) {
              const e = edicion[s.id];
              return (
                <FilaHecha key={s.id} rotulo={rotulo} serie={s} medida={medida}
                  kg={e?.kg ?? String(s.carga)} reps={e?.reps ?? String(s.repeticiones)}
                  onCambiar={(kg, reps) => setEdicion({ ...edicion, [s.id]: { kg, reps } })}
                  onConfirmar={() => void confirmarEdicion(s)}
                  onQuitar={() => void eliminarSerie(db, s.id)} />
              );
            }
            const sug = sugerido(i);
            const b = borrador[i] ?? { kg: '', reps: '' };
            const turno = i === series.length; // las series se registran en orden
            return (
              <FilaPendiente key={`p${i}`} rotulo={rotulo} kg={b.kg} reps={b.reps} turno={turno}
                phKg={sug.kg !== null ? String(sug.kg) : 'kg'} phReps={sug.reps !== null ? String(sug.reps) : medida === 'segundos' ? 'seg' : 'reps'}
                nombre={`${item.nombre}, serie ${numero}${etiquetaLado(lado) ? ' ' + lado : ''}`}
                onCambiar={(kg, reps) => setBorrador({ ...borrador, [i]: { kg, reps } })}
                onMarcar={() => void marcar(i)} />
            );
          })}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="acciones">
        {!bloqueado && <button type="button" className="ghost" onClick={() => setAdicionales(adicionales + (ejercicio.unilateral ? 2 : 1))}>＋ Serie extra</button>}
        {/* Con series registradas el ejercicio ya no se cambia: lo hecho no se mueve a otro ejercicio. */}
        {!bloqueado && series.length === 0 && <button type="button" className="ghost" onClick={() => setReemplazando(true)}>⇄ Reemplazar</button>}
        {!bloqueado && series.length === 0 && item.sustituidoDe && (
          <button type="button" className="ghost" onClick={() => void volverAlOriginal()}>Volver al de la rutina</button>
        )}
      </div>
      {!bloqueado && series.length > 0 && <p className="suave">Para reemplazar este ejercicio, quita primero sus series.</p>}

      {!bloqueado && (
        <MolestiasEjercicio sesionId={sesion?.id ?? null} ejercicio={ejercicio} zonas={zonas}
          asegurarSesion={async () => (await prepararEjercicio(db, fecha, ejercicio.id)).id} />
      )}
      {detalle && <EjercicioHoja ejercicio={ejercicio} onCerrar={() => setDetalle(false)} />}
      {reemplazando && (
        <ReemplazarHoja base={original ?? ejercicio} actual={ejercicio} excluirIds={excluirIds}
          alcances={{
            hoy: esHoy ? 'Solo hoy' : `Solo el ${fmtCorto(fecha)}`,
            rutina: soloFecha ? 'En la rutina de esta fecha' : `En la rutina (todos los ${diaTexto})`,
            ayudaHoy: `${esHoy ? 'Hoy' : 'Ese día'} haces el nuevo ejercicio; tu rutina no cambia. Se conservan las series y repeticiones previstas, y se borra la carga de referencia, que es de cada ejercicio.`,
            ayudaRutina: soloFecha
              ? 'El cambio queda en la rutina de esta fecha, no en la de los ' + diaTexto + '. Lo ya registrado no se modifica. Se borra la carga de referencia, que es de cada ejercicio.'
              : `El cambio queda en la rutina de todos los ${diaTexto}, también los próximos. Lo ya registrado no se modifica. Se borra la carga de referencia, que es de cada ejercicio.`,
          }}
          onElegir={reemplazar} onCerrar={() => setReemplazando(false)} />
      )}
    </article>
  );
}

function FilaHecha({ rotulo, serie, medida, kg, reps, onCambiar, onConfirmar, onQuitar }: {
  rotulo: React.ReactNode; serie: Serie; medida: string; kg: string; reps: string;
  onCambiar: (kg: string, reps: string) => void; onConfirmar: () => void; onQuitar: () => void;
}) {
  return (
    <>
      {rotulo}
      <input className="campo num" inputMode="decimal" value={kg} aria-label={`Serie ${serie.orden}, kilos`}
        onChange={(e) => onCambiar(e.target.value, reps)} onBlur={onConfirmar} />
      <input className="campo num" inputMode="numeric" value={reps} aria-label={`Serie ${serie.orden}, ${medida === 'segundos' ? 'segundos' : 'repeticiones'}`}
        onChange={(e) => onCambiar(kg, e.target.value.replace(/\D/g, ''))} onBlur={onConfirmar} />
      <button type="button" className="tick on" aria-pressed="true" aria-label={`Quitar la serie ${serie.orden}`} onClick={onQuitar}>✓</button>
    </>
  );
}

function FilaPendiente({ rotulo, kg, reps, phKg, phReps, turno, nombre, onCambiar, onMarcar }: {
  rotulo: React.ReactNode; kg: string; reps: string; phKg: string; phReps: string; turno: boolean; nombre: string;
  onCambiar: (kg: string, reps: string) => void; onMarcar: () => void;
}) {
  return (
    <>
      {rotulo}
      <input className="campo num" inputMode="decimal" value={kg} placeholder={phKg} aria-label={`${nombre}, kilos`}
        onChange={(e) => onCambiar(e.target.value, reps)} />
      <input className="campo num" inputMode="numeric" value={reps} placeholder={phReps} aria-label={`${nombre}, repeticiones`}
        onChange={(e) => onCambiar(kg, e.target.value.replace(/\D/g, ''))} />
      <button type="button" className="tick" aria-pressed="false" disabled={!turno}
        title={turno ? undefined : 'Registra las series en orden'} aria-label={`Marcar ${nombre} como hecha`} onClick={onMarcar} />
    </>
  );
}

// ---------- Zonas de la semana ----------

function ZonasSemana({ plan, series, ejercicios, zonas }: {
  plan: PlanDia[]; series: Serie[]; ejercicios: Map<string, Ejercicio>; zonas: Zona[];
}) {
  const hecho = cargaPorZona(series, ejercicios);
  const previsto = planPorZona(plan, ejercicios);
  const valores: Record<string, number> = {};
  const planificado: Record<string, number> = {};
  for (const [z, n] of previsto) { planificado[z] = 1; valores[z] = Math.min(1, (hecho.get(z) ?? 0) / n); }
  for (const [z] of hecho) if (!(z in valores)) { valores[z] = 1; planificado[z] = 0; }
  return (
    <details className="tarjeta">
      <summary>Zonas cargadas en la semana</summary>
      <Cuerpo zonas={zonas} valores={valores} planificado={planificado} titulo="Zonas cargadas en la semana" />
      <p className="suave">Relleno: series hechas frente a las previstas. Contorno punteado: lo previsto en la rutina de la semana.</p>
      <LeyendaZonas zonas={zonas} hecho={hecho} previsto={previsto} />
    </details>
  );
}
