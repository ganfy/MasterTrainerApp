import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  copiarDia, estaOcupado, estadoDestino, hayQueElegir, leerContenido,
  type Copia, type Destino, type ModoCopiar, type QueCopiar, type ResultadoCopiar,
} from '../db/copiarDia';
import { fechaLocal } from '../db/repo';
import { diaDeSemana, diaEnPlural } from '../db/semana';
import { Chips, Hoja } from './Chips';

const fmtLargo = (f: string) => new Date(`${f}T00:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

const contar = (c: Copia): string => {
  const ejercicios = c.items.filter((i) => i.tipo === 'ejercicio').length;
  const movs = c.items.length - ejercicios;
  return [
    ejercicios ? `${ejercicios} ${ejercicios === 1 ? 'ejercicio' : 'ejercicios'}` : '',
    movs ? `${movs} ${movs === 1 ? 'movilidad' : 'movilidades'}` : '',
  ].filter(Boolean).join(' y ');
};

function textoDestino(d: Destino): string {
  if (d.registrado) return d.titulo ? `«${d.titulo}», ya empezado: se puede añadir` : 'Ya tiene algo registrado: se puede añadir';
  if (d.titulo) return `Tiene «${d.titulo}»: eliges si añadir o reemplazar`;
  return d.descanso ? 'Descanso' : 'Libre';
}

/** Copiar lo de un día a hoy o a una fecha que todavía no llega. Si ese día ya tiene algo, pregunta antes qué hacer. */
export function CopiarDiaHoja({ fecha, hoy, onIr, onCerrar }: {
  fecha: string; hoy: string; onIr: (fecha: string) => void; onCerrar: () => void;
}) {
  const [que, setQue] = useState<QueCopiar | null>(null);
  const [destino, setDestino] = useState<Destino | null>(null);
  const [listo, setListo] = useState<{ fecha: string; resultado: ResultadoCopiar } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const contenido = useLiveQuery(() => leerContenido(db, fecha), [fecha]);
  const destinos = useLiveQuery(async () => {
    const [a, m, d] = hoy.split('-').map(Number);
    const fechas = Array.from({ length: 15 }, (_, i) => fechaLocal(new Date(a, m - 1, d + i))).filter((f) => f !== fecha);
    return Promise.all(fechas.map((f) => estadoDestino(db, f)));
  }, [fecha, hoy]);

  if (!contenido || !destinos) return <Hoja titulo="Copiar a otro día" onCerrar={onCerrar}><p className="suave">Cargando…</p></Hoja>;

  const elegir = hayQueElegir(contenido);
  const elegido: QueCopiar = que ?? (elegir ? 'hecho' : 'completo');
  const copia = contenido[elegido];

  async function copiar(a: string, modo?: ModoCopiar) {
    setOcupado(true); setError(null);
    try { setListo({ fecha: a, resultado: await copiarDia(db, fecha, a, elegido, modo) }); }
    catch (e) { setError((e as Error).message); }
    finally { setOcupado(false); }
  }

  /** Un día libre se copia con un toque; uno con algo pasa por la pregunta. */
  async function tocar(f: string) {
    if (!f || f === fecha) return;
    const d = await estadoDestino(db, f);
    if (estaOcupado(d)) { setError(null); setDestino(d); } else await copiar(f);
  }

  if (listo) {
    const { puestas, omitidas } = listo.resultado;
    return (
      <Hoja titulo="Copiado" onCerrar={onCerrar}>
        <p className="ok-texto" role="status">
          {puestas} {puestas === 1 ? 'línea pasa' : 'líneas pasan'} al {fmtLargo(listo.fecha)}, sin series marcadas. Los demás {diaEnPlural(diaDeSemana(listo.fecha))} siguen igual.
        </p>
        {omitidas.length > 0 && <p className="suave">Ya estaba{omitidas.length === 1 ? '' : 'n'} ese día: {omitidas.join(' · ')}.</p>}
        <p className="suave">Para deshacerlo, en ese día: «Editar» → «Volver a la rutina».</p>
        <button type="button" className="principal grande" onClick={() => { onCerrar(); onIr(listo.fecha); }}>Ver ese día</button>
      </Hoja>
    );
  }

  if (destino) {
    return (
      <Hoja titulo={destino.titulo ?? 'Ese día ya tiene algo'} onCerrar={onCerrar}>
        <p>
          El {fmtLargo(destino.fecha)} {destino.titulo ? `ya tiene «${destino.titulo}»` : 'ya tiene ejercicios'}
          {destino.registrado ? ' y algo registrado, así que solo se puede añadir.' : '. ¿Qué hago con eso?'}
        </p>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="button" className="opcion" disabled={ocupado} onClick={() => void copiar(destino.fecha, 'anadir')}>
          <strong>Añadir al final</strong><span className="suave">Lo que ya hay se queda. No repite ejercicios que ese día ya tenga.</span>
        </button>
        {!destino.registrado && (
          <button type="button" className="opcion" disabled={ocupado} onClick={() => void copiar(destino.fecha, 'reemplazar')}>
            <strong>Reemplazar solo ese día</strong>
            <span className="suave">
              {destino.propia
                ? `«${destino.titulo}» la pusiste solo para esa fecha y no se podrá recuperar.`
                : `La rutina de los ${diaEnPlural(diaDeSemana(destino.fecha))} no cambia y puedes volver a ella.`}
            </span>
          </button>
        )}
        <button type="button" className="ghost" onClick={() => { setDestino(null); setError(null); }}>Elegir otro día</button>
      </Hoja>
    );
  }

  return (
    <Hoja titulo="Copiar a otro día" onCerrar={onCerrar}>
      {elegir && (
        <Chips nombre="Qué copiar" opciones={['hecho', 'completo'] as const} valor={elegido} onElegir={setQue}
          etiqueta={(q) => (q === 'hecho' ? 'Lo que hiciste' : 'El día completo')} />
      )}
      <details>
        <summary>«{copia.titulo}»: {contar(copia)}</summary>
        <ol className="lista-rutina">
          {copia.items.map((i) => (
            <li key={i.id}><strong>{i.nombre}</strong><span className="suave"> · {i.tipo === 'movilidad' ? (i.repeticiones || 'movilidad') : `${i.series} × ${i.repeticiones || '—'}`}</span></li>
          ))}
        </ol>
      </details>
      <p className="suave">Elige la fecha. Vale solo para ese día y este no cambia.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="lista-mover">
        {destinos.map((d) => (
          <li key={d.fecha}>
            <button type="button" className="opcion" disabled={ocupado} onClick={() => void tocar(d.fecha)}>
              <strong className="cap">{d.fecha === hoy ? 'Hoy, ' : ''}{fmtLargo(d.fecha)}</strong>
              <span className="suave">{textoDestino(d)}</span>
            </button>
          </li>
        ))}
      </ul>
      <OtraFecha hoy={hoy} excluir={fecha} ocupado={ocupado} onElegir={(f) => void tocar(f)} />
    </Hoja>
  );
}

/** Una fecha más allá de las dos semanas de la lista. */
function OtraFecha({ hoy, excluir, ocupado, onElegir }: { hoy: string; excluir: string; ocupado: boolean; onElegir: (f: string) => void }) {
  const [f, setF] = useState('');
  const valida = /^\d{4}-\d{2}-\d{2}$/.test(f) && f >= hoy && f !== excluir;
  return (
    <details>
      <summary>Más adelante</summary>
      <label className="formulario">Otra fecha
        <input className="campo" type="date" min={hoy} value={f} onChange={(e) => setF(e.target.value)} />
      </label>
      <button type="button" className="secundario" disabled={!valida || ocupado} onClick={() => onElegir(f)}>Copiar a esa fecha</button>
    </details>
  );
}
