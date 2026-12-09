import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { alertasDe, estadoDeEjercicio, sugerirSustitutos, type SugerenciaEjercicio } from '../domain/semaforo';
import { etiquetaDe, gruposPrincipales, masSimilares, ordenarPorSimilitud, type Candidato } from '../domain/similitud';
import { personalizar } from '../domain/recomendaciones';
import { mismaFamilia } from '../domain/ejecuciones';
import { db } from '../db/db';
import { leerPatrones } from '../db/patrones';
import type { Ejercicio, Zona } from '../domain/types';
import { Chips, Hoja } from './Chips';
import { CrearEjercicioHoja } from './CrearEjercicio';
import { MusculosMini } from './Musculos';
import { nombreDe, useSemaforo } from './Semaforo';

export type Alcance = 'hoy' | 'rutina';

/** Textos del selector «dónde vale el cambio»; sin él, el cambio vale justo donde se está editando. */
export interface Alcances {
  hoy: string;
  rutina: string;
  ayudaHoy: string;
  ayudaRutina: string;
}

const SIN_EJERCICIOS: Ejercicio[] = [];
const SIN_ZONAS: Zona[] = [];
const DIA_MS = 86_400_000;
/** Cuánto atrás se mira para avisar de una molestia reciente. */
const VENTANA_DIAS = 14;

const sinAcentos = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const deSugerencia = (s: SugerenciaEjercicio): Candidato => ({
  ejercicio: s.ejercicio, puntaje: s.puntaje, etiqueta: etiquetaDe(s.puntaje), razones: s.razones, avisos: s.avisos, mismoGrupo: true, bloqueado: false,
});

function Fila({ c, ocupado, onElegir }: { c: Candidato; ocupado: boolean; onElegir: () => void }) {
  const e = c.ejercicio;
  return (
    <li>
      <button type="button" className={'fila-reemplazo' + (c.bloqueado ? ' bloqueado' : '')} disabled={ocupado || c.bloqueado} onClick={onElegir}>
        <MusculosMini primarios={e.musculosPrimarios} secundarios={e.musculosSecundarios} alto={56} ancho={64} decorativo />
        <span className="fr-texto">
          <span className="fr-cab">
            <strong>{e.nombre}</strong>
            {c.bloqueado
              ? <span className="insignia rojo"><span aria-hidden="true">■</span> No recomendado ahora</span>
              : c.etiqueta && <span className={'parecido ' + (c.etiqueta === 'muy parecido' ? 'muy' : c.etiqueta === 'parecido' ? 'medio' : 'poco')}>{c.etiqueta}</span>}
          </span>
          <span className="suave">{e.patron} · {e.tipoCarga}{e.unilateral ? ' · un lado a la vez' : ''}</span>
          {c.razones.length > 0 && <span className="fr-razones">{c.razones.slice(0, 3).join(' · ')}</span>}
          {c.avisos.map((a) => <span key={a} className="fr-aviso">{a}</span>)}
        </span>
      </button>
    </li>
  );
}

/**
 * Elegir otro ejercicio para una línea. Al abrir ofrece primero los más parecidos a `base` (mismo grupo muscular,
 * mismo patrón, alternativas que indica el catálogo); debajo, el resto del catálogo en el mismo orden y un buscador.
 */
