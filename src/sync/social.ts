import { supabase } from './cliente';
import { normalizarCodigo, type Nivel, type Sexo } from '../domain/fuerza';

/** Lo que una amistad comparte de un ejercicio (kilos solo si eligió compartirlos). */
export interface NivelAmistad {
  ejercicioId: string;
  slug: string;
  fecha: string;
  nivel: Nivel;
  percentil: number | null;
  unoRm: number | null;
  kg: number | null;
  repeticiones: number | null;
  pesoCorporal: number | null;
}

export interface Amistad {
  id: string;
  nombre: string;
  sexo: Sexo | null;
  niveles: NivelAmistad[];
}

function error(e: { message: string } | null, contexto: string): void {
  if (!e) return;
  if (/failed to fetch|network/i.test(e.message)) throw new Error('No hay conexión con el servidor.');
  throw new Error(e.message.startsWith('No ') || e.message.startsWith('Ese ') || e.message.startsWith('Inicia') ? e.message : `${contexto}: ${e.message}`);
}

export async function unirseConCodigo(codigo: string): Promise<string> {
  const c = normalizarCodigo(codigo);
  if (c.length !== 6) throw new Error('El código tiene 6 letras o números.');
  const { data, error: e } = await supabase.rpc('unirse_con_codigo', { p_codigo: c });
  error(e, 'No pude unirte');
  return (data as { nombre: string }[] | null)?.[0]?.nombre ?? 'tu amistad';
}

export async function dejarAmistad(id: string): Promise<void> {
  const { error: e } = await supabase.rpc('dejar_amistad', { p_amigo: id });
  error(e, 'No pude quitar la amistad');
}

interface Fila {
  amigo: string; nombre: string; sexo: Sexo | null; ejercicio_id: string | null; slug: string | null; fecha: string | null;
  nivel: Nivel | null; percentil: number | null; uno_rm: number | null; kg: number | null; repeticiones: number | null; peso_corporal: number | null;
}

/** Amistades con el último nivel que cada una anotó por ejercicio. */
export async function amistades(): Promise<Amistad[]> {
  const { data, error: e } = await supabase.rpc('niveles_de_amistades');
  error(e, 'No pude traer a tus amistades');
  const porId = new Map<string, Amistad>();
  for (const f of (data ?? []) as Fila[]) {
    const a = porId.get(f.amigo) ?? { id: f.amigo, nombre: f.nombre, sexo: f.sexo, niveles: [] };
    if (f.ejercicio_id && f.nivel && f.fecha && f.slug) {
      const num = (x: number | string | null) => (x === null ? null : Number(x));
      a.niveles.push({
        ejercicioId: f.ejercicio_id, slug: f.slug, fecha: f.fecha, nivel: f.nivel, percentil: f.percentil,
        unoRm: num(f.uno_rm), kg: num(f.kg), repeticiones: f.repeticiones, pesoCorporal: num(f.peso_corporal),
      });
    }
    porId.set(f.amigo, a);
  }
  return [...porId.values()].sort((x, y) => x.nombre.localeCompare(y.nombre));
}
