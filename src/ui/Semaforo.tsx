import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { leerSemaforos, type LecturaSemaforo } from '../db/semaforo';
import type { CategoriaPrehab } from '../domain/listas';
import { sePriorizaEnAmarillo } from '../domain/prehab';
import {
  AVISO_PROFESIONAL, ETIQUETA_ESTADO, estadoDeEjercicio, estadoDeMovilidad, haceTexto, zonasEnAlerta,
  type EstadoZona, type ReglaAplicada, type ResultadoZona,
} from '../domain/semaforo';
import type { Ejercicio, Movilidad, Zona } from '../domain/types';
import { navegar } from './ruta';

/** Forma de cada estado: el color nunca va solo (también se lee el texto y la forma). */
const FORMA: Record<EstadoZona, string> = { rojo: '■', amarillo: '▲', verde: '●', 'sin registro': '○' };
const CLASE: Record<EstadoZona, string> = { rojo: 'rojo', amarillo: 'amarillo', verde: 'verde', 'sin registro': 'sin' };

/**
 * El semáforo de todas las zonas, al día con lo que se registra. Si las reglas del catálogo están mal formadas
 * no se evalúa con reglas a medias: se devuelve el error.
 */
export function useSemaforo(): { lectura: LecturaSemaforo | null; error: string | null } {
  const r = useLiveQuery<{ lectura?: LecturaSemaforo; error?: string }>(async () => {
    try {
      return { lectura: await leerSemaforos(db) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, []);
  return { lectura: r?.lectura ?? null, error: r?.error ?? null };
}

export function Insignia({ estado, texto }: { estado: EstadoZona; texto?: string }) {
  return (
    <span className={`insignia ${CLASE[estado]}`}>
      <span aria-hidden="true">{FORMA[estado]}</span> {texto ?? ETIQUETA_ESTADO[estado]}
    </span>
  );
}

export const leyendaSemaforo = (
  <ul className="leyenda-semaforo" aria-label="Significado de los colores">
    {(['rojo', 'amarillo', 'verde', 'sin registro'] as const).map((e) => <li key={e}><Insignia estado={e} /></li>)}
  </ul>
);

export const nombreDe = (zonas: Zona[], id: string) => zonas.find((z) => z.id === id)?.nombre ?? id;

const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

function Regla({ r, ahora }: { r: ReglaAplicada; ahora: Date }) {
  return (
    <li className="regla-aplicada">
      <p>{r.explicacion}</p>
      <ul className="lista pequeña">
        {r.evidencias.map((e) => <li key={e}>{e}</li>)}
      </ul>
      <p className="suave">
        Regla <code>{r.reglaId}</code> · estado: {r.estado} · fuente: {r.fuente} · confianza: {r.confianza}
        {r.vence ? ` · cuenta hasta el ${fechaCorta(r.vence)}${new Date(r.vence) < ahora ? '' : ' si no registras nada nuevo'}` : ''}
      </p>
    </li>
  );
}

export function AvisoProfesional() {
  return (
    <div className="aviso-rojo" role="alert">
      <strong>Zona en rojo.</strong> {AVISO_PROFESIONAL}
    </div>
  );
}

/** Qué dice el semáforo de una zona y por qué: las reglas que se cumplieron, con sus datos y su fuente. */
export function ExplicacionZona({ resultado, ahora, nombreZona }: { resultado: ResultadoZona; ahora: Date; nombreZona: string }) {
  const { estado } = resultado;
  return (
    <div className="explicacion-zona">
      <p className="estado-grande"><Insignia estado={estado} /> <span className="suave">· {nombreZona}</span></p>
      {estado === 'rojo' && <AvisoProfesional />}

      {estado === 'sin registro' ? (
        <p>
          No hay registros recientes de esta zona. «Sin registro» no es lo mismo que «sin molestia»: la app no puede decir cómo está.
          {resultado.ultimoRegistro ? ` El último registro fue ${haceTexto(resultado.ultimoRegistro, ahora)}.` : ''}
        </p>
      ) : (
        <>
          {resultado.heredado && <p className="suave">Este color viene de una zona relacionada, no de registros de esta zona.</p>}
          <h3>Qué hacer</h3>
          <ul className="lista">
            {resultado.medidas.map((m) => <li key={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</li>)}
          </ul>
          <h3>Por qué</h3>
          <ul className="reglas-aplicadas">{resultado.reglas.map((r) => <Regla key={r.reglaId} r={r} ahora={ahora} />)}</ul>
          {resultado.otras.length > 0 && (
            <details className="detalle">
              <summary>Otras reglas que también se cumplen ({resultado.otras.length})</summary>
              <ul className="reglas-aplicadas">{resultado.otras.map((r) => <Regla key={r.reglaId} r={r} ahora={ahora} />)}</ul>
            </details>
          )}
          <p className="suave">
            Basado en {resultado.registros} {resultado.registros === 1 ? 'registro' : 'registros'} de esta zona en los últimos 14 días.
            {resultado.pendienteValidacion ? ' Los umbrales son valores iniciales pendientes de validación profesional.' : ''}
            {' '}Es un aviso para ajustar el entrenamiento, no un diagnóstico.
          </p>
        </>
      )}
    </div>
  );
}

/** Franja de la semana: qué zonas están en alerta, con acceso al análisis. */
export function BannerAlertas({ semaforos, zonas }: { semaforos: ReadonlyMap<string, ResultadoZona>; zonas: Zona[] }) {
  const alertas = zonasEnAlerta(semaforos);
  if (!alertas.length) return null;
  const hayRojo = alertas.some((a) => a.estado === 'rojo');
  return (
    <section className={'banner-semaforo ' + (hayRojo ? 'rojo' : 'amarillo')} aria-label="Semáforo de seguridad">
      <div className="fila-split">
        <strong>Semáforo de seguridad</strong>
        <button type="button" className="secundario" onClick={() => navegar({ zona: 'molestias' })}>Ver análisis</button>
      </div>
      <ul className="zonas-alerta">
        {alertas.map((a) => <li key={a.zonaId}><Insignia estado={a.estado} texto={nombreDe(zonas, a.zonaId)} /></li>)}
      </ul>
      {hayRojo
        ? <p>En rojo no se recomiendan ejercicios que carguen esa zona. Consulta a un profesional.</p>
        : <p>En amarillo conviene regresar o sustituir el ejercicio, reducir carga o volumen y priorizar movilidad.</p>}
    </section>
  );
}

/** Aviso en la tarjeta de un ejercicio que carga una zona en alerta. */
export function AvisoEjercicio({ ejercicio, semaforos, zonas, onAlternativas }: {
  ejercicio: Ejercicio; semaforos: ReadonlyMap<string, ResultadoZona>; zonas: Zona[]; onAlternativas?: () => void;
}) {
  const e = estadoDeEjercicio(ejercicio, semaforos);
  if (!e.nivel) return null;
  const nombres = e.zonas.map((z) => `${nombreDe(zonas, z.zonaId).toLowerCase()} (${z.estado})`).join(', ');
  return (
    <div className={'aviso-ejercicio ' + e.nivel} role="note">
      <span>
        <Insignia estado={e.nivel} texto={e.nivel === 'rojo' ? 'No recomendado ahora' : 'Con precaución'} />
        {' '}Carga {nombres}.{' '}
        {e.nivel === 'rojo' ? 'Consulta a un profesional antes de cargar esa zona.' : 'Reduce carga o volumen, o elige una versión más suave.'}
      </span>
      {onAlternativas && <button type="button" className="secundario" onClick={onAlternativas}>Ver alternativas</button>}
    </div>
  );
}

/**
 * Aviso en una entrada de prehab que trabaja una zona en alerta. «completo» es el texto entero (para la guía);
 * «linea» es una línea corta para listas; «insignia» solo el estado, cuando el contexto ya dice la zona.
 */
export function AvisoMovilidad({ movilidad, categoria, semaforos, zonas, modo = 'completo' }: {
  movilidad: Pick<Movilidad, 'zonasQueTrabaja'>; categoria: CategoriaPrehab; semaforos: ReadonlyMap<string, ResultadoZona>; zonas: Zona[];
  modo?: 'completo' | 'linea' | 'insignia';
}) {
  const e = estadoDeMovilidad(movilidad, semaforos);
  if (!e.nivel) return null;
  const nombres = e.zonas.map((z) => `${nombreDe(zonas, z.zonaId).toLowerCase()} (${z.estado})`).join(', ');
  const prioriza = e.nivel === 'amarillo' && sePriorizaEnAmarillo(categoria);
  const titulo = e.nivel === 'rojo' ? 'No recomendado ahora' : prioriza ? 'Conviene priorizarla' : 'Con precaución';
  if (modo === 'insignia') return <span className="aviso-linea" role="note"><Insignia estado={e.nivel} texto={titulo} /></span>;
  if (modo === 'linea') {
    return (
      <div className={'aviso-linea ' + e.nivel} role="note">
        <Insignia estado={e.nivel} texto={titulo} />
        <span>Trabaja {nombres}.{e.nivel === 'rojo' ? ' Consulta a un profesional.' : ''}</span>
      </div>
    );
  }
  return (
    <div className={'aviso-ejercicio ' + e.nivel} role="note">
      <span>
        <Insignia estado={e.nivel} texto={titulo} />
        {' '}Trabaja {nombres}.{' '}
        {e.nivel === 'rojo'
          ? 'Consulta a un profesional antes de movilizar o cargar esa zona.'
          : 'Hazla suave, sin forzar, y para y regístralo si la molestia aumenta.'}
      </span>
    </div>
  );
}
