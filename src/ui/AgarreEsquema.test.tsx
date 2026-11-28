import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GRUPOS_ENFOQUE } from '../domain/enfoques';
import { ejecucionDe } from '../domain/ejecucion';
import ejercicios from '../seed/ejercicios.json';
import { ANCHO_FRASE, EsquemaAgarre, PALMA_FRASE } from './AgarreEsquema';
import { PasosEjecucion } from './Instrucciones';

const xManos = (html: string) => [...html.matchAll(/class="ag-mano" x="([\d.]+)"/g)].slice(0, 2).map((m) => Number(m[1]));

describe('esquema del agarre', () => {
  it('compara tus manos con tus hombros y dice con palabras el ancho y hacia dónde miran las palmas', () => {
    for (const ancho of ['estrecho', 'hombros', 'ancho'] as const) {
      for (const orientacion of ['prono', 'supino', 'neutro'] as const) {
        const html = renderToStaticMarkup(<EsquemaAgarre g={{ orientacion, ancho, con: 'barra', texto: 'x' }} />);
        expect(html).toContain('tus manos');
        expect(html).toContain('tus hombros');
        expect(html).toContain(ANCHO_FRASE[ancho]);
        expect(html).toContain(PALMA_FRASE[orientacion].split(':')[1].trim().split(';')[0]);
      }
    }
  });

  it('las manos quedan dentro, sobre o fuera de la línea de los hombros según el ancho', () => {
    const sep = (ancho: 'estrecho' | 'hombros' | 'ancho') => {
      const [a, b] = xManos(renderToStaticMarkup(<EsquemaAgarre g={{ orientacion: 'prono', ancho, con: 'barra', texto: '' }} />));
      return b - a;
    };
    expect(sep('estrecho')).toBeLessThan(sep('hombros'));
    expect(sep('hombros')).toBeLessThan(sep('ancho'));
  });

  it('los agarres del catálogo no se contradicen: el ancho del dibujo y el del texto coinciden', () => {
    for (const g of GRUPOS_ENFOQUE) {
      for (const e of g.enfoques) {
        if (!e.agarre) continue;
        if (/al ancho de los hombros/.test(e.agarre.texto)) expect(e.agarre.ancho, `${g.id}/${e.id}`).toBe('hombros');
        if (/manos juntas/i.test(e.agarre.texto)) expect(e.agarre.ancho, `${g.id}/${e.id}`).toBe('estrecho');
      }
    }
  });
});

describe('instrucciones en pasos', () => {
  it('ordena colócate, agarra, muévete y respira, con inicio y final del movimiento', () => {
    const e = (ejercicios as Array<{ id: string; patron: string }>).find((x) => x.id === 'ej-jalon')!;
    const ej = ejecucionDe(e)!;
    const html = renderToStaticMarkup(<PasosEjecucion ejecucion={ej} />);
    const orden = ['Colócate', 'Agarra', 'Muévete', 'Respira y ritmo'].map((t) => html.indexOf(t));
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
    expect(html).toContain(ej.fases[0]);
    expect(html).toContain(ej.fases[1]);
  });
});
