import { ORIGEN_BIBLIOTECA, type EntradaBiblioteca } from '../domain/biblioteca';

/** Pasos de la biblioteca (texto MIT, en español; sin revisión profesional). */
export function PasosBiblioteca({ e }: { e: EntradaBiblioteca }) {
  return (
    <details className="detalle">
      <summary>Paso a paso (biblioteca)</summary>
      <ol className="biblio-pasos">{e.pasos.map((p, i) => <li key={i}>{p}</li>)}</ol>
      <p className="suave">
        Texto de <a href={ORIGEN_BIBLIOTECA} target="_blank" rel="noreferrer">exercises-dataset</a> (MIT), sin revisión profesional.
        Si algo no encaja con las claves de arriba, manda la versión de la app.
      </p>
    </details>
  );
}
