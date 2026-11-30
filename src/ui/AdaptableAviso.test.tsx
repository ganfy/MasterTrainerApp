import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import { condicionesPara } from '../domain/adaptaciones';
import { grupoEnfoquesDe } from '../domain/enfoques';
import type { Ejercicio } from '../domain/types';
import { AdaptableAviso } from './Adaptaciones';

const EJ = ejercicios as unknown as Ejercicio[];
const html = (id: string, condiciones: never[] = []) => {
  const e = EJ.find((x) => x.id === id)!;
  return renderToStaticMarkup(<AdaptableAviso ejercicio={e} grupo={grupoEnfoquesDe(id)} condiciones={condiciones} onVer={() => {}} />);
};

describe('indicador «Se puede adaptar»', () => {
  it('lista las condiciones con las que puede adaptarse y ofrece ver las adaptaciones', () => {
    const h = html('ej-prensa-piernas');
    expect(h).toContain('Se puede adaptar');
    expect(h).toContain('Condromalacia');
    expect(h).toContain('Ver adaptaciones');
    expect(h).not.toContain('adaptable-chip on');
  });
  it('resalta las condiciones marcadas', () => {
    const h = html('ej-prensa-piernas', ['condromalacia'] as never[]);
    expect(h).toContain('adaptable-chip on');
    expect(h).toContain('Ver cómo adaptarlo a tu condición');
  });
  it('todos los ejercicios del catálogo muestran el indicador', () => {
    for (const e of EJ) {
      const h = renderToStaticMarkup(<AdaptableAviso ejercicio={e} grupo={grupoEnfoquesDe(e.id)} condiciones={[]} onVer={() => {}} />);
      expect(condicionesPara(e).length > 0 || h.length > 0, e.id).toBe(true);
      expect(h, e.id).toContain('Se puede adaptar');
    }
  });
});
