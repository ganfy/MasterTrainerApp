import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import datos from './biblioteca.json';
import { IDS_CON_BIBLIOTECA, bibliotecaDe, urlGif } from './biblioteca';

describe('biblioteca externa', () => {
  const ids = new Set([...(ejercicios as Array<{ id: string }>).map((e) => e.id), ...(movilidades as Array<{ id: string }>).map((m) => m.id)]);

  it('solo enlaza ejercicios y prehab que existen en el catálogo', () => {
    for (const id of IDS_CON_BIBLIOTECA) expect(ids.has(id), id).toBe(true);
    expect(IDS_CON_BIBLIOTECA.length).toBeGreaterThan(80);
  });

  it('cada entrada trae animación, pasos en español y la atribución de los medios', () => {
    expect(datos.atribucionMedios).toBe('© Gym visual — https://gymvisual.com/');
    for (const id of IDS_CON_BIBLIOTECA) {
      const e = bibliotecaDe(id)!;
      expect(e.gif, id).toMatch(/^videos\/\d{4}-\w+\.gif$/);
      expect(e.pasos.length, id).toBeGreaterThan(1);
    }
  });

  it('los GIF se enlazan al repositorio original, fijados a un commit (no se copian)', () => {
    expect(datos.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(urlGif(bibliotecaDe('ej-prensa-trineo')!)).toBe(
      `https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/${datos.commit}/videos/1463-UqoiKG4.gif`.replace('UqoiKG4', bibliotecaDe('ej-prensa-trineo')!.gif.split('-')[1].replace('.gif', '')),
    );
  });
});
