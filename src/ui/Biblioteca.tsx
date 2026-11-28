import { useState } from 'react';
import { ATRIBUCION_MEDIOS, ORIGEN_BIBLIOTECA, urlGif, urlImagen, type EntradaBiblioteca } from '../domain/biblioteca';

/**
 * Animación de la biblioteca externa (180×180, su tamaño de distribución: no se amplía), con la atribución obligatoria.
 * Se carga solo al abrir la hoja; sin conexión se avisa y queda el dibujo propio de la app.
 */
export function AnimacionBiblioteca({ e, nombre }: { e: EntradaBiblioteca; nombre: string }) {
  const [fallo, setFallo] = useState(false);
  return (
    <figure className="biblio">
      {fallo ? (
        <p className="biblio-sin suave">No se pudo cargar la animación (¿sin conexión?). Abajo tienes el dibujo de la app.</p>
      ) : (
        <img
          src={urlGif(e)} width={180} height={180} loading="lazy" decoding="async"
          alt={`Animación de ${nombre}`} onError={() => setFallo(true)}
          style={{ backgroundImage: `url(${urlImagen(e)})` }}
        />
      )}
      <figcaption>
        <span className="biblio-atrib">
          {ATRIBUCION_MEDIOS.split(' — ')[0]} — <a href={ATRIBUCION_MEDIOS.split(' — ')[1]} target="_blank" rel="noreferrer">gymvisual.com</a>
        </span>
        {e.nota && <span className="biblio-nota">{e.nota}</span>}
      </figcaption>
    </figure>
  );
}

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
