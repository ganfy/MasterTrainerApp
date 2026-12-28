import { describe, expect, it } from 'vitest';
import { LARGO, calcular, enColumna, mezclar, pie, type Pose } from './figura';

const parado: Pose = { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90 } };

describe('muñeco articulado: ampliaciones para las guías de técnica', () => {
  it('rodilla fijada: la rodilla y el tobillo quedan donde se piden, aunque los largos ya no se cumplan', () => {
    const e = calcular({ h: [0, 96], T: 90, P1: { a: [14, 8], rodilla: [19, 52] }, B1: { u: -90, f: -90 } }, 'frontal');
    expect(e.piernas[0].articulacion).toEqual([19, 52]);
    expect(e.piernas[0].extremo).toEqual([14, 8]);
  });

  it('codo fijado: el codo y la mano quedan donde se piden', () => {
    const e = calcular({ h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { m: [30, 120], codo: [24, 104] } }, 'frontal');
    expect(e.brazos[0].articulacion).toEqual([24, 104]);
    expect(e.brazos[0].extremo).toEqual([30, 120]);
  });

  it('sin rodilla fijada la pierna conserva sus largos (cinemática inversa)', () => {
    const e = calcular({ h: [0, 90], T: 90, P1: { a: [20, 8], d: 1 }, B1: { u: -90, f: -90 } }, 'lateral');
    const [rod, tob] = [e.piernas[0].articulacion, e.piernas[0].extremo];
    expect(Math.hypot(rod[0] - e.cadera[0][0], rod[1] - e.cadera[0][1])).toBeCloseTo(LARGO.muslo, 5);
    expect(Math.hypot(tob[0] - rod[0], tob[1] - rod[1])).toBeCloseTo(LARGO.pierna, 5);
  });

  it('curvatura del tronco: R = 0 es columna recta; en frontal no se curva', () => {
    expect(calcular(parado, 'lateral').curva).toBe(0);
    const e = calcular({ ...parado, R: 35 }, 'lateral');
    expect(e.curva).toBe(35);
    expect(calcular({ ...parado, R: 35 }, 'frontal').curva).toBe(0);
    // Con la columna recta el punto de control es el medio de la cuerda.
    const recta = calcular(parado, 'lateral');
    expect(recta.columna[1][0]).toBeCloseTo((recta.columna[0][0] + recta.columna[2][0]) / 2, 9);
    expect(recta.columna[1][1]).toBeCloseTo((recta.columna[0][1] + recta.columna[2][1]) / 2, 9);
  });

  it('la columna redondeada se abulta hacia atrás y la arqueada hacia delante; la cadera y el hombro no se mueven', () => {
    const recta = calcular(parado, 'lateral');
    const redonda = calcular({ ...parado, R: 35 }, 'lateral');
    const arqueada = calcular({ ...parado, R: -35 }, 'lateral');
    expect(redonda.columna[0]).toEqual(recta.columna[0]);
    expect(redonda.columna[2]).toEqual(recta.columna[2]);
    // Mirando hacia la derecha, «atrás» es x negativa.
    expect(enColumna(redonda, 0.5)[0]).toBeLessThan(enColumna(recta, 0.5)[0]);
    expect(enColumna(arqueada, 0.5)[0]).toBeGreaterThan(enColumna(recta, 0.5)[0]);
    // Una curva más fuerte se aparta más de la cuerda.
    const fuerte = calcular({ ...parado, R: 60 }, 'lateral');
    expect(enColumna(recta, 0.5)[0] - enColumna(fuerte, 0.5)[0]).toBeGreaterThan(enColumna(recta, 0.5)[0] - enColumna(redonda, 0.5)[0]);
  });

  it('enColumna recorre la curva de la cadera (0) al hombro (1)', () => {
    const e = calcular({ ...parado, R: 20 }, 'lateral');
    expect(enColumna(e, 0)).toEqual(e.cadera[0]);
    expect(enColumna(e, 1)).toEqual(e.hombro[0]);
  });

  it('talón elevado: el pie pivota sobre la punta, que sigue en el suelo', () => {
    const e = calcular({ ...parado, P1: { a: [0, 14], d: 1, ta: 10 } }, 'lateral');
    expect(e.taloneAltura[0]).toBe(10);
    const f = pie(e, 0);
    // El pie se dobla por la bola: el talón sube y los dedos siguen en el suelo.
    expect(f.talon[1]).toBeGreaterThan(5);
    expect(f.bola[1]).toBeCloseTo(0, 0);
    expect(f.punta[1]).toBeCloseTo(0, 0);
    // Sin elevar, el talón apoya.
    expect(pie(calcular(parado, 'lateral'), 0).talon[1]).toBeCloseTo(0, 1);
  });

  it('mezclar: suavizado en los extremos, punto medio exacto, y claves solo en la pose final se descartan', () => {
    const a: Pose = { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1, ta: 0 }, B1: { u: -90, f: -90 } };
    const b: Pose = { h: [10, 60], T: 50, P1: { a: [0, 8], d: 1, ta: 6 }, B1: { u: -60, f: -40 } };
    expect(mezclar(a, b, 0)).toEqual(a);
    expect(mezclar(a, b, 1)).toEqual(b);
    const m = mezclar(a, b, 0.5);
    expect(m.T).toBeCloseTo(70, 9);
    expect(m.h).toEqual([5, 79]);
    expect(m.P1.ta).toBeCloseTo(3, 9);
    // El suavizado hace que k = 0.25 quede más cerca del inicio que la mitad lineal.
    expect(mezclar(a, b, 0.25).T).toBeGreaterThan(80);
    // Una clave que solo existe en la pose final no se interpola: por eso las dos poses de un estado deben tener las mismas formas.
    const sinTa: Pose = { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90 } };
    expect(mezclar(sinTa, b, 0.5).P1.ta).toBeUndefined();
    // Se limita a [0, 1].
    expect(mezclar(a, b, -3)).toEqual(a);
    expect(mezclar(a, b, 7)).toEqual(b);
  });
});
