import { useState } from 'react';

/** Preferencia de este navegador (enfoque elegido, condiciones, pestaña): si el almacenamiento falla, queda en memoria. */
export function usePreferencia<T>(clave: string, inicial: T, valida: (v: unknown) => v is T = (v): v is T => v !== undefined) {
  const [valor, setValor] = useState<T>(() => {
    try {
      const crudo = localStorage.getItem(clave);
      if (crudo === null) return inicial;
      const v: unknown = JSON.parse(crudo);
      return valida(v) ? v : inicial;
    } catch {
      return inicial;
    }
  });
  const guardar = (v: T) => {
    setValor(v);
    try { localStorage.setItem(clave, JSON.stringify(v)); } catch { /* sin almacenamiento: solo en memoria */ }
  };
  return [valor, guardar] as const;
}
