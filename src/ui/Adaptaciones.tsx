import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../db/db';
import { CONDICIONES, condicionesPara, consejosPara, type CondicionId } from '../domain/adaptaciones';
import { animacionAdaptada } from '../domain/adaptacionAnimada';
import type { Ejecucion } from '../domain/ejecucion';
import type { GrupoEnfoques } from '../domain/enfoques';
import type { Ejercicio, Movilidad } from '../domain/types';
import { ChipsMultiples } from './Chips';
import { AnimacionAdaptada } from './ConAdaptacion';
import { MovilidadHoja } from './EjercicioHoja';

/** Consejos para adaptar el ejercicio a las condiciones que elijas (se recuerdan en este dispositivo). */
export function Adaptaciones({ ejercicio, ejecucion, grupo, condiciones, onCambiar, onEnfoque }: {
  ejercicio: Ejercicio; ejecucion: Ejecucion | null; grupo?: GrupoEnfoques; condiciones: CondicionId[]; onCambiar: (c: CondicionId[]) => void;
  onEnfoque: (id: string) => void;
}) {
  const movilidades = useLiveQuery(() => db.movilidades.toArray(), [], [] as Movilidad[]);
  const [abierta, setAbierta] = useState<Movilidad | null>(null);
  // Aplican las condiciones con consejos para este ejercicio o con notas en alguna de sus colocaciones.
  const conNotas = new Set(grupo?.enfoques.flatMap((e) => Object.keys(e.condiciones ?? {})) ?? []);
  const aplican = CONDICIONES.filter((c) => condicionesPara(ejercicio).includes(c) || conNotas.has(c.id));
  const elegidas = CONDICIONES.filter((c) => condiciones.includes(c.id) && aplican.includes(c));

  if (aplican.length === 0) {
    return <p className="suave">Para este ejercicio aún no hay adaptaciones por condición.</p>;
  }
  return (
    <section className="adaptaciones" aria-label="Adaptaciones por condición">
      <p className="suave">Elige lo que te aplica: ✓ conviene · ▲ con cuidado.</p>
      <ChipsMultiples nombre="Condiciones" opciones={aplican.map((c) => c.id)} valores={condiciones.filter((c) => aplican.some((a) => a.id === c))}
        onCambiar={(v) => onCambiar([...condiciones.filter((c) => !aplican.some((a) => a.id === c)), ...v])}
        etiqueta={(id) => aplican.find((c) => c.id === id)?.nombre ?? id} />
      {elegidas.map((c) => {
        const mejores = grupo?.enfoques.filter((e) => e.condiciones?.[c.id]?.tipo === 'recomendado') ?? [];
        const cuidado = grupo?.enfoques.filter((e) => e.condiciones?.[c.id]?.tipo === 'precaucion') ?? [];
        const prehab = c.prehab.map((id) => movilidades.find((m) => m.id === id)).filter((m): m is Movilidad => !!m);
        return (
          <article key={c.id} className="adapta-tarjeta">
            <h4>{c.nombre}</h4>
            <p className="suave">{c.breve}</p>
            {(mejores.length > 0 || cuidado.length > 0) && (
              <div className="adapta-enfoques">
                {mejores.map((e) => (
                  <button key={e.id} type="button" className="adapta-enf recomendado" onClick={() => onEnfoque(e.id)}>
                    <span aria-hidden="true">✓</span> <strong>{e.nombre}</strong> · {e.condiciones![c.id]!.texto}
                  </button>
                ))}
                {cuidado.map((e) => (
                  <button key={e.id} type="button" className="adapta-enf precaucion" onClick={() => onEnfoque(e.id)}>
                    <span aria-hidden="true">▲</span> <strong>{e.nombre}</strong> · {e.condiciones![c.id]!.texto}
                  </button>
                ))}
              </div>
            )}
            {(() => { const anim = animacionAdaptada(ejecucion, c, ejercicio); return anim ? <AnimacionAdaptada ejecucion={anim} condicion={c} ejercicio={ejercicio} /> : null; })()}
            {consejosPara(c, ejercicio).length > 0 && <ul className="claves-si">{consejosPara(c, ejercicio).map((t) => <li key={t}>{t}</li>)}</ul>}
            {prehab.length > 0 && (
              <>
                <p className="adapta-antes">Antes de entrenar</p>
                <div className="chips">
                  {prehab.map((m) => <button key={m.id} type="button" className="chip" onClick={() => setAbierta(m)}>{m.nombre}</button>)}
                </div>
              </>
            )}
          </article>
        );
      })}
      <p className="suave">Pautas generales, no un tratamiento: si tienes pauta profesional, manda esa. Dolor &gt; 3/10 o que sigue al día siguiente: regístralo y ajusta. Borrador pendiente de revisión.</p>
      {abierta && <MovilidadHoja movilidad={abierta} onCerrar={() => setAbierta(null)} />}
    </section>
  );
}
