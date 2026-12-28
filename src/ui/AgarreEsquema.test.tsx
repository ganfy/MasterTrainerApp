import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GRUPOS_ENFOQUE } from '../domain/enfoques';
import { ejecucionDe } from '../domain/ejecucion';
import ejercicios from '../seed/ejercicios.json';
import { cuadroAgarre, vistaAncho } from '../domain/agarre3d';
import { ANCHO_FRASE, EsquemaAgarre, PALMA_FRASE } from './AgarreEsquema';
import { PasosEjecucion } from './Instrucciones';


describe('esquema del agarre', () => {
  it('compara tus manos con tus hombros y dice con palabras el ancho y hacia dónde miran las palmas', () => {
    for (const ancho of ['estrecho', 'hombros', 'ancho'] as const) {
      for (const orientacion of ['prono', 'supino', 'neutro'] as const) {
        const html = renderToStaticMarkup(<EsquemaAgarre g={{ orientacion, ancho, con: 'barra', texto: 'x' }} />);
        expect(html).toContain('tus manos');
        expect(html).toContain('tus hombros');
        expect(html).toContain(ANCHO_FRASE[ancho]);
        expect(html).toMatch(new RegExp(`aria-current="true"[^]*?<strong>${{ prono: 'Prono', supino: 'Supino', neutro: 'Neutro' }[orientacion]}</strong>`));
        expect(html).toContain(PALMA_FRASE[orientacion].split(':')[1].trim().split(';')[0]);
      }
    }
  });

  it('las manos quedan dentro, sobre o fuera de la línea de los hombros según el ancho', () => {
    const anchura = (ancho: 'estrecho' | 'hombros' | 'ancho') => {
      const v = vistaAncho(cuadroAgarre({ orientacion: 'prono', ancho, con: 'barra', texto: '' }));
      const l = (p: [number, number][]) => Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
      return l(v.corcheteManos) / l(v.corcheteHombros);
    };
    expect(anchura('estrecho')).toBeLessThan(0.85);
    expect(anchura('hombros')).toBeGreaterThan(0.85);
    expect(anchura('hombros')).toBeLessThan(1.35);
    expect(anchura('ancho')).toBeGreaterThan(1.35);
  });

  it('usa la postura del propio ejercicio cuando tiene vista 3D (en el jalón, las manos arriba)', () => {
    const c = cuadroAgarre({ orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: '' }, 'ej-jalon', 'prono-ancho');
    expect(c.brazos[0].agarre[2]).toBeGreaterThan(c.torso.centro[2] + 30);
    const html = renderToStaticMarkup(<EsquemaAgarre g={{ orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: '' }} ejercicioId="ej-jalon" enfoque="prono-ancho" />);
    expect(html).not.toMatch(/NaN|Infinity/);
    expect(html).toContain('mn-una');
    expect(html).not.toContain('<image');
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
