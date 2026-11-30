import { useState } from 'react';
import { animacionAdaptada } from '../domain/adaptacionAnimada';
import { CONDICIONES, type Condicion, type CondicionId } from '../domain/adaptaciones';
import type { Ejecucion } from '../domain/ejecucion';
import type { Ejercicio } from '../domain/types';
import { Chips } from './Chips';
import { EjecucionAnimada } from './Figura';

/** Una animación con el ajuste de una condición, con sus claves y el aviso de que es una pauta general. */
export function AnimacionAdaptada({ ejecucion, condicion, ejercicio }: { ejecucion: Ejecucion; condicion: Condicion; ejercicio: Ejercicio }) {
  return (
    <figure className="con-adaptacion">
      <EjecucionAnimada
        key={`${ejercicio.id}-${condicion.id}`} ejecucion={ejecucion} zonas={ejercicio.zonasCargadas}
        titulo={`${ejercicio.nombre}, con tu adaptación: ${condicion.nombre}`} conColocacion={false}
      />
      {ejecucion.claves && ejecucion.claves.length > 0 && <ul className="claves-si">{ejecucion.claves.map((t) => <li key={t}>{t}</li>)}</ul>}
      {ejecucion.generica && <p className="suave">Dibujo aproximado del patrón «{ejercicio.patron}».</p>}
      <p className="suave">Pauta general de ejecución, no un tratamiento: si tienes un diagnóstico, manda la de tu profesional.</p>
    </figure>
  );
}

/** Pestaña «Cómo»: bajo los pasos, la animación adaptada de las condiciones marcadas que cambian algo visible en este ejercicio. */
export function ConAdaptacion({ ejercicio, base, condiciones }: { ejercicio: Ejercicio; base: Ejecucion | null; condiciones: CondicionId[] }) {
  const opciones = CONDICIONES.filter((c) => condiciones.includes(c.id))
    .map((c) => ({ c, e: animacionAdaptada(base, c, ejercicio) }))
    .filter((o): o is { c: Condicion; e: Ejecucion } => o.e !== null);
  const [elegida, setElegida] = useState<CondicionId | null>(null);
  if (opciones.length === 0) return null;
  const actual = opciones.find((o) => o.c.id === elegida) ?? opciones[0];
  return (
    <section className="con-adaptacion-seccion" aria-label="Con tu adaptación">
      <h4>Con tu adaptación: {actual.c.nombre}</h4>
      {opciones.length > 1 && (
        <Chips nombre="Adaptación" opciones={opciones.map((o) => o.c.id)} valor={actual.c.id} onElegir={setElegida} etiqueta={(id) => opciones.find((o) => o.c.id === id)?.c.nombre ?? id} />
      )}
      <AnimacionAdaptada ejecucion={actual.e} condicion={actual.c} ejercicio={ejercicio} />
    </section>
  );
}
