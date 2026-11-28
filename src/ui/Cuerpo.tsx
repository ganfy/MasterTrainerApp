import { EJE_X, PAR, VISTAS } from '../domain/anatomia';
import type { Zona } from '../domain/types';
import { CapaZonas, FiguraAnatomica } from './Anatomia';

/**
 * Figura de frente y de espalda con las zonas resaltadas.
 * `valores`: de 0 a 1, intensidad con que se carga cada zona. `planificado`: zonas previstas (contorno punteado).
 * `estados`: estado del semáforo de cada zona (sustituye a `valores`).
 */
export function Cuerpo({ zonas, valores = {}, planificado = {}, estados, titulo }: {
  zonas: Zona[]; valores?: Record<string, number>; planificado?: Record<string, number>; estados?: Record<string, string>; titulo: string;
}) {
  const nombres = new Map(zonas.map((z) => [z.id, z.nombre]));
  return (
    <svg className="cuerpo" viewBox={`0 0 ${PAR.ancho} ${PAR.alto}`} role="img" aria-label={titulo}>
      {VISTAS.map((vista) => (
        <g key={vista} transform={`translate(${PAR.x[vista]} 0)`}>
          <g className="an-tenue"><FiguraAnatomica vista={vista} /></g>
          <CapaZonas vista={vista} valores={valores} planificado={planificado} nombres={nombres} estados={estados} />
          <text x={EJE_X[vista]} y={PAR.rotuloY} textAnchor="middle" className="cuerpo-rotulo">{vista === 'frente' ? 'Frente' : 'Espalda'}</text>
        </g>
      ))}
    </svg>
  );
}
