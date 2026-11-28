import { describe, expect, it } from 'vitest';
import {
  LARGO_PIE, MUESTRAS_K, enTramo, leer, leerVista, medicion, objetivoTexto, puntosDeEsqueleto, puntosPlataforma, puntosSuperior,
  validarGuias, type GuiaTecnica, type Marca, type Medicion, type VistaTecnica,
} from './alineacion';
import { calcular, type Pose } from './figura';
import { TRAZA } from './tecnica/base';

/** Una medición a mano: puntos con nombre y una curvatura. */
const med = (puntos: Record<string, [number, number]>, curva = 0): Medicion => ({ puntos, curva });

describe('marcas: lectura de cada tipo', () => {
  it('angulo: el ángulo en el vértice, en grados', () => {
    const m: Marca = { t: 'angulo', vertice: 'v', a: 'a', b: 'b', rango: [80, 100], texto: 't' };
    const l = leer(m, med({ v: [0, 0], a: [0, 10], b: [10, 0] }), 0);
    expect(l.valor).toBeCloseTo(90, 6);
    expect(l.ok).toBe(true);
    expect(l.unidad).toBe('°');
    expect(leer(m, med({ v: [0, 0], a: [0, 10], b: [0, -10] }), 0).valor).toBeCloseTo(180, 6);
    expect(leer(m, med({ v: [0, 0], a: [0, 10], b: [0, -10] }), 0).ok).toBe(false);
    // Con puntos coincidentes no da NaN.
    expect(Number.isFinite(leer(m, med({ v: [0, 0], a: [0, 0], b: [0, 0] }), 0).valor)).toBe(true);
  });

  it('desvio: separación en x o en y, en cm', () => {
    const base = { v: [0, 0], a: [3, 7] } as Record<string, [number, number]>;
    const x = leer({ t: 'desvio', de: 'v', a: 'a', tol: 4, texto: 't' }, med(base), 0);
    expect(x).toMatchObject({ valor: 3, ok: true, unidad: 'cm' });
    const y = leer({ t: 'desvio', de: 'v', a: 'a', eje: 'y', tol: 4, texto: 't' }, med(base), 0);
    expect(y).toMatchObject({ valor: 7, ok: false, unidad: 'cm' });
    // No distingue el lado: −3 y +3 son lo mismo.
    expect(leer({ t: 'desvio', de: 'v', a: 'a', tol: 4, texto: 't' }, med({ v: [0, 0], a: [-3, 7] }), 0).valor).toBe(3);
  });

  it('inclinacion: respecto de la vertical hacia arriba; pierde el signo (izquierda y derecha dan lo mismo)', () => {
    const m: Marca = { t: 'inclinacion', de: 'a', a: 'b', rango: [0, 10], texto: 't' };
    expect(leer(m, med({ a: [0, 0], b: [0, 50] }), 0).valor).toBeCloseTo(0, 6);
    expect(leer(m, med({ a: [0, 0], b: [50, 0] }), 0).valor).toBeCloseTo(90, 6);
    expect(leer(m, med({ a: [0, 0], b: [0, -50] }), 0).valor).toBeCloseTo(180, 6);
    const der = leer(m, med({ a: [0, 0], b: [10, 50] }), 0).valor;
    const izq = leer(m, med({ a: [0, 0], b: [-10, 50] }), 0).valor;
    expect(der).toBeCloseTo(izq, 9);
    expect(der).toBeCloseTo(11.31, 1);
    expect(leer(m, med({ a: [0, 0], b: [10, 50] }), 0).ok).toBe(false);
  });

  it('nivel: cuánto se aparta de la horizontal el segmento', () => {
    const m: Marca = { t: 'nivel', de: 'a', a: 'b', tol: 4, texto: 't' };
    expect(leer(m, med({ a: [0, 0], b: [10, 0] }), 0).valor).toBeCloseTo(0, 9);
    expect(leer(m, med({ a: [0, 0], b: [10, 10] }), 0).valor).toBeCloseTo(45, 6);
    expect(leer(m, med({ a: [0, 0], b: [-10, 10] }), 0).valor).toBeCloseTo(45, 6);
    expect(leer(m, med({ a: [0, 0], b: [10, 0.5] }), 0).ok).toBe(true);
    expect(leer(m, med({ a: [0, 0], b: [10, 5] }), 0).ok).toBe(false);
  });

  it('coincide: distancia entre dos puntos, en cm', () => {
    const m: Marca = { t: 'coincide', a: 'a', b: 'b', tol: 5, texto: 't' };
    expect(leer(m, med({ a: [0, 0], b: [3, 4] }), 0)).toMatchObject({ valor: 5, ok: true, unidad: 'cm' });
    expect(leer(m, med({ a: [0, 0], b: [6, 8] }), 0).ok).toBe(false);
  });

  it('columna: curvatura en cualquier sentido', () => {
    const m: Marca = { t: 'columna', max: 15, texto: 't' };
    expect(leer(m, med({}, 10), 0).ok).toBe(true);
    expect(leer(m, med({}, -10), 0).ok).toBe(true);
    expect(leer(m, med({}, 20), 0).ok).toBe(false);
    expect(leer(m, med({}, -20), 0)).toMatchObject({ valor: 20, ok: false });
  });

  it('paralelo: separación del paralelo entre dos segmentos; los antiparalelos no cuentan como paralelos', () => {
    const m: Marca = { t: 'paralelo', de: 'a', a: 'b', con: 'c', hasta: 'd', tol: 10, texto: 't' };
    const L = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => leer(m, med({ a, b, c, d }), 0);
    expect(L([0, 0], [10, 0], [0, 5], [20, 5]).valor).toBeCloseTo(0, 9);
    expect(L([0, 0], [10, 0], [0, 5], [10, 15]).valor).toBeCloseTo(45, 6);
    expect(L([0, 0], [10, 0], [0, 5], [0, 25]).valor).toBeCloseTo(90, 6);
    expect(L([0, 0], [10, 0], [20, 5], [0, 5]).valor).toBeCloseTo(180, 6);
    expect(L([0, 0], [10, 0], [0, 5], [10, 6]).ok).toBe(true);
  });

  it('un punto que no existe es un error claro, no un NaN', () => {
    expect(() => leer({ t: 'coincide', a: 'a', b: 'zz', tol: 1, texto: 't' }, med({ a: [0, 0] }), 0)).toThrow(/zz/);
  });

  it('tramo: la marca solo está activa dentro de su ventana de k', () => {
    const m: Marca = { t: 'columna', max: 15, k: [0.5, 1], texto: 't' };
    expect(enTramo(m, 0.2)).toBe(false);
    expect(enTramo(m, 0.5)).toBe(true);
    expect(enTramo(m, 1)).toBe(true);
    expect(leer(m, med({}, 0), 0.2).activa).toBe(false);
    expect(leer(m, med({}, 0), 0.75).activa).toBe(true);
    expect(enTramo({ t: 'columna', max: 1, texto: 't' }, 0.123)).toBe(true);
  });

  it('objetivoTexto: el valor de referencia en palabras para cada tipo', () => {
    expect(objetivoTexto({ t: 'angulo', vertice: 'a', a: 'b', b: 'c', rango: [45, 75], texto: '' })).toBe('45–75°');
    expect(objetivoTexto({ t: 'angulo', vertice: 'a', a: 'b', b: 'c', rango: [0, 20], texto: '' })).toBe('≤ 20°');
    expect(objetivoTexto({ t: 'angulo', vertice: 'a', a: 'b', b: 'c', rango: [160, 180], texto: '' })).toBe('≥ 160°');
    expect(objetivoTexto({ t: 'inclinacion', de: 'a', a: 'b', rango: [0, 25], texto: '' })).toBe('≤ 25°');
    expect(objetivoTexto({ t: 'desvio', de: 'a', a: 'b', tol: 5, texto: '' })).toBe('≤ 5 cm');
    expect(objetivoTexto({ t: 'coincide', a: 'a', b: 'b', tol: 4, texto: '' })).toBe('≤ 4 cm');
    expect(objetivoTexto({ t: 'nivel', de: 'a', a: 'b', tol: 4, texto: '' })).toBe('≤ 4°');
    expect(objetivoTexto({ t: 'paralelo', de: 'a', a: 'b', con: 'c', hasta: 'd', tol: 8, texto: '' })).toBe('≤ 8°');
    expect(objetivoTexto({ t: 'columna', max: 15, texto: '' })).toBe('≤ 15°');
  });
});

