import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface Pestana { id: string; titulo: string; contenido: ReactNode }

/** Pestañas accesibles (flechas, Inicio y Fin para moverse). La fila queda fija arriba al desplazarse por la hoja. */
export function Pestanas({ pestanas, activa, onCambiar, nombre }: {
  pestanas: Pestana[]; activa: string; onCambiar: (id: string) => void; nombre: string;
}) {
  const base = useId();
  const botones = useRef<Array<HTMLButtonElement | null>>([]);
  const actual = pestanas.find((p) => p.id === activa) ?? pestanas[0];
  const idx = pestanas.indexOf(actual);
  const mover = (e: KeyboardEvent) => {
    const destino = e.key === 'ArrowRight' ? idx + 1 : e.key === 'ArrowLeft' ? idx - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? pestanas.length - 1 : null;
    if (destino === null) return;
    e.preventDefault();
    const i = (destino + pestanas.length) % pestanas.length;
    onCambiar(pestanas[i].id);
    botones.current[i]?.focus();
  };
  return (
    <div className="tabs">
      <div className={'tabs-fila' + (pestanas.length <= 4 ? ' iguales' : '')} role="tablist" aria-label={nombre} onKeyDown={mover}>
        {pestanas.map((p, i) => (
          <button
            key={p.id} ref={(b) => { botones.current[i] = b; }} type="button" role="tab" id={`${base}-t-${p.id}`}
            aria-selected={p.id === actual.id} aria-controls={`${base}-p-${p.id}`} tabIndex={p.id === actual.id ? 0 : -1}
            className={'tab' + (p.id === actual.id ? ' on' : '')} onClick={() => onCambiar(p.id)}
          >
            {p.titulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-p-${actual.id}`} aria-labelledby={`${base}-t-${actual.id}`} className="tabs-panel">
        {actual.contenido}
      </div>
    </div>
  );
}
