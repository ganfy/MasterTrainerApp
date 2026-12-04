import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MasterTrainerDB } from '../db/db';
import {
  agregarEjercicio, agregarSerie, eliminarMolestia, eliminarSerie, eliminarSesion, exportarTodo,
  finalizarSesion, importarTodo, iniciarSesion, registrarMolestia, registrarSinMolestia,
} from '../db/repo';
import { importarSemilla, semillaIncluida } from '../seed/importar';
import { aLocal, aRemoto, TABLAS_DATOS } from './mapa';
import type { Remoto } from './remoto';
import { empujar, reiniciarCursores, sincronizar, traer } from './sync';

/** Servidor simulado: mismas reglas que Postgres (updated_at lo fija el servidor, borrado lógico). */
class RemotoFalso implements Remoto {
  tablas = new Map<string, Map<string, Record<string, unknown>>>();
  tic = 0;
  alSubir: (() => Promise<void>) | null = null;
  llamadas = { upsert: 0, traer: 0 };
  private t(nombre: string) {
    if (!this.tablas.has(nombre)) this.tablas.set(nombre, new Map());
    return this.tablas.get(nombre)!;
  }
  private ahora() {
    this.tic += 1;
    return `2026-11-27T21:00:00.${String(this.tic).padStart(6, '0')}+00:00`; // formato de Postgres
  }
  async upsert(tabla: string, filas: Record<string, unknown>[]) {
    this.llamadas.upsert += 1;
    await this.alSubir?.();
    for (const f of filas) this.t(tabla).set(String(f.id), { ...f, user_id: 'u1', created_at: this.ahora(), updated_at: this.ahora() });
  }
  async marcarBorradas(tabla: string, ids: string[]) {
    for (const id of ids) {
      const f = this.t(tabla).get(id);
      if (f) this.t(tabla).set(id, { ...f, deleted_at: this.ahora(), updated_at: this.ahora() });
    }
  }
  async traer(tabla: string, desde: string | null, limite: number) {
    this.llamadas.traer += 1;
    return [...this.t(tabla).values()]
      .filter((f) => !desde || String(f.updated_at) > desde)
      .sort((a, b) => String(a.updated_at).localeCompare(String(b.updated_at)))
      .slice(0, limite);
  }
  async borrarDatosDeLaUsuaria() {
    for (const c of TABLAS_DATOS) this.t(c.remota).clear();
  }
  activas(tabla: string) { return [...this.t(tabla).values()].filter((f) => !f.deleted_at); }
}

let n = 0;
const nuevaDB = async () => { const d = new MasterTrainerDB(`test-sync-${++n}`); await importarSemilla(d); return d; };
let remoto: RemotoFalso;
beforeEach(() => { remoto = new RemotoFalso(); });

async function entrenarEnA(a: MasterTrainerDB) {
  const s = await iniciarSesion(a, new Date('2026-11-27T10:00:00'));
  await agregarEjercicio(a, s.id, 'ej-sentadilla-bulgara');
  await agregarSerie(a, { sesionId: s.id, ejercicioId: 'ej-sentadilla-bulgara', lado: 'izquierdo', repeticiones: 10, carga: 22.5, rpe: 8 });
  await registrarMolestia(a, { zonaId: 'z-rodilla', lado: 'derecho', intensidad: 4, cualidad: 'punzada', momento: 'después', sesionId: s.id, ejercicioId: 'ej-sentadilla-bulgara' });
  await registrarSinMolestia(a, s.id, 'ej-sentadilla-bulgara');
  await finalizarSesion(a, s.id, 7, new Date('2026-11-27T10:50:00'));
  return s;
}

