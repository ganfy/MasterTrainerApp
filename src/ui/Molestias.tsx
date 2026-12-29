import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { eliminarMolestia } from '../db/repo';
import { DIAS } from '../db/semana';
import type { LecturaSemaforo } from '../db/semaforo';
import type { Momento } from '../domain/listas';
import {
  ETIQUETA_ESTADO, describirCondicion, describirRegistro, haceTexto, reglasDeSemaforo, sugerirMovilidad, zonasEnAlerta,
  type EstadoZona, type ResultadoZona,
} from '../domain/semaforo';
import type { Molestia, PlanDia, Zona } from '../domain/types';
import { Cuerpo } from './Cuerpo';
import { Hoja } from './Chips';
import { DomsTarjeta } from './Doms';
import { MovilidadHoja } from './EjercicioHoja';
import { MolestiaHoja } from './MolestiaHoja';
import { ExplicacionZona, Insignia, leyendaSemaforo, nombreDe, useSemaforo } from './Semaforo';
import { LoQueTeAlivia, MolestiasDeHoy, SeguimientoHoja } from './Seguimiento';
import { leerAlivio } from '../db/alivio';
import { conLoQueTeAlivia, molestiasAbiertas } from '../domain/alivio';

const SIN_PLAN: PlanDia[] = [];
const DIAS_HISTORIAL = 30;

/** Análisis de molestias: el semáforo de cada zona, por qué sale así y qué hacer. */
export function Molestias() {
  const { lectura, error } = useSemaforo();
  const plan = useLiveQuery(() => db.planDias.orderBy('dia').toArray(), [], SIN_PLAN);
  const [zonaId, setZonaId] = useState<string | null>(null);
  const [registro, setRegistro] = useState<{ zonaId?: string; momento?: Momento } | null>(null);

  if (error) {
    return (
      <section>
        <h1>Análisis de molestias</h1>
        <p className="error" role="alert">No pude evaluar el semáforo: {error}</p>
        <p className="suave">Hasta que se arregle, ante cualquier señal de alarma (hormigueo que se irradia, dolor en reposo o por la noche que aumenta, un golpe reciente) consulta a un profesional.</p>
      </section>
    );
  }
  if (!lectura) return <p className="suave">Cargando…</p>;

  const { zonas, semaforos } = lectura;
  const alertas = zonasEnAlerta(semaforos);
  const enVerde = zonas.filter((z) => semaforos.get(z.id)?.estado === 'verde');
  const sinRegistro = zonas.filter((z) => semaforos.get(z.id)?.estado === 'sin registro');
  const estados: Record<string, EstadoZona> = Object.fromEntries([...semaforos].map(([id, r]) => [id, r.estado]));
  const hayRegistros = lectura.molestias.length > 0;
  const seleccionada = zonaId ? zonas.find((z) => z.id === zonaId) : undefined;

  return (
    <section className="molestias">
      <h1>Análisis de molestias</h1>
      <p className="suave">
        El semáforo lee tus registros de las últimas dos semanas con reglas fijas y explica cada resultado. No diagnostica:
        ayuda a decidir cuándo ajustar el entrenamiento o consultar a un profesional.
      </p>
      <button type="button" className="principal grande" onClick={() => setRegistro({})}>Registrar una molestia</button>
      <MolestiasDeHoy />
      <DomsTarjeta />

      {alertas.length === 0 && (
        <article className="tarjeta">
          <strong>{hayRegistros ? 'Ninguna zona en alerta' : 'Todavía no hay registros'}</strong>
          <p className="suave">
            {hayRegistros
              ? 'Sin molestias de importancia en tus registros recientes. Sigue registrando «Sin molestia» o lo que sientas: cada registro cuenta.'
              : 'Registra «Sin molestia» o una molestia al terminar cada ejercicio. Sin registros la app no puede decir cómo está cada zona, y no inventa nada.'}
          </p>
        </article>
      )}

      <details className="tarjeta" open={alertas.length > 0 || hayRegistros}>
        <summary>Mapa del semáforo</summary>
        <Cuerpo zonas={zonas} estados={estados} titulo="Semáforo por zona" />
        {leyendaSemaforo}
        <p className="suave">Las zonas sin registro reciente no se pintan: sin registro no es lo mismo que sin molestia.</p>
      </details>

      {alertas.length > 0 && (
        <>
          <h2>En alerta</h2>
          <ul className="lista-zonas">{alertas.map((r) => <FilaZona key={r.zonaId} r={r} zonas={zonas} ahora={lectura.ahora} onVer={setZonaId} />)}</ul>
        </>
      )}
      {enVerde.length > 0 && (
        <>
          <h2>Con registro reciente y en verde</h2>
          <ul className="lista-zonas">{enVerde.map((z) => <FilaZona key={z.id} r={semaforos.get(z.id)!} zonas={zonas} ahora={lectura.ahora} onVer={setZonaId} />)}</ul>
        </>
      )}
      <details className="tarjeta">
        <summary>Sin registro reciente ({sinRegistro.length})</summary>
        <p className="suave">«Sin registro» no significa «sin molestia»: significa que no hay datos de los últimos días. Toca una zona para registrar.</p>
        <ul className="lista-zonas">{sinRegistro.map((z) => <FilaZona key={z.id} r={semaforos.get(z.id)!} zonas={zonas} ahora={lectura.ahora} onVer={setZonaId} />)}</ul>
      </details>

      <ReglasUsadas lectura={lectura} />

      {seleccionada && (
        <ZonaHoja zona={seleccionada} resultado={semaforos.get(seleccionada.id)!} lectura={lectura} plan={plan}
          onRegistrar={(momento) => { setRegistro({ zonaId: seleccionada.id, momento }); }}
          onCerrar={() => setZonaId(null)} />
      )}
      {registro && (
        <MolestiaHoja sesionId={null} ejercicio={null} zonaInicial={registro.zonaId} momentoInicial={registro.momento} onCerrar={() => setRegistro(null)} />
      )}
    </section>
  );
}

