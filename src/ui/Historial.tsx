import { volumenSerie } from '../domain/carga';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { eliminarMolestia, eliminarSesion } from '../db/repo';
import { medidaDe, textoSerie } from '../db/semana';
import type { Ejercicio, Molestia, Movilidad, Serie, Sesion, Zona } from '../domain/types';

const fmtFecha = (f: string) =>
  new Date(`${f}T00:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'short' });

export function Historial() {
  const datos = useLiveQuery(async () => ({
    sesiones: (await db.sesiones.toArray()).sort((a, b) => b.inicio.localeCompare(a.inicio)),
    series: await db.series.toArray(),
    molestias: await db.molestias.toArray(),
    ejercicios: await db.ejercicios.toArray(),
    zonas: await db.zonas.toArray(),
    movilidades: await db.movilidades.toArray(),
  }), []);
  if (!datos) return <p className="suave">Cargando…</p>;
  const { sesiones, series, molestias, ejercicios, zonas, movilidades } = datos;
  const sueltas = molestias.filter((m) => m.sesionId === null).sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <section>
      <h1>Historial</h1>
      {sesiones.length === 0 && sueltas.length === 0 && <p className="suave">Todavía no hay sesiones registradas.</p>}
      {sesiones.map((s) => (
        <TarjetaSesion key={s.id} sesion={s}
          series={series.filter((x) => x.sesionId === s.id)}
          molestias={molestias.filter((m) => m.sesionId === s.id)}
          ejercicios={ejercicios} zonas={zonas} movilidades={movilidades} />
      ))}
      {sueltas.length > 0 && (
        <article className="tarjeta">
          <h2>Molestias fuera de sesión</h2>
          <ul className="lista">
            {sueltas.map((m) => (
              <li key={m.id} className="fila-split">
                <span>{new Date(m.fecha).toLocaleDateString('es')} · {descMolestia(m, zonas)}</span>
                <button type="button" className="icono" aria-label="Borrar molestia" onClick={() => void eliminarMolestia(db, m.id)}>✕</button>
              </li>
            ))}
          </ul>
        </article>
      )}
    </section>
  );
}

function descMolestia(m: Molestia, zonas: Zona[]) {
  const z = zonas.find((x) => x.id === m.zonaId)?.nombre ?? m.zonaId;
  const lado = m.lado !== 'central' ? ` ${m.lado}` : '';
  return m.intensidad === 0 ? `${z}${lado}: sin molestia` : `${z}${lado} ${m.intensidad}/10 · ${m.cualidad} · ${m.momento}${m.contexto ? ` · ${m.contexto}` : ''}`;
}

function TarjetaSesion({ sesion, series, molestias, ejercicios, zonas, movilidades }: {
  sesion: Sesion; series: Serie[]; molestias: Molestia[]; ejercicios: Ejercicio[]; zonas: Zona[]; movilidades: Movilidad[];
}) {
  const [confirmar, setConfirmar] = useState(false);
  const volumen = series.reduce((t, s) => t + volumenSerie(s), 0);
  return (
    <article className="tarjeta">
      <header className="tarjeta-cab">
        <h2>{fmtFecha(sesion.fecha)}</h2>
        <span className="suave">
          {sesion.fin === null ? 'En curso' : sesion.duracionMin !== null ? `${sesion.duracionMin} min` : 'Cerrada'}
          {sesion.rpeGlobal ? ` · RPE ${sesion.rpeGlobal}` : ''} · {series.length} series · {Math.round(volumen).toLocaleString('es')} kg de volumen
        </span>
      </header>
      {sesion.ejercicioIds.map((id) => {
        const e = ejercicios.find((x) => x.id === id);
        const ss = series.filter((x) => x.ejercicioId === id).sort((a, b) => a.orden - b.orden);
        const mm = molestias.filter((m) => m.ejercicioId === id);
        return (
          <div key={id} className="bloque">
            <strong>{e?.nombre ?? id}</strong>
            <div className="suave">{ss.length ? ss.map((s) => `${textoSerie(s, medidaDe(e))}${s.lado !== 'ambos' ? ` (${s.lado[0].toUpperCase()})` : ''}`).join(' · ') : 'Sin series'}</div>
            {mm.length > 0 && (
              <ul className="lista pequeña">{mm.map((m) => <li key={m.id}>{descMolestia(m, zonas)}</li>)}</ul>
            )}
            {mm.length === 0 && <div className="suave">Sin registro de molestia</div>}
          </div>
        );
      })}
      {(sesion.movilidadIds ?? []).length > 0 && (
        <div className="bloque">
          <strong>Movilidad</strong>
          <div className="suave">{(sesion.movilidadIds ?? []).map((id) => movilidades.find((m) => m.id === id)?.nombre ?? id).join(' · ')}</div>
        </div>
      )}
      {!confirmar ? (
        <button type="button" className="peligro-suave" onClick={() => setConfirmar(true)}>Borrar sesión</button>
      ) : (
        <button type="button" className="peligro" onClick={() => void eliminarSesion(db, sesion.id)}>Confirmar: borrar esta sesión</button>
      )}
    </article>
  );
}
