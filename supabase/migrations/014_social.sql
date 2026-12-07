-- 014: Social. Perfil de cada usuaria, los niveles de Strength Level que anota y amistades por código.
-- Los niveles los calcula Strength Level en su web; aquí solo se guarda lo que la usuaria anota (nivel, % y su serie).
-- perfiles y niveles_fuerza son datos de la usuaria (RLS: solo los propios), y se sincronizan como el resto.
-- Lo de las amistades NO pasa por esas tablas: se lee con funciones que devuelven solo lo que cada amistad comparte,
-- así la sincronización (que baja todo lo que RLS deja ver) nunca trae datos de otras personas.

create table if not exists public.perfiles (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nombre text not null default '' check (length(nombre) <= 40),
  sexo text check (sexo is null or sexo in ('mujer','hombre')),
  edad integer check (edad is null or edad between 10 and 100),
  codigo text not null check (codigo ~ '^[A-Z0-9]{6}$'),
  compartir_kilos boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index if not exists perfiles_codigo_idx on public.perfiles (codigo) where deleted_at is null;

create table if not exists public.niveles_fuerza (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ejercicio_id text not null,
  slug text not null,
  fecha date not null,
  kg numeric not null check (kg > 0),
  repeticiones integer not null check (repeticiones between 1 and 30),
  peso_corporal numeric not null check (peso_corporal between 25 and 300),
  uno_rm numeric not null check (uno_rm > 0),
  nivel text not null check (nivel in ('principiante','novato','intermedio','avanzado','elite')),
  percentil integer check (percentil is null or percentil between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

do $$
declare t text;
begin
  foreach t in array array['perfiles', 'niveles_fuerza'] loop
    execute format('create index if not exists %I on public.%I (user_id, updated_at)', t || '_user_updated_idx', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.tocar_actualizado()', t || '_actualizado', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_propias', t);
  end loop;
end $$;

-- Amistades: siempre en los dos sentidos. Solo se crean y se quitan con las funciones de abajo.
create table if not exists public.amistades (
  user_id uuid not null references auth.users(id) on delete cascade,
  amigo_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, amigo_id),
  check (user_id <> amigo_id)
);
alter table public.amistades enable row level security;
revoke all on table public.amistades from anon, authenticated;
grant select on public.amistades to authenticated;
create policy amistades_propias on public.amistades for select to authenticated using (user_id = (select auth.uid()));

-- Unirse con el código de otra persona: crea la amistad en los dos sentidos.
create or replace function public.unirse_con_codigo(p_codigo text)
returns table (amigo uuid, nombre text)
language plpgsql security definer set search_path = public as $$
declare
  yo uuid := auth.uid();
  otro uuid;
  su_nombre text;
begin
  if yo is null then raise exception 'Inicia sesión para unirte.'; end if;
  select p.user_id, p.nombre into otro, su_nombre from public.perfiles p
    where p.codigo = upper(regexp_replace(p_codigo, '[^A-Za-z0-9]', '', 'g')) and p.deleted_at is null
    order by p.updated_at desc limit 1;
  if otro is null then raise exception 'No encontré ese código.'; end if;
  if otro = yo then raise exception 'Ese es tu propio código.'; end if;
  insert into public.amistades (user_id, amigo_id) values (yo, otro), (otro, yo) on conflict do nothing;
  return query select otro, coalesce(nullif(su_nombre, ''), 'Sin nombre');
end $$;

-- Dejar una amistad: se quita en los dos sentidos.
create or replace function public.dejar_amistad(p_amigo uuid)
returns void
language sql security definer set search_path = public as $$
  delete from public.amistades
  where (user_id = auth.uid() and amigo_id = p_amigo) or (user_id = p_amigo and amigo_id = auth.uid());
$$;

-- Lo que ven las amistades: nombre, sexo y el último nivel de cada ejercicio. Kilos, 1RM y peso corporal solo si
-- esa persona eligió compartirlos. Una fila sin ejercicio = amistad sin niveles anotados.
create or replace function public.niveles_de_amistades()
returns table (amigo uuid, nombre text, sexo text, ejercicio_id text, slug text, fecha date, nivel text, percentil integer,
               uno_rm numeric, kg numeric, repeticiones integer, peso_corporal numeric)
language sql stable security definer set search_path = public as $$
  with amigos as (
    select a.amigo_id from public.amistades a where a.user_id = auth.uid()
  ), perfil as (
    select distinct on (p.user_id) p.user_id, p.nombre, p.sexo, p.compartir_kilos
    from public.perfiles p where p.deleted_at is null and p.user_id in (select amigo_id from amigos)
    order by p.user_id, p.updated_at desc
  ), ultimos as (
    select distinct on (n.user_id, n.ejercicio_id) n.*
    from public.niveles_fuerza n where n.deleted_at is null and n.user_id in (select amigo_id from amigos)
    order by n.user_id, n.ejercicio_id, n.fecha desc, n.updated_at desc
  )
  select a.amigo_id, coalesce(nullif(p.nombre, ''), 'Sin nombre'), p.sexo, u.ejercicio_id, u.slug, u.fecha, u.nivel, u.percentil,
         case when p.compartir_kilos then u.uno_rm end, case when p.compartir_kilos then u.kg end,
         case when p.compartir_kilos then u.repeticiones end, case when p.compartir_kilos then u.peso_corporal end
  from amigos a
  left join perfil p on p.user_id = a.amigo_id
  left join ultimos u on u.user_id = a.amigo_id;
$$;

revoke all on function public.unirse_con_codigo(text) from public, anon;
revoke all on function public.dejar_amistad(uuid) from public, anon;
revoke all on function public.niveles_de_amistades() from public, anon;
grant execute on function public.unirse_con_codigo(text) to authenticated;
grant execute on function public.dejar_amistad(uuid) to authenticated;
grant execute on function public.niveles_de_amistades() to authenticated;