describe('puntos con nombre', () => {
  const parado: Pose = { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90 } };

  it('el esqueleto expone cadera, hombro, rodilla, tobillo, codo, mano, talón y punta por lado', () => {
    const p = puntosDeEsqueleto(calcular(parado, 'frontal'));
    for (const n of ['cadera', 'hombro', 'cuello', 'cabeza', 'columna']) expect(p[n], n).toBeDefined();
    for (const i of [0, 1]) for (const n of ['cadera', 'hombro', 'rodilla', 'tobillo', 'codo', 'mano', 'talon', 'punta']) expect(p[`${n}.${i}`], `${n}.${i}`).toBeDefined();
    // La cadera «a secas» es el punto medio de las dos.
    expect(p.cadera[0]).toBeCloseTo((p['cadera.0'][0] + p['cadera.1'][0]) / 2, 9);
    expect(p.cadera[1]).toBeCloseTo((p['cadera.0'][1] + p['cadera.1'][1]) / 2, 9);
  });

  it('la columna a media altura sigue la curvatura (no la cuerda recta)', () => {
    const recta = puntosDeEsqueleto(calcular(parado, 'lateral')).columna;
    const curva = puntosDeEsqueleto(calcular({ ...parado, R: 40 }, 'lateral')).columna;
    expect(recta[0]).toBeCloseTo(0, 9);
    expect(curva[0]).toBeLessThan(recta[0] - 1);
  });

  it('vista desde arriba: el brazo pegado cuelga bajo el hombro y a 90° sale en horizontal', () => {
    const pegado = puntosSuperior({ abd: 0 });
    expect(pegado['codo.0'][0]).toBeCloseTo(14, 9);
    expect(pegado['codo.0'][1]).toBeCloseTo(-28, 9);
    expect(pegado['codo.1'][0]).toBeCloseTo(-14, 9);
    const abierto = puntosSuperior({ abd: 90 });
    expect(abierto['codo.0'][0]).toBeCloseTo(14 + 28, 9);
    expect(abierto['codo.0'][1]).toBeCloseTo(0, 9);
    // La muñeca queda sobre el codo, y «abajo» es el punto del tronco bajo el hombro.
    expect(abierto['mano.0']).toEqual(abierto['codo.0']);
    expect(abierto['abajo.0']).toEqual([14, -56]);
  });

  it('vista de la plataforma: el pie apunta hacia arriba y el giro lleva la punta hacia fuera en cada lado', () => {
    const p = puntosPlataforma({
      pies: [{ x: 20, y: 30, r: 0 }, { x: -20, y: 30, r: 0 }],
      rodillas: [[20, 30], [-20, 30]], caderas: [[20, 30], [-20, 30]],
    });
    expect(p['dedo.0'][1] - p['talon.0'][1]).toBeCloseTo(LARGO_PIE, 9);
    expect(p['dedo.0'][0]).toBeCloseTo(20, 9);
    expect(p['arriba.0'][1] - p['talon.0'][1]).toBeCloseTo(LARGO_PIE, 9);
    const girado = puntosPlataforma({
      pies: [{ x: 20, y: 30, r: 30 }, { x: -20, y: 30, r: 30 }],
      rodillas: [[20, 30], [-20, 30]], caderas: [[20, 30], [-20, 30]],
    });
    expect(girado['dedo.0'][0]).toBeGreaterThan(20);
    expect(girado['dedo.1'][0]).toBeLessThan(-20);
    // Es simétrico respecto del eje.
    expect(girado['dedo.0'][0] + girado['dedo.1'][0]).toBeCloseTo(0, 9);
  });
});

