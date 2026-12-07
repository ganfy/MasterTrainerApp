import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { DIAS, fechasSemana, lunesDe, planDelDia } from './semana';
import {
  AJUSTES_INICIALES, TIPOS_DIA, consumoDe, kcalSemana, macrosDe, tipoPorRutina, validarAjustes,
  type AjustesDieta, type Consumo, type Macros, type RegistroDieta, type TipoDia,
} from '../domain/dieta';

/** Ajustes guardados; sin guardar todavía, los de partida (sin id). */
export async function leerAjustes(db: MasterTrainerDB): Promise<{ ajustes: Omit<AjustesDieta, 'id'>; guardados: boolean; id: string | null }> {
  const fila = (await db.ajustesDieta.toArray()).sort((a, b) => a.id.localeCompare(b.id))[0];
  if (!fila) return { ajustes: AJUSTES_INICIALES, guardados: false, id: null };
  const { id, ...ajustes } = fila;
  return { ajustes: { ...AJUSTES_INICIALES, ...ajustes, tipos: ajustes.tipos ?? {} }, guardados: true, id };
}

export async function guardarAjustes(db: MasterTrainerDB, datos: Omit<AjustesDieta, 'id'>) {
  const error = validarAjustes(datos);
  if (error) throw new Error(error);
  const tipos: AjustesDieta['tipos'] = {};
  for (const [dia, t] of Object.entries(datos.tipos)) if (t && TIPOS_DIA.includes(t) && /^[0-6]$/.test(dia)) tipos[dia] = t;
  await db.transaction('rw', [db.ajustesDieta, db.cola], async () => {
    const { id } = await leerAjustes(db);
    const fila: AjustesDieta = { ...datos, tipos, id: id ?? uid() };
    await db.ajustesDieta.put(fila);
    await marcarSucio(db, 'ajustesDieta', fila.id);
  });
}

function numeroValido(n: number, max: number) { return Number.isFinite(n) && n >= 0 && n <= max; }

export async function añadirRegistro(db: MasterTrainerDB, fecha: string, kcal: number, proteina: number | null): Promise<RegistroDieta> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Fecha inválida');
  if (!numeroValido(kcal, 10000) || kcal === 0) throw new Error('Indica las kcal (1 a 10000).');
  if (proteina !== null && !numeroValido(proteina, 500)) throw new Error('La proteína no es válida.');
  const r: RegistroDieta = { id: uid(), fecha, kcal: Math.round(kcal), proteina: proteina === null ? null : Math.round(proteina), creada: new Date().toISOString() };
  await db.transaction('rw', [db.registrosDieta, db.cola], async () => {
    await db.registrosDieta.add(r);
    await marcarSucio(db, 'registrosDieta', r.id);
  });
  return r;
}

export async function quitarRegistro(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.registrosDieta, db.cola], async () => {
    await db.registrosDieta.delete(id);
    await marcarSucio(db, 'registrosDieta', id);
  });
}

/** Peso corporal de una fecha: una fila por fecha (se reemplaza). */
export async function guardarPeso(db: MasterTrainerDB, fecha: string, kg: number) {
  if (!Number.isFinite(kg) || kg < 25 || kg > 300) throw new Error('El peso debe estar entre 25 y 300 kg.');
  await db.transaction('rw', [db.pesosCorporales, db.cola], async () => {
    const actual = await db.pesosCorporales.where('fecha').equals(fecha).first();
    const fila = { id: actual?.id ?? uid(), fecha, kg: Math.round(kg * 10) / 10 };
    await db.pesosCorporales.put(fila);
    await marcarSucio(db, 'pesosCorporales', fila.id);
  });
}

export async function quitarPeso(db: MasterTrainerDB, fecha: string) {
  await db.transaction('rw', [db.pesosCorporales, db.cola], async () => {
    for (const p of await db.pesosCorporales.where('fecha').equals(fecha).toArray()) {
      await db.pesosCorporales.delete(p.id);
      await marcarSucio(db, 'pesosCorporales', p.id);
    }
  });
}

export interface DiaDieta {
  fecha: string;
  dia: number; // 0 = lunes
  nombre: string;
  rutina: string;
  tipo: TipoDia;
  /** El tipo sale de la rutina (no está fijado a mano). */
  auto: boolean;
  /** El tipo que sugiere la rutina, aunque se haya fijado otro. */
  tipoRutina: TipoDia;
  kcal: number;
  macros: Macros;
  consumo: Consumo;
}

/** La semana (lunes a domingo) de `fecha`: tipo de cada día, objetivo y lo anotado. */
export async function semanaDieta(db: MasterTrainerDB, fecha: string, ajustes: Omit<AjustesDieta, 'id'>): Promise<DiaDieta[]> {
  const [a, m, d] = fecha.split('-').map(Number);
  const fechas = fechasSemana(lunesDe(new Date(a, m - 1, d)));
  const planes = await Promise.all(fechas.map((f) => planDelDia(db, f)));
  const registros = await db.registrosDieta.where('fecha').anyOf(fechas).toArray();
  const dias = fechas.map((f, i) => {
    const plan = planes[i];
    const ejercicios = plan ? plan.items.filter((x) => x.tipo === 'ejercicio' && x.series > 0).length : 0;
    const fijado = ajustes.tipos[String(i)];
    const tipoRutina = tipoPorRutina(plan ? { titulo: plan.titulo, ejercicios } : undefined);
    return { fecha: f, dia: i, nombre: DIAS[i], rutina: plan?.titulo ?? '', tipo: fijado ?? tipoRutina, auto: !fijado, tipoRutina };
  });
  const kcal = kcalSemana(dias.map((x) => x.tipo), ajustes);
  return dias.map((x, i) => ({
    ...x, kcal: kcal[i], macros: macrosDe(kcal[i], ajustes),
    consumo: consumoDe(registros.filter((r) => r.fecha === x.fecha)),
  }));
}
