-- 004: semáforo de seguridad y prehab (aplicado en el proyecto de Supabase como «semaforo_y_prehab»).
--  · molestias.senales: señales de alarma marcadas al registrar una molestia (lista cerrada).
--  · movilidades.categoria: calentamiento, movilidad, activación o rehabilitación.
--  · rutinas_prehab: rutinas de prehab por grupo muscular; catálogo con la misma trazabilidad y seguridad que el resto.
-- Es aditivo: las columnas nuevas tienen valor por defecto, así que los clientes anteriores siguen funcionando.

-- Señales de alarma: solo las de la lista cerrada de la app (ver SENALES_ALARMA en src/domain/listas.ts).
alter table public.molestias
  add column if not exists senales text[] not null default '{}';
alter table public.molestias
  add constraint molestias_senales_lista check (
    senales <@ array['hormigueo o entumecimiento que se irradia', 'dolor nocturno o en reposo que aumenta', 'golpe o lesión reciente']::text[]
  );

-- Categoría de cada entrada de prehab (ver CATEGORIAS_PREHAB). Lo que ya existía eran movilidades.
alter table public.movilidades
  add column if not exists categoria text not null default 'movilidad'
  check (categoria in ('calentamiento', 'movilidad', 'activación', 'rehabilitación'));

-- Rutinas de prehab: un grupo muscular, un momento y sus bloques en orden
-- (bloques = [{ "categoria": "...", "movilidadIds": ["mov-..."] }], con las claves como las usa la app).
create table if not exists public.rutinas_prehab (
  id text primary key,
  nombre text not null,
  grupo text not null check (grupo in (
    'cuerpo completo', 'glúteos', 'cuádriceps', 'isquiotibiales', 'aductores', 'pantorrillas y tobillo',
    'pecho', 'espalda', 'hombros', 'brazos', 'core'
  )),
  cuando text not null check (cuando in ('antes de entrenar', 'después de entrenar o en un día libre')),
  duracion_min integer not null check (duracion_min > 0),
  objetivo text not null,
  bloques jsonb not null default '[]'::jsonb check (jsonb_typeof(bloques) = 'array'),
  fuente text not null default 'por completar',
  origen text not null default 'investigación' check (origen in ('investigación','app de referencia','terapia personal')),
  estado text not null default 'borrador' check (estado in ('borrador','revisado','validado')),
  confianza text not null default 'bajo' check (confianza in ('bajo','medio','alto')),
  aplica_a text not null default 'general' check (aplica_a in ('general','personal')),
  revisado_por text,
  fecha_revision date,
  generado_por_modelo boolean not null default false,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint rutinas_prehab_trazabilidad check (
    ((fuente = 'por completar' and estado = 'borrador') or fuente = 'terapia personal' or fuente ~ '^https?://')
    and (estado <> 'borrador' or (revisado_por is null and fecha_revision is null))
    and (not generado_por_modelo or estado = 'borrador')
    and (origen <> 'terapia personal' or aplica_a = 'personal')
    and ((aplica_a = 'personal') = (user_id is not null))
  )
);
create index if not exists rutinas_prehab_user_id_idx on public.rutinas_prehab (user_id);
create index if not exists rutinas_prehab_updated_at_idx on public.rutinas_prehab (updated_at);
create trigger rutinas_prehab_actualizado before insert or update on public.rutinas_prehab for each row execute function public.tocar_actualizado();

alter table public.rutinas_prehab enable row level security;
revoke all on table public.rutinas_prehab from anon;
grant select, insert, update, delete on public.rutinas_prehab to authenticated;
create policy rutinas_prehab_leer on public.rutinas_prehab for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy rutinas_prehab_crear on public.rutinas_prehab for insert to authenticated with check (user_id = (select auth.uid()));
create policy rutinas_prehab_editar on public.rutinas_prehab for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy rutinas_prehab_borrar on public.rutinas_prehab for delete to authenticated using (user_id = (select auth.uid()));
