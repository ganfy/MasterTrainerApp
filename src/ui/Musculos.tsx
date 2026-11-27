import { capasMusculares, recorteVertical, vistaPrincipal, type CapaMuscular, type Forma, type Vista } from '../domain/musculos';
import { Silueta } from './Cuerpo';

function Capas({ capas }: { capas: CapaMuscular[] }) {
  return (
    <g>
      {capas.map((c) => c.formas.map((f: Forma, i) => (
        <ellipse key={`${c.nombre}-${i}`} className={`musculo ${c.nivel}`} cx={f.x} cy={f.y} rx={f.rx} ry={f.ry}
          transform={f.rot ? `rotate(${f.rot} ${f.x} ${f.y})` : undefined}>
          <title>{c.nombre}</title>
        </ellipse>
      )))}
    </g>
  );
}

const descripcion = (primarios: string[], secundarios: string[]) =>
  `Músculos que trabaja: ${primarios.join(', ') || 'sin datos'}${secundarios.length ? `. Secundarios: ${secundarios.join(', ')}` : ''}`;

/** Miniatura junto al nombre del ejercicio: la vista donde más se nota el trabajo, recortada al tramo del cuerpo que importa. */
export function MusculosMini({ primarios, secundarios, alto = 64 }: { primarios: string[]; secundarios: string[]; alto?: number }) {
  const vista: Vista = vistaPrincipal(primarios, secundarios);
  const capas = capasMusculares(primarios, secundarios, vista);
  if (capas.length === 0) return null;
  const { y0, y1 } = recorteVertical(capas);
  const ancho = Math.round((alto * 112) / (y1 - y0));
  return (
    <svg className="mini-musculos" viewBox={`-56 ${y0} 112 ${y1 - y0}`} width={ancho} height={alto} role="img"
      aria-label={`${descripcion(primarios, secundarios)} (vista ${vista === 'frente' ? 'de frente' : 'de espalda'})`}>
      <Silueta />
      <Capas capas={capas} />
    </svg>
  );
}

/** Silueta de frente y de espalda con los músculos principales (color pleno) y secundarios (color suave). */
export function MusculosMapa({ primarios, secundarios, titulo }: { primarios: string[]; secundarios: string[]; titulo: string }) {
  const frente = capasMusculares(primarios, secundarios, 'frente');
  const espalda = capasMusculares(primarios, secundarios, 'espalda');
  return (
    <>
      <svg className="cuerpo" viewBox="0 0 300 322" role="img" aria-label={`${titulo}. ${descripcion(primarios, secundarios)}`}>
        <g transform="translate(75 6)"><Silueta /><Capas capas={frente} /><text x={0} y={314} textAnchor="middle" className="cuerpo-rotulo">Frente</text></g>
        <g transform="translate(225 6)"><Silueta /><Capas capas={espalda} /><text x={0} y={314} textAnchor="middle" className="cuerpo-rotulo">Espalda</text></g>
      </svg>
      <ul className="leyenda-musculos" aria-label="Músculos">
        {primarios.map((m) => <li key={`p-${m}`} className="principal">{m}</li>)}
        {secundarios.filter((m) => !primarios.includes(m)).map((m) => <li key={`s-${m}`} className="secundario">{m}</li>)}
      </ul>
    </>
  );
}

/** Botón redondo «?» que abre la guía del ejercicio. */
export function BotonGuia({ nombre, onClick }: { nombre: string; onClick: () => void }) {
  return (
    <button type="button" className="guia" title="Guía: ejecución y músculos" aria-label={`Guía de ${nombre}: ejecución y músculos`} onClick={onClick}>?</button>
  );
}
