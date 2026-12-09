import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { guardarForma, seriesAfectadas, type AlcanceForma } from '../db/formas';
import { fechaLocal } from '../db/repo';
import {
  AYUDA_MODO, BASES_FRECUENTES, BASES_FRECUENTES_LB, ETIQUETA_MODO, MODOS_CARGA, UNIDADES_PESO, cuentaDe, textoTotal, unidadDe,
  type FormaCarga, type ModoCarga, type UnidadPeso,
} from '../domain/carga';
import type { Ejercicio } from '../domain/types';
import { Hoja } from './Chips';

/** El estándar de la app para anotar el peso. Se muestra en la hoja de cada ejercicio. */
export function GuiaPeso() {
  return (
    <details className="detalle guia-peso">
      <summary>Guía: cómo anotar el peso</summary>
      <p className="suave">Anota lo que lees en el equipo; la app hace la cuenta.</p>
      <ol>
        <li><strong>Barra o trineo:</strong> los discos de <em>un</em> lado. La barra o el trineo vacío va una vez, como peso base.</li>
        <li><strong>Máquina de placas o polea:</strong> el número del pin. Sin base.</li>
        <li><strong>Mancuernas y pesas rusas:</strong> el total de las que usas («Total»), o el peso de una y cuántas («Por mancuerna»).</li>
        <li><strong>Unilaterales:</strong> una serie por lado, con lo que mueve ese lado.</li>
        <li><strong>Peso corporal:</strong> solo el lastre. Sin lastre, deja los kilos vacíos.</li>
        <li><strong>Libras:</strong> si el equipo marca lb, elige «lb» y anota lo que marca; la app lo pasa a kilos para el volumen y los niveles.</li>
        <li><strong>Dropset:</strong> anota la serie y, sin descanso, «↘ Drop» con el peso más bajo y las repeticiones de cada tramo.</li>
      </ol>
      <p className="suave">Cada ejercicio recuerda su forma, y cada serie, cómo se anotó. El total sirve para el volumen y la progresión.</p>
    </details>
  );
}