describe('conversión de filas', () => {
  it('local → remoto usa snake_case, conserva el contenido jsonb y reactiva el registro', () => {
    const r = aRemoto({ id: 'x', sesionId: 's', zonaContribuyenteId: 'z', evidencias: [{ aPriori: 1 }], rpe: undefined });
    expect(r).toEqual({ id: 'x', sesion_id: 's', zona_contribuyente_id: 'z', evidencias: [{ aPriori: 1 }], rpe: null, deleted_at: null });
  });
  it('remoto → local quita columnas del servidor y normaliza las horas', () => {
    const cfg = TABLAS_DATOS[0];
    const l = aLocal({ id: 'x', duracion_min: 50, inicio: '2026-11-27T15:00:00.123456+00:00', fin: null, user_id: 'u', updated_at: 'x', created_at: 'y', deleted_at: null }, cfg);
    expect(l).toEqual({ id: 'x', duracionMin: 50, inicio: '2026-11-27T15:00:00.123Z', fin: null });
  });
});

describe('subir', () => {
  it('sube lo registrado y vacía la cola', async () => {
    const a = await nuevaDB();
    await entrenarEnA(a);
    expect(await a.cola.count()).toBeGreaterThan(0);
    const r = await empujar(a, remoto);
    expect(r.subidos).toBeGreaterThan(3);
    expect(remoto.activas('sesiones')).toHaveLength(1);
    expect(remoto.activas('series')).toHaveLength(1);
    expect(remoto.activas('molestias')).toHaveLength(3); // 4/10 rodilla + 0 cadera + 0 tobillo
    expect(await a.cola.count()).toBe(0);
    const fila = remoto.activas('series')[0];
    expect(fila).toMatchObject({ ejercicio_id: 'ej-sentadilla-bulgara', carga: 22.5, lado: 'izquierdo' });
  });

  it('sin cambios nuevos no vuelve a subir nada', async () => {
    const a = await nuevaDB();
    await entrenarEnA(a);
    await empujar(a, remoto);
    const antes = remoto.llamadas.upsert;
    expect(await empujar(a, remoto)).toEqual({ subidos: 0, borrados: 0 });
    expect(remoto.llamadas.upsert).toBe(antes);
  });

  it('un borrado local se marca como borrado en la nube', async () => {
    const a = await nuevaDB();
    const s = await entrenarEnA(a);
    await empujar(a, remoto);
    await eliminarSesion(a, s.id);
    const r = await empujar(a, remoto);
    expect(r.borrados).toBe(1 + 1 + 3);
    expect(remoto.activas('sesiones')).toHaveLength(0);
    expect(remoto.activas('series')).toHaveLength(0);
    expect(remoto.activas('molestias')).toHaveLength(0);
  });

  it('un cambio hecho mientras se sube se conserva en la cola', async () => {
    const a = await nuevaDB();
    const s = await iniciarSesion(a);
    await agregarEjercicio(a, s.id, 'ej-hip-thrust');
    remoto.alSubir = async () => {
      remoto.alSubir = null;
      await agregarEjercicio(a, s.id, 'ej-puente-gluteo'); // cambia la sesión durante la subida
    };
    await empujar(a, remoto);
    expect(await a.cola.get(['sesiones', s.id])).toBeDefined();
    await empujar(a, remoto);
    expect(remoto.activas('sesiones')[0].ejercicio_ids).toEqual(['ej-hip-thrust', 'ej-puente-gluteo']);
    expect(await a.cola.count()).toBe(0);
  });
});

