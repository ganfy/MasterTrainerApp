import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import {
  actualizarSerie, agregarSerie, cerrarDia, cerrarSesionesAbandonadas, eliminarSerie, iniciarSesion,
} from './repo';
import {
  asegurarSesionDelDia, cargaPorZona, ordenarDia, ordenarLineas, diaDeSemana, diaEnPlural, fechasSemana, filasDeItem, guardarPlanDia, itemsEfectivos,
  lineaConEjercicio, lunesDe, marcarMovilidad, medidaDe, planEfectivo, planPorZona, prepararEjercicio, primerNumero,
  reemplazarEnRutina, resumenDia, seriesAnteriores, sesionDelDia, sustituirEjercicioDelDia, textoSerie,
} from './semana';
import { asegurarPlan, importarSemilla, rutinaInicial } from '../seed/importar';
import type { Sesion } from '../domain/types';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-semana-${++n}`);
  await importarSemilla(db);
  await asegurarPlan(db);
});

const ejercicios = async () => new Map((await db.ejercicios.toArray()).map((e) => [e.id, e]));

describe('rutina inicial', () => {
  it('trae los 7 días de la rutina, sin marcarlos para subir', async () => {
    const dias = (await db.planDias.toArray()).sort((a, b) => a.dia - b.dia);
    expect(dias.map((d) => d.titulo)).toEqual([
      'Pierna', 'Descanso', 'Movilidad + impacto', 'Superior + abs', 'Pierna', 'Descanso o caminata', 'Descanso o caminata',
    ]);
    expect(await db.cola.count()).toBe(0);
  });

  it('es idempotente y no pisa lo que ya editó', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    await guardarPlanDia(db, { ...lunes, titulo: 'Pierna fuerte' });
    await asegurarPlan(db);
    expect((await db.planDias.get(lunes.id))!.titulo).toBe('Pierna fuerte');
    expect(await db.planDias.count()).toBe(7);
  });

  it('cada línea apunta a algo que existe en el catálogo', async () => {
    const ej = await ejercicios();
    const mov = new Map((await db.movilidades.toArray()).map((m) => [m.id, m]));
    for (const d of rutinaInicial) {
      for (const it of d.items) {
        expect(it.tipo === 'ejercicio' ? ej.has(it.refId) : mov.has(it.refId), `${d.titulo}: ${it.nombre}`).toBe(true);
        expect(it.tipo === 'movilidad' ? it.series === 0 : it.series >= 1).toBe(true);
      }
    }
  });

  it('lunes y viernes son la misma rutina de pierna', () => {
    expect(rutinaInicial[0].items.map((i) => i.refId)).toEqual(rutinaInicial[4].items.map((i) => i.refId));
    expect(rutinaInicial[0].items.length).toBe(6);
  });

  it('los ejercicios medidos en segundos están marcados', async () => {
    const ej = await ejercicios();
    expect(medidaDe(ej.get('ej-plancha'))).toBe('segundos');
    expect(medidaDe(ej.get('ej-equilibrio-unipodal'))).toBe('segundos');
    expect(medidaDe(ej.get('ej-hip-thrust'))).toBe('repeticiones');
    expect(medidaDe(undefined)).toBe('repeticiones');
  });
});

describe('plan', () => {
  it('valida antes de guardar y marca para subir', async () => {
    const d = (await db.planDias.where('dia').equals(3).first())!;
    await expect(guardarPlanDia(db, { ...d, titulo: ' ' })).rejects.toThrow('nombre');
    await expect(guardarPlanDia(db, { ...d, items: [{ ...d.items[0], series: 0 }] })).rejects.toThrow('al menos una serie');
    await expect(guardarPlanDia(db, { ...d, items: [{ ...d.items[0], refId: '' }] })).rejects.toThrow('catálogo');
    await expect(guardarPlanDia(db, { ...d, items: [d.items[0], d.items[0]] })).rejects.toThrow('repetido');
    expect(await db.cola.count()).toBe(0);
    await guardarPlanDia(db, { ...d, items: d.items.slice(0, 2) });
    expect((await db.planDias.get(d.id))!.items).toHaveLength(2);
    expect(await db.cola.get(['planDias', d.id])).toBeTruthy();
  });
});

describe('fechas y textos', () => {
  it('el plural de los días: de lunes a viernes no cambia', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(diaEnPlural)).toEqual(['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos']);
  });

  it('la semana empieza el lunes, también cuando hoy es domingo', () => {
    expect(fechasSemana(lunesDe(new Date(2026, 10, 27))).join(',')).toBe('2026-11-23,2026-11-24,2026-11-25,2026-11-26,2026-11-27,2026-11-28,2026-11-29');
    expect(fechasSemana(lunesDe(new Date(2026, 10, 29)))[0]).toBe('2026-11-23');
    expect(fechasSemana(lunesDe(new Date(2026, 10, 27), -1))[0]).toBe('2026-11-16');
    expect(diaDeSemana('2026-11-27')).toBe(4);
    expect(diaDeSemana('2026-11-29')).toBe(6);
  });
  it('lee el primer número de los objetivos', () => {
    expect(primerNumero('12-16')).toBe(12);
    expect(primerNumero('30-45 s')).toBe(30);
    expect(primerNumero('7.5 kg por lado')).toBe(7.5);
    expect(primerNumero('7,5 kg')).toBe(7.5);
    expect(primerNumero('')).toBeNull();
  });
  it('escribe las series según carga y medida', () => {
    expect(textoSerie({ carga: 22.5, repeticiones: 10 }, 'repeticiones')).toBe('22.5 kg × 10');
    expect(textoSerie({ carga: 0, repeticiones: 12 }, 'repeticiones')).toBe('12 reps');
    expect(textoSerie({ carga: 0, repeticiones: 40 }, 'segundos')).toBe('40 s');
  });
  it('un ejercicio unilateral tiene una fila por lado', () => {
    expect(filasDeItem({ series: 3 }, false)).toHaveLength(3);
    expect(filasDeItem({ series: 3 }, true).map((f) => f.lado)).toEqual(['izquierdo', 'derecho', 'izquierdo', 'derecho', 'izquierdo', 'derecho']);
  });
});

describe('sesión de un día', () => {
  it('hoy: empieza ahora y queda abierta; no crea dos', async () => {
    const ahora = new Date(2026, 10, 27, 17, 30);
    const a = await asegurarSesionDelDia(db, '2026-11-27', ahora);
    const b = await asegurarSesionDelDia(db, '2026-11-27', ahora);
    expect(b.id).toBe(a.id);
    expect(a.fin).toBeNull();
    expect(await db.sesiones.count()).toBe(1);
  });

  it('un día pasado nace cerrada, a mediodía y sin duración inventada', async () => {
    const s = await asegurarSesionDelDia(db, '2026-11-25', new Date(2026, 10, 27, 17, 30));
    expect(new Date(s.inicio).getHours()).toBe(12);
    expect(s.fecha).toBe('2026-11-25');
    expect(s.fin).toBe(s.inicio);
    expect(s.duracionMin).toBeNull();
    await cerrarDia(db, s.id, 6, new Date(2026, 10, 27, 17, 30));
    const g = (await db.sesiones.get(s.id))!;
    expect(g.rpeGlobal).toBe(6);
    expect(g.duracionMin).toBeNull();
  });

  it('cerrar el día de hoy calcula la duración', async () => {
    const t0 = new Date(2026, 10, 27, 17, 0);
    const s = await asegurarSesionDelDia(db, '2026-11-27', t0);
    await cerrarDia(db, s.id, 7, new Date(2026, 10, 27, 17, 45));
    expect((await db.sesiones.get(s.id))!.duracionMin).toBe(45);
  });

  it('prepararEjercicio crea la sesión y agrega el ejercicio una sola vez', async () => {
    const hoy = new Date(2026, 10, 27, 10);
    await prepararEjercicio(db, '2026-11-27', 'ej-hip-thrust', hoy);
    const s = await prepararEjercicio(db, '2026-11-27', 'ej-hip-thrust', hoy);
    expect(s.ejercicioIds).toEqual(['ej-hip-thrust']);
    expect((await sesionDelDia(db, '2026-11-27'))!.ejercicioIds).toEqual(['ej-hip-thrust']);
    expect(await db.sesiones.count()).toBe(1);
  });

  it('marca y desmarca movilidades', async () => {
    const s = await asegurarSesionDelDia(db, '2026-11-27', new Date(2026, 10, 27, 10));
    await marcarMovilidad(db, s.id, 'mov-gato-camello', true);
    await marcarMovilidad(db, s.id, 'mov-gato-camello', true);
    await marcarMovilidad(db, s.id, 'mov-open-book', true);
    expect((await db.sesiones.get(s.id))!.movilidadIds).toEqual(['mov-gato-camello', 'mov-open-book']);
    await marcarMovilidad(db, s.id, 'mov-gato-camello', false);
    expect((await db.sesiones.get(s.id))!.movilidadIds).toEqual(['mov-open-book']);
  });

  it('cierra las sesiones abiertas de días anteriores, no la de hoy', async () => {
    const ayer = await iniciarSesion(db, new Date(2026, 10, 26, 19, 0));
    expect(await cerrarSesionesAbandonadas(db, new Date(2026, 10, 27, 8, 0))).toBe(1);
    expect((await db.sesiones.get(ayer.id))!.fin).not.toBeNull();
    const hoy = await iniciarSesion(db, new Date(2026, 10, 27, 9, 0));
    expect(await cerrarSesionesAbandonadas(db, new Date(2026, 10, 27, 20, 0))).toBe(0);
    expect((await db.sesiones.get(hoy.id))!.fin).toBeNull();
  });
});

describe('series', () => {
  async function tresSeries() {
    const s = await asegurarSesionDelDia(db, '2026-11-27', new Date(2026, 10, 27, 10));
    const ids: string[] = [];
    for (const reps of [12, 11, 10]) {
      ids.push((await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-prensa-trineo', lado: 'ambos', repeticiones: reps, carga: 70, rpe: null })).id);
    }
    return { s, ids };
  }

  it('al quitar una serie las demás se vuelven a numerar', async () => {
    const { s, ids } = await tresSeries();
    await eliminarSerie(db, ids[0]);
    const resto = await db.series.where('[sesionId+ejercicioId]').equals([s.id, 'ej-prensa-trineo']).sortBy('orden');
    expect(resto.map((x) => [x.orden, x.repeticiones])).toEqual([[1, 11], [2, 10]]);
    const nueva = await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-prensa-trineo', lado: 'ambos', repeticiones: 9, carga: 70, rpe: null });
    expect(nueva.orden).toBe(3);
  });

  it('corrige carga y repeticiones, y valida', async () => {
    const { ids } = await tresSeries();
    await actualizarSerie(db, ids[1], { carga: 75, repeticiones: 8 });
    expect(await db.series.get(ids[1])).toMatchObject({ carga: 75, repeticiones: 8 });
    await expect(actualizarSerie(db, ids[1], { repeticiones: 0 })).rejects.toThrow();
    await expect(actualizarSerie(db, ids[1], { carga: -2 })).rejects.toThrow();
    await expect(actualizarSerie(db, 'no-existe', { carga: 1 })).rejects.toThrow('no encontrada');
  });

  it('muestra lo de la última vez que se hizo el ejercicio', async () => {
    const previa = await asegurarSesionDelDia(db, '2026-11-24', new Date(2026, 10, 27, 10));
    await agregarSerie(db, { sesionId: previa.id, ejercicioId: 'ej-prensa-trineo', lado: 'ambos', repeticiones: 15, carga: 70, rpe: null });
    await agregarSerie(db, { sesionId: previa.id, ejercicioId: 'ej-prensa-trineo', lado: 'ambos', repeticiones: 14, carga: 70, rpe: null });
    const { s } = await tresSeries();
    const ant = await seriesAnteriores(db, 'ej-prensa-trineo', s.id);
    expect(ant?.fecha).toBe('2026-11-24');
    expect(ant?.series.map((x) => x.repeticiones)).toEqual([15, 14]);
    expect(await seriesAnteriores(db, 'ej-prensa-trineo', previa.id)).toMatchObject({ fecha: '2026-11-27' });
    expect(await seriesAnteriores(db, 'ej-curl-femoral')).toBeUndefined();
  });
});

describe('resumen', () => {
  it('cuenta series previstas (dos filas por lado en unilaterales), hechas y movilidades', async () => {
    const ej = await ejercicios();
    const lunes = rutinaInicial[0];
    // búlgaras es unilateral: 3 × 2 filas; las otras 5 de pierna: 3 series cada una
    const esperado = 5 * 3 + 6;
    const s = await asegurarSesionDelDia(db, '2026-11-23', new Date(2026, 10, 27, 10));
    for (let i = 0; i < 2; i++) {
      await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos', repeticiones: 12, carga: 40, rpe: null });
    }
    const series = await db.series.toArray();
    const r = resumenDia('2026-11-23', lunes, ej, s, series);
    expect(r.planificadas).toBe(esperado);
    expect(r.hechas).toBe(2);
    expect(r.conActividad).toBe(true);

    const miercoles = rutinaInicial[2];
    const s2 = await asegurarSesionDelDia(db, '2026-11-25', new Date(2026, 10, 27, 10));
    await marcarMovilidad(db, s2.id, 'mov-gato-camello', true);
    const r2 = resumenDia('2026-11-25', miercoles, ej, (await db.sesiones.get(s2.id))!, []);
    expect(r2.hechas).toBe(1);
    // 7 movilidades + sentadilla con salto 3 + zancada lateral 6 + PM unilateral 6 + equilibrio 6
    expect(r2.planificadas).toBe(7 + 3 + 6 + 6 + 6);
  });

  it('un día sin rutina ni registros no tiene actividad', async () => {
    const r = resumenDia('2026-11-24', rutinaInicial[1], await ejercicios(), undefined, []);
    expect(r).toMatchObject({ planificadas: 0, hechas: 0, conActividad: false });
  });

  it('suma la carga por zona, prevista y hecha', async () => {
    const ej = await ejercicios();
    const s = await asegurarSesionDelDia(db, '2026-11-23', new Date(2026, 10, 27, 10));
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-prensa-trineo', lado: 'ambos', repeticiones: 12, carga: 70, rpe: null });
    const hecho = cargaPorZona(await db.series.toArray(), ej);
    expect(hecho.get('z-rodilla')).toBe(1);
    expect(hecho.get('z-cadera')).toBe(1);
    expect(hecho.has('z-hombro')).toBe(false);
    const previsto = planPorZona([rutinaInicial[0]], ej);
    expect(previsto.get('z-rodilla')).toBeGreaterThan(3);
    expect(previsto.get('z-lumbar')).toBeUndefined();
  });
});

describe('reemplazar un ejercicio', () => {
  const VIERNES = '2026-11-27';
  const AHORA = new Date(2026, 10, 27, 10);
  const viernes = rutinaInicial[4];
  const puente = { refId: 'ej-puente-gluteo', nombre: 'Puente de glúteo', repeticiones: '12-16', carga: '' };

  it('aplica los reemplazos del día sin tocar la rutina y guarda la línea original', () => {
    const sesion = { sustituciones: { 'p4-1': puente, 'p9-9': puente, 'p2-1': puente } } as unknown as Sesion;
    const efectivas = itemsEfectivos(viernes, sesion);
    expect(efectivas[0]).toMatchObject({ id: 'p4-1', refId: 'ej-puente-gluteo', nombre: 'Puente de glúteo', carga: '', series: 3, bloque: 'Pierna' });
    expect(efectivas[0].sustituidoDe).toMatchObject({ refId: 'ej-hip-thrust', carga: '40 kg por lado' });
    expect(efectivas[1]).toBe(viernes.items[1]); // sin reemplazo: la misma línea
    expect(viernes.items[0].refId).toBe('ej-hip-thrust'); // la rutina no cambia
    // aplicarlos dos veces no pierde la línea original
    expect(itemsEfectivos({ ...viernes, items: efectivas }, sesion)[0].sustituidoDe!.refId).toBe('ej-hip-thrust');
    // las movilidades no se reemplazan; una línea que ya no existe se ignora; sin sesión no hay reemplazos
    expect(itemsEfectivos(rutinaInicial[2], sesion)[0]).toBe(rutinaInicial[2].items[0]);
    expect(itemsEfectivos(viernes, undefined)).toEqual(viernes.items);
    expect(itemsEfectivos(undefined, sesion)).toEqual([]);
    expect(planEfectivo(viernes, sesion)).toMatchObject({ id: viernes.id, dia: 4, titulo: 'Pierna' });
  });

  it('al cambiar de ejercicio se borra la carga de referencia; las repeticiones solo si cambia la unidad', async () => {
    const ej = await ejercicios();
    const plancha = ej.get('ej-plancha');
    expect(lineaConEjercicio({ repeticiones: '30-45 s' }, plancha, ej.get('ej-plancha-lateral')!))
      .toEqual({ refId: 'ej-plancha-lateral', nombre: 'Plancha lateral', repeticiones: '30-45 s', carga: '' });
    expect(lineaConEjercicio({ repeticiones: '30-45 s' }, plancha, ej.get('ej-crunch-polea')!).repeticiones).toBe('');
    expect(lineaConEjercicio({ repeticiones: '12-16' }, ej.get('ej-hip-thrust'), ej.get('ej-puente-gluteo')!).repeticiones).toBe('12-16');
    expect(lineaConEjercicio({ repeticiones: '12' }, undefined, ej.get('ej-plancha')!).repeticiones).toBe('');
  });

  it('solo ese día: crea la sesión, no toca la rutina y queda para subir', async () => {
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-puente-gluteo', AHORA);
    const s = (await sesionDelDia(db, VIERNES))!;
    expect(s.sustituciones).toEqual({ 'p4-1': puente });
    expect((await db.planDias.get(viernes.id))!.items[0].refId).toBe('ej-hip-thrust');
    expect((await db.planDias.where('dia').equals(0).first())!.items[0].refId).toBe('ej-hip-thrust'); // otros días
    expect(await db.cola.get(['sesiones', s.id])).toBeDefined();
    expect(await db.cola.get(['planDias', viernes.id])).toBeUndefined();
  });

  it('el resumen cuenta con el ejercicio de ese día: cambian las filas por lado y lo hecho', async () => {
    // empuje de cadera (3 filas) → puente a una pierna (unilateral: 6 filas)
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-puente-una-pierna', AHORA);
    const s = (await sesionDelDia(db, VIERNES))!;
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-puente-una-pierna', lado: 'izquierdo', repeticiones: 12, carga: 0, rpe: null });
    const ej = await ejercicios();
    const series = await db.series.toArray();
    const r = resumenDia(VIERNES, viernes, ej, s, series);
    expect(r.planificadas).toBe(21 - 3 + 6);
    expect(r.hechas).toBe(1);
    const sinReemplazo = resumenDia(VIERNES, viernes, ej, { ...s, sustituciones: {} }, series);
    expect(sinReemplazo.planificadas).toBe(21);
    // las zonas previstas salen del ejercicio que se hace ese día
    const previsto = planPorZona([planEfectivo(viernes, s)], ej);
    const esperado = planPorZona([{ ...viernes, items: viernes.items.map((i) => (i.id === 'p4-1' ? { ...i, refId: 'ej-puente-una-pierna', series: 3 } : i)) }], ej);
    expect(previsto).toEqual(esperado);
  });

  it('no deja reemplazar uno con series ese día, repetir uno que ya está, ni usar lo que no existe', async () => {
    const s = await asegurarSesionDelDia(db, VIERNES, AHORA);
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-hip-thrust', lado: 'ambos', repeticiones: 12, carga: 40, rpe: null });
    await expect(sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-puente-gluteo', AHORA)).rejects.toThrow(/series/);
    await expect(sustituirEjercicioDelDia(db, VIERNES, 'p4-2', 'ej-curl-femoral', AHORA)).rejects.toThrow(/ya está en este día/);
    await expect(sustituirEjercicioDelDia(db, VIERNES, 'p4-2', 'ej-inventado', AHORA)).rejects.toThrow(/catálogo/);
    await expect(sustituirEjercicioDelDia(db, VIERNES, 'p9-9', 'ej-puente-gluteo', AHORA)).rejects.toThrow(/rutina/);
    await expect(sustituirEjercicioDelDia(db, '2026-11-25', 'p2-1', 'ej-puente-gluteo', AHORA)).rejects.toThrow(/rutina/); // una movilidad
    expect((await db.sesiones.get(s.id))!.sustituciones).toEqual({});
  });

  it('se puede cambiar otra vez y volver al original; quitar un reemplazo que no hay no crea sesión', async () => {
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-hip-thrust', AHORA);
    expect(await db.sesiones.count()).toBe(0);

    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-puente-gluteo', AHORA);
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-patada-gluteo', AHORA);
    const s = (await sesionDelDia(db, VIERNES))!;
    // el segundo cambio parte de la línea de la rutina, no del primer reemplazo
    expect(s.sustituciones['p4-1']).toEqual({ refId: 'ej-patada-gluteo', nombre: 'Patada de glúteo en polea', repeticiones: '12-16', carga: '' });
    // el ejercicio de la rutina vuelve a estar libre para otra línea... y el reemplazado ya no
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-2', 'ej-puente-gluteo', AHORA);

    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-hip-thrust', AHORA);
    expect((await db.sesiones.get(s.id))!.sustituciones).toEqual({ 'p4-2': expect.objectContaining({ refId: 'ej-puente-gluteo' }) });
    expect(await db.sesiones.count()).toBe(1);
  });

  it('el ejercicio que estaba abierto sin series sale de la lista de la sesión', async () => {
    await prepararEjercicio(db, VIERNES, 'ej-hip-thrust', AHORA);
    await prepararEjercicio(db, VIERNES, 'ej-curl-femoral', AHORA);
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-puente-gluteo', AHORA);
    expect((await sesionDelDia(db, VIERNES))!.ejercicioIds).toEqual(['ej-curl-femoral']);
  });

  it('un día pasado también se puede reemplazar: la sesión nace cerrada', async () => {
    await sustituirEjercicioDelDia(db, '2026-11-23', 'p0-1', 'ej-puente-gluteo', AHORA);
    const s = (await sesionDelDia(db, '2026-11-23'))!;
    expect(s.fin).toBe(s.inicio);
    expect(s.sustituciones['p0-1'].refId).toBe('ej-puente-gluteo');
  });

  it('en la rutina: cambia la línea del día, conserva lo demás y marca para subir', async () => {
    const lunes = rutinaInicial[0];
    await reemplazarEnRutina(db, lunes.id, 'p0-1', 'ej-puente-gluteo');
    const g = (await db.planDias.get(lunes.id))!;
    expect(g.items[0]).toEqual({ id: 'p0-1', tipo: 'ejercicio', bloque: 'Pierna', series: 3, ...puente });
    expect(g.items.slice(1)).toEqual(lunes.items.slice(1));
    expect(await db.cola.get(['planDias', lunes.id])).toBeDefined();
    expect((await db.planDias.get(viernes.id))!.items[0].refId).toBe('ej-hip-thrust'); // el viernes tiene su propia rutina

    // cambiar a un ejercicio de otra unidad borra las repeticiones, que ya no valen
    await reemplazarEnRutina(db, rutinaInicial[3].id, 'p3-7', 'ej-dead-bug');
    expect((await db.planDias.get(rutinaInicial[3].id))!.items[6]).toMatchObject({ refId: 'ej-dead-bug', repeticiones: '', carga: '' });
  });

  it('en la rutina: la sesión desde la que se cambió deja de llevar su reemplazo de esa línea', async () => {
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-1', 'ej-puente-gluteo', AHORA);
    await sustituirEjercicioDelDia(db, VIERNES, 'p4-2', 'ej-prensa-piernas', AHORA);
    await reemplazarEnRutina(db, viernes.id, 'p4-1', 'ej-patada-gluteo', VIERNES);
    const s = (await sesionDelDia(db, VIERNES))!;
    expect(Object.keys(s.sustituciones)).toEqual(['p4-2']); // la otra línea no se toca
    expect((await db.planDias.get(viernes.id))!.items[0].refId).toBe('ej-patada-gluteo');
    expect(itemsEfectivos((await db.planDias.get(viernes.id))!, s)[0].refId).toBe('ej-patada-gluteo');
  });

  it('en la rutina: no repite un ejercicio del día ni acepta líneas o ejercicios que no existen', async () => {
    await expect(reemplazarEnRutina(db, viernes.id, 'p4-1', 'ej-curl-femoral')).rejects.toThrow(/ya está en la rutina/);
    await expect(reemplazarEnRutina(db, viernes.id, 'p4-1', 'ej-inventado')).rejects.toThrow(/catálogo/);
    await expect(reemplazarEnRutina(db, viernes.id, 'p9-9', 'ej-puente-gluteo')).rejects.toThrow(/línea/);
    await expect(reemplazarEnRutina(db, rutinaInicial[2].id, 'p2-1', 'ej-puente-gluteo')).rejects.toThrow(/línea/); // una movilidad
    expect((await db.planDias.get(viernes.id))!.items).toEqual(viernes.items);
    expect(await db.cola.count()).toBe(0);
  });
});

describe('orden de las líneas del día', () => {
  const LUNES = '2026-11-23'; // lunes
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

  it('ordenarLineas sigue la lista y deja al final lo que no está en ella', () => {
    const xs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    expect(ids(ordenarLineas(xs, ['c', 'a']))).toEqual(['c', 'a', 'b', 'd']);
    expect(ids(ordenarLineas(xs, []))).toEqual(['a', 'b', 'c', 'd']);
    expect(ids(ordenarLineas(xs, undefined))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('solo ese día: la rutina no cambia y el día se ve en el orden nuevo', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    const nuevo = [...ids(lunes.items)].reverse();
    await ordenarDia(db, lunes.id, nuevo, 'hoy', LUNES);
    expect(ids((await db.planDias.get(lunes.id))!.items)).toEqual(ids(lunes.items));
    const s = await sesionDelDia(db, LUNES);
    expect(ids(itemsEfectivos(lunes, s))).toEqual(nuevo);
    expect((await db.cola.toArray()).some((c) => c.tabla === 'sesiones' && c.registroId === s!.id)).toBe(true);
    // Otra fecha del mismo día de la semana sigue con el orden de la rutina.
    expect(ids(itemsEfectivos(lunes, await sesionDelDia(db, '2026-11-30')))).toEqual(ids(lunes.items));
  });

  it('en la rutina: cambia el día de la semana y esa fecha deja de llevar un orden propio', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    const base = ids(lunes.items);
    await ordenarDia(db, lunes.id, [...base].reverse(), 'hoy', LUNES);
    const otro = [base[1], base[0], ...base.slice(2)];
    await ordenarDia(db, lunes.id, otro, 'rutina', LUNES);
    const plan = (await db.planDias.get(lunes.id))!;
    expect(ids(plan.items)).toEqual(otro);
    expect((await sesionDelDia(db, LUNES))!.orden).toEqual([]);
    expect(ids(itemsEfectivos(plan, await sesionDelDia(db, LUNES)))).toEqual(otro);
  });

  it('dejar el orden de la rutina no crea sesión, y quita el orden propio si había', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    const base = ids(lunes.items);
    await ordenarDia(db, lunes.id, base, 'hoy', LUNES);
    expect(await sesionDelDia(db, LUNES)).toBeUndefined();
    await ordenarDia(db, lunes.id, [...base].reverse(), 'hoy', LUNES);
    await ordenarDia(db, lunes.id, base, 'hoy', LUNES);
    expect((await sesionDelDia(db, LUNES))!.orden).toEqual([]);
  });

  it('rechaza un orden que no trae exactamente las líneas de la rutina', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    const base = ids(lunes.items);
    await expect(ordenarDia(db, lunes.id, base.slice(1), 'hoy', LUNES)).rejects.toThrow(/cambió/);
    await expect(ordenarDia(db, lunes.id, [...base.slice(1), 'inventada'], 'rutina', LUNES)).rejects.toThrow(/cambió/);
    await expect(ordenarDia(db, lunes.id, [base[0], ...base], 'hoy', LUNES)).rejects.toThrow(/cambió/);
    await expect(ordenarDia(db, 'no-existe', base, 'hoy', LUNES)).rejects.toThrow(/ya no tiene/);
  });

  it('el orden del día convive con un reemplazo del mismo día', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    await sustituirEjercicioDelDia(db, LUNES, 'p0-1', 'ej-puente-gluteo');
    await ordenarDia(db, lunes.id, [...ids(lunes.items)].reverse(), 'hoy', LUNES);
    const lineas = itemsEfectivos(lunes, await sesionDelDia(db, LUNES));
    expect(lineas[lineas.length - 1].id).toBe(lunes.items[0].id);
    expect(lineas.find((l) => l.id === 'p0-1')!.refId).toBe('ej-puente-gluteo');
  });
});
