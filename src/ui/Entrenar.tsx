import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  agregarEjercicio, agregarSerie, eliminarMolestia, eliminarSerie, eliminarSesion,
  finalizarSesion, iniciarSesion, registrarSinMolestia, ultimaSerie,
} from '../db/repo';
import type { LadoSerie } from '../domain/listas';
import type { Ejercicio, Molestia, Serie, Sesion, Zona } from '../domain/types';
import { Chips, Hoja } from './Chips';
import { MolestiaHoja } from './MolestiaHoja';

export function Entrenar() {
  const sesion = useLiveQuery(async () => (await db.sesiones.filter((s) => s.fin === null).first()) ?? null, [], undefined);
  const [molestiaSuelta, setMolestiaSuelta] = useState(false);

  if (sesion === undefined) return <p className="suave">Cargando…</p>;

  return (
    <section>
      {sesion === null ? (
        <div className="vacio">
          <h1>Entrenar</h1>
          <p>Empieza una sesión, agrega los ejercicios que vas a hacer y registra cada serie.</p>
          <button type="button" className="principal grande" onClick={() => void iniciarSesion(db)}>Iniciar sesión</button>
          <button type="button" className="secundario" onClick={() => setMolestiaSuelta(true)}>Registrar una molestia fuera de sesión</button>
        </div>
      ) : (
        <SesionActiva sesion={sesion} />
      )}
      {molestiaSuelta && <MolestiaHoja sesionId={null} ejercicio={null} onCerrar={() => setMolestiaSuelta(false)} />}
    </section>
  );
}

function SesionActiva({ sesion }: { sesion: Sesion }) {
  const catalogo = useLiveQuery(() => db.ejercicios.toArray(), [], [] as Ejercicio[]);
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], [] as Zona[]);
  const [eligiendo, setEligiendo] = useState(false);
  const [terminando, setTerminando] = useState(false);

  const ejercicios = sesion.ejercicioIds
    .map((id) => catalogo.find((e) => e.id === id))
    .filter((e): e is Ejercicio => !!e);

  return (
    <>
      <h1>Sesión de hoy</h1>
      <p className="suave">Iniciada a las {new Date(sesion.inicio).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</p>

      {ejercicios.map((e) => (
        <TarjetaEjercicio key={e.id} sesion={sesion} ejercicio={e} zonas={zonas} />
      ))}

      <button type="button" className="secundario grande" onClick={() => setEligiendo(true)}>＋ Agregar ejercicio</button>
      <button type="button" className="principal grande" onClick={() => setTerminando(true)}>Terminar sesión</button>

      {eligiendo && (
        <SelectorEjercicio
          catalogo={catalogo.filter((e) => !sesion.ejercicioIds.includes(e.id))}
          onCerrar={() => setEligiendo(false)}
          onElegir={(e) => { void agregarEjercicio(db, sesion.id, e.id); setEligiendo(false); }}
        />
      )}
      {terminando && <TerminarHoja sesion={sesion} onCerrar={() => setTerminando(false)} />}
    </>
  );
}