describe('dos dispositivos', () => {
  it('lo registrado en uno aparece igual en el otro', async () => {
    const a = await nuevaDB();
    const b = await nuevaDB();
    const s = await entrenarEnA(a);
    await sincronizar(a, remoto);
    const r = await sincronizar(b, remoto);
    expect(r.bajados).toBeGreaterThan(0);
    expect(await b.sesiones.get(s.id)).toEqual(await a.sesiones.get(s.id));
    expect(await b.series.toArray()).toEqual(await a.series.toArray());
    const ma = (await a.molestias.toArray()).sort((x, y) => x.id.localeCompare(y.id));
    const mb = (await b.molestias.toArray()).sort((x, y) => x.id.localeCompare(y.id));
    expect(mb).toEqual(ma);
    expect(await b.cola.count()).toBe(0); // bajar no genera cambios pendientes
  });

  it('un borrado en un dispositivo se propaga al otro', async () => {
    const a = await nuevaDB();
    const b = await nuevaDB();
    await entrenarEnA(a);
    await sincronizar(a, remoto);
    await sincronizar(b, remoto);
    const serie = (await b.series.toArray())[0];
    await eliminarSerie(b, serie.id);
    const m = (await b.molestias.toArray())[0];
    await eliminarMolestia(b, m.id);
    await sincronizar(b, remoto);
    await sincronizar(a, remoto);
    expect(await a.series.count()).toBe(0);
    expect(await a.molestias.count()).toBe(2);
  });

  it('un cambio local sin subir no se pisa con lo que baja de la nube', async () => {
    const a = await nuevaDB();
    const b = await nuevaDB();
    const s = await entrenarEnA(a);
    await sincronizar(a, remoto);
    await sincronizar(b, remoto);
    await agregarEjercicio(a, s.id, 'ej-hip-thrust');
    await sincronizar(a, remoto); // la nube ya tiene hip thrust
    await agregarEjercicio(b, s.id, 'ej-prensa-trineo'); // b cambia sin conexión
    await traer(b, remoto); // solo baja: no debe pisar lo pendiente de b
    expect((await b.sesiones.get(s.id))!.ejercicioIds).toContain('ej-prensa-trineo');
    await sincronizar(b, remoto); // b sube su versión (gana la última escritura)
    expect(remoto.activas('sesiones')[0].ejercicio_ids).toContain('ej-prensa-trineo');
  });

  it('el catálogo bajado de la nube actualiza el local', async () => {
    const a = await nuevaDB();
    remoto.tablas.set('ejercicios', new Map([['ej-hip-thrust', {
      id: 'ej-hip-thrust', nombre: 'Hip thrust (revisado)', estado: 'borrador', fuente: 'por completar',
      user_id: null, created_at: 'x', updated_at: '2026-11-27T22:00:00.000001+00:00', deleted_at: null,
    }]]));
    await traer(a, remoto);
    expect((await a.ejercicios.get('ej-hip-thrust'))!.nombre).toBe('Hip thrust (revisado)');
    expect(await a.ejercicios.count()).toBe(semillaIncluida.ejercicios.length); // el resto del catálogo sigue ahí
  });

  it('no baja dos veces lo ya bajado (cursor) y se puede reiniciar', async () => {
    const a = await nuevaDB();
    const b = await nuevaDB();
    await entrenarEnA(a);
    await sincronizar(a, remoto);
    expect((await traer(b, remoto))).toBeGreaterThan(0);
    expect(await traer(b, remoto)).toBe(0);
    await reiniciarCursores(b);
    expect(await traer(b, remoto)).toBeGreaterThan(0);
  });
});

describe('respaldos', () => {
  it('exportar no incluye los datos propios del dispositivo y importar sube todo', async () => {
    const a = await nuevaDB();
    await entrenarEnA(a);
    await sincronizar(a, remoto);
    const exp = await exportarTodo(a);
    expect((exp.tablas.meta as { clave: string }[]).some((m) => m.clave.startsWith('local:'))).toBe(false);

    const b = await nuevaDB();
    await importarTodo(b, JSON.parse(JSON.stringify(exp)));
    expect(await b.cola.count()).toBeGreaterThanOrEqual(5); // sesión, serie y molestias quedan por subir
    await remoto.borrarDatosDeLaUsuaria();
    await sincronizar(b, remoto);
    expect(remoto.activas('sesiones')).toHaveLength(1);
    expect(remoto.activas('molestias')).toHaveLength(3);
  });
});

