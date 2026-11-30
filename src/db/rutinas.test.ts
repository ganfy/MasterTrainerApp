import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from './db';
import { borrarConsideracion, guardarConsideracion, nuevaConsideracion, activarConsideracion } from './consideraciones';
import {
  aplicarItems, aplicarRutina, borrarRutina, esDePrehab, rutinaDesdePrehab, duplicarRutina, exportarPaquete, FORMATO_PAQUETE, guardarRutina, importarPaquete,
  nuevaRutina, rutinaDesdeDia,
} from './rutinas';
import { asegurarSesionDelDia, itemsEfectivos, nuevoItem, reemplazarEnRutina, sustituirEjercicioDelDia } from './semana';
import { asegurarPlan, importarSemilla } from '../seed/importar';
import type { ItemPlan, Rutina } from '../domain/types';

let n = 0;
let db: MasterTrainerDB;
beforeEach(async () => {
  db = new MasterTrainerDB(`test-rutinas-${++n}`);
  await importarSemilla(db);
  await asegurarPlan(db);
});

const linea = (refId: string, nombre: string, series = 3, reps = '10-12', nota?: string): ItemPlan =>
  ({ ...nuevoItem('ejercicio', refId, nombre, 'Pierna'), series, repeticiones: reps, nota });
const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';

async function crear(nombre: string, items: ItemPlan[]): Promise<Rutina> {
  const r = { ...nuevaRutina(), nombre, items };
  await guardarRutina(db, r);
  return r;
}
const pendientes = async (tabla: string) => (await db.cola.where('tabla').equals(tabla).toArray()).map((c) => c.registroId);

describe('rutinas guardadas', () => {
  it('guarda una rutina con notas y la marca para subir', async () => {
    const r = await crear('Pierna A', [linea('ej-extension-cuadriceps', 'Extensión', 3, '12-15', 'Arco 90°→45°')]);
    const guardada = (await db.rutinas.get(r.id))!;
    expect(guardada.items[0].nota).toBe('Arco 90°→45°');
    expect(await pendientes('rutinas')).toEqual([r.id]);
  });

  it('pide nombre y no admite el mismo ejercicio dos veces', async () => {
    await expect(guardarRutina(db, { ...nuevaRutina(), nombre: ' ', items: [] })).rejects.toThrow(/nombre/);
    await expect(guardarRutina(db, { ...nuevaRutina(), nombre: 'X', items: [linea('ej-hip-thrust', 'Hip thrust'), linea('ej-hip-thrust', 'Hip thrust otra vez')] })).rejects.toThrow(/dos veces/);
    expect(await db.rutinas.count()).toBe(0);
  });

  it('duplicar da otra rutina con líneas de ids nuevos; borrar la quita y avisa a la nube', async () => {
    const r = await crear('Pierna A', [linea('ej-hip-thrust', 'Hip thrust')]);
    const copia = await duplicarRutina(db, r.id);
    expect(copia.nombre).toBe('Pierna A (copia)');
    expect(copia.items[0].id).not.toBe(r.items[0].id);
    await borrarRutina(db, copia.id);
    expect(await db.rutinas.get(copia.id)).toBeUndefined();
    expect(await pendientes('rutinas')).toContain(copia.id); // el borrado se sube
  });

  it('guardar un día como rutina copia sus líneas con ids nuevos', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    const r = await rutinaDesdeDia(db, 0, 'Mi pierna', 'Glúteo');
    expect(r.items.map((i) => i.refId)).toEqual(lunes.items.map((i) => i.refId));
    expect(r.items[0].id).not.toBe(lunes.items[0].id);
    await expect(rutinaDesdeDia(db, 1, 'Nada')).rejects.toThrow(/no tiene rutina/); // el martes es descanso
  });
});

