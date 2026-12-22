import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { registrarMolestia } from '../db/repo';
import { CUALIDADES, INTENSIDADES, LARGO_CONTEXTO, MOMENTOS, SENALES_ALARMA } from '../domain/listas';
import type { Cualidad, Lado, Momento, Senal } from '../domain/listas';
import type { Ejercicio } from '../domain/types';
import { Chips, ChipsMultiples, Hoja } from './Chips';
import { ExplicacionZona, nombreDe, useSemaforo } from './Semaforo';

const ETIQUETA_LADO: Record<Lado, string> = { izquierdo: 'Izquierdo', derecho: 'Derecho', central: 'Ambos / central' };

interface Props {
  sesionId: string | null;
  ejercicio: Ejercicio | null;
  /** Zona ya elegida (al registrar desde el análisis de una zona). */
  zonaInicial?: string;
  /** Momento ya elegido (por ejemplo, «a la mañana siguiente» al revisar cómo amaneciste). */
  momentoInicial?: Momento;
  onCerrar: () => void;
}

/**
 * Registro en tres pasos (dónde, cuánto, de qué tipo) y, al guardar, el resultado del semáforo para esa zona.
 * Un 0 se guarda al instante: es evidencia de que no hubo molestia.
 */
export function MolestiaHoja({ sesionId, ejercicio, zonaInicial, momentoInicial, onCerrar }: Props) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], []);
  const [paso, setPaso] = useState<1 | 2 | 3 | 4>(1);
  const [zonaId, setZonaId] = useState<string | null>(zonaInicial ?? null);
  const [lado, setLado] = useState<Lado | null>(null);
  const [intensidad, setIntensidad] = useState<number | null>(null);
  const [cualidad, setCualidad] = useState<Cualidad | null>(null);
  const [momento, setMomento] = useState<Momento | null>(momentoInicial ?? null);
  const [senales, setSenales] = useState<Senal[]>([]);
  const [contexto, setContexto] = useState('');
  const [guardadaId, setGuardadaId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { lectura, error: errorSemaforo } = useSemaforo();

  const cargadas = ejercicio?.zonasCargadas ?? [];
  const ordenadas = [...zonas].sort((a, b) => Number(cargadas.includes(b.id)) - Number(cargadas.includes(a.id)) || a.nombre.localeCompare(b.nombre, 'es'));

  async function guardar(i: number) {
    try {
      const m = await registrarMolestia(db, {
        zonaId: zonaId!, lado: lado!, intensidad: i,
        cualidad: i > 0 ? cualidad : null, momento: i > 0 ? momento : null,
        sesionId, ejercicioId: ejercicio?.id ?? null, senales: i > 0 ? senales : [],
        contexto: i > 0 ? contexto : null,
      });
      if (i === 0) onCerrar();
      else { setGuardadaId(m.id); setPaso(4); }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function elegirIntensidad(i: number) {
    setIntensidad(i);
    if (i === 0) void guardar(0); // sin molestia: evidencia negativa, sin más pasos
    else setPaso(3);
  }

  const resultado = guardadaId && lectura?.molestias.some((m) => m.id === guardadaId) ? lectura.semaforos.get(zonaId!) : undefined;

  return (
    <Hoja titulo={paso === 4 ? 'Resultado del semáforo' : `Molestia · paso ${paso} de 3`} onCerrar={onCerrar}>
      {ejercicio && paso !== 4 && <p className="suave">Durante: {ejercicio.nombre}</p>}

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
          <h3>¿Qué estabas haciendo? (opcional)</h3>
          <input className="campo" value={contexto} maxLength={LARGO_CONTEXTO} aria-label="Qué estabas haciendo"
            placeholder={momento === 'fuera del entrenamiento' ? 'En el auto, de pie mucho rato…' : 'Opcional'}
            onChange={(e) => setContexto(e.target.value)} />
          <h3>¿Alguna señal de alarma? (si no hay, déjalo vacío)</h3>
          <ChipsMultiples nombre="Señales de alarma" opciones={SENALES_ALARMA} valores={senales} onCambiar={setSenales} />
          <div className="aviso" role="note">
            <strong>Intensidad {intensidad}/10.</strong> Al guardar verás el resultado del semáforo para esta zona y por qué sale así.
            Las señales de alarma cambian el resultado: marca las que apliquen.
          </div>
          <div className="fila">
            <button type="button" className="secundario" onClick={() => setPaso(2)}>Atrás</button>
            <button type="button" className="principal" disabled={!cualidad || !momento} onClick={() => void guardar(intensidad!)}>Guardar</button>
          </div>
        </>
      )}

      {paso === 4 && (
        <>
          <p className="suave">Guardado: {nombreDe(zonas, zonaId!)} {lado !== 'central' ? lado : ''} · {intensidad}/10{contexto.trim() ? ` · ${contexto.trim()}` : ''}.</p>
          {errorSemaforo && <p className="error" role="alert">No pude evaluar el semáforo: {errorSemaforo}. Ante cualquier señal de alarma, consulta a un profesional.</p>}
          {!errorSemaforo && !resultado && <p className="suave">Calculando…</p>}
          {resultado && lectura && <ExplicacionZona resultado={resultado} ahora={lectura.ahora} nombreZona={nombreDe(zonas, zonaId!)} />}
          <button type="button" className="principal" onClick={onCerrar}>Entendido</button>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  );
}
