-- 020: «dolor sordo» como cualidad de una molestia, y el DOMS (agujetas) como registro aparte.
-- Aditivo: el CHECK de cualidad solo gana un valor; los registros existentes quedan intactos.
alter table public.molestias drop constraint if exists molestias_cualidad_check;
alter table public.molestias add constraint molestias_cualidad_check
  check (cualidad in ('tensión','ardor','punzada','dolor sordo','pulsátil','hormigueo o entumecimiento','rigidez','fatiga muscular'));

-- DOMS: una fila por fecha y grupo muscular; 0 = ese día no hubo. Tabla propia a propósito: el semáforo, los patrones
-- y las recomendaciones solo leen `molestias`, así que el DOMS nunca limita un ejercicio.
create table if not exists public.doms (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  grupo text not null check (grupo in ('glúteos','cuádriceps','isquiotibiales','aductores','pantorrillas y tobillo','pecho','espalda','hombros','brazos','core')),
  intensidad integer not null check (intensidad between 0 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists doms_user_updated_idx on public.doms (user_id, updated_at);
create index if not exists doms_user_fecha_idx on public.doms (user_id, fecha);
drop trigger if exists doms_actualizado on public.doms;
create trigger doms_actualizado before insert or update on public.doms for each row execute function public.tocar_actualizado();
alter table public.doms enable row level security;
revoke all on table public.doms from anon;
grant select, insert, update, delete on public.doms to authenticated;
drop policy if exists doms_propias on public.doms;
create policy doms_propias on public.doms for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