describe('poner una rutina en los días', () => {
  it('reemplazar: lunes y viernes quedan iguales a la rutina, con líneas propias y sin tocar lo registrado', async () => {
    const r = await crear('Pierna A', [linea('ej-extension-cuadriceps', 'Extensión', 3, '12-15', 'Arco 90°→45°'), linea('ej-hip-thrust', 'Hip thrust', 4, '8-12')]);
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    const sesion = await asegurarSesionDelDia(db, '2026-11-23', new Date(2026, 10, 23, 10));
    await db.cola.clear();

    const res = await aplicarRutina(db, r.id, [4, 0], 'reemplazar');
    expect(res).toEqual([{ dia: 0, puestas: 2, omitidas: 0 }, { dia: 4, puestas: 2, omitidas: 0 }]);
    const l = (await db.planDias.where('dia').equals(0).first())!;
    const v = (await db.planDias.where('dia').equals(4).first())!;
    expect(l.id).toBe(lunes.id); // el día conserva su identidad (misma fila en la nube)
    expect(l.titulo).toBe('Pierna A');
    expect(l.items.map((i) => i.refId)).toEqual(['ej-extension-cuadriceps', 'ej-hip-thrust']);
    expect(l.items[0]).toMatchObject({ series: 3, repeticiones: '12-15', nota: 'Arco 90°→45°' });
    expect(v.items.map((i) => i.id)).not.toEqual(l.items.map((i) => i.id)); // cada día con sus ids
    expect(l.items.map((i) => i.id)).not.toEqual(r.items.map((i) => i.id));
    expect((await pendientes('planDias')).sort()).toEqual([l.id, v.id].sort());
    expect((await db.sesiones.get(sesion.id))!.fecha).toBe('2026-11-23');
  });

  it('añadir: suma al final y no repite ejercicios que el día ya tiene', async () => {
    const lunes = (await db.planDias.where('dia').equals(0).first())!;
    const r = await crear('Extra', [linea('ej-hip-thrust', 'Hip thrust'), linea('ej-clamshell', 'Almeja', 2, '15')]);
    const [res] = await aplicarRutina(db, r.id, [0], 'anadir');
    expect(res).toEqual({ dia: 0, puestas: 1, omitidas: 1 }); // el hip thrust ya estaba en el lunes
    const l = (await db.planDias.get(lunes.id))!;
    expect(l.titulo).toBe(lunes.titulo);
    expect(l.items).toHaveLength(lunes.items.length + 1);
    expect(l.items.at(-1)!.refId).toBe('ej-clamshell');
  });

  it('pide al menos un día válido y una rutina que exista', async () => {
    const r = await crear('A', [linea('ej-hip-thrust', 'Hip thrust')]);
    await expect(aplicarRutina(db, r.id, [], 'reemplazar')).rejects.toThrow(/al menos un día/);
    await expect(aplicarRutina(db, r.id, [7], 'reemplazar')).rejects.toThrow(/inválido/);
    await expect(aplicarRutina(db, 'no-existe', [0], 'reemplazar')).rejects.toThrow(/ya no existe/);
  });

  it('al reemplazar un ejercicio, la nota de la línea no pasa al nuevo (en la rutina ni solo ese día)', async () => {
    const r = await crear('Pierna A', [linea('ej-extension-cuadriceps', 'Extensión', 3, '12-15', 'Arco 90°→45°')]);
    await aplicarRutina(db, r.id, [0], 'reemplazar');
    const plan = (await db.planDias.where('dia').equals(0).first())!;
    // Solo ese día
    await sustituirEjercicioDelDia(db, '2026-11-23', plan.items[0].id, 'ej-extension-cuadriceps-unilateral', new Date(2026, 10, 23, 10));
    const sesion = (await db.sesiones.where('fecha').equals('2026-11-23').first())!;
    expect(itemsEfectivos(plan, sesion)[0].nota).toBeUndefined();
    expect(plan.items[0].nota).toBe('Arco 90°→45°'); // la rutina no cambió
    // En la rutina
    await reemplazarEnRutina(db, plan.id, plan.items[0].id, 'ej-curl-femoral');
    expect((await db.planDias.get(plan.id))!.items[0].nota).toBeUndefined();
  });
});

