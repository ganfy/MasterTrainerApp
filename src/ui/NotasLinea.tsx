import { useState } from 'react';
import { condicionDe, type CondicionId } from '../domain/adaptaciones';
import { ETIQUETA_TIPO_CONSIDERACION, ordenarPorUrgencia } from '../domain/consideraciones';
import type { Consideracion } from '../domain/types';
import { Hoja } from './Chips';

/** Nota propia de una línea de la rutina y las consideraciones activas que le afectan. Cada una se abre con un toque. */
export function NotasLinea({ nota, consideraciones }: { nota?: string; consideraciones: Consideracion[] }) {
  const [abierta, setAbierta] = useState<Consideracion | null>(null);
  const texto = nota?.trim();
  if (!texto && consideraciones.length === 0) return null;
  const cond = abierta?.condicionId ? condicionDe(abierta.condicionId as CondicionId) : undefined;
  return (
    <div className="nota-linea">
      {texto && <p className="nota"><strong>Nota:</strong> {texto}</p>}
      {ordenarPorUrgencia(consideraciones).map((c) => (
        <button key={c.id} type="button" className={`consid ${c.tipo}`} onClick={() => setAbierta(c)}>
          <span aria-hidden="true">{c.tipo === 'restriccion' ? '■' : '▲'}</span>
          <span><strong>{ETIQUETA_TIPO_CONSIDERACION[c.tipo]}:</strong> {c.titulo}</span>
        </button>
      ))}
      {abierta && (
        <Hoja titulo={abierta.titulo} onCerrar={() => setAbierta(null)}>
          <p className="suave">{ETIQUETA_TIPO_CONSIDERACION[abierta.tipo]}</p>
          {abierta.texto && <p className="texto-libre">{abierta.texto}</p>}
          {cond && <p className="suave">{cond.breve}</p>}
          <p className="suave">Es una nota tuya: no diagnostica ni cambia el semáforo.</p>
        </Hoja>
      )}
    </div>
  );
}
