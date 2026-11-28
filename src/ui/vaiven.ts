import { useEffect, useRef, useState } from 'react';

const PAUSA = 500;
const MOVIMIENTO = 1300;
const CICLO = 2 * (PAUSA + MOVIMIENTO);

/** Valor de 0 a 1 de un movimiento de ida y vuelta, con una pausa en cada extremo. */
export function curvaVaiven(t: number): number {
  const x = ((t % CICLO) + CICLO) % CICLO;
  if (x < PAUSA) return 0;
  if (x < PAUSA + MOVIMIENTO) return (x - PAUSA) / MOVIMIENTO;
  if (x < 2 * PAUSA + MOVIMIENTO) return 1;
  return 1 - (x - 2 * PAUSA - MOVIMIENTO) / MOVIMIENTO;
}

/**
 * La posición `k` del movimiento (0 = inicial, 1 = final) animada de ida y vuelta. Si la persona pide menos movimiento
 * en su sistema, empieza en pausa. `activo` en falso la deja quieta.
 */
export function useVaiven(activo: boolean, reiniciar: unknown) {
  const reducido = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [reproduce, setReproduce] = useState(!reducido && activo);
  const [k, setK] = useState(0);
  const reloj = useRef<number | null>(null);

  useEffect(() => {
    if (!reproduce || !activo) return;
    const inicio = performance.now();
    const paso = (ahora: number) => {
      setK(curvaVaiven(ahora - inicio));
      reloj.current = requestAnimationFrame(paso);
    };
    reloj.current = requestAnimationFrame(paso);
    return () => { if (reloj.current !== null) cancelAnimationFrame(reloj.current); };
  }, [reproduce, activo, reiniciar]);

  return { k: activo ? k : 0, setK, reproduce: reproduce && activo, setReproduce };
}