describe('archivo de rutinas y consideraciones', () => {
  const paquete = () => ({
    formato: FORMATO_PAQUETE, version: 1,
    rutinas: [{ id: UUID_A, nombre: 'Pierna A', enfoque: 'Glúteo', creada: '2026-11-29T00:00:00.000Z', items: [linea('ej-hip-thrust', 'Hip thrust', 3, '8-12', 'Pausa arriba')] }],
    consideraciones: [{ id: UUID_B, tipo: 'restriccion', titulo: 'Sin sentadilla por ahora', texto: 'Hasta que no moleste.', condicionId: null, ejercicioIds: ['ej-sentadilla-goblet'], zonaIds: [], activa: true, creada: '2026-11-29T00:00:00.000Z' }],
  });

  it('importa rutinas y consideraciones y las marca para subir', async () => {
    const r = await importarPaquete(db, paquete());
    expect(r).toEqual({ rutinas: 1, consideraciones: 1, desconocidos: [] });
    expect((await db.rutinas.get(UUID_A))!.items[0].nota).toBe('Pausa arriba');
    expect((await db.consideraciones.get(UUID_B))!.ejercicioIds).toEqual(['ej-sentadilla-goblet']);
    expect(await pendientes('rutinas')).toEqual([UUID_A]);
    expect(await pendientes('consideraciones')).toEqual([UUID_B]);
  });

  it('se puede importar otra vez sin duplicar: lo del mismo id se actualiza y lo demás no se toca', async () => {
    await importarPaquete(db, paquete());
    const propia = await crear('Mía', [linea('ej-clamshell', 'Almeja', 2, '15')]);
    const p = paquete(); p.rutinas[0].nombre = 'Pierna A v2';
    await importarPaquete(db, p);
    expect(await db.rutinas.count()).toBe(2);
    expect((await db.rutinas.get(UUID_A))!.nombre).toBe('Pierna A v2');
    expect(await db.rutinas.get(propia.id)).toBeDefined();
  });

  it('avisa de los ejercicios que el catálogo no tiene', async () => {
    const p = paquete(); p.rutinas[0].items.push(linea('ej-inventado', 'Inventado'));
    expect((await importarPaquete(db, p)).desconocidos).toEqual(['ej-inventado']);
  });

  it('un archivo inválido no escribe nada', async () => {
    await expect(importarPaquete(db, { formato: 'otro', version: 1 })).rejects.toThrow(/no es de rutinas/);
    await expect(importarPaquete(db, { ...paquete(), version: 99 })).rejects.toThrow(/más nueva/);
    const sinId = paquete(); sinId.rutinas[0].id = 'no-es-uuid';
    await expect(importarPaquete(db, sinId)).rejects.toThrow(/id válido/);
    const mala = paquete(); mala.consideraciones[0].tipo = 'otra';
    await expect(importarPaquete(db, mala)).rejects.toThrow(/Tipo/);
    const repetida = paquete(); repetida.rutinas[0].items.push(linea('ej-hip-thrust', 'Otra vez'));
    await expect(importarPaquete(db, repetida)).rejects.toThrow(/dos veces/);
    expect(await db.rutinas.count()).toBe(0);
    expect(await db.consideraciones.count()).toBe(0);
  });

  it('exportar y volver a importar da lo mismo', async () => {
    await importarPaquete(db, paquete());
    const copia = JSON.parse(JSON.stringify(await exportarPaquete(db)));
    const otra = new MasterTrainerDB(`test-rutinas-otra-${n}`);
    await importarSemilla(otra);
    await importarPaquete(otra, copia);
    expect(await otra.rutinas.toArray()).toEqual(await db.rutinas.toArray());
    expect(await otra.consideraciones.toArray()).toEqual(await db.consideraciones.toArray());
  });
});

describe('consideraciones guardadas', () => {
  it('crea, pausa, reactiva y borra, marcando cada cambio para subir', async () => {
    const c = { ...nuevaConsideracion('rango'), titulo: 'Extensión 90°→45°', ejercicioIds: ['ej-extension-cuadriceps', 'ej-extension-cuadriceps', 'ej-curl-femoral'] };
    await guardarConsideracion(db, c);
    expect((await db.consideraciones.get(c.id))!.ejercicioIds).toEqual(['ej-extension-cuadriceps', 'ej-curl-femoral']); // sin repetidos
    await db.cola.clear();
    await activarConsideracion(db, c.id, false);
    expect((await db.consideraciones.get(c.id))!.activa).toBe(false);
    expect(await pendientes('consideraciones')).toEqual([c.id]);
    await borrarConsideracion(db, c.id);
    expect(await db.consideraciones.get(c.id)).toBeUndefined();
  });

  it('exige título y, para «No por ahora», un ejercicio', async () => {
    await expect(guardarConsideracion(db, { ...nuevaConsideracion('principio'), titulo: '' })).rejects.toThrow(/título/);
    await expect(guardarConsideracion(db, { ...nuevaConsideracion('restriccion'), titulo: 'X' })).rejects.toThrow(/ejercicio/);
    await expect(activarConsideracion(db, 'no-existe', true)).rejects.toThrow(/ya no existe/);
  });
});

