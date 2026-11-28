import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { db } from '../db/db';
import { fechaLocal, registrarSeguimiento } from '../db/repo';
import { sesionDelDia } from '../db/semana';
import { cadenaDe, molestiasAbiertas, type EfectoAlivio, type ResumenAlivio } from '../domain/alivio';
import { CUALIDADES, INTENSIDADES, type Cualidad } from '../domain/listas';
import { haceTexto } from '../domain/semaforo';
import type { Molestia, Movilidad, Zona } from '../domain/types';
import { Chips, ChipsMultiples, Hoja } from './Chips';
import { ExplicacionZona, nombreDe, useSemaforo } from './Semaforo';

const hora = (iso: string) => new Date(iso).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
const ladoTexto = (m: Molestia) => (m.lado === 'central' ? '' : ` ${m.lado}`);

/** «Ingle izquierdo 4/10 · tensión» */
export function etiquetaMolestia(m: Molestia, zonas: Zona[]): string {
  return `${nombreDe(zonas, m.zonaId)}${ladoTexto(m)} ${m.intensidad}/10${m.cualidad ? ` · ${m.cualidad}` : ''}`;
}

/** La evolución de una molestia: 4 → 3 → 1, con la hora de cada registro. */
export function Evolucion({ cadena }: { cadena: Molestia[] }) {
  return (
    <ol className="evolucion" aria-label="Evolución de la molestia">
      {cadena.flatMap((m, i) => [
        ...(i > 0 ? [<li key={`${m.id}-f`} className="flecha" aria-hidden="true">→</li>] : []),
        <li key={m.id} className={i > 0 ? (m.intensidad < cadena[i - 1].intensidad ? 'baja' : m.intensidad > cadena[i - 1].intensidad ? 'sube' : 'igual') : ''}>
          <strong>{m.intensidad}</strong>
          <span className="suave">{hora(m.fecha)}</span>
        </li>,
      ])}
    </ol>
  );
}

/**
 * «¿Cómo va ahora?»: un registro rápido que continúa a otro (misma zona y lado). Solo pide la intensidad y qué hiciste
 * desde entonces; lo marcado hoy en prehab viene preseleccionado.
 */
