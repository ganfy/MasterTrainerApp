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

export function Hoja({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: React.ReactNode }) {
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
