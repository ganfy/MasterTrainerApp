import { useState } from 'react';
import { db } from '../db/db';
import { ordenarDia } from '../db/semana';
import type { ItemPlan } from '../domain/types';
import { Chips, Hoja } from './Chips';

type Alcance = 'hoy' | 'rutina';

/**
 * Reordena las líneas de un día. «Solo este día» deja la rutina como está y guarda el orden en la sesión de esa fecha;
 * «En la rutina» cambia el orden de ese día de la semana, todas las semanas. Un día que todavía no llega solo admite lo segundo
 * (la sesión de una fecha futura no existe).
 */
export function ReordenarDiaHoja({ planId, fecha, nombreDia, lineas, futuro, soloFecha = false, onCerrar }: {
  planId: string; fecha: string; nombreDia: string; lineas: readonly ItemPlan[]; futuro: boolean;
  /** La rutina es solo de esa fecha: «En la rutina» cambia esa y no la del día de la semana. */
  soloFecha?: boolean; onCerrar: () => void;
}) {
  const [orden, setOrden] = useState<ItemPlan[]>([...lineas]);
  const [alcance, setAlcance] = useState<Alcance>(futuro ? 'rutina' : 'hoy');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const cambio = orden.some((it, i) => it.id !== lineas[i].id);

  const mover = (idx: number, d: -1 | 1) => {
    const j = idx + d;
    if (j < 0 || j >= orden.length) return;
    const copia = [...orden];
    [copia[idx], copia[j]] = [copia[j], copia[idx]];
    setOrden(copia);
  };

  async function guardar() {
    setGuardando(true);
    try {
      await ordenarDia(db, planId, orden.map((i) => i.id), alcance, fecha);
      onCerrar();
    } catch (e) {
      setError((e as Error).message);
      setGuardando(false);
    }
  }

  return (
    <Hoja titulo="Reordenar el día" onCerrar={onCerrar}>
      <p className="suave">Mueve cada línea con ↑ y ↓.</p>
      <ol className="lista-rutina">
        {orden.map((it, idx) => (
          <li key={it.id} className="fila-split">
            <span>
              <strong>{it.nombre}</strong>
              {it.bloque && <span className="suave"> · {it.bloque}</span>}
            </span>
            <span className="fila">
              <button type="button" disabled={idx === 0} aria-label={`Subir ${it.nombre}`} onClick={() => mover(idx, -1)}>↑</button>
              <button type="button" disabled={idx === orden.length - 1} aria-label={`Bajar ${it.nombre}`} onClick={() => mover(idx, 1)}>↓</button>
            </span>
          </li>
        ))}
      </ol>

      <h3>¿Dónde vale el orden?</h3>
      <Chips nombre="Dónde vale el orden" opciones={futuro ? (['rutina'] as const) : (['hoy', 'rutina'] as const)} valor={alcance} onElegir={setAlcance}
        etiqueta={(a) => (a === 'hoy' ? 'Solo este día' : 'En la rutina')} />
      <p className="suave">
        {alcance === 'hoy'
          ? `Solo el ${nombreDia.toLowerCase()} de esta fecha. La rutina queda como estaba y la semana siguiente vuelve a su orden.`
          : soloFecha
            ? 'Cambia el orden de la rutina de esta fecha. La de los ' + nombreDia.toLowerCase() + ' no cambia.'
            : `Cambia el orden de todos los ${nombreDia.toLowerCase()} de aquí en adelante.`}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" disabled={!cambio || guardando} onClick={() => void guardar()}>Guardar el orden</button>
    </Hoja>
  );
}
