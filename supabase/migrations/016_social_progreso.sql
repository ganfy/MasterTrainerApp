-- 016: Social, segunda parte. El progreso de una amistad (todos sus niveles, no solo el último) y el registro de
-- cuentas con el código de una amistad. Aditiva: una función nueva; la cuenta la crea la función de borde «registro»
-- (supabase/functions/registro), que usa la clave de servicio en el servidor y nunca llega a la app.

-- Historial de niveles de UNA amistad (debe serlo de quien llama). Kilos y 1RM solo si esa persona los comparte.
create or replace function public.progreso_de_amistad(p_amigo uuid)
returns table (ejercicio_id text, slug text, fecha date, nivel text, percentil integer, uno_rm numeric)
language sql stable security definer set search_path = public as $$
  select n.ejercicio_id, n.slug, n.fecha, n.nivel, n.percentil,
         case when coalesce((select p.compartir_kilos from public.perfiles p
                             where p.user_id = n.user_id and p.deleted_at is null order by p.updated_at desc limit 1), false)
              then n.uno_rm end
  from public.niveles_fuerza n
  where n.deleted_at is null
    and n.user_id = p_amigo
    and exists (select 1 from public.amistades a where a.user_id = auth.uid() and a.amigo_id = p_amigo)
  order by n.ejercicio_id, n.fecha, n.updated_at;
$$;

revoke all on function public.progreso_de_amistad(uuid) from public, anon;
grant execute on function public.progreso_de_amistad(uuid) to authenticated;
