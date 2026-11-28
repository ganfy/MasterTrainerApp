import { useId } from 'react';
import { CAPAS, TAMANO, ZONAS_DIBUJO, type Nivel, type Vista } from '../domain/anatomia';
import espaldaColor from '../assets/atlas/espalda.webp';
import espaldaGris from '../assets/atlas/espalda-gris.webp';
import frenteColor from '../assets/atlas/frente.webp';
import frenteGris from '../assets/atlas/frente-gris.webp';

const IMAGENES: Record<Vista, { color: string; gris: string }> = {
  frente: { color: frenteColor, gris: frenteGris },
  espalda: { color: espaldaColor, gris: espaldaGris },
};

const peso = (n?: Nivel) => (n === 'principal' ? 2 : n === 'secundario' ? 1 : 0);

/**
 * Cuerpo de una vista (coordenadas de la lámina recortada, ver `TAMANO`). Se coloca dentro de un <svg>.
 * El cuerpo va en gris; cada músculo resaltado recorta la misma región de la imagen en color
 * (con su textura natural) y le suma un tinte para que también se lea en las zonas más pálidas.
 * La intensidad sigue la variable CSS `--esfuerzo` (de 0 a 1) del contenedor, si existe.
 */
export function FiguraAnatomica({ vista, resaltados = {}, viva = false }: {
  vista: Vista;
  /** Músculos resaltados (por nombre) y con qué nivel. */
  resaltados?: Record<string, Nivel>;
  /** Los músculos principales «laten» suavemente (se apaga con la preferencia de movimiento reducido). */
  viva?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { ancho, alto } = TAMANO[vista];
  // Lo secundario va debajo de lo principal, para que un músculo principal se vea completo aunque se solape.
  const activas = CAPAS[vista]
    .map((c, i) => ({ c, i, nivel: resaltados[c.musculo] }))
    .filter((a): a is { c: (typeof CAPAS)[Vista][number]; i: number; nivel: Nivel } => !!a.nivel)
    .sort((a, b) => peso(a.nivel) - peso(b.nivel) || a.i - b.i);
  return (
    <g className={'an-figura' + (viva ? ' viva' : '')}>
      <image className="an-base" href={IMAGENES[vista].gris} x={0} y={0} width={ancho} height={alto} />
      {activas.length > 0 && (
        <defs>
          {activas.map(({ c, i }) => (
            <clipPath key={c.musculo} id={`${uid}-${i}`}><path d={c.d} clipRule="evenodd" /></clipPath>
          ))}
        </defs>
      )}
      {activas.map(({ c, i, nivel }) => (
        <g key={c.musculo} className={`an-musculo ${nivel}`}>
          <g clipPath={`url(#${uid}-${i})`}>
            <image className="an-color" href={IMAGENES[vista].color} x={0} y={0} width={ancho} height={alto} />
            <path className="an-tinte" d={c.d} fillRule="evenodd" />
          </g>
          <path className="an-borde" d={c.d} fillRule="evenodd"><title>{c.musculo}</title></path>
        </g>
      ))}
    </g>
  );
}

/**
 * Zonas resaltadas sobre la figura: relleno según la intensidad y contorno punteado para lo previsto.
 * Con `estados` (semáforo) se dibuja cada zona con su color y su trazo propios: rojo sólido y grueso, amarillo a rayas, verde punteado.
 */
export function CapaZonas({ vista, valores, planificado, nombres, estados }: {
  vista: Vista; valores: Record<string, number>; planificado: Record<string, number>; nombres: Map<string, string>;
  estados?: Record<string, string>;
}) {
  return (
    <g>
      {ZONAS_DIBUJO[vista].map((z) => {
        if (estados) {
          const e = estados[z.id];
          if (e !== 'rojo' && e !== 'amarillo' && e !== 'verde') return null;
          const comun = { className: `cuerpo-zona sem ${e}` };
          const t = <title>{`${nombres.get(z.id) ?? z.id}: ${e}`}</title>;
          return z.formas.map((f, i) => (f.tipo === 'c'
            ? <circle key={`${z.id}-${i}`} cx={f.x} cy={f.y} r={f.r} {...comun}>{t}</circle>
            : <ellipse key={`${z.id}-${i}`} cx={f.x} cy={f.y} rx={f.rx} ry={f.ry} {...comun}>{t}</ellipse>));
        }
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