describe('rutina semanal y movilidades', () => {
  it('la rutina editada sube y baja a otro dispositivo, que no la tenía editada', async () => {
    const { asegurarPlan } = await import('../seed/importar');
    const { guardarPlanDia, asegurarSesionDelDia, marcarMovilidad } = await import('../db/semana');
    const a = await nuevaDB(); const b = await nuevaDB();
    await asegurarPlan(a); await asegurarPlan(b);
    // La rutina inicial es igual en todos los dispositivos: no hay nada que subir.
    await sincronizar(a, remoto);
    expect(remoto.activas('plan_dias')).toHaveLength(0);

    const lunes = (await a.planDias.where('dia').equals(0).first())!;
    await guardarPlanDia(a, { ...lunes, titulo: 'Pierna pesada', items: lunes.items.slice(0, 3) });
    const s = await asegurarSesionDelDia(a, '2026-11-25', new Date(2026, 10, 27, 10));
    await marcarMovilidad(a, s.id, 'mov-gato-camello', true);
    await sincronizar(a, remoto);
    expect(remoto.activas('plan_dias')).toHaveLength(1);
    expect(remoto.activas('plan_dias')[0]).toMatchObject({ titulo: 'Pierna pesada', dia: 0 });
    expect(remoto.activas('sesiones')[0].movilidad_ids).toEqual(['mov-gato-camello']);

    await sincronizar(b, remoto);
    const enB = (await b.planDias.get(lunes.id))!;
    expect(enB.titulo).toBe('Pierna pesada');
    expect(enB.items).toHaveLength(3);
    expect(enB.items[0].refId).toBe('ej-hip-thrust'); // el contenido jsonb conserva sus claves
    expect((await b.sesiones.get(s.id))!.movilidadIds).toEqual(['mov-gato-camello']);
    expect(await b.planDias.count()).toBe(7);
  });

  it('exportar e importar conserva la rutina y marca lo editado para subir', async () => {
    const { asegurarPlan } = await import('../seed/importar');
    const { guardarPlanDia } = await import('../db/semana');
    const a = await nuevaDB(); await asegurarPlan(a);
    const viernes = (await a.planDias.where('dia').equals(4).first())!;
    await guardarPlanDia(a, { ...viernes, titulo: 'Pierna ligera' });
    const copia = await exportarTodo(a);
    const b = await nuevaDB();
    await importarTodo(b, JSON.parse(JSON.stringify(copia)));
    expect((await b.planDias.get(viernes.id))!.titulo).toBe('Pierna ligera');
    expect((await b.cola.toArray()).some((c) => c.tabla === 'planDias')).toBe(true);
  });
});

describe('reemplazos de ejercicio', () => {
  it('el reemplazo de un día sube y baja a otro dispositivo; el contenido jsonb conserva sus claves', async () => {
    const { asegurarPlan } = await import('../seed/importar');
    const { sustituirEjercicioDelDia, reemplazarEnRutina, itemsEfectivos } = await import('../db/semana');
    const a = await nuevaDB(); const b = await nuevaDB();
    await asegurarPlan(a); await asegurarPlan(b);
    await sincronizar(a, remoto); await sincronizar(b, remoto);

    const ahora = new Date(2026, 10, 27, 10);
    await sustituirEjercicioDelDia(a, '2026-11-27', 'p4-1', 'ej-puente-gluteo', ahora);
    await sincronizar(a, remoto);
    expect(remoto.activas('sesiones')[0].sustituciones).toEqual({
      'p4-1': { refId: 'ej-puente-gluteo', nombre: 'Puente de glúteo', repeticiones: '12-16', carga: '' },
    });

    await sincronizar(b, remoto);
    const enB = (await b.sesiones.toArray())[0];
    expect(enB.sustituciones['p4-1'].refId).toBe('ej-puente-gluteo');
    const viernes = (await b.planDias.where('dia').equals(4).first())!;
    expect(itemsEfectivos(viernes, enB)[0]).toMatchObject({ refId: 'ej-puente-gluteo', sustituidoDe: { refId: 'ej-hip-thrust' } });

    // volver al original también se propaga
    await sustituirEjercicioDelDia(a, '2026-11-27', 'p4-1', 'ej-hip-thrust', ahora);
    await sincronizar(a, remoto); await sincronizar(b, remoto);
    expect((await b.sesiones.toArray())[0].sustituciones).toEqual({});

    // y el cambio en la rutina viaja como cualquier edición de la rutina
    await reemplazarEnRutina(a, viernes.id, 'p4-6', 'ej-caminata-banda');
    await sincronizar(a, remoto); await sincronizar(b, remoto);
    expect((await b.planDias.get(viernes.id))!.items[5]).toMatchObject({ refId: 'ej-caminata-banda', nombre: 'Caminata lateral con banda', carga: '' });
  });

  it('una sesión de la nube sin el campo (anterior al cambio) se baja como sesión sin reemplazos', async () => {
    const a = await nuevaDB();
    const s = await entrenarEnA(a);
    await sincronizar(a, remoto);
    const fila = [...remoto.tablas.get('sesiones')!.values()][0];
    delete fila.sustituciones;
    await reiniciarCursores(a);
    const { sesionDelDia } = await import('../db/semana');
    await sincronizar(a, remoto);
    expect((await sesionDelDia(a, s.fecha))!.ejercicioIds).toEqual(['ej-sentadilla-bulgara']);
  });
});

