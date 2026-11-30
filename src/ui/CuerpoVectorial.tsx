import { useId, type CSSProperties } from 'react';
import { armarCuerpo } from '../domain/cuerpo/armar';
import type { Esqueleto } from '../domain/figura';
import type { NivelMusculo } from '../domain/silueta';
import type { GrupoCuerpo } from '../domain/cuerpo/armar';

/** De lado, lo lejano va en un plano propio detrás de lo cercano; de frente, todo es un solo plano. */
const planos = (grupos: GrupoCuerpo[], lateral: boolean): GrupoCuerpo[][] =>
  lateral ? [grupos.filter((g) => g.lejano), grupos.filter((g) => !g.lejano)].filter((p) => p.length) : [grupos];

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
      {planos(grupos, e.vista === 'lateral').map((plano, i) => (
        <g key={i} className="cu-plano">
          {/* Piel: un solo contorno para todo el plano. Primero los trazos de cada forma (cuerpo y músculos, para que rodee también lo que sobresale)
              y encima sus rellenos, que tapan los trazos interiores: donde dos formas se superponen (cuello y hombros, por ejemplo) la silueta se funde. */}
          <g className="cu-piel">
            {plano.flatMap((g) => [...g.base, ...g.piezas.filter((p) => p.t !== 'l').map((p) => p.d)].map((d, k) => <path key={`${g.id}b${k}`} d={d} className="sil-borde" />))}
            {plano.flatMap((g) => [...g.base, ...g.piezas.filter((p) => p.t !== 'l').map((p) => p.d)].map((d, k) => <path key={`${g.id}r${k}`} d={d} className={'sil-relleno' + (g.lejano ? ' lejano' : '')} />))}
            {plano.flatMap((g) => g.lineasBase.map((d, k) => <path key={`${g.id}l${k}`} d={d} className="sil-linea" />))}
          </g>
          {plano.map((g) => (
            <g key={g.id} className={'sil-grupo cu-grupo' + (g.lejano ? ' lejano' : '')}>
              {g.piezas.map((p) => <path key={p.id} d={p.d} className={`cu-${p.t}`}>{p.m && <title>{p.m}</title>}</path>)}
              {g.piezas.filter((p) => p.nivel).map((p) => <path key={`t${p.id}`} d={p.d} className={`cu-trab ${p.nivel}`} />)}
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}
