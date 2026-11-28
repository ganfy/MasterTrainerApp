import { CAPAS, SILUETA, ZONAS_DIBUJO, trazos, type Nivel, type Vista } from '../domain/anatomia';

const peso = (n?: Nivel) => (n === 'principal' ? 2 : n === 'secundario' ? 1 : 0);

/** Silueta + músculos de una vista (coordenadas del lienzo de 200 × 500). Se coloca dentro de un <svg>. */
export function FiguraAnatomica({ vista, resaltados = {}, detalle = true }: {
  vista: Vista;
  /** Músculos resaltados (por nombre) y con qué nivel. */
  resaltados?: Record<string, Nivel>;
  /** Con `false` solo se dibujan la silueta y lo resaltado (para miniaturas). */
  detalle?: boolean;
}) {
  const silueta = SILUETA[vista];
  // Lo resaltado va encima de lo demás, para que un músculo se vea completo aunque se solape con otro.
  const capas = CAPAS[vista]
    .map((c, i) => ({ c, i, nivel: c.musculo ? resaltados[c.musculo] : undefined }))
    .filter(({ c, nivel }) => detalle || (c.musculo && nivel))
    .sort((a, b) => peso(a.nivel) - peso(b.nivel) || a.i - b.i);
  return (
    <g className="an-figura">
      <g className="an-contorno">{silueta.flatMap((p, i) => trazos(p).map((d, k) => <path key={`o${i}-${k}`} d={d} />))}</g>
      <g className="an-cuerpo">{silueta.flatMap((p, i) => trazos(p).map((d, k) => <path key={`c${i}-${k}`} d={d} />))}</g>
      {capas.map(({ c, nivel }) => {
        return (
          <g key={c.id} className={'an-musculo' + (nivel ? ` ${nivel}` : '')}>
            {c.partes.flatMap((p, i) => trazos(p).map((d, k) => <path key={`${i}-${k}`} d={d}>{k === 0 && i === 0 && c.musculo ? <title>{c.musculo}</title> : null}</path>))}
          </g>
        );
      })}
    </g>
  );
}

/** Zonas resaltadas sobre la figura: relleno según la intensidad y contorno punteado para lo previsto. */
export function CapaZonas({ vista, valores, planificado, nombres }: {
  vista: Vista; valores: Record<string, number>; planificado: Record<string, number>; nombres: Map<string, string>;
}) {
  return (
    <g>
      {ZONAS_DIBUJO[vista].map((z) => {
        const v = valores[z.id] ?? 0;
        const p = planificado[z.id] ?? 0;
        if (v <= 0 && p <= 0) return null;
        return z.formas.map((f, i) => {
          const comun = {
            className: 'cuerpo-zona' + (v > 0 ? ' on' : '') + (p > 0 ? ' plan' : ''),
            style: v > 0 ? { fillOpacity: 0.3 + 0.62 * Math.min(1, v) } : undefined,
          };
          const t = <title>{nombres.get(z.id) ?? z.id}</title>;
          return f.tipo === 'c'
            ? <circle key={`${z.id}-${i}`} cx={f.x} cy={f.y} r={f.r} {...comun}>{t}</circle>
            : <ellipse key={`${z.id}-${i}`} cx={f.x} cy={f.y} rx={f.rx} ry={f.ry} {...comun}>{t}</ellipse>;
        });
      })}
    </g>
  );
}
