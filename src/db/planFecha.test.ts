import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { agregarEjercicio, agregarSerie } from './repo';
import { aplicarItemsAFecha, aplicarRutinaAFecha, guardarRutina, nuevaRutina, quitarPlanFecha } from './rutinas';
import {
  asegurarSesionDelDia, diaDeSemana, elegirPlanFecha, itemsEfectivos, nuevoItem, ordenarDia, planDeFecha, planDelDia,
  reemplazarEnRutina, sustituirEjercicioDelDia,
} from './semana';
import { asegurarPlan, importarSemilla } from '../seed/importar';
import type { ItemPlan, PlanFecha } from '../domain/types';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-plan-fecha-${++n}`);
  await importarSemilla(db);
  await asegurarPlan(db);
});

// 2026-12-01 es martes y 2026-12-02 miércoles.
const HOY = new Date(2026, 11, 1, 17, 30);
const MARTES = '2026-12-01';
const MIERCOLES = '2026-12-02';
const linea = (refId: string, nombre: string, series = 3, reps = '12-15'): ItemPlan =>
  ({ ...nuevoItem('ejercicio', refId, nombre, 'Pump'), series, repeticiones: reps });
const movilidad = (refId: string, nombre: string): ItemPlan => ({ ...nuevoItem('movilidad', refId, nombre, 'Psoas'), repeticiones: '2 × 40 s por lado' });
const pump = () => [
  movilidad('mov-flexor-cadera-arrodillada', 'Flexor de cadera arrodillada'),
  linea('ej-hip-thrust', 'Hip thrust'),
  linea('ej-sentadilla-caja', 'Sentadilla a silla'),
  linea('ej-clamshell', 'Almeja'),
];
const pendientes = async (tabla: string) => (await db.cola.where('tabla').equals(tabla).toArray()).map((c) => c.registroId);
const semanal = async (fecha: string) => (await db.planDias.where('dia').equals(diaDeSemana(fecha)).first())!;

describe('rutina de una fecha concreta', () => {
  it('2026-12-01 es martes: las fechas de la prueba son las que dice el comentario', () => {
    expect(diaDeSemana(MARTES)).toBe(1);
    expect(diaDeSemana(MIERCOLES)).toBe(2);
  });

  it('se ve solo ese día, no cambia la rutina del día de la semana y se marca para subir', async () => {
    const antes = structuredClone(await semanal(MARTES));
    const r = await aplicarItemsAFecha(db, 'Pump en casa', pump(), MARTES, HOY);
    expect(r).toEqual({ fecha: MARTES, puestas: 4 });

    const hoy = (await planDelDia(db, MARTES))!;
    expect(hoy.titulo).toBe('Pump en casa');
    expect(hoy.items.map((i) => i.refId)).toEqual(pump().map((i) => i.refId));
    expect(hoy.dia).toBe(1);

    // El resto de los martes y la rutina semanal quedan como estaban.
    expect(await semanal(MARTES)).toEqual(antes);
    expect((await planDelDia(db, '2026-12-08'))!.id).toBe(antes.id);
    expect((await planDelDia(db, MIERCOLES))!.id).toBe((await semanal(MIERCOLES)).id);

    expect(await db.planFechas.count()).toBe(1);
    expect(await pendientes('planFechas')).toEqual([hoy.id]);
    expect(await pendientes('planDias')).toEqual([]);
  });

  it('las líneas llevan ids nuevos, así la rutina guardada y la de la fecha no se pisan', async () => {
    const origen = pump();
    await aplicarItemsAFecha(db, 'Pump en casa', origen, MARTES, HOY);
    const guardado = (await planDelDia(db, MARTES))!.items;
    expect(guardado.map((i) => i.id).some((id) => origen.map((o) => o.id).includes(id))).toBe(false);
  });

  it('volver a poner otra rutina en esa fecha la reemplaza sin duplicar', async () => {
    await aplicarItemsAFecha(db, 'Pump en casa', pump(), MARTES, HOY);
    const primero = (await planDelDia(db, MARTES))!.id;
    await aplicarItemsAFecha(db, 'Superior', [linea('ej-jalon', 'Jalón')], MARTES, HOY);
    expect(await db.planFechas.count()).toBe(1);
    const hoy = (await planDelDia(db, MARTES))!;
    expect(hoy.id).toBe(primero);
    expect(hoy.titulo).toBe('Superior');
    expect(hoy.items).toHaveLength(1);
  });

  it('con dos rutinas de la misma fecha (dos dispositivos) se ve siempre la misma y la siguiente la deja en una', async () => {
    const a: PlanFecha = { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', fecha: MARTES, titulo: 'B', items: [linea('ej-jalon', 'Jalón')] };
    const b: PlanFecha = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', fecha: MARTES, titulo: 'A', items: [linea('ej-jalon', 'Jalón')] };
    await db.planFechas.bulkPut([a, b]);
    expect(elegirPlanFecha([a, b])!.id).toBe(b.id);
    expect((await planDelDia(db, MARTES))!.titulo).toBe('A');
    await aplicarItemsAFecha(db, 'C', [linea('ej-remo-polea', 'Remo')], MARTES, HOY);
    expect(await db.planFechas.count()).toBe(1);
    expect((await planDelDia(db, MARTES))!.id).toBe(b.id);
    expect(await pendientes('planFechas')).toContain(a.id); // el borrado se sube
  });

  it('se puede poner para un día que todavía no llega, pero no para uno pasado ni con una fecha inválida', async () => {
    await aplicarItemsAFecha(db, 'Superior', [linea('ej-jalon', 'Jalón')], MIERCOLES, HOY);
    expect((await planDelDia(db, MIERCOLES))!.titulo).toBe('Superior');
    await expect(aplicarItemsAFecha(db, 'X', pump(), '2026-11-30', HOY)).rejects.toThrow(/todavía no llega/);
    await expect(aplicarItemsAFecha(db, 'X', pump(), '2026-13-45', HOY)).rejects.toThrow(/inválida/);
    await expect(aplicarItemsAFecha(db, 'X', pump(), 'mañana', HOY)).rejects.toThrow(/inválida/);
    expect(await db.planFechas.count()).toBe(1);
  });

  it('pide nombre y líneas válidas, y no deja el mismo ejercicio dos veces', async () => {
    await expect(aplicarItemsAFecha(db, '  ', pump(), MARTES, HOY)).rejects.toThrow(/nombre/);
    await expect(aplicarItemsAFecha(db, 'X', [], MARTES, HOY)).rejects.toThrow(/líneas/);
    await expect(aplicarItemsAFecha(db, 'X', [linea('ej-hip-thrust', 'A'), linea('ej-hip-thrust', 'B')], MARTES, HOY)).rejects.toThrow(/dos veces/);
    expect(await db.planFechas.count()).toBe(0);
  });

  it('desde una rutina guardada', async () => {
    const r = { ...nuevaRutina(), nombre: 'Pump en casa + psoas', items: pump() };
    await guardarRutina(db, r);
    await aplicarRutinaAFecha(db, r.id, MARTES, HOY);
    expect((await planDelDia(db, MARTES))!.titulo).toBe('Pump en casa + psoas');
    await expect(aplicarRutinaAFecha(db, 'no-existe', MARTES, HOY)).rejects.toThrow(/ya no existe/);
  });

  it('con series ya registradas ese día no se cambia ni se quita su rutina', async () => {
    const s = await asegurarSesionDelDia(db, MARTES, HOY);
    await agregarEjercicio(db, s.id, 'ej-jalon');
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-jalon', lado: 'ambos', repeticiones: 10, carga: 30, rpe: 7 });
    await expect(aplicarItemsAFecha(db, 'Pump', pump(), MARTES, HOY)).rejects.toThrow(/series registradas/);
    expect(await db.planFechas.count()).toBe(0);
  });

  it('quitarla devuelve la rutina del día de la semana; sin series registradas', async () => {
    await aplicarItemsAFecha(db, 'Pump en casa', pump(), MARTES, HOY);
    const id = (await planDelDia(db, MARTES))!.id;
    await quitarPlanFecha(db, MARTES);
    expect(await db.planFechas.count()).toBe(0);
    expect((await planDelDia(db, MARTES))!.id).toBe((await semanal(MARTES)).id);
    expect(await pendientes('planFechas')).toContain(id);
    await quitarPlanFecha(db, MARTES); // sin rutina propia no hace nada

    await aplicarItemsAFecha(db, 'Pump en casa', pump(), MARTES, HOY);
    const s = await asegurarSesionDelDia(db, MARTES, HOY);
    await agregarEjercicio(db, s.id, 'ej-hip-thrust');
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos', repeticiones: 15, carga: 0, rpe: 6 });
    await expect(quitarPlanFecha(db, MARTES)).rejects.toThrow(/series registradas/);
    expect(await db.planFechas.count()).toBe(1);
  });

  it('al ponerla se descartan el orden y los reemplazos que la sesión tenía de la rutina anterior', async () => {
    const JUEVES = '2026-12-03'; // en la rutina inicial, «Superior + abs»
    const base = await semanal(JUEVES);
    const s = await asegurarSesionDelDia(db, JUEVES, HOY);
    const primero = base.items.find((i) => i.tipo === 'ejercicio')!;
    await sustituirEjercicioDelDia(db, JUEVES, primero.id, 'ej-jalon-neutro', HOY);
    expect(Object.keys((await db.sesiones.get(s.id))!.sustituciones)).toHaveLength(1);
    await aplicarItemsAFecha(db, 'Pump en casa', pump(), JUEVES, HOY);
    const despues = (await db.sesiones.get(s.id))!;
    expect(despues.sustituciones).toEqual({});
    expect(despues.orden).toEqual([]);
  });

  it('sobre un día de descanso también sirve: ese día aparece la rutina y los demás siguen en descanso', async () => {
    expect((await semanal(MARTES)).titulo).toBe('Descanso');
    await aplicarItemsAFecha(db, 'Pump en casa', pump(), MARTES, HOY);
    expect((await planDelDia(db, MARTES))!.items).toHaveLength(4);
    expect((await planDelDia(db, '2026-12-08'))!.items).toHaveLength(0);
  });

  it('planDeFecha: sin rutina propia devuelve la del día de la semana', async () => {
    const base = await semanal(MARTES);
    expect(planDeFecha(base, undefined, MARTES)).toBe(base);
    expect(planDeFecha(undefined, undefined, MARTES)).toBeUndefined();
  });
});

describe('cambios de una línea en una fecha con rutina propia', () => {
  beforeEach(async () => { await aplicarItemsAFecha(db, 'Pump en casa', pump(), MARTES, HOY); });

  it('reemplazar solo hoy usa la rutina de la fecha y la deja intacta', async () => {
    const plan = (await planDelDia(db, MARTES))!;
    const hip = plan.items.find((i) => i.refId === 'ej-hip-thrust')!;
    await sustituirEjercicioDelDia(db, MARTES, hip.id, 'ej-puente-gluteo', HOY);
    const s = (await db.sesiones.where('fecha').equals(MARTES).first())!;
    const efectivas = itemsEfectivos(plan, s);
    expect(efectivas.find((i) => i.id === hip.id)!.refId).toBe('ej-puente-gluteo');
    expect((await planDelDia(db, MARTES))!.items.find((i) => i.id === hip.id)!.refId).toBe('ej-hip-thrust');
  });

  it('reemplazar en la rutina cambia la de la fecha y no la del día de la semana', async () => {
    const antes = structuredClone(await semanal(MARTES));
    const plan = (await planDelDia(db, MARTES))!;
    const sent = plan.items.find((i) => i.refId === 'ej-sentadilla-caja')!;
    await reemplazarEnRutina(db, plan.id, sent.id, 'ej-sentadilla-goblet', MARTES);
    expect((await planDelDia(db, MARTES))!.items.find((i) => i.id === sent.id)!.refId).toBe('ej-sentadilla-goblet');
    expect(await semanal(MARTES)).toEqual(antes);
    expect(await pendientes('planFechas')).toContain(plan.id);
    expect(await pendientes('planDias')).toEqual([]);
  });

  it('reordenar «en la rutina» cambia el orden de la fecha; «solo hoy» lo guarda en la sesión', async () => {
    const antes = structuredClone(await semanal(MARTES));
    const plan = (await planDelDia(db, MARTES))!;
    const invertido = [...plan.items].reverse().map((i) => i.id);
    await ordenarDia(db, plan.id, invertido, 'rutina', MARTES, HOY);
    expect((await planDelDia(db, MARTES))!.items.map((i) => i.id)).toEqual(invertido);
    expect(await semanal(MARTES)).toEqual(antes);

    const otra = [...invertido].reverse();
    await ordenarDia(db, plan.id, otra, 'hoy', MARTES, HOY);
    const s = (await db.sesiones.where('fecha').equals(MARTES).first())!;
    expect(s.orden).toEqual(otra);
    expect((await planDelDia(db, MARTES))!.items.map((i) => i.id)).toEqual(invertido); // la rutina no cambió
  });
});