describe('rutinas guardadas y consideraciones', () => {
  it('suben y bajan a otro dispositivo; las líneas (jsonb) y la fecha de creación se conservan', async () => {
    const { guardarRutina, nuevaRutina } = await import('../db/rutinas');
    const { guardarConsideracion, nuevaConsideracion } = await import('../db/consideraciones');
    const { nuevoItem } = await import('../db/semana');
    const a = await nuevaDB(); const b = await nuevaDB();
    const item = { ...nuevoItem('ejercicio', 'ej-extension-cuadriceps', 'Extensión', 'Pierna'), series: 3, repeticiones: '12-15', nota: 'Arco 90°→45°' };
    const r = { ...nuevaRutina(new Date('2026-11-29T10:00:00Z')), nombre: 'Pierna A', enfoque: 'Glúteo', items: [item] };
    await guardarRutina(a, r);
    const c = { ...nuevaConsideracion('restriccion', new Date('2026-11-29T10:00:00Z')), titulo: 'Sin sentadilla por ahora', ejercicioIds: ['ej-sentadilla-goblet'], zonaIds: [] };
    await guardarConsideracion(a, c);

    await sincronizar(a, remoto);
    expect(remoto.activas('rutinas')).toHaveLength(1);
    expect(remoto.activas('rutinas')[0]).toMatchObject({ nombre: 'Pierna A', items: [{ nota: 'Arco 90°→45°', series: 3 }] });
    expect(remoto.activas('consideraciones')[0]).toMatchObject({ tipo: 'restriccion', ejercicio_ids: ['ej-sentadilla-goblet'], zona_ids: [], condicion_id: null, activa: true });

    await sincronizar(b, remoto);
    expect(await b.rutinas.get(r.id)).toEqual({ ...r, items: [item] });
    expect(await b.consideraciones.get(c.id)).toEqual(c);
  });

  it('borrar una rutina o una consideración en un dispositivo la quita en el otro', async () => {
    const { guardarRutina, nuevaRutina, borrarRutina } = await import('../db/rutinas');
    const { nuevoItem } = await import('../db/semana');
    const a = await nuevaDB(); const b = await nuevaDB();
    const r = { ...nuevaRutina(), nombre: 'Temporal', items: [nuevoItem('ejercicio', 'ej-hip-thrust', 'Hip thrust', 'Pierna')] };
    await guardarRutina(a, r);
    await sincronizar(a, remoto); await sincronizar(b, remoto);
    expect(await b.rutinas.count()).toBe(1);
    await borrarRutina(a, r.id);
    await sincronizar(a, remoto); await sincronizar(b, remoto);
    expect(remoto.activas('rutinas')).toHaveLength(0);
    expect(await b.rutinas.count()).toBe(0);
  });
});

