import { useId, type CSSProperties } from 'react';
import { armarCuerpo } from '../domain/cuerpo/armar';
import type { Esqueleto } from '../domain/figura';
import type { NivelMusculo } from '../domain/silueta';

/**
 * Muñeco vectorial: el cuerpo gris de la silueta y, encima, cada músculo como una pieza dibujada propia. Los músculos
 * que trabajan se tiñen de rojo y su intensidad sigue la variable CSS `--esfuerzo` del contenedor.
 */
export function CuerpoVectorial({ e, musculos = {}, espalda = false }: { e: Esqueleto; musculos?: Record<string, NivelMusculo>; espalda?: boolean }) {
  const grupos = armarCuerpo(e, musculos, espalda);
  const id = useId().replace(/:/g, '');
  return (
    <g className="cu" style={{ '--cu-grad': `url(#cu${id})` } as CSSProperties}>
      <defs>
        <radialGradient id={`cu${id}`} cx="38%" cy="32%" r="85%"><stop offset="0" stopColor="#f7c3bc" /><stop offset="1" stopColor="#e48a84" /></radialGradient>
      </defs>
      {grupos.map((g) => (
        <g key={g.id} className={'sil-grupo cu-grupo' + (g.lejano ? ' lejano' : '')}>
          {g.base.map((d, i) => <path key={`b${i}`} d={d} className="sil-borde" />)}
          {g.base.map((d, i) => <path key={`r${i}`} d={d} className="sil-relleno" />)}
          {g.lineasBase.map((d, i) => <path key={`l${i}`} d={d} className="sil-linea" />)}
          {g.piezas.map((p) => <path key={p.id} d={p.d} className={`cu-${p.t}`}>{p.m && <title>{p.m}</title>}</path>)}
          {g.piezas.filter((p) => p.nivel).map((p) => <path key={`t${p.id}`} d={p.d} className={`cu-trab ${p.nivel}`} />)}
        </g>
      ))}
    </g>
  );
}
