import { useMemo, useState, type CSSProperties } from 'react';
import { ESCENAS, type EscenaId } from '../domain/escenasPP';
import { MUSCULOS_PP, TOLERANCIA_RODILLA, dibujar } from '../domain/primeraPersona';
import { Chips } from './Chips';
import type { Resaltados } from './Figura';
import { useVaiven } from './vaiven';

const suavizar = (k: number) => k * k * (3 - 2 * k);
const NOMBRE_LADO = { 0: 'Rodilla derecha', 1: 'Rodilla izquierda' } as const;

/**
 * Lo que verías desde tus ojos, animado: piernas y pies con el estilo de la silueta anatómica, los músculos que se ven
 * en rojo y, en verde, hacia dónde debería ir cada rodilla (la línea del 2.º–3.er dedo).
 */
export function PrimeraPersona({ escena: id, enfoque, ejercicioId, musculos, nombre }: {
  escena: EscenaId; enfoque: string; ejercicioId: string; musculos: Resaltados; nombre: string;
}) {
  const escena = ESCENAS[id];
  const [error, setError] = useState<string>('correcto');
  const { k, setK, reproduce, setReproduce } = useVaiven(true, `${id}-${enfoque}-${error}`);
  const dib = useMemo(
    () => dibujar(escena.cuadro(k, { enfoque, error: error === 'correcto' ? null : error, ejercicioId }), musculos),
    [escena, k, enfoque, error, ejercicioId, musculos],
  );
  const err = escena.errores.find((e) => e.id === error);
  const ocultos = Object.keys(musculos).filter((m) => !MUSCULOS_PP.includes(m));
  const fase = k < 0.5 ? escena.fases[0] : escena.fases[1];

  return (
    <section className="pp" aria-label={`Vista en primera persona: ${escena.titulo}`}>
      <p className="pp-titulo">{escena.titulo}</p>
      <Chips nombre="Qué ver" opciones={['correcto', ...escena.errores.map((e) => e.id)]} valor={error} onElegir={setError}
        etiqueta={(v) => (v === 'correcto' ? '✓ Bien' : `✗ ${escena.errores.find((e) => e.id === v)?.titulo ?? v}`)} />
      <div className={'pp-marco ' + (err ? 'ng' : 'ok')} style={{ '--esfuerzo': suavizar(k).toFixed(3) } as CSSProperties}>
        <svg className="figura pp-figura" viewBox="-100 -72 200 144" role="img"
          aria-label={`${nombre} visto desde tus ojos. ${err ? `${err.titulo}: ${err.que}` : escena.queVer.join('. ')}`}>
          <defs>
            <radialGradient id="pp-visor" cx="50%" cy="46%" r="72%">
              <stop offset="62%" stopColor="#000" stopOpacity="0" />
              <stop offset="100%" stopColor="#1d2330" stopOpacity=".28" />
            </radialGradient>
          </defs>
          {dib.capas.map((c, i) => <path key={i} d={c.d} className={c.clase}>{c.titulo && <title>{c.titulo}</title>}</path>)}
          <g aria-hidden="true">
            {dib.guias.map((g, i) => <path key={i} d={g.d} className={g.ok ? 'fig-guia' : 'pp-desvio'} />)}
            {dib.rotulos.map((r, i) => (
              <text key={i} x={r.p[0]} y={-r.p[1]} className="pp-rotulo" textAnchor="middle" dominantBaseline="central">{r.texto}</text>
            ))}
          </g>
          <rect x={-100} y={-72} width={200} height={144} fill="url(#pp-visor)" pointerEvents="none" />
        </svg>
      </div>
      <p className="fase">{fase}</p>
      <div className="controles-fig">
        <button type="button" className="secundario" onClick={() => setReproduce(!reproduce)} aria-pressed={reproduce}>
          {reproduce ? '⏸ Pausar' : '▶ Animar'}
        </button>
        <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
          onChange={(ev) => { setReproduce(false); setK(Number(ev.target.value)); }} />
      </div>
      <ul className="al-leyenda" aria-label="Alineación de las rodillas">
        {dib.lecturas.map((l) => (
          <li key={l.lado} className={'al-fila ' + (l.ok ? 'ok' : 'ng')}>
            <span className={'al-num ' + (l.ok ? 'ok' : 'ng')} aria-hidden="true">{l.ok ? '✓' : '✗'}</span>
            <span className="al-texto">{NOMBRE_LADO[l.lado]} hacia el 2.º–3.er dedo<span className="suave"> · margen ±{TOLERANCIA_RODILLA} cm</span></span>
            <span className="al-valor">
              {l.ok ? 'en línea' : `${Math.abs(Math.round(l.desvio))} cm ${l.desvio < 0 ? 'dentro' : 'fuera'}`}
            </span>
          </li>
        ))}
      </ul>
      {err ? (
        <div className="al-error riesgo">
          <p><strong>Qué ves.</strong> {err.que}</p>
          <p><strong>Cómo corregirlo.</strong> {err.correccion}</p>
        </div>
      ) : (
        <ul className="claves-si">{escena.queVer.map((t) => <li key={t}>{t}</li>)}</ul>
      )}
      {ocultos.length > 0 && (
        <p className="suave">Desde aquí no se ven: {ocultos.join(', ')}. Míralos en la pestaña «Músculos».</p>
      )}
    </section>
  );
}
