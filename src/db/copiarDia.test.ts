import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { agregarSerie } from './repo';
import { contenidoDelDia, copiarDia, estadoDestino, hayQueElegir, leerContenido } from './copiarDia';
import { TITULO_DESCANSO, aplicarItemsAFecha, ponerDescanso, quitarPlanFecha } from './rutinas';
import {
  asegurarSesionDelDia, añadirEjercicioAlDia, diaDeSemana, extrasDelDia, itemsEfectivos, marcarMovilidad, nuevoItem, ordenarDia,
  planDelDia, prepararEjercicio, resumenDia, sesionDelDia, sustituirEjercicioDelDia,
} from './semana';
import { asegurarPlan, importarSemilla } from '../seed/importar';
import type { ItemPlan } from '../domain/types';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-copiar-${++n}`);
  await importarSemilla(db);
  await asegurarPlan(db);
});

// 2026-12-08 es martes. El domingo 6 fue libre (descanso en la semanal); el lunes 7 lleva una rutina de esa fecha.
const HOY = new Date(2026, 11, 8, 18, 0);
const DOMINGO = '2026-12-06';
const LUNES = '2026-12-07';
const MARTES = '2026-12-08';
const JUEVES = '2026-12-10';
const PROX_DOMINGO = '2026-12-13';

const linea = (refId: string, nombre: string, series = 3, reps = '12-15', nota?: string): ItemPlan =>
  ({ ...nuevoItem('ejercicio', refId, nombre, 'Pierna'), series, repeticiones: reps, ...(nota ? { nota } : {}) });
const LUNES_HOY = new Date(2026, 11, 7, 9, 0);
const rutinaLunes = () => aplicarItemsAFecha(db, 'Pierna editada', [
  { ...nuevoItem('movilidad', 'mov-flexor-cadera-arrodillada', 'Flexor de cadera', 'Calentamiento'), repeticiones: '40 s' },
  linea('ej-hip-thrust', 'Hip thrust', 3, '10-12', 'pausa arriba'),
  linea('ej-sentadilla-caja', 'Sentadilla a silla'),
  linea('ej-clamshell', 'Almeja'),
], LUNES, LUNES_HOY);

async function serie(fecha: string, ejercicioId: string, repeticiones: number, lado: 'ambos' | 'izquierdo' | 'derecho' = 'ambos', carga = 0) {
  const s = await prepararEjercicio(db, fecha, ejercicioId, HOY);
  await agregarSerie(db, { sesionId: s.id, ejercicioId, lado, repeticiones, carga, rpe: null });
}
const lineasDe = async (fecha: string) => itemsEfectivos(await planDelDia(db, fecha), await sesionDelDia(db, fecha));
const foto = async (fecha: string) => structuredClone({
  plan: await planDelDia(db, fecha), sesion: await sesionDelDia(db, fecha), series: await db.series.orderBy('id').toArray(),
});

/** Un día libre: sin rutina, con dos ejercicios añadidos. */
async function diaLibre() {
  await db.planDias.where('dia').equals(6).modify({ items: [] });
  await serie(DOMINGO, 'ej-hip-thrust', 12, 'ambos', 40);
  await serie(DOMINGO, 'ej-hip-thrust', 10, 'ambos', 40);
  await serie(DOMINGO, 'ej-hip-thrust', 8, 'ambos', 45);
  for (const lado of ['izquierdo', 'derecho', 'izquierdo', 'derecho'] as const) await serie(DOMINGO, 'ej-clamshell', 15, lado);
}

describe('copiar una rutina libre', () => {
  it('pasa los ejercicios con las series hechas, sin series registradas, y no toca el día de origen ni la semanal', async () => {
    await diaLibre();
    const antes = await foto(DOMINGO);
    const semanalAntes = await db.planDias.toArray();
    const r = await copiarDia(db, DOMINGO, PROX_DOMINGO, 'hecho', undefined, HOY);
    expect(r).toMatchObject({ puestas: 2, omitidas: [] });
    expect(r.titulo).toMatch(/^Rutina del domingo 6 de dic$/);

    const items = await lineasDe(PROX_DOMINGO);
    expect(items.map((i) => [i.refId, i.series, i.repeticiones])).toEqual([['ej-hip-thrust', 3, '8-12'], ['ej-clamshell', 2, '15']]);
    expect(await sesionDelDia(db, PROX_DOMINGO)).toBeUndefined();
    const ejercicios = new Map((await db.ejercicios.toArray()).map((e) => [e.id, e]));
    expect(resumenDia(PROX_DOMINGO, await planDelDia(db, PROX_DOMINGO), ejercicios, undefined, [])).toMatchObject({ hechas: 0, conActividad: false });

    expect(await foto(DOMINGO)).toEqual(antes);
    expect(await db.planDias.toArray()).toEqual(semanalAntes);
    expect((await planDelDia(db, '2026-12-20'))!.items).toEqual([]);
    expect((await db.cola.where('tabla').equals('planFechas').toArray()).map((c) => c.registroId)).toEqual([(await planDelDia(db, PROX_DOMINGO))!.id]);
  });

  it('un ejercicio añadido sin series solo va en «el día completo»', async () => {
    await diaLibre();
    await añadirEjercicioAlDia(db, DOMINGO, 'ej-jalon', HOY);
    const c = await leerContenido(db, DOMINGO);
    expect(hayQueElegir(c)).toBe(true);
    expect(c.hecho.items.map((i) => i.refId)).not.toContain('ej-jalon');
    expect(c.completo.items.map((i) => i.refId)).toContain('ej-jalon');
  });

  it('entrenar en un día dejado de descanso no copia el nombre «Descanso»', async () => {
    await ponerDescanso(db, MARTES, HOY);
    await serie(MARTES, 'ej-hip-thrust', 12);
    const r = await copiarDia(db, MARTES, PROX_DOMINGO, 'hecho', 'reemplazar', HOY);
    expect(r.titulo).toBe('Rutina del martes 8 de dic');
  });
});

describe('copiar una rutina editada', () => {
  it('lleva el ejercicio cambiado, el orden de ese día y lo añadido', async () => {
    await rutinaLunes();
    const plan = (await planDelDia(db, LUNES))!;
    const [mov, hip, silla, almeja] = plan.items;
    await sustituirEjercicioDelDia(db, LUNES, silla.id, 'ej-jalon', HOY);
    await ordenarDia(db, plan.id, [mov.id, almeja.id, hip.id, silla.id], 'hoy', LUNES, HOY);
    await serie(LUNES, 'ej-remo-polea', 12);
    await marcarMovilidad(db, (await sesionDelDia(db, LUNES))!.id, mov.refId, true);

    await copiarDia(db, LUNES, PROX_DOMINGO, 'completo', (await estadoDestino(db, PROX_DOMINGO)).titulo ? 'reemplazar' : undefined, HOY);
    const destino = (await planDelDia(db, PROX_DOMINGO))!;
    expect(destino.titulo).toBe('Pierna editada');
    expect(destino.items.map((i) => i.refId)).toEqual([mov.refId, 'ej-clamshell', 'ej-hip-thrust', 'ej-jalon', 'ej-remo-polea']);
    expect(destino.items.find((i) => i.refId === 'ej-hip-thrust')!.nota).toBe('pausa arriba');
    expect(destino.items.some((i) => 'sustituidoDe' in i)).toBe(false);
    // Líneas nuevas y ninguna marca de hecho.
    expect(destino.items.some((i) => plan.items.some((p) => p.id === i.id))).toBe(false);
    expect(await sesionDelDia(db, PROX_DOMINGO)).toBeUndefined();
  });

  it('«lo que hiciste» deja fuera lo que no se registró y usa las series hechas', async () => {
    await rutinaLunes();
    await serie(LUNES, 'ej-hip-thrust', 12);
    await serie(LUNES, 'ej-hip-thrust', 12);
    const c = await leerContenido(db, LUNES);
    expect(hayQueElegir(c)).toBe(true);
    expect(c.hecho.items.map((i) => [i.refId, i.series, i.repeticiones])).toEqual([['ej-hip-thrust', 2, '10-12']]);
    expect(c.completo.items).toHaveLength(4);
  });

  it('sin nada registrado no hay nada que elegir', async () => {
    await rutinaLunes();
    expect(hayQueElegir(await leerContenido(db, LUNES))).toBe(false);
  });

  it('si la rutina semanal cambió después, copia lo que de verdad se hizo', async () => {
    const lunes = '2026-11-30';
    await serie(lunes, 'ej-hip-thrust', 12);
    const s = (await sesionDelDia(db, lunes))!;
    await marcarMovilidad(db, s.id, 'mov-flexor-cadera-arrodillada', true);
    await db.planDias.where('dia').equals(0).modify({ titulo: 'Otra', items: [linea('ej-jalon', 'Jalón')] });
    const c = await leerContenido(db, lunes);
    expect(c.hecho.items.map((i) => i.refId)).toEqual(['mov-flexor-cadera-arrodillada', 'ej-hip-thrust']);
    expect(c.hecho.titulo).toMatch(/^Rutina del lunes 30 de nov/);
  });
});

describe('el día de destino', () => {
  it('con rutina prevista no se cambia sin decir cómo', async () => {
    await rutinaLunes();
    const antes = await foto(JUEVES);
    expect(antes.plan!.items.length).toBeGreaterThan(0);
    await expect(copiarDia(db, LUNES, JUEVES, 'completo', undefined, HOY)).rejects.toThrow(/añades o lo reemplazas/);
    expect(await foto(JUEVES)).toEqual(antes);
  });

  it('reemplazar vale solo esa fecha y se puede volver a la semanal', async () => {
    await rutinaLunes();
    const antes = (await planDelDia(db, JUEVES))!;
    await copiarDia(db, LUNES, JUEVES, 'completo', 'reemplazar', HOY);
    expect((await planDelDia(db, JUEVES))!.titulo).toBe('Pierna editada');
    expect(await planDelDia(db, '2026-12-17')).toEqual(antes);
    await quitarPlanFecha(db, JUEVES);
    expect(await planDelDia(db, JUEVES)).toEqual(antes);
  });

  it('añadir a un día empezado conserva sus series, su ejercicio cambiado y su orden, y no repite', async () => {
    await rutinaLunes();
    await aplicarItemsAFecha(db, 'Hoy', [linea('ej-remo-polea', 'Remo'), linea('ej-sentadilla-caja', 'Sentadilla a silla')], MARTES, HOY);
    const plan = (await planDelDia(db, MARTES))!;
    await sustituirEjercicioDelDia(db, MARTES, plan.items[0].id, 'ej-jalon', HOY);
    await ordenarDia(db, plan.id, [plan.items[1].id, plan.items[0].id], 'hoy', MARTES, HOY);
    await serie(MARTES, 'ej-jalon', 10);
    await serie(MARTES, 'ej-clamshell', 15); // añadido hoy, fuera de la rutina
    const antes = await foto(MARTES);

    await expect(copiarDia(db, LUNES, MARTES, 'completo', 'reemplazar', HOY)).rejects.toThrow(/solo se puede añadir/);
    expect(await foto(MARTES)).toEqual(antes);

    const r = await copiarDia(db, LUNES, MARTES, 'completo', 'anadir', HOY);
    expect(r.puestas).toBe(2);
    expect(r.omitidas).toEqual(['Sentadilla a silla', 'Almeja']);
    const despues = await foto(MARTES);
    expect(despues.series).toEqual(antes.series);
    expect(despues.sesion).toEqual(antes.sesion);
    expect(despues.plan!.titulo).toBe('Hoy');
    expect((await lineasDe(MARTES)).map((i) => i.refId)).toEqual(['ej-sentadilla-caja', 'ej-jalon', 'mov-flexor-cadera-arrodillada', 'ej-hip-thrust']);
    expect(extrasDelDia(despues.plan, despues.sesion, despues.series)).toEqual(['ej-clamshell']);
  });

  it('añadir a un día con la rutina semanal no cambia la de los demás', async () => {
    await rutinaLunes();
    const semanal = structuredClone(await db.planDias.where('dia').equals(diaDeSemana(JUEVES)).first());
    await copiarDia(db, LUNES, JUEVES, 'completo', 'anadir', HOY);
    const jueves = (await planDelDia(db, JUEVES))!;
    expect(jueves.titulo).toBe(semanal!.titulo);
    expect(jueves.items.slice(0, semanal!.items.length)).toEqual(semanal!.items);
    expect(jueves.items.length).toBeGreaterThan(semanal!.items.length);
    expect(await db.planDias.where('dia').equals(diaDeSemana(JUEVES)).first()).toEqual(semanal);
  });

  it('un descanso puesto a propósito cuenta como libre y toma el nombre de la copia', async () => {
    await rutinaLunes();
    await ponerDescanso(db, JUEVES, HOY);
    expect(await estadoDestino(db, JUEVES)).toMatchObject({ titulo: null, descanso: true, registrado: false });
    expect((await planDelDia(db, JUEVES))!.titulo).toBe(TITULO_DESCANSO);
    await copiarDia(db, LUNES, JUEVES, 'completo', undefined, HOY);
    expect((await planDelDia(db, JUEVES))!.titulo).toBe('Pierna editada');
    expect(await db.planFechas.where('fecha').equals(JUEVES).count()).toBe(1);
  });

  it('no copia a un día pasado, al mismo día ni desde un día vacío', async () => {
    await rutinaLunes();
    await expect(copiarDia(db, LUNES, DOMINGO, 'completo', 'anadir', HOY)).rejects.toThrow(/hoy o de una fecha/);
    await expect(copiarDia(db, MARTES, MARTES, 'completo', 'anadir', HOY)).rejects.toThrow(/otro día/);
    await ponerDescanso(db, MARTES, HOY);
    await expect(copiarDia(db, MARTES, JUEVES, 'completo', 'anadir', HOY)).rejects.toThrow(/nada que copiar/);
  });
});

it('contenidoDelDia: lo que ya no está en el catálogo queda fuera', async () => {
  const s = await asegurarSesionDelDia(db, DOMINGO, HOY);
  const c = contenidoDelDia(DOMINGO, undefined, { ...s, ejercicioIds: ['borrado'], movilidadIds: ['borrada'] }, [], new Map(), new Map());
  expect(c.completo.items).toEqual([]);
});