function FilaZona({ r, zonas, ahora, onVer }: { r: ResultadoZona; zonas: Zona[]; ahora: Date; onVer: (id: string) => void }) {
  const primera = r.reglas[0]?.evidencias[0];
  return (
    <li>
      <button type="button" className={'fila-zona ' + r.estado.replace(' ', '-')} onClick={() => onVer(r.zonaId)}>
        <span className="fz-cab">
          <strong>{nombreDe(zonas, r.zonaId)}</strong>
          <Insignia estado={r.estado} />
        </span>
        <span className="suave">
          {primera ?? (r.ultimoRegistro ? `Último registro ${haceTexto(r.ultimoRegistro, ahora)}.` : 'Sin registros.')}
        </span>
        {r.heredado && <span className="suave">Viene de una zona relacionada.</span>}
      </button>
    </li>
  );
}

/** Detalle de una zona: qué dice el semáforo, por qué, qué hacer, lo registrado y la movilidad que se sugiere. */
function ZonaHoja({ zona, resultado, lectura, plan, onRegistrar, onCerrar }: {
  zona: Zona; resultado: ResultadoZona; lectura: LecturaSemaforo; plan: PlanDia[];
  onRegistrar: (momento?: Momento) => void; onCerrar: () => void;
}) {
  const [movilidadId, setMovilidadId] = useState<string | null>(null);
  const [quitando, setQuitando] = useState<string | null>(null);
  const [seguir, setSeguir] = useState<Molestia | null>(null);
  const alivio = useLiveQuery(() => leerAlivio(db).catch(() => null), []);
  const abierta = molestiasAbiertas(lectura.molestias, lectura.ahora).find((m) => m.zonaId === zona.id);
  const nombreDeId = (id: string) => lectura.movilidades.find((m) => m.id === id)?.nombre ?? lectura.ejercicios.find((e) => e.id === id)?.nombre ?? id;
  const registros = lectura.molestias
    .filter((m) => m.zonaId === zona.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const objetivos = resultado.estado === 'amarillo' ? [zona.id] : [];
  const movilidadBase = objetivos.length
    ? sugerirMovilidad({
      objetivos, movilidades: lectura.movilidades, aristas: lectura.aristas, zonas: lectura.zonas, semaforos: lectura.semaforos, reglas: lectura.reglas,
      categorias: ['movilidad', 'activación'],
    })
    : [];
  const movilidad = objetivos.length && alivio
    ? conLoQueTeAlivia({ sugerencias: movilidadBase, objetivos, resumen: alivio, movilidades: lectura.movilidades, zonas: lectura.zonas, semaforos: lectura.semaforos, max: 3 })
    : movilidadBase;
  const movilidadAbierta = lectura.movilidades.find((m) => m.id === movilidadId);

  // Ejercicios de la rutina que cargan esta zona, por día.
  const enRutina = plan
    .map((d) => ({
      dia: DIAS[d.dia],
      nombres: d.items
        .filter((i) => i.tipo === 'ejercicio' && lectura.ejercicios.find((e) => e.id === i.refId)?.zonasCargadas.includes(zona.id))
        .map((i) => i.nombre),
    }))
    .filter((d) => d.nombres.length);

  return (
    <Hoja titulo={zona.nombre} onCerrar={onCerrar}>
      <ExplicacionZona resultado={resultado} ahora={lectura.ahora} nombreZona={zona.nombre} />

      <div className="fila">
        {abierta && <button type="button" className="principal" onClick={() => setSeguir(abierta)}>¿Cómo va ahora?</button>}
        <button type="button" className="secundario" onClick={() => onRegistrar()}>Registrar aquí</button>
        <button type="button" className="secundario" onClick={() => onRegistrar('a la mañana siguiente')}>Cómo amaneció hoy</button>
      </div>

      {movilidad.length > 0 && (
        <>
          <h3>Movilidad que podría ayudar (máximo 3 por sesión)</h3>
          <ul className="lista">
            {movilidad.map((s) => (
              <li key={s.movilidad.id}>
                <button type="button" className="fila-btn secundario" onClick={() => setMovilidadId(s.movilidad.id)}>
                  <strong>{s.movilidad.nombre}</strong>
                  <span className="suave">{s.movilidad.duracion} · {s.razones.join('; ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {alivio && alivio.efectos.some((e) => e.zonaId === zona.id) && (
        <>
          <h3>Lo que te alivia aquí</h3>
          <LoQueTeAlivia resumen={alivio} zonas={lectura.zonas} zonaId={zona.id} movilidades={lectura.movilidades}
            onMovilidad={(m) => setMovilidadId(m.id)} />
        </>
      )}

      {enRutina.length > 0 && (
        <>
          <h3>Ejercicios de tu rutina que cargan esta zona</h3>
          <ul className="lista pequeña">
            {enRutina.map((d) => <li key={d.dia}><strong>{d.dia}:</strong> {d.nombres.join(', ')}</li>)}
          </ul>
          {resultado.estado === 'rojo' && <p className="suave">No se recomiendan mientras la zona siga en rojo.</p>}
          {resultado.estado === 'amarillo' && <p className="suave">Abre «⇄ Reemplazar» en cada uno para ver alternativas que no cargan esta zona.</p>}
        </>
      )}

      <h3>Registros de esta zona (últimos {DIAS_HISTORIAL} días)</h3>
      {registros.filter((m) => edadDias(m, lectura.ahora) <= DIAS_HISTORIAL).length === 0 ? (
        <p className="suave">Todavía no hay registros recientes.</p>
      ) : (
        <ul className="lista historial-molestias">
          {registros.filter((m) => edadDias(m, lectura.ahora) <= DIAS_HISTORIAL).map((m) => (
            <li key={m.id}>
              <span>
                {m.previaId ? '↳ ' : ''}{describirRegistro(m, lectura.ahora)}{(m.senales ?? []).length ? ` · señales: ${m.senales!.join(', ')}` : ''}
                {m.previaId && <span className="suave"> · {(m.trasHacer ?? []).length ? `tras ${(m.trasHacer ?? []).map(nombreDeId).join(', ')}` : 'sin hacer nada en particular'}</span>}
              </span>
              {quitando === m.id
                ? <button type="button" className="peligro-suave" onClick={() => void eliminarMolestia(db, m.id).then(() => setQuitando(null))}>Confirmar: quitar</button>
                : <button type="button" className="icono mini" aria-label="Quitar este registro" onClick={() => setQuitando(m.id)}>✕</button>}
            </li>
          ))}
        </ul>
      )}
      <p className="suave">Quita solo registros hechos por error: lo que quitas deja de contar para el semáforo.</p>

      {movilidadAbierta && <MovilidadHoja movilidad={movilidadAbierta} onCerrar={() => setMovilidadId(null)} />}
      {seguir && <SeguimientoHoja previa={seguir} onCerrar={() => setSeguir(null)} />}
    </Hoja>
  );
}

const edadDias = (m: Molestia, ahora: Date) => (ahora.getTime() - new Date(m.fecha).getTime()) / 86_400_000;

/** Las reglas tal como están en los datos: es lo que el semáforo aplica, ni más ni menos. */
function ReglasUsadas({ lectura }: { lectura: LecturaSemaforo }) {
  const reglas = reglasDeSemaforo(lectura.reglas);
  const orden = { rojo: 0, amarillo: 1, verde: 2, igual: 3 } as const;
  const ordenadas = [...reglas].sort((a, b) => orden[a.color] - orden[b.color]);
  return (
    <details className="tarjeta">
      <summary>Reglas que usa el semáforo ({reglas.length})</summary>
      <p className="suave">
        Las reglas son datos del catálogo, no código. Los umbrales y las ventanas de días son valores iniciales, pendientes de validación profesional;
        la fuente de cada regla está «por completar» y su estado es borrador.
      </p>
      <ul className="reglas-aplicadas">
        {ordenadas.map((r) => (
          <li key={r.id} className="regla-aplicada">
            <p>
              {r.color === 'igual' ? <Insignia estado="sin registro" texto="Igual que la otra zona" /> : <Insignia estado={r.color} texto={ETIQUETA_ESTADO[r.color]} />}
            </p>
            <p><strong>{describirCondicion(r.condicion)}</strong></p>
            <p>{r.regla.explicacion}</p>
            <p className="suave">Regla <code>{r.id}</code> · estado: {r.regla.estado} · confianza: {r.regla.confianza}{r.medidas.length ? ` · acciones: ${r.medidas.join('; ')}` : ''}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
