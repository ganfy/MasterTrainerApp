import type { ReactNode } from 'react';
import type { Ejecucion } from '../domain/ejecucion';
import { EsquemaAgarre } from './AgarreEsquema';

/**
 * Instrucciones en pasos cortos y numerados: colócate (con la misma numeración ámbar del dibujo), agarra (esquema),
 * muévete (de la posición inicial a la final) y respira. Solo aparecen los pasos que tienen contenido.
 */
export function PasosEjecucion({ ejecucion, resumen, ejercicioId, enfoque, conFiguraAgarre = true }: {
  ejecucion: Ejecucion; resumen?: string; ejercicioId?: string; enfoque?: string;
  /** Con el dibujo del ancho y la mano; sin él (asas de una máquina de pierna), solo la frase. */
  conFiguraAgarre?: boolean;
}) {
  const ajustes = ejecucion.ajustes ?? [];
  const pasos: Array<{ titulo: string; cuerpo: ReactNode }> = [];
  if (ajustes.length) {
    pasos.push({
      titulo: 'Colócate',
      cuerpo: (
        <ol className="pasos-ajustes">
          {ajustes.map((a, i) => {
            // «Qué: cómo» → el qué en negrita, para leer de un vistazo.
            const [que, ...resto] = a.texto.split(/:\s+/);
            return (
              <li key={i}>
                <span className="num" aria-label={`Marca ${i + 1} del dibujo`}>{i + 1}</span>
                <span>{resto.length ? <><strong>{que}</strong>: {resto.join(': ')}</> : a.texto}</span>
              </li>
            );
          })}
        </ol>
      ),
    });
  }
  if (ejecucion.agarre) {
    pasos.push({
      titulo: 'Agarra',
      cuerpo: conFiguraAgarre ? <EsquemaAgarre g={ejecucion.agarre} ejercicioId={ejercicioId} enfoque={enfoque} /> : <p>{ejecucion.agarre.texto}</p>,
    });
  }
  pasos.push({
    titulo: ejecucion.estatico ? 'Mantén' : 'Muévete',
    cuerpo: ejecucion.estatico ? (
      <p>{ejecucion.fases[0]}.</p>
    ) : (
      <ol className="pasos-fases">
        <li><span className="fase-et">Inicio</span>{ejecucion.fases[0]}</li>
        <li aria-hidden="true" className="fase-flecha">↓</li>
        <li><span className="fase-et">Final</span>{ejecucion.fases[1]}</li>
        <li aria-hidden="true" className="fase-flecha">↺</li>
        <li><span className="fase-et">Vuelve</span>Igual, sin rebotes.</li>
      </ol>
    ),
  });
  pasos.push({
    titulo: 'Respira y ritmo',
    cuerpo: ejecucion.estatico
      ? <p>Respira normal; no aguantes el aire.</p>
      : <ul className="pasos-respira"><li><strong>Esfuerzo</strong>: suelta el aire.</li><li><strong>Vuelta</strong>: toma aire, 2–3 s.</li></ul>,
  });

  return (
    <section className="pasos" aria-label="Cómo hacerlo, paso a paso">
      {resumen && <p className="pasos-resumen">{resumen}</p>}
      <ol className="pasos-lista">
        {pasos.map((p, i) => (
          <li key={p.titulo} className="paso">
            <span className="paso-num" aria-hidden="true">{i + 1}</span>
            <div className="paso-cuerpo">
              <h4>{p.titulo}</h4>
              {p.cuerpo}
            </div>
          </li>
        ))}
      </ol>
      {(ajustes.length > 0 || ejecucion.agarre) && <p className="suave">Orientativo: ajusta a tu máquina.</p>}
    </section>
  );
}