describe('medición de una vista', () => {
  const parado: Pose = { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90 } };
  const inclinado: Pose = { ...parado, T: 60 };
  const vista: VistaTecnica = {
    id: 'v', titulo: 'v', tipo: 'lateral', fases: ['a', 'b'], fijos: { poste: [10, 20], _oculto: [0, 0] },
    marcas: [{ t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 20], texto: 'Tronco' }],
    estados: [
      { id: 'correcto', titulo: 'c', que: 'q', poses: [parado, parado] },
      { id: 'inclinado', titulo: 'i', que: 'q', poses: [parado, inclinado], riesgo: 'r', correccion: 'c', gravedad: 'eficacia', viola: [0] },
    ],
  };

  it('devuelve los puntos del muñeco más los fijos del escenario, y el esqueleto en las vistas del muñeco', () => {
    const m = medicion(vista, 0, 0.5);
    expect(m.puntos.poste).toEqual([10, 20]);
    expect(m.esqueleto).toBeDefined();
    expect(m.curva).toBe(0);
  });

  it('interpola entre la pose inicial y la final', () => {
    expect(leerVista(vista, 1, 0)[0].valor).toBeCloseTo(0, 6);
    expect(leerVista(vista, 1, 1)[0].valor).toBeCloseTo(30, 6);
    const medio = leerVista(vista, 1, 0.5)[0].valor;
    expect(medio).toBeGreaterThan(0);
    expect(medio).toBeLessThan(30);
  });

  it('las vistas desde arriba y de plataforma no llevan esqueleto', () => {
    const sup: VistaTecnica = {
      id: 's', titulo: 's', tipo: 'superior', estatica: true, fases: ['a', 'b'],
      marcas: [{ t: 'angulo', vertice: 'hombro.0', a: 'abajo.0', b: 'codo.0', rango: [40, 70], texto: 'Codo' }],
      estados: [
        { id: 'correcto', titulo: 'c', que: 'q', poses: [{ abd: 55 }, { abd: 55 }] },
        { id: 'abierto', titulo: 'a', que: 'q', poses: [{ abd: 90 }, { abd: 90 }], riesgo: 'r', correccion: 'c', gravedad: 'riesgo', zonas: ['z-hombro'], viola: [0] },
      ],
    };
    expect(medicion(sup, 0, 0).esqueleto).toBeUndefined();
    expect(leerVista(sup, 0, 0)[0].valor).toBeCloseTo(55, 6);
    expect(leerVista(sup, 1, 0)[0]).toMatchObject({ ok: false });
    expect(MUESTRAS_K).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });
});

