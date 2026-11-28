import { describe, expect, it } from 'vitest';
import ejercicios from '../../seed/ejercicios.json';
import zonas from '../../seed/zonas.json';
import { MUESTRAS_K, leerVista, validarGuias } from '../alineacion';
import { GUIAS, guiasDe } from './index';

const idsEjercicio = ejercicios.map((e) => e.id);
const idsZona = zonas.map((z) => z.id);

describe('guías de técnica y alineación (catálogo)', () => {
  it('pasan la validación completa: trazabilidad, ids reales, marcas medibles y cada ✗ explicado', () => {
    expect(validarGuias(GUIAS, idsEjercicio, idsZona)).toEqual([]);
  });

  it('hay una guía por familia de ejercicios y ninguna repite id', () => {
    expect(GUIAS.length).toBeGreaterThanOrEqual(17);
    expect(new Set(GUIAS.map((g) => g.id)).size).toBe(GUIAS.length);
  });

  it('todas están en borrador, generadas por un modelo y con la fuente por completar (nada se hace pasar por verificado)', () => {
    for (const g of GUIAS) {
      expect(g.estado, g.id).toBe('borrador');
      expect(g.generadoPorModelo, g.id).toBe(true);
      expect(g.fuente, g.id).toBe('por completar');
      expect(g.revisadoPor, g.id).toBeNull();
    }
  });

  it('cada vista enseña la ejecución correcta y al menos un error, y cada error se ve distinto de la correcta', () => {
    for (const g of GUIAS) for (const v of g.vistas) {
      expect(v.estados.length, `${g.id}/${v.id}`).toBeGreaterThanOrEqual(2);
      const correcto = JSON.stringify(v.estados[0].poses);
      for (const s of v.estados.slice(1)) {
        expect(JSON.stringify(s.poses), `${g.id}/${v.id}/${s.id} es idéntico al correcto`).not.toBe(correcto);
      }
    }
  });

  it('las vistas animadas cambian de pose entre el inicio y el final; las estáticas no esconden una segunda pose', () => {
    for (const g of GUIAS) for (const v of g.vistas) {
      const [p0, p1] = v.estados[0].poses;
      if (v.estatica || v.tipo === 'superior' || v.tipo === 'plataforma') {
        for (const s of v.estados) expect(JSON.stringify(s.poses[0]), `${g.id}/${v.id}/${s.id}`).toBe(JSON.stringify(s.poses[1]));
      } else {
        expect(JSON.stringify(p0), `${g.id}/${v.id} no se mueve`).not.toBe(JSON.stringify(p1));
      }
    }
  });

  it('todas las marcas se leen con números finitos en todo el recorrido y las que se miden en un tramo tienen ventana válida', () => {
    for (const g of GUIAS) for (const v of g.vistas) {
      for (const m of v.marcas) {
        if (m.k) {
          expect(m.k[0], `${g.id}/${v.id}`).toBeGreaterThanOrEqual(0);
          expect(m.k[1], `${g.id}/${v.id}`).toBeLessThanOrEqual(1);
          expect(m.k[0], `${g.id}/${v.id}`).toBeLessThan(m.k[1]);
        }
      }
      v.estados.forEach((_, i) => {
        for (const k of MUESTRAS_K) for (const l of leerVista(v, i, k)) expect(Number.isFinite(l.valor)).toBe(true);
      });
      // Cada marca se mide alguna vez (si no, la leyenda mostraría una fila que nunca se comprueba).
      v.marcas.forEach((_, j) => {
        const alguna = v.estados[0] && MUESTRAS_K.some((k) => leerVista(v, 0, k)[j].activa);
        expect(alguna, `${g.id}/${v.id}: la marca ${j + 1} no se mide nunca`).toBe(true);
      });
    }
  });

  it('los errores que cargan de más una zona la nombran con ids del catálogo; los de eficacia no afirman riesgo', () => {
    for (const g of GUIAS) for (const v of g.vistas) for (const s of v.estados.slice(1)) {
      if (s.gravedad === 'riesgo') {
        expect(s.zonas?.length, `${g.id}/${v.id}/${s.id}`).toBeGreaterThan(0);
        expect(s.riesgo, `${g.id}/${v.id}/${s.id}`).toMatch(/puede aumentar|carga|riesgo|tensi/i);
      }
      for (const z of s.zonas ?? []) expect(idsZona, `${g.id}/${v.id}/${s.id}`).toContain(z);
    }
  });

  it('ningún texto diagnostica ni promete: se habla de «puede aumentar la carga», nunca de «tienes» o «padeces»', () => {
    const prohibidas = /\b(tienes|padeces|sufres|diagnostic\w*|diagnóstic\w*|te vas a lesionar|garantiza\w*|curar?|cura)\b/i;
    for (const g of GUIAS) {
      const textos = [g.nombre, ...g.claves, ...g.vistas.flatMap((v) => [v.titulo, ...v.fases, ...v.marcas.map((m) => m.texto), ...v.estados.flatMap((s) => [s.titulo, s.que, s.riesgo ?? '', s.correccion ?? ''])])];
      for (const t of textos) expect(t, `${g.id}: «${t}»`).not.toMatch(prohibidas);
    }
  });

  it('cada ejercicio con guía la encuentra, y el que no la tiene no recibe una ajena', () => {
    for (const g of GUIAS) for (const id of g.ejercicioIds) expect(guiasDe(id).map((x) => x.id), id).toContain(g.id);
    expect(guiasDe('ej-no-existe')).toEqual([]);
    expect(guiasDe('ej-curl-biceps')).toEqual([]);
    // Una guía no se repite dentro de un mismo ejercicio.
    for (const id of idsEjercicio) {
      const ids = guiasDe(id).map((g) => g.id);
      expect(new Set(ids).size, id).toBe(ids.length);
    }
  });

  it('la extensión de cuádriceps, también a una pierna, tiene su guía: eje, rodilla, cadera y pie', () => {
    for (const id of ['ej-extension-cuadriceps', 'ej-extension-cuadriceps-unilateral']) {
      const g = guiasDe(id)[0];
      expect(g, id).toBeDefined();
      expect(g.vistas.map((v) => v.id)).toEqual(expect.arrayContaining(['lateral', 'frontal']));
    }
  });

  it('todo ejercicio unilateral de rodilla, cadera o impacto (donde más cuenta la alineación) tiene su guía', () => {
    const importantes = ['dominante de rodilla', 'bisagra de cadera', 'impacto'];
    const sinGuia = ejercicios.filter((e) => e.unilateral && importantes.includes(e.patron) && guiasDe(e.id).length === 0).map((e) => e.id);
    expect(sinGuia).toEqual([]);
  });

  it('los empujes y tracciones principales (también a una mano) tienen guía', () => {
    for (const id of ['ej-press-banca-mancuernas', 'ej-press-pecho-unilateral', 'ej-press-hombro', 'ej-press-hombro-unilateral', 'ej-jalon', 'ej-jalon-unilateral', 'ej-remo-polea', 'ej-remo-polea-unilateral', 'ej-remo-mancuerna']) {
      expect(guiasDe(id).length, id).toBeGreaterThan(0);
    }
  });

  it('el press de pecho enseña los codos desde arriba y la prensa los pies sobre la plataforma, como se pidió', () => {
    const press = guiasDe('ej-press-banca-mancuernas')[0];
    expect(press.vistas.some((v) => v.tipo === 'superior')).toBe(true);
    const prensa = guiasDe('ej-prensa-piernas')[0];
    expect(prensa.vistas.some((v) => v.tipo === 'plataforma')).toBe(true);
    expect(prensa.vistas.some((v) => v.tipo === 'lateral')).toBe(true);
    // Varios ángulos por ejercicio: la sentadilla se ve de frente y de lado.
    expect(new Set(guiasDe('ej-sentadilla-barra')[0].vistas.map((v) => v.tipo))).toEqual(new Set(['frontal', 'lateral']));
  });

  it('los errores más lesivos de las posiciones clásicas están: rodillas hacia dentro, espalda redondeada, pelvis que rota, codos abiertos', () => {
    const titulos = (id: string) => guiasDe(id).flatMap((g) => g.vistas.flatMap((v) => v.estados.map((s) => `${s.id} ${s.titulo}`.toLowerCase())));
    expect(titulos('ej-sentadilla-barra').join('|')).toMatch(/valgo|dentro/);
    expect(titulos('ej-sentadilla-barra').join('|')).toMatch(/espalda|redond/);
    expect(titulos('ej-prensa-piernas').join('|')).toMatch(/pelvis/);
    expect(titulos('ej-prensa-piernas').join('|')).toMatch(/rodillas-dentro|dentro/);
    expect(titulos('ej-press-banca-mancuernas').join('|')).toMatch(/abiert/);
    expect(titulos('ej-peso-muerto-rumano').join('|')).toMatch(/espalda|redond/);
    expect(titulos('ej-aterrizaje').join('|')).toMatch(/dentro|valgo/);
  });
});
