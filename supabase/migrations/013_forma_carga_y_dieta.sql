-- 013: cómo se anota el peso de cada ejercicio, y la dieta (zigzag, lo comido y el peso corporal).
-- Todo es aditivo: una columna nueva en series (los clientes anteriores no la envían y queda en null = «total») y
-- cuatro tablas de datos de la usuaria, con user_id y seguridad por filas (RLS) como plan_fechas. Sin claves foráneas.

-- Cada serie guarda con qué forma se anotó la carga: {"modo": "total"|"lado"|"unidad", "cuantas": 1|2, "base": kg|null}.
alter table public.series add column if not exists forma jsonb
  check (forma is null or (jsonb_typeof(forma) = 'object' and forma->>'modo' in ('total','lado','unidad')));

-- Forma elegida para cada ejercicio (una fila por ejercicio).
create table if not exists public.formas_carga (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ejercicio_id text not null,
  modo text not null check (modo in ('total','lado','unidad')),
  cuantas integer not null default 1 check (cuantas in (1, 2)),
  base numeric check (base is null or base >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Ajustes del zigzag (una fila por usuaria). tipos: {"0": "alto", ...} con el tipo fijado a mano por día (0 = lunes).
create table if not exists public.ajustes_dieta (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  media_kcal integer not null check (media_kcal between 800 and 6000),
  extra_alto integer not null check (extra_alto between 0 and 1500),
  menos_bajo integer not null check (menos_bajo between 0 and 1500),
  proteina integer not null check (proteina between 0 and 400),
  grasa integer not null check (grasa between 0 and 300),
  tipos jsonb not null default '{}'::jsonb check (jsonb_typeof(tipos) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Lo comido: una o varias entradas por fecha.
create table if not exists public.registros_dieta (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  kcal integer not null check (kcal between 1 and 10000),
  proteina integer check (proteina is null or proteina between 0 and 500),
  creada timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Peso corporal: una fila por fecha.
create table if not exists public.pesos_corporales (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  kg numeric not null check (kg between 25 and 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

do $$
declare t text;
begin
  foreach t in array array['formas_carga', 'ajustes_dieta', 'registros_dieta', 'pesos_corporales'] loop
    execute format('create index if not exists %I on public.%I (user_id, updated_at)', t || '_user_updated_idx', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.tocar_actualizado()', t || '_actualizado', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_propias', t);
  end loop;
end $$;
create index if not exists registros_dieta_user_fecha_idx on public.registros_dieta (user_id, fecha);
create index if not exists pesos_corporales_user_fecha_idx on public.pesos_corporales (user_id, fecha);
