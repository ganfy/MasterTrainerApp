import datos from './biblioteca.json';

/**
 * Biblioteca externa de ejercicios (hasaneyldrm/exercises-dataset). De ella se usan los datos y los pasos en español
 * (licencia MIT, ver tools/LICENCIA-exercises-dataset.txt). Sus animaciones ya no se enlazan: cada entrada del catálogo tiene su
 * propio dibujo en la app.
 */

export interface EntradaBiblioteca {
  id: string;
  nombre: string;
  gif: string;
  imagen: string;
  objetivo: string;
  secundarios: string[];
  equipo: string;
  pasos: string[];
  /** Diferencias entre la versión de la biblioteca y la de la app. */
  nota: string | null;
}

export const ORIGEN_BIBLIOTECA = datos.origen;

const ENTRADAS = datos.entradas as Record<string, EntradaBiblioteca>;

/** Entrada de la biblioteca para un ejercicio o una entrada de prehab de la app. */
export const bibliotecaDe = (id: string): EntradaBiblioteca | undefined => ENTRADAS[id];


export const IDS_CON_BIBLIOTECA = Object.keys(ENTRADAS);
