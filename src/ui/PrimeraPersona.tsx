import { useMemo, useState, type CSSProperties } from 'react';
import type { Agarre } from '../domain/ejecucion';
import { VISTAS, type VistaId } from '../domain/vistas3d';
import { Chips } from './Chips';
import { CapaSvg, EsquemaAgarre, type Resaltados } from './Figura';
import { BrazosAgarre } from './BrazosAgarre';
import { CuerpoAgarre } from './CuerpoAgarre';
import { useVaiven } from './vaiven';

/** Ilustraciones de la prensa en primera persona (láminas de referencia), por colocación y por error. */
const LAMINAS_PRENSA = import.meta.glob('../assets/laminas/prensa-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const laminaPrensa = (clave: string) => LAMINAS_PRENSA[`../assets/laminas/prensa-${clave}.webp`];

const suavizar = (k: number) => k * k * (3 - 2 * k);

/**
 * Vista 3D animada de un ejercicio: en primera persona (tren inferior: lo que ves desde tus ojos) o del agarre
 * (tren superior: manos y codos desde fuera). Cuerpo gris con relieve, músculos que trabajan en rojo y, en verde, las
 * referencias de alineación; debajo, lo que se mide y si está dentro de la referencia.
 */
export function PrimeraPersona({ escena: id, enfoque, ejercicioId, musculos, nombre, agarre, onErrores }: {
  escena: VistaId; enfoque: string; ejercicioId: string; musculos: Resaltados; nombre: string;
  /** Esquema del agarre del enfoque elegido (tren superior). */
  agarre?: Agarre;
  /** Los errores ya se comparan lado a lado en su pestaña: aquí solo se enlaza a ella. */
  onErrores?: () => void;
}) {
  const vista = VISTAS[id];
  const [error, setError] = useState<string>('correcto');
  const { k, setK, reproduce, setReproduce } = useVaiven(true, `${id}-${enfoque}-${error}`);
  const dib = useMemo(
    () => vista.dibujar(k, { enfoque, error: error === 'correcto' ? null : error, ejercicioId }, musculos),
    [vista, k, enfoque, error, ejercicioId, musculos],
  );
  // Para comparar: la forma correcta, en la misma vista que el error.
  const bien = useMemo(
    () => (error === 'correcto' ? dib : vista.dibujar(k, { enfoque, error: null, ejercicioId }, musculos)),
    [vista, k, enfoque, error, ejercicioId, musculos, dib],
  );
  const err = vista.errores.find((e) => e.id === error);
  const ocultos = Object.keys(musculos).filter((m) => !vista.visibles.includes(m));
  const fase = k < 0.5 ? vista.fases[0] : vista.fases[1];
  const tipo = vista.tipo === 'primera' ? 'Vista en primera persona' : 'Vista 3D del agarre';

  /** Un dibujo de la escena: el elegido, o el correcto al lado del error para compararlos. */
  const lienzo = (d: typeof dib, e: typeof err | null) => {
    const h = d.brazos?.alto ?? 144, visor = `pp-visor${e ? '-ng' : ''}`;
    return (
      <div className={'pp-marco ' + (e ? 'ng' : 'ok')} style={{ '--esfuerzo': suavizar(k).toFixed(3) } as CSSProperties}>
        <svg className="figura pp-figura" viewBox={`-100 ${-h / 2} 200 ${h}`} style={{ aspectRatio: `200 / ${h}` }} role="img"
          aria-label={`${nombre}: ${vista.titulo}. ${e ? `${e.titulo}: ${e.que}` : vista.queVer.join('. ')}`}>
          <defs>
            <radialGradient id={visor} cx="50%" cy="46%" r="72%">
              <stop offset="62%" stopColor="#000" stopOpacity="0" />
              <stop offset="100%" stopColor="#1d2330" stopOpacity={vista.tipo === 'primera' ? '.28' : '.1'} />
            </radialGradient>
          </defs>
          {d.capas.map((c, i) => <CapaSvg key={i} c={c} />)}
          {d.cuadro && (d.brazos?.modo === 'cerca'
            ? <BrazosAgarre c={d.cuadro} alto={h} agarre={agarre} />
            : <CuerpoAgarre c={d.cuadro} camara={d.cuadro.camara} musculos={musculos} soloBrazos={!!d.brazos} />)}
          <g aria-hidden="true">
            {d.guias.map((g, i) => <path key={i} d={g.d} className={g.ok ? 'fig-guia' : 'pp-desvio'} />)}
            {d.rotulos.map((r, i) => (
              <text key={i} x={r.p[0]} y={-r.p[1]} className="pp-rotulo" textAnchor="middle" dominantBaseline="central">{r.texto}</text>
            ))}
          </g>
          <rect x={-100} y={-h / 2} width={200} height={h} fill={`url(#${visor})`} pointerEvents="none" />
        </svg>
      </div>
    );
  };

  const lamina = id === 'prensa' ? laminaPrensa(error === 'valgo' ? 'valgo' : enfoque) : undefined;
  return (
    <section className="pp" aria-label={`${tipo}: ${vista.titulo}`}>
      <p className="pp-titulo">{dib.brazos?.titulo ?? vista.titulo}</p>
      {lamina && (
        <figure className="pp-lamina">
          <img src={lamina} alt={`Ilustración: ${err ? err.titulo.toLowerCase() : 'colocación elegida'}, desde el asiento`} />
          <figcaption>Ilustración de referencia. Debajo, la animación con medidas.</figcaption>
        </figure>
      )}
      {vista.errores.length > 0 && !onErrores && (
        <Chips nombre="Qué ver" opciones={['correcto', ...vista.errores.map((e) => e.id)]} valor={error} onElegir={setError}
          etiqueta={(v) => (v === 'correcto' ? '✓ Bien' : `✗ ${vista.errores.find((e) => e.id === v)?.titulo ?? v}`)} />
      )}
      {err ? (
        <div className="ec-par">
          <figure className="ok"><figcaption><span aria-hidden="true">✓</span> Así</figcaption>{lienzo(bien, null)}</figure>
          <figure className="ng"><figcaption><span aria-hidden="true">✗</span> Así no</figcaption>{lienzo(dib, err)}</figure>
        </div>
      ) : lienzo(dib, null)}
      <p className="fase">{fase}</p>
      <div className="controles-fig">
        <button type="button" className="secundario" onClick={() => setReproduce(!reproduce)} aria-pressed={reproduce}>
          {reproduce ? '⏸ Pausar' : '▶ Animar'}
        </button>
        <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
          onChange={(ev) => { setReproduce(false); setK(Number(ev.target.value)); }} />
      </div>
      <ul className="al-leyenda" aria-label="Qué se mide">
        {dib.medidas.map((m) => {
          const activa = !m.valor.startsWith('en otra fase');
          return (
            <li key={m.texto} className={'al-fila ' + (!activa ? 'inactiva' : m.ok ? 'ok' : 'ng')}>
              <span className={'al-num ' + (m.ok ? 'ok' : 'ng')} aria-hidden="true">{m.ok ? '✓' : '✗'}</span>
              <span className="al-texto">{m.texto}<span className="suave"> · referencia {m.referencia}</span></span>
              <span className="al-valor">{m.valor.replace(/^[✓✗] /, '')}</span>
            </li>
          );
        })}
      </ul>
      {err ? (
        <div className="al-error riesgo">
          <p><strong>Qué se ve.</strong> {err.que}</p>
          <p><strong>Cómo corregirlo.</strong> {err.correccion}</p>
        </div>
      ) : (
        <ul className="claves-si">{vista.queVer.map((t) => <li key={t}>{t}</li>)}</ul>
      )}
      {onErrores && <button type="button" className="secundario" onClick={onErrores}>✗ Ver errores comunes, con rayos X</button>}
      {agarre && <EsquemaAgarre g={agarre} ejercicioId={ejercicioId} enfoque={enfoque} />}
      {ocultos.length > 0 && (
        <p className="suave">No se ven aquí: {ocultos.join(', ')} (ver «Músculos»).</p>
      )}
      <p className="suave">Esquema orientativo, no una medición.</p>
    </section>
  );
}
