/** Pausar o animar, y mover el dibujo con el dedo del principio al final. */
export function Controles({ k, reproduce, onReproduce, onK }: { k: number; reproduce: boolean; onReproduce: (v: boolean) => void; onK: (k: number) => void }) {
  return (
    <div className="controles-fig">
      <button type="button" className="secundario" onClick={() => onReproduce(!reproduce)} aria-pressed={reproduce}>{reproduce ? '⏸ Pausar' : '▶ Animar'}</button>
      <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
        onChange={(ev) => { onReproduce(false); onK(Number(ev.target.value)); }} />
    </div>
  );
}
