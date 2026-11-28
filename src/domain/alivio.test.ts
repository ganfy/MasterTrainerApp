import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import ejerciciosJson from '../seed/ejercicios.json';
import movilidadesJson from '../seed/movilidades.json';
import reglasJson from '../seed/reglas.json';
import zonasJson from '../seed/zonas.json';
import { MasterTrainerDB } from '../db/db';
import { registrarMolestia, registrarSeguimiento } from '../db/repo';
import { importarSemilla } from '../seed/importar';
import { ALIVIO_POR_DEFECTO, analizarAlivio, cadenaDe, conLoQueTeAlivia, molestiasAbiertas, parametrosAlivio, ID_REGLA_ALIVIO } from './alivio';
import { evaluarZonas } from './semaforo';
import type { Ejercicio, Molestia, Movilidad, Regla, Zona } from './types';

const zonas = zonasJson as Zona[];
const movilidades = movilidadesJson as unknown as Movilidad[];
const ejercicios = ejerciciosJson as unknown as Ejercicio[];
const reglas = reglasJson as unknown as Regla[];
const AHORA = new Date('2026-11-28T18:00:00Z');
const H = 3_600_000;

const FLEXOR = 'mov-flexor-cadera-arrodillada';
const NOVENTA = 'mov-90-90-rotacion';
const GATO = 'mov-gato-camello';

let n = 0;
/** Una molestia de ingle a las `h` horas antes de AHORA, y opcionalmente su seguimiento. */
function par(diasAtras: number, antes: number, despues: number, hecho: string[], horas = 3): Molestia[] {
  const t0 = AHORA.getTime() - diasAtras * 24 * H;
  const previa: Molestia = {
    id: `m${++n}`, fecha: new Date(t0).toISOString(), zonaId: 'z-ingle', lado: 'izquierdo', intensidad: antes, cualidad: 'tensión',
    momento: 'a la mañana siguiente', empeoraCon: [], aliviaCon: [], sesionId: null, ejercicioId: null,
  };
  const actual: Molestia = {
    ...previa, id: `m${++n}`, fecha: new Date(t0 + horas * H).toISOString(), intensidad: despues, momento: despues ? 'después' : null,
    cualidad: despues ? 'tensión' : null, previaId: previa.id, trasHacer: hecho,
  };
  return [previa, actual];
}

const analizar = (molestias: Molestia[]) => analizarAlivio({ molestias, movilidades, ejercicios, zonas, reglas, ahora: AHORA });