// ---------- Validación: una guía mínima y válida, y una prueba por cada tipo de fallo ----------

const parado: Pose = { h: [0, 98], T: 90, P1: { a: [0, 8], d: 1 }, B1: { u: -90, f: -90 } };

function guiaMinima(): GuiaTecnica {
  return {
    id: 'tec-prueba',
    nombre: 'Prueba',
    ejercicioIds: ['ej-a'],
    claves: ['Primera clave.', 'Segunda clave.'],
    vistas: [{
      id: 'lateral', titulo: 'De lado', tipo: 'lateral', fases: ['inicio', 'fin'],
      marcas: [{ t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 20], texto: 'Tronco casi vertical' }],
      estados: [
        { id: 'correcto', titulo: 'Correcto', que: 'Tronco vertical.', poses: [parado, parado] },
        {
          id: 'inclinado', titulo: 'Inclinado', que: 'El tronco se inclina.', riesgo: 'Puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Mantén el tronco vertical.', zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0], poses: [parado, { ...parado, T: 60 }],
        },
      ],
    }],
    ...TRAZA,
  };
}
const validar = (g: GuiaTecnica) => validarGuias([g], ['ej-a'], ['z-lumbar', 'z-hombro']);
const clonar = <T,>(x: T): T => structuredClone(x);