export function FormaCargaHoja({ ejercicio, nombre, forma, guardada, ejemplo, onCerrar }: {
  ejercicio: Ejercicio; nombre: string; forma: FormaCarga;
  /** El ejercicio ya tiene una forma elegida (si no, la base empieza vacía). */
  guardada: boolean;
  /** Último peso anotado, para la vista previa. */
  ejemplo: number | null;
  onCerrar: () => void;
}) {
  const hoy = fechaLocal();
  const [modo, setModo] = useState<ModoCarga>(forma.modo);
  const [cuantas, setCuantas] = useState<1 | 2>(forma.cuantas);
  const [unidad, setUnidad] = useState<UnidadPeso>(unidadDe(forma));
  const [baseTexto, setBaseTexto] = useState(!guardada || forma.base === null ? '' : String(forma.base));
  const [anotado, setAnotado] = useState(String(ejemplo ?? 40));
  const [alcance, setAlcance] = useState<AlcanceForma>('desde');
  const [error, setError] = useState<string | null>(null);

  const baseNum = baseTexto.trim() === '' ? null : Number(baseTexto.replace(',', '.'));
  const baseValida = baseNum === null || (Number.isFinite(baseNum) && baseNum >= 0);
  // En «Total» y «Por mancuerna» la base vacía es 0; en «Por lado» vacía significa «todavía no sé cuánto pesa».
  const nueva: FormaCarga = {
    modo, cuantas: modo === 'unidad' ? cuantas : 1,
    base: baseValida ? (baseNum ?? (modo === 'lado' ? null : 0)) : 0,
    unidad,
  };
  const bases = unidad === 'lb' ? BASES_FRECUENTES_LB : BASES_FRECUENTES;
  const n = Number(anotado.replace(',', '.'));
  const ejemploValido = Number.isFinite(n) && n >= 0;

  const afectadas = useLiveQuery(async () => {
    const [desde, todo] = await Promise.all([
      seriesAfectadas(db, ejercicio.id, nueva, 'desde', hoy), seriesAfectadas(db, ejercicio.id, nueva, 'todo', hoy)]);
    return { desde: desde.length, todo: todo.length };
  }, [ejercicio.id, nueva.modo, nueva.cuantas, nueva.base, nueva.unidad, hoy]);
  const anteriores = afectadas ? afectadas.todo - afectadas.desde : 0;

  async function guardar() {
    if (!baseValida) { setError('La base no es un número válido.'); return; }
    try { await guardarForma(db, ejercicio.id, nueva, alcance, hoy); onCerrar(); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <Hoja titulo="Cómo anotas el peso" onCerrar={onCerrar}>
      <p className="suave forma-ej">{nombre}</p>
      <div className="formulario">
        <span className="rotulo-campo">Lo que escribes</span>
        <div className="opciones-forma" role="radiogroup" aria-label="Lo que escribes">
          {MODOS_CARGA.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={modo === m} className={'chip opcion' + (modo === m ? ' on' : '')} onClick={() => setModo(m)}>
              <strong>{ETIQUETA_MODO[m]}</strong><span>{AYUDA_MODO[m]}</span>
            </button>
          ))}
        </div>

        <span className="rotulo-campo">El equipo marca</span>
        <div className="fila" role="radiogroup" aria-label="Unidad del equipo">
          {UNIDADES_PESO.map((u) => (
            <button key={u} type="button" role="radio" aria-checked={unidad === u} className={'chip' + (unidad === u ? ' on' : '')} onClick={() => setUnidad(u)}>
              {u === 'kg' ? 'Kilos (kg)' : 'Libras (lb)'}
            </button>
          ))}
        </div>

        {modo === 'unidad' && (
          <>
            <span className="rotulo-campo">¿Cuántas usas a la vez?</span>
            <div className="fila" role="radiogroup" aria-label="Cuántas usas a la vez">
              {([1, 2] as const).map((c) => (
                <button key={c} type="button" role="radio" aria-checked={cuantas === c} className={'chip' + (cuantas === c ? ' on' : '')} onClick={() => setCuantas(c)}>
                  {c === 1 ? 'Una' : 'Dos'}
                </button>
              ))}
            </div>
          </>
        )}

        <span className="rotulo-campo">Peso base (se suma una vez)</span>
        <div className="chips">
          {bases.map((b) => (
            <button key={b.kg} type="button" className={'chip' + (baseNum === b.kg ? ' on' : '')} onClick={() => setBaseTexto(String(b.kg))}>{b.texto}</button>
          ))}
        </div>
        <label>
          Otra base, en {unidad}{modo === 'lado' ? ' (vacía si aún no sabes cuánto pesa la barra o el trineo)' : ''}
          <input className="campo" inputMode="decimal" value={baseTexto} placeholder={modo === 'lado' ? 'sin anotar' : '0'} onChange={(e) => setBaseTexto(e.target.value)} />
        </label>

        <div className="vista-total" aria-live="polite">
          <label>Si anotas <input className="campo num" inputMode="decimal" value={anotado} aria-label="Peso de ejemplo" onChange={(e) => setAnotado(e.target.value)} /> {unidad}</label>
          {ejemploValido && baseValida && (
            <>
              <strong>Total: {textoTotal(n, nueva)}</strong>
              <span>{cuentaDe(n, nueva)}</span>
            </>
          )}
        </div>

        {afectadas && afectadas.todo > 0 && (
          <>
            <span className="rotulo-campo">Lo ya registrado</span>
            <div className="fila" role="radiogroup" aria-label="A qué series se aplica">
              <button type="button" role="radio" aria-checked={alcance === 'desde'} className={'chip' + (alcance === 'desde' ? ' on' : '')} onClick={() => setAlcance('desde')}>Desde hoy</button>
              <button type="button" role="radio" aria-checked={alcance === 'todo'} className={'chip' + (alcance === 'todo' ? ' on' : '')} onClick={() => setAlcance('todo')}>También al historial</button>
            </div>
            <p className="suave">
              {alcance === 'todo'
                ? `${afectadas.todo} ${afectadas.todo === 1 ? 'serie pasa' : 'series pasan'} a contarse así. Los números anotados no cambian.`
                : anteriores > 0
                  ? `Las ${anteriores} series anteriores siguen contándose como se anotaron.${afectadas.desde ? ` ${afectadas.desde} de hoy cambian.` : ''}`
                  : `${afectadas.desde} de hoy pasan a contarse así.`}
            </p>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button type="button" className="principal grande" onClick={() => void guardar()}>Guardar</button>
      </div>
      <GuiaPeso />
    </Hoja>
  );
}