describe('qué te alivia', () => {
  it('la regla está en el catálogo y coincide con los valores por defecto', () => {
    expect(reglas.find((r) => r.id === ID_REGLA_ALIVIO)?.estado).toBe('borrador');
    expect(parametrosAlivio(reglas)).toEqual(ALIVIO_POR_DEFECTO);
  });

  it('lo que bajó la molestia varias veces, más que no hacer nada, «te ayuda»', () => {
    const r = analizar([
      ...par(10, 4, 2, [FLEXOR]), ...par(6, 5, 2, [FLEXOR]), ...par(2, 4, 1, [FLEXOR]),
      ...par(8, 4, 4, []), ...par(4, 3, 3, []),
    ]);
    const e = r.efectos.find((x) => x.id === FLEXOR)!;
    expect(e.nivel).toBe('te ayuda');
    expect(e).toMatchObject({ veces: 3, mejoro: 3, peor: 0, zonaId: 'z-ingle' });
    expect(e.deltaMedio).toBeCloseTo(-8 / 3);
    expect(e.explicacion[0]).toContain('bajó 3 de 3 veces');
    expect(r.sinHacer.get('z-ingle')).toEqual({ veces: 2, deltaMedio: 0 });
  });

  it('con una sola vez solo «parece ayudar», y lo dice', () => {
    const e = analizar(par(1, 4, 2, [FLEXOR])).efectos[0];
    expect(e.nivel).toBe('parece ayudar');
    expect(e.explicacion.join(' ')).toContain('una sola vez');
    expect(e.explicacion.join(' ')).toContain('el paso de las horas');
  });

  it('si baja igual sin hacer nada, no se le atribuye la mejora', () => {
    const e = analizar([
      ...par(10, 4, 2, [GATO]), ...par(6, 4, 2, [GATO]),
      ...par(8, 4, 2, []), ...par(4, 4, 2, []),
    ]).efectos.find((x) => x.id === GATO)!;
    expect(e.nivel).toBe('parece ayudar');
    expect(e.explicacion.join(' ')).toContain('puede que bajara sola');
  });

  it('avisa cuando se hicieron varias cosas a la vez', () => {
    const r = analizar([...par(5, 4, 2, [FLEXOR, NOVENTA]), ...par(2, 4, 1, [FLEXOR, NOVENTA])]);
    const e = r.efectos.find((x) => x.id === NOVENTA)!;
    expect(e.conOtras).toBe(2);
    expect(e.explicacion.join(' ')).toContain('Siempre lo hiciste junto con Flexor de cadera arrodillada');
  });

  it('lo que sube la molestia «parece empeorar»', () => {
    const e = analizar([...par(5, 2, 4, [GATO]), ...par(2, 3, 5, [GATO])]).efectos[0];
    expect(e.nivel).toBe('parece empeorar');
  });

  it('no cuenta seguimientos demasiado separados ni fuera de la ventana', () => {
    expect(analizar(par(3, 4, 1, [FLEXOR], 30)).tramos).toEqual([]);
    expect(analizar(par(120, 4, 1, [FLEXOR])).tramos).toEqual([]);
  });

  it('las molestias abiertas son el último registro de cada una, y la cadena va del primero al último', () => {
    const ms = [...par(0.5, 4, 2, [FLEXOR])];
    const siguiente: Molestia = { ...ms[1], id: 'final', fecha: new Date(AHORA.getTime() - 1 * H).toISOString(), intensidad: 1, previaId: ms[1].id };
    const todas = [...ms, siguiente];
    expect(molestiasAbiertas(todas, AHORA).map((m) => m.id)).toEqual(['final']);
    expect(cadenaDe(todas, 'final').map((m) => m.intensidad)).toEqual([4, 2, 1]);
    expect(molestiasAbiertas([...todas, { ...siguiente, id: 'cero', intensidad: 0, previaId: 'final', fecha: AHORA.toISOString() }], AHORA)).toEqual([]);
  });

  it('lo que te alivia sube (o entra) en las sugerencias de prehab de la zona; nunca si trabaja una zona en rojo', () => {
    const resumen = analizar([...par(10, 4, 2, [FLEXOR]), ...par(6, 5, 2, [FLEXOR]), ...par(2, 4, 1, [FLEXOR])]);
    const semaforos = evaluarZonas(zonas, [], reglas, AHORA);
    const r = conLoQueTeAlivia({ sugerencias: [], objetivos: ['z-ingle'], resumen, movilidades, zonas, semaforos, max: 3 });
    expect(r[0].movilidad.id).toBe(FLEXOR);
    expect(r[0].razones[0]).toContain('Te alivió ingle (aductores) 3 de 3 veces');
    // También cuenta para la zona que la contiene (cadera).
    expect(conLoQueTeAlivia({ sugerencias: [], objetivos: ['z-cadera'], resumen, movilidades, zonas, semaforos })[0].movilidad.id).toBe(FLEXOR);
    const flexor = movilidades.find((m) => m.id === FLEXOR)!;
    const roja = evaluarZonas(zonas, [{ ...par(0.1, 8, 8, [])[0], zonaId: flexor.zonasQueTrabaja[0] }], reglas, AHORA);
    expect(roja.get(flexor.zonasQueTrabaja[0])!.estado).toBe('rojo');
    expect(conLoQueTeAlivia({ sugerencias: [], objetivos: ['z-ingle'], resumen, movilidades, zonas, semaforos: roja })).toEqual([]);
  });
});

describe('registrar un seguimiento', () => {
  let db: MasterTrainerDB;
  beforeEach(async () => {
    db = new MasterTrainerDB(`test-alivio-${++n}`);
    await importarSemilla(db);
  });

  it('continúa al registro anterior, guarda lo hecho y lo pasa a «alivia con» si bajó', async () => {
    const previa = await registrarMolestia(db, {
      zonaId: 'z-ingle', lado: 'izquierdo', intensidad: 4, cualidad: 'tensión', momento: 'a la mañana siguiente', sesionId: null, ejercicioId: null,
    }, new Date(AHORA.getTime() - 4 * H));
    const m = await registrarSeguimiento(db, previa.id, { intensidad: 2, trasHacer: [FLEXOR, NOVENTA] }, AHORA);
    expect(m).toMatchObject({
      zonaId: 'z-ingle', lado: 'izquierdo', intensidad: 2, cualidad: 'tensión', momento: 'después', previaId: previa.id,
      trasHacer: [FLEXOR, NOVENTA], aliviaCon: [FLEXOR, NOVENTA], empeoraCon: [],
    });
    const peor = await registrarSeguimiento(db, m.id, { intensidad: 3, trasHacer: [GATO] }, new Date(AHORA.getTime() + H));
    expect(peor).toMatchObject({ aliviaCon: [], empeoraCon: [GATO] });
    const cero = await registrarSeguimiento(db, peor.id, { intensidad: 0, trasHacer: [] }, new Date(AHORA.getTime() + 2 * H));
    expect(cero).toMatchObject({ intensidad: 0, cualidad: null, momento: null, trasHacer: [] });
    expect(await db.cola.count()).toBeGreaterThanOrEqual(4);
  });

  it('rechaza lo que no está en el catálogo', async () => {
    const previa = await registrarMolestia(db, {
      zonaId: 'z-ingle', lado: 'central', intensidad: 3, cualidad: 'tensión', momento: 'después', sesionId: null, ejercicioId: null,
    });
    await expect(registrarSeguimiento(db, previa.id, { intensidad: 1, trasHacer: ['inventado'] })).rejects.toThrow('No conozco');
    await expect(registrarSeguimiento(db, 'no-existe', { intensidad: 1, trasHacer: [] })).rejects.toThrow('registro anterior');
  });
});
