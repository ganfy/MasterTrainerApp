import { recorte, resaltar, vistaPrincipal } from '../domain/anatomia';
import { FiguraAnatomica } from './Anatomia';

const descripcion = (primarios: string[], secundarios: string[]) =>
  `Músculos que trabaja: ${primarios.join(', ') || 'sin datos'}${secundarios.length ? `. Secundarios: ${secundarios.join(', ')}` : ''}`;

/** Miniatura junto al nombre del ejercicio: la vista donde más se nota el trabajo, recortada al tramo del cuerpo que importa. */
export function MusculosMini({ primarios, secundarios, alto = 64, ancho: anchoFijo, decorativo = false }: {
  primarios: string[]; secundarios: string[]; alto?: number;
  /** Ancho fijo (la figura se centra dentro): así una lista de miniaturas queda alineada. */
  ancho?: number;
  /** Para filas que ya dicen los músculos con palabras: el dibujo se oculta a los lectores de pantalla. */
  decorativo?: boolean;
}) {
  const res = resaltar(primarios, secundarios);
  if (Object.keys(res).length === 0) return null;
  const vista = vistaPrincipal(res);
  const r = recorte(vista, res);
  const ancho = anchoFijo ?? Math.round((alto * r.w) / r.h);
  const accesible = decorativo
    ? { 'aria-hidden': true as const }
    : { role: 'img', 'aria-label': `${descripcion(primarios, secundarios)} (vista ${vista === 'frente' ? 'de frente' : 'de espalda'})` };
  return (
    <svg className="mini-musculos" viewBox={`${r.x} ${r.y} ${r.w} ${r.h}`} width={ancho} height={alto} {...accesible}>
      <FiguraAnatomica vista={vista} resaltados={res} detalle={false} />
    </svg>
  );
}

/** Figura de frente y de espalda con los músculos principales (color pleno) y secundarios (color suave). */
export function MusculosMapa({ primarios, secundarios, titulo }: { primarios: string[]; secundarios: string[]; titulo: string }) {
  const res = resaltar(primarios, secundarios);
  return (
    <>
      <svg className="cuerpo" viewBox="0 0 400 520" role="img" aria-label={`${titulo}. ${descripcion(primarios, secundarios)}`}>
        <FiguraAnatomica vista="frente" resaltados={res} />
        <text x={100} y={514} textAnchor="middle" className="cuerpo-rotulo">Frente</text>
        <g transform="translate(200 0)">
          <FiguraAnatomica vista="espalda" resaltados={res} />
          <text x={100} y={514} textAnchor="middle" className="cuerpo-rotulo">Espalda</text>
        </g>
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
