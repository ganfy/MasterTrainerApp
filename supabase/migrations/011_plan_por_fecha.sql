-- 011: rutina de una fecha concreta («solo esta fecha»).
-- Sustituye a la rutina del día de la semana solo en esa fecha y no la modifica. Es un dato de la usuaria: cada fila
-- lleva su user_id y la seguridad por filas (RLS) deja ver solo las propias. Tabla nueva y aditiva: los clientes
-- anteriores no la conocen y siguen funcionando. Sin claves foráneas (solo ids de texto) para que el orden de
-- subida de la cola no importe.

create table if not exists public.plan_fechas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  titulo text not null check (length(btrim(titulo)) > 0),
  -- Líneas de la rutina, con la misma forma que las de plan_dias.items.
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists plan_fechas_user_updated_idx on public.plan_fechas (user_id, updated_at);
create index if not exists plan_fechas_user_fecha_idx on public.plan_fechas (user_id, fecha);
create trigger plan_fechas_actualizado before insert or update on public.plan_fechas for each row execute function public.tocar_actualizado();
alter table public.plan_fechas enable row level security;
revoke all on table public.plan_fechas from anon;
grant select, insert, update, delete on public.plan_fechas to authenticated;
create policy plan_fechas_propias on public.plan_fechas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
