import type { SupabaseClient } from '@supabase/supabase-js';
import { TABLAS_CATALOGO, TABLAS_DATOS } from './mapa';

/** Lo que el motor de sincronización necesita del servidor (permite probarlo sin red). */
export interface Remoto {
  upsert(tabla: string, filas: Record<string, unknown>[]): Promise<void>;
  marcarBorradas(tabla: string, ids: string[]): Promise<void>;
  /** Filas con updated_at posterior a `desde`, en orden. */
  traer(tabla: string, desde: string | null, limite: number): Promise<Record<string, unknown>[]>;
  /** Borra de forma definitiva todos los datos de la usuaria en la nube. */
  borrarDatosDeLaUsuaria(): Promise<void>;
}

/** Clave de conflicto del upsert, para las tablas cuya clave primaria no es solo `id`. */
const CONFLICTO: Record<string, string> = { plan_dias: 'user_id,id' };

function fallo(contexto: string, e: { message: string }): never {
  throw new Error(`${contexto}: ${e.message}`);
}

export function crearRemoto(client: SupabaseClient): Remoto {
  return {
    async upsert(tabla, filas) {
      const { error } = await client.from(tabla).upsert(filas, { onConflict: CONFLICTO[tabla] ?? 'id' });
      if (error) fallo(`No pude subir ${tabla}`, error);
    },
    async marcarBorradas(tabla, ids) {
      const { error } = await client.from(tabla).update({ deleted_at: new Date().toISOString() }).in('id', ids);
      if (error) fallo(`No pude marcar como borrados registros de ${tabla}`, error);
    },
    async traer(tabla, desde, limite) {
      let q = client.from(tabla).select('*').order('updated_at', { ascending: true }).limit(limite);
      if (desde) q = q.gt('updated_at', desde);
      const { data, error } = await q;
      if (error) fallo(`No pude bajar ${tabla}`, error);
      return (data ?? []) as Record<string, unknown>[];
    },
    async borrarDatosDeLaUsuaria() {
      // Primero lo que depende de otras tablas. RLS limita cada borrado a las filas de la usuaria.
      for (const t of [...TABLAS_DATOS].reverse()) {
        const { error } = await client.from(t.remota).delete().not('id', 'is', null);
        if (error) fallo(`No pude borrar ${t.remota} de la nube`, error);
      }
      for (const t of TABLAS_CATALOGO.filter((c) => c.remota !== 'zonas')) {
        const { error } = await client.from(t.remota).delete().not('user_id', 'is', null);
        if (error) fallo(`No pude borrar ${t.remota} personal de la nube`, error);
      }
    },
  };
}
