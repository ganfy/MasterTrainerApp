-- 007: rutinas guardadas (plantillas de día) y consideraciones especiales.
-- Son datos de la usuaria: cada fila lleva su user_id y la seguridad por filas (RLS) deja ver solo las propias.
-- Tablas nuevas y aditivas: los clientes anteriores no las conocen y siguen funcionando. Sin claves foráneas a
-- ejercicios o zonas (solo ids de texto) para que el orden de subida de la cola no importe.

create table if not exists public.rutinas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nombre text not null check (length(btrim(nombre)) > 0),
  enfoque text not null default '',
  -- Líneas de la rutina, con la misma forma que las de plan_dias.items (ejercicio o movilidad, series, repeticiones, carga, nota).
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  creada timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists rutinas_user_updated_idx on public.rutinas (user_id, updated_at);
create trigger rutinas_actualizado before insert or update on public.rutinas for each row execute function public.tocar_actualizado();
alter table public.rutinas enable row level security;
revoke all on table public.rutinas from anon;
grant select, insert, update, delete on public.rutinas to authenticated;
create policy rutinas_propias on public.rutinas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table if not exists public.consideraciones (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('condicion','restriccion','rango','principio')),
  titulo text not null check (length(btrim(titulo)) > 0),
  texto text not null default '',
  condicion_id text,
  ejercicio_ids text[] not null default '{}',
  zona_ids text[] not null default '{}',
  activa boolean not null default true,
  creada timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists consideraciones_user_updated_idx on public.consideraciones (user_id, updated_at);
create trigger consideraciones_actualizado before insert or update on public.consideraciones for each row execute function public.tocar_actualizado();
alter table public.consideraciones enable row level security;
revoke all on table public.consideraciones from anon;
grant select, insert, update, delete on public.consideraciones to authenticated;
create policy consideraciones_propias on public.consideraciones for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

comment on table public.rutinas is 'Rutinas guardadas de la usuaria: plantillas de día que se ponen en cualquier día de la semana.';
comment on table public.consideraciones is 'Consideraciones especiales de la usuaria (condiciones, restricciones, rangos, principios). Notas personales, no diagnóstico.';
