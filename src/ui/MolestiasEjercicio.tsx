import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { eliminarMolestia, registrarSinMolestia } from '../db/repo';
import type { Ejercicio, Molestia, Zona } from '../domain/types';
import { MolestiaHoja } from './MolestiaHoja';

/**
 * Molestias de un ejercicio dentro de una sesión: lo registrado y los dos atajos
 * («Sin molestia» y «Registrar molestia»). `asegurarSesion` crea la sesión si todavía no existe.
 */
export function MolestiasEjercicio({ sesionId, ejercicio, zonas, asegurarSesion }: {
  sesionId: string | null; ejercicio: Ejercicio; zonas: Zona[]; asegurarSesion: () => Promise<string>;
}) {
  const molestias = useLiveQuery(
    async () => (sesionId ? db.molestias.where('[sesionId+ejercicioId]').equals([sesionId, ejercicio.id]).toArray() : []),
    [sesionId, ejercicio.id], [] as Molestia[]);
  const [hoja, setHoja] = useState<string | null>(null);
  const nombreZona = (id: string) => zonas.find((z) => z.id === id)?.nombre ?? id;
  const conMolestia = molestias.filter((m) => m.intensidad > 0);
  const sinMolestia = molestias.filter((m) => m.intensidad === 0);

  return (
    <div className="molestia-zona">
      {conMolestia.map((m) => (
        <span key={m.id} className="etiqueta alerta">
          {nombreZona(m.zonaId)} {m.lado !== 'central' ? m.lado : ''} {m.intensidad}/10 · {m.cualidad}
          <button type="button" className="icono mini" aria-label="Quitar esta molestia" onClick={() => void eliminarMolestia(db, m.id)}>✕</button>
        </span>
      ))}
      {sinMolestia.length > 0 && (
        <span className="etiqueta ok">✓ Sin molestia: {sinMolestia.map((m) => nombreZona(m.zonaId)).join(', ')}</span>
      )}
      <div className="fila">
        <button type="button" className="secundario" onClick={() => void asegurarSesion().then((id) => registrarSinMolestia(db, id, ejercicio.id))}>✓ Sin molestia</button>
        <button type="button" className="secundario" onClick={() => void asegurarSesion().then(setHoja)}>Registrar molestia</button>
      </div>
      {hoja && <MolestiaHoja sesionId={hoja} ejercicio={ejercicio} onCerrar={() => setHoja(null)} />}
    </div>
  );
}
