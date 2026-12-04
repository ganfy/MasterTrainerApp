import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { eliminarMolestia, registrarSinMolestia } from '../db/repo';
import type { Ejercicio, Molestia, Zona } from '../domain/types';
import { MolestiaHoja } from './MolestiaHoja';

/**
 * Molestias de un ejercicio dentro de una sesión, en una línea: «¿Molestia? No · Sí». «No» es el 0 explícito
 * (sin registro no es lo mismo que sin molestia) y se puede deshacer; «Sí» abre el registro completo.
 * `asegurarSesion` crea la sesión si todavía no existe. Con `pedir`, la línea se destaca: el ejercicio ya está hecho
 * y todavía no se anotó cómo fue.
 */
export function MolestiasEjercicio({ sesionId, ejercicio, zonas, asegurarSesion, pedir = false }: {
  sesionId: string | null; ejercicio: Ejercicio; zonas: Zona[]; asegurarSesion: () => Promise<string>; pedir?: boolean;
}) {
  const molestias = useLiveQuery(
    async () => (sesionId ? db.molestias.where('[sesionId+ejercicioId]').equals([sesionId, ejercicio.id]).toArray() : []),
    [sesionId, ejercicio.id], [] as Molestia[]);
  const [hoja, setHoja] = useState<string | null>(null);
  const nombreZona = (id: string) => zonas.find((z) => z.id === id)?.nombre ?? id;
  const conMolestia = molestias.filter((m) => m.intensidad > 0);
  const sinMolestia = molestias.filter((m) => m.intensidad === 0);
  const marcadoNo = sinMolestia.length > 0 && conMolestia.length === 0;

  async function alternarNo() {
    if (marcadoNo) {
      for (const m of sinMolestia) await eliminarMolestia(db, m.id);
      return;
    }
    await registrarSinMolestia(db, await asegurarSesion(), ejercicio.id);
  }

  return (
    <div className={'molestia-linea' + (pedir ? ' pide' : '')}>
      <span className="ml-pregunta">{pedir ? '¿Alguna molestia?' : 'Molestia'}</span>
      <div className="ml-botones">
        <button type="button" className={'chip mini' + (marcadoNo ? ' ok' : '')} aria-pressed={marcadoNo}
          aria-label={marcadoNo ? 'Sin molestia (toca para deshacer)' : 'Sin molestia'} onClick={() => void alternarNo()}>
          {marcadoNo ? '✓ No' : 'No'}
        </button>
        <button type="button" className="chip mini" onClick={() => void asegurarSesion().then(setHoja)}>Sí…</button>
      </div>
      {conMolestia.length > 0 && (
        <div className="ml-etiquetas">
          {conMolestia.map((m) => (
            <span key={m.id} className="etiqueta alerta">
              {nombreZona(m.zonaId)} {m.lado !== 'central' ? m.lado : ''} {m.intensidad}/10{m.cualidad ? ` · ${m.cualidad}` : ''}
              <button type="button" className="icono mini" aria-label="Quitar esta molestia" onClick={() => void eliminarMolestia(db, m.id)}>✕</button>
            </span>
          ))}
        </div>
      )}
      {hoja && <MolestiaHoja sesionId={hoja} ejercicio={ejercicio} onCerrar={() => setHoja(null)} />}
    </div>
  );
}