describe('criterio personal de un test', () => {
  it('sube como fila personal, nunca sube el catálogo general, y baja en otro dispositivo', async () => {
    const { guardarCriterioPersonal } = await import('../db/tests');
    const a = await nuevaDB();
    const p = await guardarCriterioPersonal(a, 'te-rodilla-pared', [{ tipo: 'minimo', valor: 13 }], true);
    await sincronizar(a, remoto);
    const subidos = remoto.activas('tests');
    expect(subidos.map((f) => f.id)).toEqual([p.id]);
    expect(subidos[0]).toMatchObject({ aplica_a: 'personal', sustituye_id: 'te-rodilla-pared', criterios: [{ tipo: 'minimo', valor: 13 }] });
    const b = await nuevaDB();
    await traer(b, remoto);
    expect((await b.tests.get(p.id))?.sustituyeId).toBe('te-rodilla-pared');
  });
});

describe('ejercicio propio', () => {
  it('sube antes que sus series, como fila personal, y baja en otro dispositivo', async () => {
    const { crearEjercicioPropio } = await import('../db/ejerciciosPropios');
    const { añadirEjercicioAlDia } = await import('../db/semana');
    const a = await nuevaDB();
    const e = await crearEjercicioPropio(a, {
      nombre: 'Abdominales en fitball', musculosPrimarios: ['abdominales'], zonasCargadas: ['z-lumbar'], patron: 'core',
      tipoCarga: 'peso corporal', unilateral: false, medida: 'repeticiones', instrucciones: '',
    });
    const s = await añadirEjercicioAlDia(a, '2026-12-03', e.id, new Date(2026, 11, 4, 15, 0));
    await agregarSerie(a, { sesionId: s.id, ejercicioId: e.id, lado: 'ambos', carga: 0, repeticiones: 15, rpe: null });
    await sincronizar(a, remoto);
    const subidos = remoto.activas('ejercicios');
    expect(subidos.map((f) => f.id)).toEqual([e.id]); // el catálogo general nunca sube
    expect(subidos[0]).toMatchObject({ aplica_a: 'personal', zonas_cargadas: ['z-lumbar'] });
    expect(remoto.activas('series').map((f) => f.ejercicio_id)).toEqual([e.id]);
    const b = await nuevaDB();
    await traer(b, remoto);
    expect((await b.ejercicios.get(e.id))?.nombre).toBe('Abdominales en fitball');
  });
});

describe('rutina de una fecha concreta', () => {
  it('sube y baja a otro dispositivo, y quitarla también', async () => {
    const { asegurarPlan } = await import('../seed/importar');
    const { aplicarItemsAFecha, quitarPlanFecha } = await import('../db/rutinas');
    const { nuevoItem } = await import('../db/semana');
    const a = await nuevaDB(); const b = await nuevaDB();
    await asegurarPlan(a); await asegurarPlan(b);
    const linea = { ...nuevoItem('ejercicio', 'ej-hip-thrust', 'Hip thrust', 'Pump'), series: 3, repeticiones: '15' };
    await aplicarItemsAFecha(a, 'Pump en casa', [linea], '2026-12-01', new Date(2026, 11, 1, 17, 30));
    await sincronizar(a, remoto);
    expect(remoto.activas('plan_fechas')).toHaveLength(1);
    expect(remoto.activas('plan_fechas')[0]).toMatchObject({ fecha: '2026-12-01', titulo: 'Pump en casa' });
    expect(remoto.activas('plan_dias')).toHaveLength(0); // la rutina semanal no se tocó

    await sincronizar(b, remoto);
    const enB = await b.planFechas.toArray();
    expect(enB).toHaveLength(1);
    expect(enB[0]).toMatchObject({ fecha: '2026-12-01', titulo: 'Pump en casa' });
    expect(enB[0].items[0].refId).toBe('ej-hip-thrust');

    await quitarPlanFecha(a, '2026-12-01');
    await sincronizar(a, remoto);
    expect(remoto.activas('plan_fechas')).toHaveLength(0);
    await sincronizar(b, remoto);
    expect(await b.planFechas.count()).toBe(0);
  });
});
