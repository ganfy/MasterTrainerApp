import datos from './biblioteca.json';

/**
 * Biblioteca externa de ejercicios (hasaneyldrm/exercises-dataset). De ella se usan los datos y los pasos en español
 * (licencia MIT, ver tools/LICENCIA-exercises-dataset.txt). Las animaciones GIF son © Gym visual: no se copian al
 * repositorio; se enlazan desde el original, fijado a un commit, y siempre con su atribución. Si no hay conexión, la
 * hoja sigue mostrando el dibujo propio de la app.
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
export const ATRIBUCION_MEDIOS = datos.atribucionMedios;
const BASE = `https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/${datos.commit}/`;

const ENTRADAS = datos.entradas as Record<string, EntradaBiblioteca>;

/** Entrada de la biblioteca para un ejercicio o una entrada de prehab de la app. */
export const bibliotecaDe = (id: string): EntradaBiblioteca | undefined => ENTRADAS[id];

export const urlGif = (e: EntradaBiblioteca) => BASE + e.gif;
export const urlImagen = (e: EntradaBiblioteca) => BASE + e.imagen;

export const IDS_CON_BIBLIOTECA = Object.keys(ENTRADAS);
