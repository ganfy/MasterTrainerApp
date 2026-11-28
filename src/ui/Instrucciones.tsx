import type { ReactNode } from 'react';
import type { Ejecucion } from '../domain/ejecucion';
import { EsquemaAgarre } from './AgarreEsquema';

/**
 * Instrucciones en pasos cortos y numerados: colócate (con la misma numeración ámbar del dibujo), agarra (esquema),
 * muévete (de la posición inicial a la final) y respira. Solo aparecen los pasos que tienen contenido.
 */
export function PasosEjecucion({ ejecucion, resumen, ejercicioId, enfoque }: { ejecucion: Ejecucion; resumen?: string; ejercicioId?: string; enfoque?: string }) {
  const ajustes = ejecucion.ajustes ?? [];
  const pasos: Array<{ titulo: string; cuerpo: ReactNode }> = [];
  if (ajustes.length) {
    pasos.push({
      titulo: 'Colócate',
      cuerpo: (
        <ol className="pasos-ajustes">
          {ajustes.map((a, i) => <li key={i}><span className="num" aria-label={`Marca ${i + 1} del dibujo`}>{i + 1}</span><span>{a.texto}</span></li>)}
        </ol>
      ),
    });
  }
  if (ejecucion.agarre) pasos.push({ titulo: 'Agarra', cuerpo: <EsquemaAgarre g={ejecucion.agarre} ejercicioId={ejercicioId} enfoque={enfoque} /> });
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
        <li><span className="fase-et">Vuelve</span>Por el mismo camino, sin rebotes.</li>
      </ol>
    ),
  });
  pasos.push({
    titulo: 'Respira y ritmo',
    cuerpo: ejecucion.estatico
      ? <p>Respira con normalidad mientras mantienes la posición; no aguantes el aire.</p>
      : <p>Suelta el aire en la parte de más esfuerzo y tómalo al volver. La vuelta, en unos 2–3 segundos, controlada.</p>,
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
      {(ajustes.length > 0 || ejecucion.agarre) && <p className="suave">Orientativo: cada máquina es distinta, ajusta con las palancas de la tuya.</p>}
    </section>
  );
}