export function SeguimientoHoja({ previa, onCerrar }: { previa: Molestia; onCerrar: () => void }) {
  const { lectura } = useSemaforo();
  const opciones = useLiveQuery(async () => {
    const fecha = fechaLocal();
    const [sesion, deHoy, movilidades, ejercicios, aristas] = await Promise.all([
      sesionDelDia(db, fecha), db.sesiones.where('fecha').equals(fecha).toArray(), db.movilidades.toArray(), db.ejercicios.toArray(),
      db.aristas.where('[destinoId+tipo]').equals([previa.zonaId, 'contribuye a']).toArray(),
    ]);
    const marcadas = sesion?.movilidadIds ?? [];
    const ejerciciosHoy = [...new Set(deHoy.flatMap((s) => s.ejercicioIds))];
    // Además, el prehab que trabaja esta zona o las que contribuyen a ella, por si lo hiciste sin marcarlo.
    const zonasUtiles = new Set([previa.zonaId, ...aristas.map((a) => a.origenId)]);
    const utiles = movilidades.filter((m) => m.zonasQueTrabaja.some((z) => zonasUtiles.has(z)) && !marcadas.includes(m.id)).slice(0, 10);
    const nombre = new Map<string, string>([...movilidades.map((m) => [m.id, m.nombre] as const), ...ejercicios.map((e) => [e.id, e.nombre] as const)]);
    return { marcadas, ejerciciosHoy, utiles: utiles.map((m) => m.id), nombre };
  }, [previa.zonaId]);
  const [intensidad, setIntensidad] = useState<number | null>(null);
  const [cualidad, setCualidad] = useState<Cualidad | null>(previa.cualidad);
  const [hecho, setHecho] = useState<string[] | null>(null);
  const [guardada, setGuardada] = useState<Molestia | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seleccion = hecho ?? opciones?.marcadas ?? [];
  const zonas = lectura?.zonas ?? [];

  async function guardar() {
    try {
      setError(null);
      setGuardada(await registrarSeguimiento(db, previa.id, { intensidad: intensidad!, cualidad, trasHacer: seleccion }));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (guardada) {
    const cadena = cadenaDe(lectura?.molestias ?? [], guardada.id);
    const delta = guardada.intensidad - previa.intensidad;
    const resultado = lectura?.semaforos.get(guardada.zonaId);
    const nombres = seleccion.map((id) => opciones?.nombre.get(id) ?? id);
    return (
      <Hoja titulo="Seguimiento guardado" onCerrar={onCerrar}>
        <p>
          {nombreDe(zonas, previa.zonaId)}{ladoTexto(previa)}: {delta < 0 ? `bajó de ${previa.intensidad} a ${guardada.intensidad}` : delta > 0 ? `subió de ${previa.intensidad} a ${guardada.intensidad}` : `sigue en ${guardada.intensidad}`}
          {nombres.length ? ` después de ${nombres.join(', ')}.` : ' sin hacer nada en particular.'}
        </p>
        {cadena.length > 1 && <Evolucion cadena={cadena} />}
        <p className="suave">
          Cuantos más seguimientos registres, mejor se verá qué te alivia (en «Patrones»). También cuentan los que hagas sin haber hecho
          nada: sirven para comparar, porque muchas molestias bajan solas con las horas.
        </p>
        {delta > 0 && <p className="aviso">Si sigue subiendo, para lo que la empeora y, si persiste, consulta a un profesional.</p>}
        {resultado && <ExplicacionZona resultado={resultado} ahora={lectura!.ahora} nombreZona={nombreDe(zonas, previa.zonaId)} />}
        <button type="button" className="principal" onClick={onCerrar}>Listo</button>
      </Hoja>
    );
  }

  const todas = opciones ? [...opciones.marcadas, ...opciones.ejerciciosHoy.filter((x) => !opciones.marcadas.includes(x)), ...opciones.utiles] : [];
  return (
    <Hoja titulo="¿Cómo va ahora?" onCerrar={onCerrar}>
      <p>
        <strong>Antes:</strong> {etiquetaMolestia(previa, zonas)} · {haceTexto(previa.fecha, new Date())} ({hora(previa.fecha)})
      </p>
      <h3>¿Cuánta molestia ahora? (0 = ya no hay)</h3>
      <Chips nombre="Intensidad ahora" opciones={INTENSIDADES} valor={intensidad} onElegir={setIntensidad} />
      {intensidad !== null && intensidad > 0 && (
        <>
          <h3>¿Se siente igual?</h3>
          <Chips nombre="Tipo de molestia" opciones={CUALIDADES} valor={cualidad} onElegir={setCualidad} />
        </>
      )}
      <h3>¿Qué hiciste desde entonces?</h3>
      {opciones && todas.length > 0 ? (
        <ChipsMultiples nombre="Lo que hiciste" opciones={todas} valores={seleccion} onCambiar={setHecho}
          etiqueta={(id) => opciones.nombre.get(id) ?? id} />
      ) : (
        <p className="suave">Hoy no marcaste prehab ni entrenaste.</p>
      )}
      <p className="suave">
        Vienen marcadas las entradas de prehab que marcaste hoy; quita las que hiciste antes del registro anterior. Si no hiciste nada,
        déjalo vacío: también sirve, para comparar.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal" disabled={intensidad === null || (intensidad > 0 && !cualidad)} onClick={() => void guardar()}>
        Guardar
      </button>
    </Hoja>
  );
}

/** Las molestias de las últimas 24 h que siguen abiertas, con su evolución y el botón «¿Cómo va ahora?». */
export function MolestiasDeHoy({ titulo = 'Tus molestias de hoy' }: { titulo?: string }) {
  const { lectura } = useSemaforo();
  const [previa, setPrevia] = useState<Molestia | null>(null);
  const abiertas = useMemo(() => (lectura ? molestiasAbiertas(lectura.molestias, lectura.ahora) : []), [lectura]);
  if (!lectura || abiertas.length === 0) return previa ? <SeguimientoHoja previa={previa} onCerrar={() => setPrevia(null)} /> : null;
  return (
    <section className="tarjeta molestias-hoy" aria-label={titulo}>
      <header className="tarjeta-cab">
        <strong>{titulo}</strong>
        <span className="suave">Después de hacer prehab o de descansar, registra cómo va: así la app aprende qué te alivia.</span>
      </header>
      <ul className="lista">
        {abiertas.map((m) => {
          const cadena = cadenaDe(lectura.molestias, m.id);
          return (
            <li key={m.id} className="fila-molestia-hoy">
              <span>
                <strong>{etiquetaMolestia(m, lectura.zonas)}</strong>
                <span className="suave"> · {haceTexto(m.fecha, lectura.ahora)}</span>
                {cadena.length > 1 && <Evolucion cadena={cadena} />}
              </span>
              <button type="button" className="secundario" onClick={() => setPrevia(m)}>¿Cómo va ahora?</button>
            </li>
          );
        })}
      </ul>
      {previa && <SeguimientoHoja previa={previa} onCerrar={() => setPrevia(null)} />}
    </section>
  );
}

const CLASE_NIVEL: Record<EfectoAlivio['nivel'], string> = {
  'te ayuda': 'ayuda', 'parece ayudar': 'parece', 'sin efecto claro': 'neutro', 'parece empeorar': 'empeora',
};

/** Lo que te alivia (o no), por zona, con su explicación. */
export function LoQueTeAlivia({ resumen, zonas, zonaId, onMovilidad, movilidades }: {
  resumen: ResumenAlivio; zonas: Zona[]; zonaId?: string; movilidades: Movilidad[]; onMovilidad?: (m: Movilidad) => void;
}) {
  const efectos = resumen.efectos.filter((e) => !zonaId || e.zonaId === zonaId);
  if (efectos.length === 0) return null;
  const porZona = new Map<string, EfectoAlivio[]>();
  for (const e of efectos) porZona.set(e.zonaId, [...(porZona.get(e.zonaId) ?? []), e]);
  return (
    <div className="alivio">
      {[...porZona].map(([z, es]) => (
        <section key={z} aria-label={`Lo que alivia ${nombreDe(zonas, z)}`}>
          {!zonaId && <h3>{nombreDe(zonas, z)}</h3>}
          <ul className="lista">
            {es.map((e) => {
              const mov = movilidades.find((m) => m.id === e.id);
              return (
                <li key={e.id} className="fila-alivio">
                  <span className={`nivel-alivio ${CLASE_NIVEL[e.nivel]}`}>{e.nivel}</span>
                  <span>
                    {mov && onMovilidad
                      ? <button type="button" className="enlace" onClick={() => onMovilidad(mov)}><strong>{e.nombre}</strong></button>
                      : <strong>{e.nombre}</strong>}
                    <span className="suave"> · {e.explicacion.join(' ')}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          {resumen.sinHacer.get(z) && (
            <p className="suave">Sin hacer nada en particular: {resumen.sinHacer.get(z)!.deltaMedio.toFixed(1).replace('.', ',')} de media ({resumen.sinHacer.get(z)!.veces} seguimientos).</p>
          )}
        </section>
      ))}
    </div>
  );
}