function SelectorEjercicio({ catalogo, onElegir, onCerrar }: { catalogo: Ejercicio[]; onElegir: (e: Ejercicio) => void; onCerrar: () => void }) {
  const [q, setQ] = useState('');
  const filtrados = catalogo
    .filter((e) => e.nombre.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return (
    <Hoja titulo="Agregar ejercicio" onCerrar={onCerrar}>
      <input className="campo" type="search" placeholder="Buscar ejercicio" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar ejercicio" />
      <ul className="lista">
        {filtrados.map((e) => (
          <li key={e.id}>
            <button type="button" className="fila-btn" onClick={() => onElegir(e)}>
              <strong>{e.nombre}</strong>
              <span className="suave">{e.patron}</span>
            </button>
          </li>
        ))}
        {filtrados.length === 0 && <li className="suave">No hay ejercicios que coincidan.</li>}
      </ul>
    </Hoja>
  );
}

function TerminarHoja({ sesion, onCerrar }: { sesion: Sesion; onCerrar: () => void }) {
  const [rpe, setRpe] = useState<number | null>(null);
  const [descartar, setDescartar] = useState(false);
  return (
    <Hoja titulo="Terminar sesión" onCerrar={onCerrar}>
      <h3>¿Qué tan dura fue? (RPE global)</h3>
      <Chips nombre="RPE global" opciones={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const} valor={rpe} onElegir={setRpe} />
      <button type="button" className="principal" onClick={() => void finalizarSesion(db, sesion.id, rpe).then(onCerrar)}>
        {rpe === null ? 'Terminar sin RPE' : 'Guardar y terminar'}
      </button>
      {!descartar ? (
        <button type="button" className="peligro-suave" onClick={() => setDescartar(true)}>Descartar esta sesión</button>
      ) : (
        <button type="button" className="peligro" onClick={() => void eliminarSesion(db, sesion.id).then(onCerrar)}>
          Confirmar: borrar la sesión y todo lo registrado en ella
        </button>
      )}
    </Hoja>
  );
}

function TarjetaEjercicio({ sesion, ejercicio, zonas }: { sesion: Sesion; ejercicio: Ejercicio; zonas: Zona[] }) {
  const series = useLiveQuery(
    () => db.series.where('[sesionId+ejercicioId]').equals([sesion.id, ejercicio.id]).sortBy('orden'),
    [sesion.id, ejercicio.id], [] as Serie[]);
  const molestias = useLiveQuery(
    () => db.molestias.where('[sesionId+ejercicioId]').equals([sesion.id, ejercicio.id]).toArray(),
    [sesion.id, ejercicio.id], [] as Molestia[]);
  const previa = useLiveQuery(() => ultimaSerie(db, ejercicio.id, sesion.id), [ejercicio.id, sesion.id]);

  const [carga, setCarga] = useState('');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState('');
  const [ladoElegido, setLadoElegido] = useState<LadoSerie | null>(null);
  const [hojaMolestia, setHojaMolestia] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ref = series[series.length - 1] ?? previa;
  const ladoSugerido: LadoSerie = ejercicio.unilateral
    ? (series.length && series[series.length - 1].lado === 'izquierdo' ? 'derecho' : 'izquierdo')
    : 'ambos';
  const lado = ladoElegido ?? ladoSugerido;
  const cargaFinal = carga !== '' ? Number(carga.replace(',', '.')) : ref?.carga;
  const repsFinal = reps !== '' ? Number(reps) : ref?.repeticiones;
  const puede = cargaFinal !== undefined && repsFinal !== undefined && Number.isFinite(cargaFinal) && Number.isInteger(repsFinal) && repsFinal > 0;

  async function añadir() {
    if (!puede) return;
    try {
      await agregarSerie(db, {
        sesionId: sesion.id, ejercicioId: ejercicio.id, lado, carga: cargaFinal!, repeticiones: repsFinal!,
        rpe: rpe !== '' ? Number(rpe) : null,
      });
      setCarga(''); setReps(''); setRpe(''); setLadoElegido(null); setError(null);
    } catch (e) { setError((e as Error).message); }
  }

  const nombreZona = (id: string) => zonas.find((z) => z.id === id)?.nombre ?? id;
  const conMolestia = molestias.filter((m) => m.intensidad > 0);
  const sinMolestia = molestias.filter((m) => m.intensidad === 0);

  return (
    <article className="tarjeta">
      <header className="tarjeta-cab">
        <h2>{ejercicio.nombre}</h2>
        {ref && <span className="suave">{series.length ? 'Última serie' : 'Última vez'}: {ref.carga} kg × {ref.repeticiones}</span>}
      </header>

      <ol className="series">
        {series.map((s) => (
          <li key={s.id}>
            <span>{s.orden}. <strong>{s.carga} kg × {s.repeticiones}</strong>{s.rpe ? ` · RPE ${s.rpe}` : ''}{s.lado !== 'ambos' ? ` · ${s.lado}` : ''}</span>
            <button type="button" className="icono" aria-label={`Borrar serie ${s.orden}`} onClick={() => void eliminarSerie(db, s.id)}>✕</button>
          </li>
        ))}
      </ol>

      <div className="entrada">
        <label>kg<input inputMode="decimal" className="campo" value={carga} placeholder={ref ? String(ref.carga) : '0'} onChange={(e) => setCarga(e.target.value)} /></label>
        <label>reps<input inputMode="numeric" className="campo" value={reps} placeholder={ref ? String(ref.repeticiones) : '0'} onChange={(e) => setReps(e.target.value.replace(/\D/g, ''))} /></label>
        <label>RPE
          <select className="campo" value={rpe} onChange={(e) => setRpe(e.target.value)}>
            <option value="">—</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      {ejercicio.unilateral && (
        <Chips nombre="Lado de la serie" opciones={['izquierdo', 'derecho'] as const} valor={lado === 'ambos' ? null : lado} onElegir={setLadoElegido} />
      )}
      <button type="button" className="principal" disabled={!puede} onClick={() => void añadir()}>
        {carga === '' && reps === '' && ref ? `Repetir ${ref.carga} kg × ${ref.repeticiones}` : 'Añadir serie'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}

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
          <button type="button" className="secundario" onClick={() => void registrarSinMolestia(db, sesion.id, ejercicio.id)}>✓ Sin molestia</button>
          <button type="button" className="secundario" onClick={() => setHojaMolestia(true)}>Registrar molestia</button>
        </div>
      </div>

      <details className="detalle">
        <summary>Cómo se hace y de dónde sale</summary>
        <p>{ejercicio.instrucciones}</p>
        <p className="suave">
          Carga: {ejercicio.zonasCargadas.map(nombreZona).join(', ')}. Estado del contenido: {ejercicio.estado} · origen: {ejercicio.origen} ·
          fuente: {ejercicio.fuente} · confianza: {ejercicio.confianza}.
        </p>
      </details>

      {hojaMolestia && <MolestiaHoja sesionId={sesion.id} ejercicio={ejercicio} onCerrar={() => setHojaMolestia(false)} />}
    </article>
  );
}
