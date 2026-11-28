import { ALINEACION_GENERAL, ETIQUETA_ARTICULACION, PROCEDENCIA, type Articulacion, type ClavesEjecucion } from '../domain/claves';

const ORDEN: Articulacion[] = ['pies', 'rodillas', 'caderaColumna', 'brazos', 'recorrido'];

/** Claves de ejecución (✓), compensaciones que conviene evitar (✗) y guía por articulación. */
export function ClavesPanel({ claves }: { claves: ClavesEjecucion }) {
  return (
    <section className="claves-panel" aria-label="Claves de ejecución">
      <h3>Claves de ejecución</h3>
      <ul className="claves-si">{claves.claves.map((t) => <li key={t}>{t}</li>)}</ul>
      <h4>Evita</h4>
      <ul className="claves-no">{claves.evitar.map((t) => <li key={t}>{t}</li>)}</ul>
      <details className="detalle">
        <summary>Por articulación</summary>
        <dl className="claves-art">
          {ORDEN.map((a) => (
            <div key={a}><dt>{ETIQUETA_ARTICULACION[a]}</dt><dd>{claves.articulaciones[a]}</dd></div>
          ))}
        </dl>
      </details>
      <AlineacionGeneral />
      <p className="suave">
        Referencias de observación, no una plantilla rígida: no hay un ángulo que valga para todas (por ejemplo, 90°) y el recorrido se
        adapta a tu movilidad, tus proporciones y tus molestias. Estado: {claves.estado} · fuente: {claves.fuente}. {PROCEDENCIA} Pendiente de revisión profesional.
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
