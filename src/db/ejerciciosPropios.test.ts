import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { agregarSerie, exportarTodo, importarTodo, registrarSinMolestia } from './repo';
import {
  crearEjercicioPropio, editarEjercicioPropio, gruposDe, problemaDe, propuesta, type DatosEjercicioPropio,
} from './ejerciciosPropios';
import { añadirEjercicioAlDia, extrasDelDia, planDelDia, quitarEjercicioDelDia, resumenDia, sesionDelDia } from './semana';
import { asegurarPlan, importarSemilla } from '../seed/importar';
import { validarTrazabilidad } from '../domain/trazabilidad';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-propios-${++n}`);
  await importarSemilla(db);
  await asegurarPlan(db);
});

const datos = (parche: Partial<DatosEjercicioPropio> = {}): DatosEjercicioPropio => ({
  nombre: 'Abdominales en fitball', musculosPrimarios: ['abdominales'], zonasCargadas: ['z-lumbar'], patron: 'core',
  tipoCarga: 'peso corporal', unilateral: false, medida: 'repeticiones', instrucciones: '', ...parche,
});

// Jueves 3 y viernes 4 de diciembre de 2026 (el jueves es «Superior + abs» en la rutina inicial).
const JUEVES = '2026-12-03';
const AHORA = new Date(2026, 11, 4, 15, 0);

describe('catálogo: rueda abdominal', () => {
  it('la rueda abdominal arrodillada está en el catálogo, en borrador, y se mide en repeticiones', async () => {
    const e = await db.ejercicios.get('ej-rueda-abdominal-rodillas');
    expect(e).toMatchObject({ nombre: 'Rueda abdominal arrodillada', patron: 'core', medida: 'repeticiones', estado: 'borrador' });
    expect(e!.zonasCargadas).toContain('z-lumbar');
    expect((await db.ejercicios.get('ej-plancha'))!.progresion).toContain('ej-rueda-abdominal-rodillas');
  });
});

describe('propuesta por grupo', () => {
  it('propone músculo, zonas y patrón; con varios grupos une músculos y zonas', () => {
    expect(propuesta(['core'])).toEqual({ musculos: ['abdominales'], zonas: ['z-lumbar'], patron: 'core' });
    const p = propuesta(['glúteos', 'isquiotibiales']);
    expect(p.musculos).toEqual(['glúteo mayor', 'isquiotibiales']);
    expect(p.zonas).toEqual(['z-cadera', 'z-isquiotibial']);
    expect(p.patron).toBe('bisagra de cadera');
    expect(gruposDe(['isquiotibiales', 'glúteo medio'])).toEqual(['glúteos', 'isquiotibiales']);
  });
});

describe('crear un ejercicio propio', () => {
  it('queda como fila personal, con trazabilidad válida, y se marca para subir', async () => {
    const e = await crearEjercicioPropio(db, datos());
    expect(e.id).toMatch(/^ej-propio-/);
    expect((await crearEjercicioPropio(db, datos({ nombre: ' hip thrust en fitball ' }))).nombre).toBe('Hip thrust en fitball');
    expect(e).toMatchObject({ aplicaA: 'personal', estado: 'borrador', generadoPorModelo: false, fuente: 'por completar' });
    expect(validarTrazabilidad(e as never)).toEqual([]);
    expect(await db.cola.get(['ejercicios', e.id])).toBeTruthy();
  });

  it('pide nombre, un grupo y una zona, y no deja repetir un nombre (sin mirar acentos ni mayúsculas)', async () => {
    const catalogo = await db.ejercicios.toArray();
    expect(problemaDe(datos({ nombre: '  ' }), catalogo)).toMatch(/nombre/);
    expect(problemaDe(datos({ musculosPrimarios: [] }), catalogo)).toMatch(/grupo/);
    expect(problemaDe(datos({ zonasCargadas: [] }), catalogo)).toMatch(/zona/);
    expect(problemaDe(datos({ nombre: 'rueda abdominal ARRODILLADA' }), catalogo)).toMatch(/Ya existe «Rueda abdominal arrodillada»/);
    await expect(crearEjercicioPropio(db, datos({ zonasCargadas: [] }))).rejects.toThrow(/zona/);
  });

  it('se edita sin cambiar su id; los del catálogo general no se editan', async () => {
    const e = await crearEjercicioPropio(db, datos());
    const editado = await editarEjercicioPropio(db, e.id, datos({ nombre: 'Crunch en fitball', medida: 'segundos' }));
    expect(editado.id).toBe(e.id);
    expect((await db.ejercicios.get(e.id))!.nombre).toBe('Crunch en fitball');
    await expect(editarEjercicioPropio(db, 'ej-plancha', datos({ nombre: 'Otra' }))).rejects.toThrow(/creaste tú/);
  });

  it('«Sin molestia» registra un 0 en cada zona que eligió', async () => {
    const e = await crearEjercicioPropio(db, datos({ zonasCargadas: ['z-lumbar', 'z-hombro'] }));
    const s = await añadirEjercicioAlDia(db, JUEVES, e.id, AHORA);
    const ceros = await registrarSinMolestia(db, s.id, e.id, AHORA);
    expect(ceros.map((m) => m.zonaId).sort()).toEqual(['z-hombro', 'z-lumbar']);
  });

  it('viaja en la exportación y, al importarla, vuelve a quedar para subir', async () => {
    const e = await crearEjercicioPropio(db, datos());
    const archivo = await exportarTodo(db);
    const otra = new MasterTrainerDB(`test-propios-import-${n}`);
    await importarTodo(otra, archivo);
    expect((await otra.ejercicios.get(e.id))?.nombre).toBe('Abdominales en fitball');
    expect(await otra.cola.get(['ejercicios', e.id])).toBeTruthy();
    expect(await otra.cola.get(['ejercicios', 'ej-plancha'])).toBeUndefined();
  });
});

describe('añadir un ejercicio a un día', () => {
  it('se añade a un día pasado sin tocar la rutina, cuenta lo hecho y se ve como añadido', async () => {
    const s = await añadirEjercicioAlDia(db, JUEVES, 'ej-rueda-abdominal-rodillas', AHORA);
    expect(s.fecha).toBe(JUEVES);
    expect(s.fin).not.toBeNull(); // un día pasado nace cerrado
    const plan = await planDelDia(db, JUEVES);
    expect(plan!.items.some((i) => i.refId === 'ej-rueda-abdominal-rodillas')).toBe(false);
    for (let i = 0; i < 3; i++) await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-rueda-abdominal-rodillas', lado: 'ambos', carga: 0, repeticiones: 16, rpe: null });
    const sesion = (await sesionDelDia(db, JUEVES))!;
    const series = await db.series.where('sesionId').equals(sesion.id).toArray();
    expect(extrasDelDia(plan, sesion, series)).toEqual(['ej-rueda-abdominal-rodillas']);
    const ejercicios = new Map((await db.ejercicios.toArray()).map((e) => [e.id, e]));
    expect(resumenDia(JUEVES, plan, ejercicios, sesion, series).hechas).toBe(3);
  });

  it('no añade a un día futuro ni repite uno que ya está en la rutina de ese día', async () => {
    await expect(añadirEjercicioAlDia(db, '2026-12-10', 'ej-plancha', AHORA)).rejects.toThrow(/todavía no llega/);
    const plan = await planDelDia(db, JUEVES);
    const deLaRutina = plan!.items.find((i) => i.tipo === 'ejercicio')!.refId;
    await expect(añadirEjercicioAlDia(db, JUEVES, deLaRutina, AHORA)).rejects.toThrow(/ya está en este día/);
  });

  it('se quita mientras no tenga series ni molestias', async () => {
    const s = await añadirEjercicioAlDia(db, JUEVES, 'ej-crunch', AHORA);
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-crunch', lado: 'ambos', carga: 0, repeticiones: 15, rpe: null });
    await expect(quitarEjercicioDelDia(db, s.id, 'ej-crunch')).rejects.toThrow(/series/);
    await db.series.where('sesionId').equals(s.id).delete();
    await quitarEjercicioDelDia(db, s.id, 'ej-crunch');
    expect((await db.sesiones.get(s.id))!.ejercicioIds).not.toContain('ej-crunch');
  });

  it('una serie de un ejercicio que ya no está en la rutina sigue viéndose como añadida', async () => {
    const plan = await planDelDia(db, JUEVES);
    const s = await añadirEjercicioAlDia(db, JUEVES, 'ej-crunch', AHORA);
    await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-face-pull', lado: 'ambos', carga: 10, repeticiones: 15, rpe: null });
    const series = await db.series.where('sesionId').equals(s.id).toArray();
    expect(extrasDelDia(plan, (await db.sesiones.get(s.id))!, series)).toEqual(['ej-crunch', 'ej-face-pull']);
  });
});

describe('ejecuciones alternativas', () => {
  it('un ejercicio propio puede ser otra ejecución de uno del catálogo: se guarda el principal de su familia', async () => {
    const db = new MasterTrainerDB(`test-ejecucion-propia-${Math.random()}`);
    await importarSemilla(db);
    // La apertura a un brazo en polea ya es ejecución de las aperturas posteriores en máquina.
    const e = await crearEjercicioPropio(db, {
      nombre: 'Aperturas posteriores con banda', musculosPrimarios: ['deltoides posterior'], zonasCargadas: ['z-hombro'],
      patron: 'tracción horizontal', tipoCarga: 'banda', unilateral: false, medida: 'repeticiones', instrucciones: '',
      ejecucionDe: 'ej-aperturas-posteriores-unilateral',
    });
    expect(e.ejecucionDe).toBe('ej-aperturas-posteriores');
  });
});
