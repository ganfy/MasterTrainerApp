import type { MasterTrainerDB } from './db';
import { marcarSucio, uid } from './repo';
import { mediaPeso } from '../domain/dieta';
import {
  EJERCICIOS_SL, NIVELES, SEXOS, mejorSerie, nuevoCodigo, unoRM, type Mejor, type NivelFuerza, type Perfil,
} from '../domain/fuerza';
import type { Serie } from '../domain/types';

export async function leerPerfil(db: MasterTrainerDB): Promise<Perfil | null> {
  return (await db.perfiles.toArray()).sort((a, b) => a.id.localeCompare(b.id))[0] ?? null;
}

/** Crea el perfil (con su código) o cambia lo que se pase. */
export async function guardarPerfil(db: MasterTrainerDB, cambios: Partial<Omit<Perfil, 'id' | 'codigo'>>): Promise<Perfil> {
  if (cambios.nombre !== undefined && cambios.nombre.trim().length > 40) throw new Error('El nombre puede tener hasta 40 caracteres.');
  if (cambios.sexo != null && !SEXOS.includes(cambios.sexo)) throw new Error('Sexo no válido.');
  if (cambios.edad != null && (!Number.isInteger(cambios.edad) || cambios.edad < 10 || cambios.edad > 100)) throw new Error('La edad va de 10 a 100 años.');
  return db.transaction('rw', [db.perfiles, db.cola], async () => {
    const actual = await leerPerfil(db);
    const p: Perfil = {
      id: actual?.id ?? uid(), codigo: actual?.codigo ?? nuevoCodigo(),
      nombre: actual?.nombre ?? '', sexo: actual?.sexo ?? null, edad: actual?.edad ?? null, compartirKilos: actual?.compartirKilos ?? false,
      ...cambios,
    };
    p.nombre = p.nombre.trim();
    await db.perfiles.put(p);
    await marcarSucio(db, 'perfiles', p.id);
    return p;
  });
}

export async function anotarNivel(db: MasterTrainerDB, d: Omit<NivelFuerza, 'id' | 'unoRm'>): Promise<NivelFuerza> {
  if (!NIVELES.includes(d.nivel)) throw new Error('Elige un nivel.');
  if (d.percentil !== null && (!Number.isInteger(d.percentil) || d.percentil < 0 || d.percentil > 100)) throw new Error('El % va de 0 a 100.');
  const rm = unoRM(d.kg, d.repeticiones);
  if (rm === null) throw new Error('La serie no es válida.');
  const n: NivelFuerza = { ...d, id: uid(), unoRm: rm };
  await db.transaction('rw', [db.nivelesFuerza, db.cola], async () => {
    await db.nivelesFuerza.add(n);
    await marcarSucio(db, 'nivelesFuerza', n.id);
  });
  return n;
}

export async function quitarNivel(db: MasterTrainerDB, id: string) {
  await db.transaction('rw', [db.nivelesFuerza, db.cola], async () => {
    await db.nivelesFuerza.delete(id);
    await marcarSucio(db, 'nivelesFuerza', id);
  });
}

export interface FuerzaEjercicio {
  ejercicioId: string;
  nombre: string;
  slug: string;
  mancuernas: 0 | 1 | 2;
  mejor: (Mejor<Serie> & { fecha: string }) | null;
  /** Series con peso que no cuentan porque falta la base (trineo o barra sin anotar). */
  sinBase: number;
  niveles: NivelFuerza[]; // del más reciente al más antiguo
  /** La mejor serie supera el 1RM del último nivel anotado: vale la pena volver a consultar. */
  nuevoRecord: boolean;
}

/** Por cada ejercicio con página en Strength Level y alguna serie con peso: su mejor serie y sus niveles anotados. */
export async function fuerzaPorEjercicio(db: MasterTrainerDB): Promise<FuerzaEjercicio[]> {
  const ids = Object.keys(EJERCICIOS_SL);
  const [series, ejercicios, niveles] = await Promise.all([
    db.series.where('ejercicioId').anyOf(ids).toArray(),
    db.ejercicios.bulkGet(ids),
    db.nivelesFuerza.toArray(),
  ]);
  const sesiones = new Map((await db.sesiones.bulkGet([...new Set(series.map((s) => s.sesionId))])).filter((x) => !!x).map((x) => [x!.id, x!.fecha]));
  const r: FuerzaEjercicio[] = [];
  ids.forEach((id, i) => {
    const propias = series.filter((s) => s.ejercicioId === id && s.carga > 0);
    const suyos = niveles.filter((n) => n.ejercicioId === id).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.unoRm - a.unoRm);
    if (!propias.length && !suyos.length) return;
    const { slug, mancuernas } = EJERCICIOS_SL[id];
    const { mejor, sinBase } = mejorSerie(propias, mancuernas);
    r.push({
      ejercicioId: id, nombre: ejercicios[i]?.nombre ?? id, slug, mancuernas, sinBase, niveles: suyos,
      mejor: mejor ? { ...mejor, fecha: sesiones.get(mejor.serie.sesionId) ?? '' } : null,
      nuevoRecord: !!mejor && (!suyos.length || mejor.unoRm > Math.max(...suyos.map((n) => n.unoRm))),
    });
  });
  return r.sort((a, b) => (b.niveles[0]?.fecha ?? b.mejor?.fecha ?? '').localeCompare(a.niveles[0]?.fecha ?? a.mejor?.fecha ?? ''));
}

/** Peso corporal para la consulta: la media de 7 días o, si no hay, el último anotado. */
export async function pesoParaConsulta(db: MasterTrainerDB, hoy: string): Promise<number | null> {
  const pesos = await db.pesosCorporales.toArray();
  const m = mediaPeso(pesos, hoy);
  if (m.kg !== null) return m.kg;
  return pesos.sort((a, b) => b.fecha.localeCompare(a.fecha))[0]?.kg ?? null;
}
