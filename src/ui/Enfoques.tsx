import type { CondicionId } from '../domain/adaptaciones';
import { condicionDe, notaDe } from '../domain/adaptaciones';
import type { GrupoEnfoques } from '../domain/enfoques';

/** Marca de un enfoque según las condiciones elegidas: ✓ si conviene, ▲ si pide cuidado. */
function marca(e: GrupoEnfoques['enfoques'][number], condiciones: CondicionId[]): '' | ' ✓' | ' ▲' {
  const notas = condiciones.map((c) => notaDe(e, c)).filter(Boolean);
  if (notas.some((n) => n!.tipo === 'precaucion')) return ' ▲';
  if (notas.some((n) => n!.tipo === 'recomendado')) return ' ✓';
  return '';
}

/** Selector de colocación o variante: cambia los músculos del dibujo, del mapa y de la vista en primera persona. */
export function SelectorEnfoque({ grupo, valor, onElegir, condiciones }: {
  grupo: GrupoEnfoques; valor: string; onElegir: (id: string) => void; condiciones: CondicionId[];
}) {
  const e = grupo.enfoques.find((x) => x.id === valor) ?? grupo.enfoques[0];
  const notas = condiciones.flatMap((c) => { const n = notaDe(e, c); return n ? [{ c, n }] : []; });
  // A la vista, solo lo que pide cuidado; lo que conviene ya lleva su ✓ en el botón.
  const cuidado = notas.filter(({ n }) => n.tipo === 'precaucion');
  return (
    <section className="enfoque" aria-label={grupo.titulo}>
      <p className="enfoque-titulo">{grupo.titulo}</p>
      <div className="chips enfoque-chips" role="radiogroup" aria-label={grupo.titulo}>
        {grupo.enfoques.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={x.id === e.id} className={'chip' + (x.id === e.id ? ' on' : '')} onClick={() => onElegir(x.id)}>
            {x.corto}{marca(x, condiciones)}
          </button>
        ))}
      </div>
      {cuidado.map(({ c, n }) => <p key={c} className="enfoque-nota precaucion"><span aria-hidden="true">▲</span> {condicionDe(c)?.nombre}: {n.texto}</p>)}
    </section>
  );
}

/** Qué cambia la opción elegida: para el detalle de la guía. */
export function DetalleEnfoque({ grupo, valor }: { grupo: GrupoEnfoques; valor: string }) {
  const e = grupo.enfoques.find((x) => x.id === valor) ?? grupo.enfoques[0];
  return (
    <div className="enfoque-tarjeta">
      <p className="enfoque-efecto"><strong>{e.nombre}.</strong> {e.efecto}</p>
      <p className="enfoque-como">{e.como.join(' ')}</p>
      {grupo.nota && <p className="enfoque-como">{grupo.nota}</p>}
    </div>
  );
}
