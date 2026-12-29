import { sinAcentos } from '../prehab';
import { AJUSTE_PIERNA } from './pierna';
import { AJUSTE_SUPERIOR } from './superior';
import type { AjusteEjercicio, Respaldo } from './tipos';

export type * from './tipos';

const AJUSTES: Record<string, AjusteEjercicio> = { ...AJUSTE_SUPERIOR, ...AJUSTE_PIERNA };
export const IDS_CON_AJUSTE = Object.keys(AJUSTES);

/** Ajuste de la máquina o ángulos de un ejercicio. Los ejercicios propios se buscan por nombre, como sus dibujos. */
export const ajusteDe = (id: string, nombre = ''): AjusteEjercicio | undefined => AJUSTES[id.startsWith('ej-propio-') ? sinAcentos(nombre).trim() : id];

export const RESPALDO: Record<Respaldo, { corto: string; clase: string; que: string }> = {
  estudio: { corto: 'Estudio', clase: 'verde', que: 'se midió con personas' },
  fabricante: { corto: 'Fabricante', clase: 'categoria', que: 'lo indica la guía de la máquina' },
  habitual: { corto: 'Costumbre', clase: 'sin', que: 'lo recomiendan entrenadores; no encontré un estudio' },
};