export function ReemplazarHoja({ base, actual, excluirIds, alcances, onElegir, onCerrar }: {
  /** Ejercicio con el que se compara: el de la rutina. */
  base: Ejercicio;
  /** El que está puesto ahora (no se ofrece). Si no es el de la rutina, se avisa. */
  actual: Ejercicio;
  /** Ejercicios que ya están ese día y no se pueden repetir. */
  excluirIds: string[];
  alcances?: Alcances;
  onElegir: (nuevo: Ejercicio, alcance: Alcance | null) => Promise<void> | void;
  onCerrar: () => void;
}) {
  // Sin valor inicial: mientras se leen los datos se muestra «Cargando…» en vez de una lista vacía engañosa.
  const { lectura, error: errorSemaforo } = useSemaforo();
  // Historial y patrones para personalizar el orden; si no se pueden leer, queda el orden por parecido.
  const personal = useLiveQuery(() => leerPatrones(db).catch(() => null), []);
  const cargando = !lectura && !errorSemaforo;
  const catalogo = lectura?.ejercicios ?? SIN_EJERCICIOS;
  const zonas = lectura?.zonas ?? SIN_ZONAS;
  const alertas = useMemo(() => (lectura ? alertasDe(lectura.semaforos) : undefined), [lectura]);
  // Zonas con molestia (intensidad 1 o más) en las últimas dos semanas y hace cuántos días fue la última.
  const molestias = useMemo(() => {
    const r = new Map<string, number>();
    if (!lectura) return r;
    for (const f of lectura.molestias) {
      const edad = lectura.ahora.getTime() - new Date(f.fecha).getTime();
      if (f.intensidad < 1 || edad > VENTANA_DIAS * DIA_MS) continue;
      const dias = Math.max(0, Math.floor(edad / DIA_MS));
      r.set(f.zonaId, Math.min(r.get(f.zonaId) ?? dias, dias));
    }
    return r;
  }, [lectura]);
  const [alcance, setAlcance] = useState<Alcance>('hoy');
  const [q, setQ] = useState('');
  const [verTodos, setVerTodos] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);

  const todos: Candidato[] = useMemo(() => {
    const parecidos = ordenarPorSimilitud(base, catalogo, { excluir: [actual.id, ...excluirIds], molestias, zonas, alertas });
    if (!personal || !lectura) return parecidos;
    return personalizar(base, parecidos, {
      reglas: lectura.reglas, ejercicios: catalogo, zonas, sesiones: personal.sesiones, series: personal.series,
      molestias: lectura.molestias, patrones: personal.resumen.patrones, ahora: lectura.ahora,
    });
  }, [base, actual.id, excluirIds, catalogo, molestias, zonas, alertas, personal, lectura]);

  // Si el ejercicio de ahora carga una zona en alerta, primero van las alternativas que no la cargan (pasos de la especificación).
  const paraMolestia = useMemo(() => {
    if (!lectura || errorSemaforo) return [];
    const carga = estadoDeEjercicio(actual, lectura.semaforos).zonas;
    const porId = new Map<string, SugerenciaEjercicio>();
    for (const z of carga) {
      for (const sug of sugerirSustitutos({
        ejercicio: actual, zonaId: z.zonaId, catalogo, zonas, molestias: lectura.molestias,
        semaforos: lectura.semaforos, reglas: lectura.reglas, excluir: [actual.id, ...excluirIds],
      })) if (!porId.has(sug.ejercicio.id)) porId.set(sug.ejercicio.id, sug);
    }
    return [...porId.values()].sort((a, b) => b.puntaje - a.puntaje).slice(0, 3).map(deSugerencia);
  }, [lectura, errorSemaforo, actual, catalogo, zonas, excluirIds]);
  const zonasEnAlertaDelActual = lectura ? estadoDeEjercicio(actual, lectura.semaforos).zonas : [];

  // Otras ejecuciones del mismo ejercicio (otro equipo): primero, por si en este gimnasio no está la máquina.
  const ejecuciones = useMemo(() => todos.filter((c) => (mismaFamilia(c.ejercicio, base) || mismaFamilia(c.ejercicio, actual))
    && !paraMolestia.some((p) => p.ejercicio.id === c.ejercicio.id)), [todos, base, actual, paraMolestia]);
  const primeros = useMemo(() => masSimilares(todos).filter((c) => !paraMolestia.some((p) => p.ejercicio.id === c.ejercicio.id)
    && !ejecuciones.some((x) => x.ejercicio.id === c.ejercicio.id)), [todos, paraMolestia, ejecuciones]);
  const enPrimeros = new Set([...primeros, ...paraMolestia, ...ejecuciones].map((c) => c.ejercicio.id));
  const resto = todos.filter((c) => !enPrimeros.has(c.ejercicio.id));
  const restoElegible = resto.filter((c) => !c.bloqueado);
  const restoBloqueado = resto.filter((c) => c.bloqueado);
  const buscando = q.trim() !== '';
  const encontrados = buscando
    ? todos.filter((c) => sinAcentos([c.ejercicio.nombre, c.ejercicio.patron, ...c.ejercicio.musculosPrimarios].join(' ')).includes(sinAcentos(q.trim())))
    : [];
  const grupos = gruposPrincipales(base);

  async function elegir(c: Pick<Candidato, 'ejercicio'>) {
    setOcupado(true);
    setError(null);
    try {
      await onElegir(c.ejercicio, alcances ? alcance : null);
    } catch (e) {
      setError((e as Error).message);
      setOcupado(false);
    }
  }

  const lista = (xs: Candidato[]) => (
    <ul className="lista-reemplazo">
      {xs.map((c) => <Fila key={c.ejercicio.id} c={c} ocupado={ocupado} onElegir={() => void elegir(c)} />)}
    </ul>
  );

  return (
    <Hoja titulo="Reemplazar ejercicio" onCerrar={onCerrar}>
      <div className="reemplazo-origen">
        <MusculosMini primarios={base.musculosPrimarios} secundarios={base.musculosSecundarios} alto={64} ancho={72} />
        <div className="fr-texto">
          <strong>{base.nombre}</strong>
          <span className="suave">Grupo muscular: {grupos.join(' y ')}</span>
          <span className="suave">Principal: {base.musculosPrimarios.join(', ') || 'sin datos'}</span>
        </div>
      </div>
      {actual.id !== base.id && <p className="suave">Ahora haces «{actual.nombre}» en su lugar. Los parecidos se calculan con el de la rutina.</p>}
      {errorSemaforo && (
        <p className="aviso-rojo" role="alert">No pude evaluar el semáforo ({errorSemaforo}): esta lista no tiene en cuenta tus molestias. Ante una señal de alarma, consulta a un profesional.</p>
      )}

      {alcances && (
        <>
          <h3>¿Dónde vale el cambio?</h3>
          <Chips nombre="Dónde vale el cambio" opciones={['hoy', 'rutina'] as const} valor={alcance} onElegir={setAlcance}
            etiqueta={(a) => alcances[a]} />
          <p className="suave">{alcance === 'hoy' ? alcances.ayudaHoy : alcances.ayudaRutina}</p>
        </>
      )}

      <input className="campo" type="search" placeholder="Buscar por nombre, músculo o patrón" value={q}
        onChange={(e) => setQ(e.target.value)} aria-label="Buscar ejercicio" />
      {error && <p className="error" role="alert">{error}</p>}

      {cargando ? (
        <p className="suave">Cargando…</p>
      ) : buscando ? (
        <>
          <h3>Resultados</h3>
          {encontrados.length ? lista(encontrados) : <p className="suave">No está en el catálogo.</p>}
          <button type="button" className="secundario crear-ej" onClick={() => setCreando(true)}>＋ Crear «{q.trim()}»</button>
        </>
      ) : (
        <>
          {paraMolestia.length === 0 && zonasEnAlertaDelActual.length > 0 && !errorSemaforo && (
            <div className="aviso" role="note">
              <strong>«{actual.nombre}» carga {zonasEnAlertaDelActual.map((z) => `${nombreDe(zonas, z.zonaId).toLowerCase()} (${z.estado})`).join(', ')}.</strong>{' '}
              En el catálogo no hay un sustituto ni una versión más suave que evite esa zona (o que ya la haya tolerado con registros limpios).
              Puedes reducir la carga o el volumen, hacer antes movilidad, o elegir abajo uno del mismo grupo: los que cargan la zona llevan aviso.
            </div>
          )}
          {paraMolestia.length > 0 && (
            <>
              <h3>Alternativas para tu molestia</h3>
              <p className="suave">
                «{actual.nombre}» carga {zonasEnAlertaDelActual.map((z) => `${nombreDe(zonas, z.zonaId).toLowerCase()} (${z.estado})`).join(', ')}.
                Estas son sus versiones más suaves y sustitutos del catálogo que no cargan esa zona, o que ya la toleraron con registros limpios.
              </p>
              {lista(paraMolestia)}
            </>
          )}
          {ejecuciones.length > 0 && (
            <>
              <h3>Otras ejecuciones</h3>
              <p className="suave">El mismo ejercicio con otro equipo. Cada una lleva su propio historial de pesos.</p>
              {lista(ejecuciones)}
            </>
          )}
          <h3>Más parecidos</h3>
          {primeros.length ? lista(primeros) : <p className="suave">En el catálogo no hay otro ejercicio claramente parecido. Abajo ves todos, del más cercano al más lejano.</p>}
          {resto.length > 0 && (
            verTodos ? (
              <>
                {restoElegible.length > 0 && (
                  <>
                    <h3>Otros ejercicios</h3>
                    {lista(restoElegible)}
                  </>
                )}
                {restoBloqueado.length > 0 && (
                  <>
                    <h3>No recomendados ahora</h3>
                    <p className="suave">Cargan una zona en rojo. No se pueden elegir mientras siga así; consulta a un profesional.</p>
                    {lista(restoBloqueado)}
                  </>
                )}
              </>
            ) : (
              <button type="button" className="secundario" onClick={() => setVerTodos(true)}>Ver los {resto.length} ejercicios restantes</button>
            )
          )}
        </>
      )}

      <details className="detalle">
        <summary>Cómo se ordena</summary>
        <p className="suave">
          Se compara lo que trabaja cada ejercicio del catálogo: sus músculos (los principales pesan más que los secundarios), su grupo muscular,
          su patrón de movimiento y las alternativas que el propio catálogo indica. Ese parecido manda; después se ajusta un poco con tus registros de las últimas 8 semanas: sube lo que ya haces y lo que se hace con equipo que ya usas; si el ejercicio que cambias coincide con molestias en una zona (ver «Patrones»), sube lo que no la carga o la tolera con sesiones sin molestia; y baja lo que en tus registros coincide con molestias. Cada ajuste aparece como motivo o aviso.
        </p>
        <p className="suave">
          Si registraste una molestia en las últimas dos semanas, un ejercicio que el catálogo contraindica en esa zona baja en la lista y lleva un aviso.
          Con el semáforo, un ejercicio que carga una zona en amarillo baja y avisa; uno que carga una zona en rojo no se recomienda y va al final, sin poder elegirse.
          Las alternativas para tu molestia salen de los sustitutos y regresiones que el catálogo indica para el ejercicio de ahora: se quitan los que cargan la zona
          (salvo que ya la hayan tolerado con al menos cinco registros sin pasar de 3/10), y se ordenan por parecido de movimiento y, si empatan, por historial sin molestia.
          Es una advertencia de las reglas, no un diagnóstico. Los datos del catálogo están en borrador, sin revisión profesional.
        </p>
      </details>
      {creando && (
        <CrearEjercicioHoja nombreInicial={q.trim()} ejecucionDe={base} onCerrar={() => setCreando(false)}
          onListo={(e) => { setCreando(false); void elegir({ ejercicio: e }); }} />
      )}
    </Hoja>
  );
}
