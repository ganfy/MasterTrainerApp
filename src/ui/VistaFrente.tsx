import { useMemo, useState, type CSSProperties } from 'react';
import type { ErrorRX } from '../domain/erroresRX';
import type { VistaFrente as Vista } from '../domain/vistaFrente';
import { Chips } from './Chips';
import { ErrorComparado } from './ErroresComparados';
import { Figura, comoEscena, type Resaltados } from './Figura';
import { useVaiven } from './vaiven';

const suavizar = (k: number) => k * k * (3 - 2 * k);
const BIEN = 'bien';

/** El ejercicio mirado de frente, con el cuerpo entero, y al lado los errores que solo se ven desde ahí. */
export function VistaFrente({ vista, errores, musculos, nombre }: { vista: Vista; errores: ErrorRX[]; musculos: Resaltados; nombre: string }) {
  const [ver, setVer] = useState(BIEN);
  const error = errores.find((e) => e.id === ver);
  const { k, setK, reproduce, setReproduce } = useVaiven(true, `${vista.control.titulo}-${ver}`);
  const escena = useMemo(() => comoEscena(vista.control), [vista]);
  const chips = errores.length > 0 && (
    <Chips nombre="Qué ver" opciones={[BIEN, ...errores.map((e) => e.id)]} valor={error ? error.id : BIEN} onElegir={setVer}
      etiqueta={(v) => (v === BIEN ? '✓ Bien' : `✗ ${errores.find((e) => e.id === v)?.corto ?? v}`)} />
  );
  if (error) return <ErrorComparado x={error} k={k} reproduce={reproduce} onReproduce={setReproduce} onK={setK} chips={chips} />;
  return (
    <section className="ejecucion" aria-label={`De frente: ${nombre}`}>
      {chips}
      <p className="pp-titulo">{vista.control.titulo}</p>
      <div className="pp-marco ok" style={{ '--esfuerzo': suavizar(k).toFixed(3) } as CSSProperties}>
        <Figura ejecucion={escena} k={k} zonas={[]} titulo={`${nombre}, ${vista.control.titulo.toLowerCase()}. ${vista.queVer.join(' ')}`} musculos={musculos} conMarcas={false} />
      </div>
      <p className="fase">{vista.fases[k < 0.5 ? 0 : 1]}</p>
      <div className="controles-fig">
        <button type="button" className="secundario" onClick={() => setReproduce(!reproduce)} aria-pressed={reproduce}>{reproduce ? '⏸ Pausar' : '▶ Animar'}</button>
        <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
          onChange={(ev) => { setReproduce(false); setK(Number(ev.target.value)); }} />
      </div>
      <ul className="claves-si">{vista.queVer.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="suave">Las líneas verdes van de la rodilla al pie y de un lado al otro de la pelvis. Es un esquema orientativo.</p>
    </section>
  );
}
