import { useEffect, useRef } from 'react';
interface Props<T extends string | number> {
  opciones: readonly T[];
  valor: T | null;
  onElegir: (v: T) => void;
  etiqueta?: (v: T) => string;
  nombre: string;
}

/** Botones de elección única (listas cerradas). */
export function Chips<T extends string | number>({ opciones, valor, onElegir, etiqueta, nombre }: Props<T>) {
  return (
    <div className="chips" role="radiogroup" aria-label={nombre}>
      {opciones.map((o) => (
        <button
          key={String(o)}
          type="button"
          role="radio"
          aria-checked={valor === o}
          className={'chip' + (valor === o ? ' on' : '')}
          onClick={() => onElegir(o)}
        >
          {etiqueta ? etiqueta(o) : String(o)}
        </button>
      ))}
    </div>
  );
}

/** Botones de elección múltiple (listas cerradas): cada uno se marca o se desmarca. */
export function ChipsMultiples<T extends string>({ opciones, valores, onCambiar, nombre, etiqueta }: {
  opciones: readonly T[]; valores: readonly T[]; onCambiar: (v: T[]) => void; nombre: string; etiqueta?: (v: T) => string;
}) {
  return (
    <div className="chips" role="group" aria-label={nombre}>
      {opciones.map((o) => {
        const on = valores.includes(o);
        return (
          <button key={o} type="button" role="checkbox" aria-checked={on} className={'chip' + (on ? ' on' : '')}
            onClick={() => onCambiar(on ? valores.filter((v) => v !== o) : [...valores, o])}>
            {etiqueta ? etiqueta(o) : o}
          </button>
        );
      })}
    </div>
  );
}

/** Hojas abiertas, de la más antigua a la más reciente: Escape cierra solo la de encima. */
const abiertas: Array<() => void> = [];
function alPulsar(e: KeyboardEvent) {
  if (e.key !== 'Escape' || abiertas.length === 0) return;
  e.preventDefault();
  abiertas[abiertas.length - 1]();
}

export function Hoja({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  const cerrar = useRef(onCerrar);
  useEffect(() => { cerrar.current = onCerrar; });
  useEffect(() => {
    const f = () => cerrar.current();
    abiertas.push(f);
    if (abiertas.length === 1) window.addEventListener('keydown', alPulsar);
    return () => {
      const i = abiertas.indexOf(f);
      if (i >= 0) abiertas.splice(i, 1);
      if (abiertas.length === 0) window.removeEventListener('keydown', alPulsar);
    };
  }, []);
  return (
    <div className="velo" onClick={onCerrar}>
      <div className="hoja" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <div className="hoja-cab">
          <h2>{titulo}</h2>
          <button type="button" className="icono" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