describe('validarGuias', () => {
  it('una guía bien hecha no da errores', () => {
    expect(validar(guiaMinima())).toEqual([]);
  });

  it('exige trazabilidad: lo generado por un modelo no puede salir verificado ni sin fuente', () => {
    const g = guiaMinima();
    g.estado = 'verificado' as never;
    expect(validar(g).join('\n')).toMatch(/modelo|fuente/);
    const h = guiaMinima();
    h.fuente = '';
    expect(validar(h).join('\n')).toMatch(/falta fuente/);
  });

  it('exige que el ejercicio y las zonas existan, y que no se repitan los ids', () => {
    const g = guiaMinima();
    g.ejercicioIds = ['ej-a', 'ej-no-existe'];
    expect(validar(g).join('\n')).toMatch(/ej-no-existe no existe/);
    const h = guiaMinima();
    h.vistas[0].estados[1].zonas = ['z-inventada'];
    expect(validar(h).join('\n')).toMatch(/z-inventada no existe/);
    expect(validarGuias([guiaMinima(), guiaMinima()], ['ej-a'], ['z-lumbar']).join('\n')).toMatch(/id repetido/);
  });

  it('exige claves, un estado correcto primero y entre 1 y 4 marcas', () => {
    const g = guiaMinima();
    g.claves = ['Solo una.'];
    expect(validar(g).join('\n')).toMatch(/puntos clave/);
    const h = guiaMinima();
    h.vistas[0].estados[0].id = 'otro';
    expect(validar(h).join('\n')).toMatch(/primer estado debe ser «correcto»/);
    const m = guiaMinima();
    m.vistas[0].marcas = [];
    expect(validar(m).join('\n')).toMatch(/de 1 a 4 marcas/);
    const n = guiaMinima();
    n.vistas[0].marcas = Array.from({ length: 5 }, () => clonar(n.vistas[0].marcas[0]));
    expect(validar(n).join('\n')).toMatch(/de 1 a 4 marcas/);
  });

  it('un error necesita riesgo, corrección, gravedad, zonas (si es de riesgo) y las marcas que incumple', () => {
    for (const campo of ['riesgo', 'correccion', 'gravedad', 'viola', 'zonas'] as const) {
      const g = guiaMinima();
      delete (g.vistas[0].estados[1] as unknown as Record<string, unknown>)[campo];
      expect(validar(g).length, `sin ${campo}`).toBeGreaterThan(0);
    }
    const g = guiaMinima();
    g.vistas[0].estados[1].viola = [3];
    expect(validar(g).join('\n')).toMatch(/fuera de rango/);
  });

  it('la ejecución correcta no puede llevar riesgo ni marcas incumplidas', () => {
    const g = guiaMinima();
    g.vistas[0].estados[0].riesgo = 'algo';
    expect(validar(g).join('\n')).toMatch(/no lleva riesgo/);
  });

  it('rechaza un texto de riesgo que suene a diagnóstico', () => {
    const g = guiaMinima();
    g.vistas[0].estados[1].riesgo = 'Con esto tienes una lesión de columna.';
    expect(validar(g).join('\n')).toMatch(/parece un diagnóstico/);
  });

  it('la ejecución correcta debe cumplir todas sus marcas en todos los momentos', () => {
    const g = guiaMinima();
    g.vistas[0].estados[0].poses = [parado, { ...parado, T: 60 }];
    expect(validar(g).join('\n')).toMatch(/la ejecución correcta incumple la marca 1/);
  });

  it('un error debe incumplir cada marca que declara…', () => {
    const g = guiaMinima();
    g.vistas[0].estados[1].poses = [parado, { ...parado, T: 88 }];
    expect(validar(g).join('\n')).toMatch(/no incumple la marca 1/);
  });

  it('…y no puede incumplir otras sin declararlas (cada ✗ que se ve queda explicado)', () => {
    const g = guiaMinima();
    g.vistas[0].marcas.push({ t: 'desvio', de: 'cadera', a: 'hombro', tol: 2, texto: 'Hombro sobre la cadera' });
    // El error de inclinación también separa el hombro de la cadera, pero solo declara la primera marca.
    expect(validar(g).join('\n')).toMatch(/incumple la marca 2 .* sin declararlo/);
    g.vistas[0].estados[1].viola = [0, 1];
    expect(validar(g)).toEqual([]);
  });

  it('avisa de un punto que no existe y de uno que queda bajo el suelo', () => {
    const g = guiaMinima();
    g.vistas[0].marcas[0] = { t: 'coincide', a: 'cadera', b: 'zz', tol: 1, texto: 'x' };
    expect(validar(g).join('\n')).toMatch(/Punto desconocido: zz/);
    const h = guiaMinima();
    h.vistas[0].estados[1].poses = [parado, { ...parado, h: [0, 20], P1: { a: [0, -30], d: 1 } }];
    expect(validar(h).join('\n')).toMatch(/bajo el suelo/);
  });
});
