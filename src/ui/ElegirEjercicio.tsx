import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { GRUPOS_EJERCICIO, esPropio, gruposDe, sinAcentos, type GrupoEjercicio } from '../db/ejerciciosPropios';
import { grupoDe } from '../domain/similitud';
import type { Ejercicio } from '../domain/types';
import { Hoja } from './Chips';
import { CrearEjercicioHoja, etiquetaGrupo } from './CrearEjercicio';
import { MusculosMini } from './Musculos';

/** Texto en el que busca el buscador: nombre, músculos, grupo y patrón, sin acentos. */
const textoDe = (e: Ejercicio) => sinAcentos([e.nombre, e.patron, ...e.musculosPrimarios, ...e.musculosPrimarios.map(grupoDe)].join(' '));

function FilaEjercicio({ e, onElegir, onEditar }: { e: Ejercicio; onElegir: () => void; onEditar?: () => void }) {
  return (
    <li className="fila-elegir">
      <button type="button" className="fila-reemplazo" onClick={onElegir}>
        <MusculosMini primarios={e.musculosPrimarios} secundarios={e.musculosSecundarios} alto={44} ancho={50} decorativo />
        <span className="fr-texto">
          <strong>{e.nombre}</strong>
          <span className="suave">{gruposDe(e.musculosPrimarios).map(etiquetaGrupo).join(' · ') || e.patron}{e.unilateral ? ' · por lado' : ''}{e.medida === 'segundos' ? ' · en segundos' : ''}</span>
        </span>
      </button>
      {onEditar && <button type="button" className="icono" aria-label={`Editar ${e.nombre}`} onClick={onEditar}>✎</button>}
    </li>
  );
}

/**
 * Elegir un ejercicio: buscador (nombre, músculo o grupo, sin acentos), filtro por grupo y, si no está, crearlo ahí
 * mismo con el nombre que se buscó. Los ejercicios propios van primero y se pueden editar.
 */
export function ElegirEjercicioHoja({ titulo = 'Añadir ejercicio', ayuda, excluirIds = [], onElegir, onCerrar }: {
  titulo?: string;
  ayuda?: string;
  excluirIds?: string[];
  onElegir: (e: Ejercicio) => Promise<void> | void;
  onCerrar: () => void;
}) {
  const catalogo = useLiveQuery(() => db.ejercicios.toArray(), []);
  const [q, setQ] = useState('');
  const [grupo, setGrupo] = useState<GrupoEjercicio | null>(null);
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<Ejercicio | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibles = useMemo(() => {
    const excluir = new Set(excluirIds);
    const t = sinAcentos(q);
    return (catalogo ?? [])
      .filter((e) => !excluir.has(e.id))
      .filter((e) => !grupo || e.musculosPrimarios.some((m) => grupoDe(m) === grupo))
      .filter((e) => !t || t.split(/\s+/).every((p) => textoDe(e).includes(p)))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [catalogo, excluirIds, q, grupo]);
  const propios = visibles.filter(esPropio);
  const generales = visibles.filter((e) => !esPropio(e));

  async function elegir(e: Ejercicio) {
    setError(null);
    try { await onElegir(e); } catch (err) { setError((err as Error).message); }
  }

  const crear = (
    <button type="button" className="secundario crear-ej" onClick={() => setCreando(true)}>
      ＋ {q.trim() ? `Crear «${q.trim()}»` : 'Crear un ejercicio nuevo'}
    </button>
  );

  return (
    <Hoja titulo={titulo} onCerrar={onCerrar}>
      {ayuda && <p className="suave">{ayuda}</p>}
      <input className="campo" type="search" placeholder="Buscar: rueda, glúteo, remo…" value={q} autoFocus
        onChange={(e) => setQ(e.target.value)} aria-label="Buscar ejercicio" />
      <div className="chips chips-desliza" role="radiogroup" aria-label="Filtrar por grupo">
        <button type="button" role="radio" aria-checked={grupo === null} className={'chip' + (grupo === null ? ' on' : '')} onClick={() => setGrupo(null)}>Todos</button>
        {GRUPOS_EJERCICIO.map((g) => (
          <button key={g} type="button" role="radio" aria-checked={grupo === g} className={'chip' + (grupo === g ? ' on' : '')}
            onClick={() => setGrupo(grupo === g ? null : g)}>{etiquetaGrupo(g)}</button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {!catalogo ? <p className="suave">Cargando…</p> : (
        <>
          {propios.length > 0 && (
            <>
              <h3>Tus ejercicios</h3>
              <ul className="lista-reemplazo">
                {propios.map((e) => <FilaEjercicio key={e.id} e={e} onElegir={() => void elegir(e)} onEditar={() => setEditando(e)} />)}
              </ul>
            </>
          )}
          {propios.length > 0 && generales.length > 0 && <h3>Catálogo</h3>}
          {visibles.length === 0 && <p className="suave">No está en el catálogo. Puedes crearlo: tarda menos de un minuto.</p>}
          {visibles.length === 0 && crear}
          <ul className="lista-reemplazo">
            {generales.map((e) => <FilaEjercicio key={e.id} e={e} onElegir={() => void elegir(e)} />)}
          </ul>
          {visibles.length > 0 && (
            <>
              <p className="suave">¿No está el que buscas?</p>
              {crear}
            </>
          )}
        </>
      )}

      {creando && (
        <CrearEjercicioHoja nombreInicial={q.trim()} onCerrar={() => setCreando(false)}
          onListo={(e) => { setCreando(false); void elegir(e); }} />
      )}
      {editando && <CrearEjercicioHoja editar={editando} onCerrar={() => setEditando(null)} onListo={() => setEditando(null)} />}
    </Hoja>
  );
}
