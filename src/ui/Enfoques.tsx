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
      <div className="enfoque-tarjeta">
        <p className="enfoque-efecto"><strong>{e.nombre}.</strong> {e.efecto}</p>
        <p className="enfoque-como">{e.como.join(' ')}</p>
        <p className="enfoque-musculos">
          {e.primarios.map((m) => <span key={m} className="m-chip principal">{m}</span>)}
          {e.secundarios.map((m) => <span key={m} className="m-chip secundario">{m}</span>)}
        </p>
        {notas.map(({ c, n }) => (
          <p key={c} className={'enfoque-nota ' + n.tipo}>
            <span aria-hidden="true">{n.tipo === 'recomendado' ? '✓' : '▲'}</span> {condicionDe(c)?.nombre}: {n.texto}
          </p>
        ))}
      </div>
    </section>
  );
}
