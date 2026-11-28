import { ALINEACION_GENERAL, ETIQUETA_ARTICULACION, PROCEDENCIA, type Articulacion, type ClavesEjecucion } from '../domain/claves';

const ORDEN: Articulacion[] = ['pies', 'rodillas', 'caderaColumna', 'brazos', 'recorrido'];

/** Claves de ejecución (✓), compensaciones que conviene evitar (✗) y una tarjeta por articulación. */
export function ClavesPanel({ claves, titulo = true }: { claves: ClavesEjecucion; titulo?: boolean }) {
  return (
    <section className="claves-panel" aria-label="Claves de ejecución">
      {titulo && <h3>Claves de ejecución</h3>}
      <div className="claves-dos">
        <div>
          <h4>Haz</h4>
          <ul className="claves-si">{claves.claves.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div>
          <h4>Evita</h4>
          <ul className="claves-no">{claves.evitar.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
      <h4>Articulación por articulación</h4>
      <dl className="claves-art rejilla">
        {ORDEN.map((a) => (
          <div key={a}><dt>{ETIQUETA_ARTICULACION[a]}</dt><dd>{claves.articulaciones[a]}</dd></div>
        ))}
      </dl>
      <AlineacionGeneral />
      <p className="suave">
        Referencias de observación, no una plantilla rígida: no hay un ángulo que valga para todas y el recorrido se adapta a tu movilidad,
        tus proporciones y tus molestias. Estado: {claves.estado}. {PROCEDENCIA} Pendiente de revisión profesional.
      </p>
    </section>
  );
}

export function AlineacionGeneral() {
  return (
    <details className="detalle">
      <summary>Alineación general</summary>
      <dl className="claves-art">
        {ALINEACION_GENERAL.map((a) => <div key={a.titulo}><dt>{a.titulo}</dt><dd>{a.texto}</dd></div>)}
      </dl>
    </details>
  );
}
