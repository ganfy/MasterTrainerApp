import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { registrarMolestia } from '../db/repo';
import { CUALIDADES, INTENSIDADES, MOMENTOS } from '../domain/listas';
import type { Cualidad, Lado, Momento } from '../domain/listas';
import type { Ejercicio } from '../domain/types';
import { Chips, Hoja } from './Chips';

const ETIQUETA_LADO: Record<Lado, string> = { izquierdo: 'Izquierdo', derecho: 'Derecho', central: 'Ambos / central' };

interface Props {
  sesionId: string | null;
  ejercicio: Ejercicio | null;
  onCerrar: () => void;
}

/** Registro en tres pasos: dónde, cuánto, de qué tipo. Un 0 se guarda al instante. */
export function MolestiaHoja({ sesionId, ejercicio, onCerrar }: Props) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], []);
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [zonaId, setZonaId] = useState<string | null>(null);
  const [lado, setLado] = useState<Lado | null>(null);
  const [intensidad, setIntensidad] = useState<number | null>(null);
  const [cualidad, setCualidad] = useState<Cualidad | null>(null);
  const [momento, setMomento] = useState<Momento | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargadas = ejercicio?.zonasCargadas ?? [];
  const ordenadas = [...zonas].sort((a, b) => Number(cargadas.includes(b.id)) - Number(cargadas.includes(a.id)) || a.nombre.localeCompare(b.nombre, 'es'));

  async function guardar(i: number) {
    try {
      await registrarMolestia(db, {
        zonaId: zonaId!, lado: lado!, intensidad: i,
        cualidad: i > 0 ? cualidad : null, momento: i > 0 ? momento : null,
        sesionId, ejercicioId: ejercicio?.id ?? null,
      });
      onCerrar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function elegirIntensidad(i: number) {
    setIntensidad(i);
    if (i === 0) void guardar(0); // sin molestia: evidencia negativa, sin más pasos
    else setPaso(3);
  }

  return (
    <Hoja titulo={`Molestia · paso ${paso} de 3`} onCerrar={onCerrar}>
      {ejercicio && <p className="suave">Durante: {ejercicio.nombre}</p>}

      {paso === 1 && (
        <>
          <h3>¿Dónde?</h3>
          <Chips nombre="Zona" opciones={ordenadas.map((z) => z.id)} valor={zonaId} onElegir={setZonaId}
            etiqueta={(id) => (zonas.find((z) => z.id === id)?.nombre ?? id) + (cargadas.includes(id) ? ' ★' : '')} />
          {cargadas.length > 0 && <p className="suave">★ = zona que carga este ejercicio</p>}
          <h3>¿Qué lado?</h3>
          <Chips nombre="Lado" opciones={['izquierdo', 'derecho', 'central'] as const} valor={lado} onElegir={setLado}
            etiqueta={(l) => ETIQUETA_LADO[l]} />
          <button type="button" className="principal" disabled={!zonaId || !lado} onClick={() => setPaso(2)}>Siguiente</button>
        </>
      )}

      {paso === 2 && (
        <>
          <h3>¿Cuánta molestia? (0 = ninguna)</h3>
          <Chips nombre="Intensidad" opciones={INTENSIDADES} valor={intensidad} onElegir={elegirIntensidad} />
          <button type="button" className="secundario" onClick={() => setPaso(1)}>Atrás</button>
        </>
      )}

      {paso === 3 && (
        <>
          <h3>¿Cómo se siente?</h3>
          <Chips nombre="Cualidad" opciones={CUALIDADES} valor={cualidad} onElegir={setCualidad} />
          <h3>¿Cuándo aparece?</h3>
          <Chips nombre="Momento" opciones={MOMENTOS} valor={momento} onElegir={setMomento} />
          <div className="aviso" role="note">
            <strong>Intensidad {intensidad}/10.</strong> El semáforo de seguridad todavía no está activo en esta versión.
            {(intensidad ?? 0) >= 7
              ? ' Con una molestia así de fuerte, evita cargar esa zona y consulta a un profesional.'
              : ' Si hay hormigueo que irradia, dolor en reposo o por la noche, o un golpe reciente, consulta a un profesional.'}
          </div>
          <div className="fila">
            <button type="button" className="secundario" onClick={() => setPaso(2)}>Atrás</button>
            <button type="button" className="principal" disabled={!cualidad || !momento} onClick={() => void guardar(intensidad!)}>Guardar</button>
          </div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  );
}