describe('prehab en los días', () => {
  const mov = (refId: string, nombre: string): ItemPlan => ({ ...nuevoItem('movilidad', refId, nombre, 'Calentamiento'), repeticiones: '10 por lado' });

  it('el prehab se pone al inicio del día y deja lo demás como estaba', async () => {
    const [antes] = await db.planDias.where('dia').equals(0).toArray();
    const lleva = antes.items.length;
    const calentamiento = [mov('mov-balanceo-piernas', 'Balanceo de piernas'), mov('mov-tobillo-pared', 'Tobillo a pared')];
    const [res] = await aplicarItems(db, 'Prehab pierna', calentamiento, [0], 'inicio');
    const [despues] = await db.planDias.where('dia').equals(0).toArray();
    expect(res).toEqual({ dia: 0, puestas: 2, omitidas: 0 });
    expect(despues.titulo).toBe(antes.titulo);
    expect(despues.items.map((i) => i.refId).slice(0, 2)).toEqual(['mov-balanceo-piernas', 'mov-tobillo-pared']);
    expect(despues.items.slice(2).map((i) => i.refId)).toEqual(antes.items.map((i) => i.refId));
    expect(despues.items).toHaveLength(lleva + 2);
  });

  it('no repite movilidades que el día ya tiene, y poner dos veces el mismo prehab no duplica', async () => {
    const calentamiento = [mov('mov-balanceo-piernas', 'Balanceo de piernas'), mov('mov-tobillo-pared', 'Tobillo a pared')];
    await aplicarItems(db, 'Prehab pierna', calentamiento, [0], 'inicio');
    const [otra] = await aplicarItems(db, 'Prehab pierna', calentamiento, [0], 'inicio');
    expect(otra).toEqual({ dia: 0, puestas: 0, omitidas: 2 });
    const [dia] = await db.planDias.where('dia').equals(0).toArray();
    expect(dia.items.filter((i) => i.refId === 'mov-balanceo-piernas')).toHaveLength(1);
  });

  it('las líneas puestas son copias con ids nuevos', async () => {
    const base = mov('mov-gato-camello', 'Gato-camello');
    await aplicarItems(db, 'Prehab', [base], [1], 'inicio');
    const [dia] = await db.planDias.where('dia').equals(1).toArray();
    const puesta = dia.items.find((i) => i.refId === 'mov-gato-camello')!;
    expect(puesta.id).not.toBe(base.id);
  });

  it('una rutina de prehab del catálogo se convierte en líneas por bloque de categoría', async () => {
    const catalogo = new Map((await db.movilidades.toArray()).map((m) => [m.id, m]));
    const catalogoRutina = (await db.rutinasPrehab.toArray()).find((r) => r.id === 'rut-gluteos-calentamiento')!;
    const r = rutinaDesdePrehab(catalogoRutina, catalogo);
    expect(esDePrehab(r)).toBe(true);
    expect(r.items.map((i) => i.bloque)).toEqual(['Calentamiento', 'Movilidad', 'Movilidad', 'Activación', 'Activación', 'Activación']);
    expect(r.items.every((i) => i.series === 0 && i.repeticiones !== '')).toBe(true);
    await aplicarItems(db, r.nombre, r.items, [3], 'inicio');
    const [dia] = await db.planDias.where('dia').equals(3).toArray();
    expect(dia.items[0].refId).toBe('mov-balanceo-piernas');
  });

  it('una rutina con ejercicios no es de prehab', () => {
    expect(esDePrehab({ items: [mov('mov-tobillo-pared', 'Tobillo')] })).toBe(true);
    expect(esDePrehab({ items: [mov('mov-tobillo-pared', 'Tobillo'), linea('ej-plancha', 'Plancha')] })).toBe(false);
    expect(esDePrehab({ items: [] })).toBe(false);
  });
});
