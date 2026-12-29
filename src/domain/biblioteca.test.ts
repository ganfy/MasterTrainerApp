import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import { IDS_CON_BIBLIOTECA, bibliotecaDe } from './biblioteca';

describe('biblioteca externa', () => {
  const ids = new Set([...(ejercicios as Array<{ id: string }>).map((e) => e.id), ...(movilidades as Array<{ id: string }>).map((m) => m.id)]);

  it('solo enlaza ejercicios y prehab que existen en el catálogo', () => {
    for (const id of IDS_CON_BIBLIOTECA) expect(ids.has(id), id).toBe(true);
    expect(IDS_CON_BIBLIOTECA.length).toBeGreaterThan(80);
  });

  it('cada entrada trae pasos en español', () => {
    for (const id of IDS_CON_BIBLIOTECA) expect(bibliotecaDe(id)!.pasos.length, id).toBeGreaterThan(1);
  });
});
