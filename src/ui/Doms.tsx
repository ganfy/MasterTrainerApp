import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { guardarDoms, quitarDoms, sinDomsEnElResto } from '../db/doms';
import { fechaLocal } from '../db/repo';
import { GRUPOS_DOMS, INTENSIDADES, type GrupoDoms } from '../domain/listas';
import type { Doms } from '../domain/types';
import { Chips } from './Chips';

const SIN_DOMS: Doms[] = [];
const DIAS_HISTORIAL = 14;

const textoDia = (filas: Doms[]) => {
  const con = filas.filter((d) => d.intensidad > 0).sort((a, b) => b.intensidad - a.intensidad);
  if (con.length) return con.map((d) => `${d.grupo} ${d.intensidad}/10`).join(' · ');
  return filas.length === GRUPOS_DOMS.length ? 'sin DOMS' : `sin DOMS en ${filas.map((d) => d.grupo).join(', ')}`;
};

/** Seguimiento del DOMS (agujetas) por grupo muscular. No pasa por el semáforo ni limita ejercicios. */
export function DomsTarjeta() {
  const hoy = fechaLocal();
  const filas = useLiveQuery(() => db.doms.toArray(), [], SIN_DOMS);
  const [grupo, setGrupo] = useState<GrupoDoms | null>(null);
  const [error, setError] = useState<string | null>(null);
  const deHoy = filas.filter((d) => d.fecha === hoy);
  const actual = deHoy.find((d) => d.grupo === grupo);
  const fechas = [...new Set(filas.map((d) => d.fecha))].filter((f) => f < hoy).sort().reverse().slice(0, DIAS_HISTORIAL);
  const intentar = (p: Promise<unknown>) => void p.then(() => setError(null), (e: Error) => setError(e.message));

  return (
    <details className="tarjeta">
      <summary>DOMS (agujetas){deHoy.length ? ` · hoy: ${textoDia(deHoy)}` : ''}</summary>
      <p className="suave">
        Solo para seguimiento: no cambia el semáforo ni limita ejercicios. Si el dolor está en una articulación, es punzante
        o no baja en unos días, regístralo como molestia.
      </p>
      <Chips nombre="Grupo muscular con DOMS" opciones={GRUPOS_DOMS} valor={grupo} onElegir={setGrupo}
        etiqueta={(g) => { const d = deHoy.find((x) => x.grupo === g); return d ? `${g} · ${d.intensidad}` : g; }} />
      {grupo && (
        <>
          <h3>¿Cuánto DOMS en {grupo} hoy? (0 = nada)</h3>
          <Chips nombre="Intensidad del DOMS" opciones={INTENSIDADES} valor={actual?.intensidad ?? null}
            onElegir={(i) => intentar(guardarDoms(db, hoy, grupo, i))} />
          {actual && <button type="button" className="secundario" onClick={() => intentar(quitarDoms(db, actual.id))}>Quitar este registro</button>}
        </>
      )}
      {deHoy.length < GRUPOS_DOMS.length && (
        <button type="button" className="secundario" onClick={() => intentar(sinDomsEnElResto(db, hoy))}>
          {deHoy.length ? 'Sin DOMS en el resto' : 'Hoy no tengo DOMS'}
        </button>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {fechas.length > 0 && (
        <>
          <h3>Días anteriores</h3>
          <ul className="lista pequeña">
            {fechas.map((f) => (
              <li key={f}>
                <strong>{new Date(`${f}T00:00:00`).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })}:</strong>{' '}
                {textoDia(filas.filter((d) => d.fecha === f))}
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}
