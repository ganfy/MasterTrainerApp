import { useSyncExternalStore } from 'react';

/** «libre» ya no es una pestaña: entrenar fuera de la rutina se hace con «Añadir ejercicio» en el día. Su enlace lleva a la semana. */
export const PESTAÑAS_ENTRENAMIENTO = ['semana', 'rutinas', 'historial'] as const;
export type PestañaEntrenamiento = (typeof PESTAÑAS_ENTRENAMIENTO)[number];

export const PESTAÑAS_PREHAB = ['rutinas', 'catalogo'] as const;
export type PestañaPrehab = (typeof PESTAÑAS_PREHAB)[number];

export type Ruta =
  | { zona: 'menu' }
  | { zona: 'entrenamiento'; pestaña: PestañaEntrenamiento }
  | { zona: 'prehab'; pestaña: PestañaPrehab }
  | { zona: 'molestias' }
  | { zona: 'patrones' }
  | { zona: 'consideraciones' }
  | { zona: 'tests'; testId: string | null }
  | { zona: 'dieta' }
  | { zona: 'social' }
  | { zona: 'datos' };

/** Lee la ruta del hash (#/entrenamiento/rutinas). Lo desconocido lleva al menú. */
export function parseRuta(hash: string): Ruta {
  const [zona, pestaña] = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (zona === 'datos') return { zona: 'datos' };
  if (zona === 'dieta') return { zona: 'dieta' };
  if (zona === 'social') return { zona: 'social' };
  if (zona === 'molestias') return { zona: 'molestias' };
  if (zona === 'patrones') return { zona: 'patrones' };
  if (zona === 'consideraciones') return { zona: 'consideraciones' };
  if (zona === 'tests') return { zona: 'tests', testId: pestaña && /^[a-z0-9-]+$/.test(pestaña) ? pestaña : null };
  if (zona === 'entrenamiento') {
    const p = PESTAÑAS_ENTRENAMIENTO.find((x) => x === pestaña);
    return { zona: 'entrenamiento', pestaña: p ?? 'semana' };
  }
  if (zona === 'prehab') {
    const p = PESTAÑAS_PREHAB.find((x) => x === pestaña);
    return { zona: 'prehab', pestaña: p ?? 'rutinas' };
  }
  return { zona: 'menu' };
}

export function hashDe(ruta: Ruta): string {
  switch (ruta.zona) {
    case 'menu': return '#/';
    case 'datos': return '#/datos';
    case 'dieta': return '#/dieta';
    case 'social': return '#/social';
    case 'molestias': return '#/molestias';
    case 'patrones': return '#/patrones';
    case 'consideraciones': return '#/consideraciones';
    case 'tests': return ruta.testId ? `#/tests/${ruta.testId}` : '#/tests';
    case 'entrenamiento': return `#/entrenamiento/${ruta.pestaña}`;
    case 'prehab': return `#/prehab/${ruta.pestaña}`;
  }
}

/** Cambia de pantalla. Con `reemplazar` no se añade al historial (cambio de pestaña dentro de una zona). */
export function navegar(ruta: Ruta, reemplazar = false) {
  const destino = hashDe(ruta);
  if (window.location.hash === destino) return;
  if (reemplazar) window.location.replace(destino);
  else window.location.hash = destino;
}

function suscribir(avisar: () => void) {
  window.addEventListener('hashchange', avisar);
  return () => window.removeEventListener('hashchange', avisar);
}

export function useRuta(): Ruta {
  const hash = useSyncExternalStore(suscribir, () => window.location.hash, () => '');
  return parseRuta(hash);
}
