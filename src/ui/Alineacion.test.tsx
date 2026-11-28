import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import zonas from '../seed/zonas.json';
import { objetivoTexto } from '../domain/alineacion';
import { GUIAS } from '../domain/tecnica';
import type { Zona } from '../domain/types';
import { FiguraGuia, TecnicaGuia, marcoDe } from './Alineacion';

const ZONAS = zonas as unknown as Zona[];
const MALO = /NaN|undefined|Infinity|\[object/;

describe('dibujo de las guías de técnica', () => {
  it('toda vista, estado y momento se dibuja sin NaN ni valores perdidos', () => {
    for (const g of GUIAS) for (const v of g.vistas) {
      v.estados.forEach((s, i) => {
        for (const k of [0, 0.3, 0.5, 0.8, 1]) {
          const svg = renderToStaticMarkup(<FiguraGuia vista={v} idx={i} k={k} titulo={g.nombre} />);
          expect(svg, `${g.id}/${v.id}/${s.id} k=${k}`).not.toMatch(MALO);
          expect(svg).toContain('<svg');
          expect(svg).toContain('role="img"');
        }
      });
    }
  });

  it('el marco es fijo para todos los estados y momentos de una vista: nada se sale ni salta al animar', () => {
    for (const g of GUIAS) for (const v of g.vistas) {
      const m = marcoDe(v);
      for (const n of [m.x, m.y, m.w, m.h]) expect(Number.isFinite(n), `${g.id}/${v.id}`).toBe(true);
      expect(m.w, `${g.id}/${v.id}`).toBeGreaterThan(0);
      expect(m.h, `${g.id}/${v.id}`).toBeGreaterThan(0);
      // Entre vertical 3:4 y horizontal 2:1.
      expect(m.w / m.h, `${g.id}/${v.id}`).toBeGreaterThanOrEqual(0.75 - 1e-6);
      expect(m.w / m.h, `${g.id}/${v.id}`).toBeLessThanOrEqual(2 + 1e-6);
    }
  });

  it('la guía completa muestra las claves, las vistas, los estados, la leyenda con su valor de referencia y el aviso de contenido en borrador', () => {
    for (const g of GUIAS) {
      const html = renderToStaticMarkup(<TecnicaGuia guia={g} zonas={ZONAS} />);
      expect(html, g.id).not.toMatch(MALO);
      expect(html).toContain('Técnica y alineación');
      expect(html).toContain(g.nombre);
      for (const c of g.claves) expect(html.replace(/&#x27;/g, "'"), `${g.id}: clave`).toContain(c.replace(/&/g, '&amp;'));
      for (const m of g.vistas[0].marcas) expect(html, `${g.id}: referencia de «${m.texto}»`).toContain(objetivoTexto(m));
      expect(html).toContain('✓ Correcto');
      for (const s of g.vistas[0].estados.slice(1)) expect(html, `${g.id}: estado ${s.id}`).toContain(`✗ ${s.titulo}`);
      expect(html).toContain('borrador');
      expect(html).toContain('no son umbrales clínicos');
      // Las vistas con movimiento llevan los controles; solo las estáticas no.
      const animada = !g.vistas[0].estatica;
      expect(/Animar|Pausar/.test(html), g.id).toBe(animada);
    }
  });

  it('la vista de varias guías ofrece elegir ángulo; la de una sola no muestra ese selector', () => {
    const conVarias = GUIAS.find((g) => g.vistas.length > 1)!;
    expect(renderToStaticMarkup(<TecnicaGuia guia={conVarias} zonas={ZONAS} />)).toContain(conVarias.vistas[1].titulo);
    const conUna = GUIAS.find((g) => g.vistas.length === 1)!;
    expect(renderToStaticMarkup(<TecnicaGuia guia={conUna} zonas={ZONAS} />)).not.toContain('aria-label="Vista"');
  });
});
