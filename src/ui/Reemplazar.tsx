import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { gruposPrincipales, masSimilares, ordenarPorSimilitud, type Candidato } from '../domain/similitud';
import type { Ejercicio, Zona } from '../domain/types';
import { Chips, Hoja } from './Chips';
import { MusculosMini } from './Musculos';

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
const SIN_MOLESTIAS = new Map<string, number>();
const DIA_MS = 86_400_000;
/** Cuánto atrás se mira para avisar de una molestia reciente. */
const VENTANA_DIAS = 14;

const sinAcentos = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Zonas con molestia en las últimas dos semanas (intensidad 1 o más) y hace cuántos días fue la última. */
async function molestiasRecientes(): Promise<Map<string, number>> {
  const ahora = Date.now();
  const filas = await db.molestias.where('fecha').above(new Date(ahora - VENTANA_DIAS * DIA_MS).toISOString()).toArray();
  const r = new Map<string, number>();
  for (const f of filas) {
    if (f.intensidad < 1) continue;
    const dias = Math.max(0, Math.floor((ahora - new Date(f.fecha).getTime()) / DIA_MS));
    r.set(f.zonaId, Math.min(r.get(f.zonaId) ?? dias, dias));
  }
  return r;
}

function Fila({ c, ocupado, onElegir }: { c: Candidato; ocupado: boolean; onElegir: () => void }) {
  const e = c.ejercicio;
  return (
    <li>
      <button type="button" className="fila-reemplazo" disabled={ocupado} onClick={onElegir}>
        <MusculosMini primarios={e.musculosPrimarios} secundarios={e.musculosSecundarios} alto={56} ancho={64} decorativo />
        <span className="fr-texto">
          <span className="fr-cab">
            <strong>{e.nombre}</strong>
            {c.etiqueta && <span className={'parecido ' + (c.etiqueta === 'muy parecido' ? 'muy' : c.etiqueta === 'parecido' ? 'medio' : 'poco')}>{c.etiqueta}</span>}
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
  const catalogoLeido = useLiveQuery(() => db.ejercicios.toArray(), []);
  const zonasLeidas = useLiveQuery(() => db.zonas.toArray(), []);
  const molestiasLeidas = useLiveQuery(molestiasRecientes, []);
  const cargando = !catalogoLeido || !zonasLeidas || !molestiasLeidas;
  const catalogo = catalogoLeido ?? SIN_EJERCICIOS;
  const zonas = zonasLeidas ?? SIN_ZONAS;
  const molestias = molestiasLeidas ?? SIN_MOLESTIAS;
  const [alcance, setAlcance] = useState<Alcance>('hoy');
  const [q, setQ] = useState('');
  const [verTodos, setVerTodos] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todos = useMemo(
    () => ordenarPorSimilitud(base, catalogo, { excluir: [actual.id, ...excluirIds], molestias, zonas }),
    [base, actual.id, excluirIds, catalogo, molestias, zonas],
  );
  const primeros = useMemo(() => masSimilares(todos), [todos]);
  const enPrimeros = new Set(primeros.map((c) => c.ejercicio.id));
  const resto = todos.filter((c) => !enPrimeros.has(c.ejercicio.id));
  const buscando = q.trim() !== '';
  const encontrados = buscando
    ? todos.filter((c) => sinAcentos([c.ejercicio.nombre, c.ejercicio.patron, ...c.ejercicio.musculosPrimarios].join(' ')).includes(sinAcentos(q.trim())))
    : [];
  const grupos = gruposPrincipales(base);

  async function elegir(c: Candidato) {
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
          {encontrados.length ? lista(encontrados) : <p className="suave">No hay ejercicios que coincidan.</p>}
        </>
      ) : (
        <>
          <h3>Más parecidos</h3>
          {primeros.length ? lista(primeros) : <p className="suave">En el catálogo no hay otro ejercicio claramente parecido. Abajo ves todos, del más cercano al más lejano.</p>}
          {resto.length > 0 && (
            verTodos ? (
              <>
                <h3>Otros ejercicios</h3>
                {lista(resto)}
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
          su patrón de movimiento y las alternativas que el propio catálogo indica. No tiene en cuenta el equipo que tengas a mano ni lo que ya hiciste esta semana.
        </p>
        <p className="suave">
          Si registraste una molestia en las últimas dos semanas, un ejercicio que el catálogo contraindica en esa zona baja en la lista y lleva un aviso.
          Es una advertencia de las reglas, no un diagnóstico. Los datos del catálogo están en borrador, sin revisión profesional.
        </p>
      </details>
    </Hoja>
  );
}
