-- Master Trainer: esquema inicial (aplicado en el proyecto de Supabase como «esquema_inicial»).
-- Catálogo general (user_id nulo): solo lectura para usuarias autenticadas.
-- Capa personal (user_id = usuaria, aplica_a = 'personal') y datos de entrenamiento: solo de su dueña.
-- La trazabilidad (fuente, origen, estado, confianza) se exige con restricciones CHECK en cada tabla de catálogo.

create or replace function public.tocar_actualizado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ============ Catálogo ============

create table public.zonas (
  id text primary key,
  nombre text not null,
  region text not null,
  padre_id text references public.zonas(id),
  lado text not null default 'central' check (lado in ('izquierdo','derecho','central')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index zonas_padre_id_idx on public.zonas (padre_id);
create index zonas_updated_at_idx on public.zonas (updated_at);

-- Las tablas ejercicios, tests, movilidades, reglas y aristas comparten las mismas columnas de trazabilidad
-- y la misma restricción <tabla>_trazabilidad:
--   fuente = URL, 'terapia personal' o 'por completar' (esta última solo en borrador)
--   un borrador no tiene revisor ni fecha de revisión
--   lo generado por un modelo (generado_por_modelo) sigue en borrador
--   la terapia personal solo aplica a la capa personal
--   aplica_a = 'personal' si y solo si hay user_id

create table public.ejercicios (
  id text primary key,
  nombre text not null,
  patron text not null check (patron in ('dominante de rodilla','bisagra de cadera','empuje horizontal','empuje vertical','tracción horizontal','tracción vertical','impacto','core','aislamiento')),
  musculos_primarios text[] not null default '{}',
  musculos_secundarios text[] not null default '{}',
  zonas_cargadas text[] not null default '{}',
  tipo_carga text not null check (tipo_carga in ('peso corporal','externa libre','máquina o polea','banda')),
  equipo text[] not null default '{}',
  contraindicado_en text[] not null default '{}',
  progresion text[] not null default '{}',
  regresion text[] not null default '{}',
  sustitutos text[] not null default '{}',
  unilateral boolean not null default false,
  instrucciones text not null,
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
  constraint ejercicios_trazabilidad check (
    ((fuente = 'por completar' and estado = 'borrador') or fuente = 'terapia personal' or fuente ~ '^https?://')
    and (estado <> 'borrador' or (revisado_por is null and fecha_revision is null))
    and (not generado_por_modelo or estado = 'borrador')
    and (origen <> 'terapia personal' or aplica_a = 'personal')
    and ((aplica_a = 'personal') = (user_id is not null))
  )
);
create index ejercicios_user_id_idx on public.ejercicios (user_id);
create index ejercicios_updated_at_idx on public.ejercicios (updated_at);

create table public.tests (
  id text primary key,
  nombre text not null,
  evalua_id text not null,
  procedimiento text not null,
  unidad text not null,
  criterio_referencia text not null,
  con_lado boolean not null default true,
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
  constraint tests_trazabilidad check (
    ((fuente = 'por completar' and estado = 'borrador') or fuente = 'terapia personal' or fuente ~ '^https?://')
    and (estado <> 'borrador' or (revisado_por is null and fecha_revision is null))
    and (not generado_por_modelo or estado = 'borrador')
    and (origen <> 'terapia personal' or aplica_a = 'personal')
    and ((aplica_a = 'personal') = (user_id is not null))
  )
);
create index tests_user_id_idx on public.tests (user_id);
create index tests_updated_at_idx on public.tests (updated_at);

create table public.movilidades (
  id text primary key,
  nombre text not null,
  zonas_que_trabaja text[] not null default '{}',
  duracion text not null,
  instrucciones text not null,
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
  constraint movilidades_trazabilidad check (
    ((fuente = 'por completar' and estado = 'borrador') or fuente = 'terapia personal' or fuente ~ '^https?://')
    and (estado <> 'borrador' or (revisado_por is null and fecha_revision is null))
    and (not generado_por_modelo or estado = 'borrador')
    and (origen <> 'terapia personal' or aplica_a = 'personal')
    and ((aplica_a = 'personal') = (user_id is not null))
  )
);
create index movilidades_user_id_idx on public.movilidades (user_id);
create index movilidades_updated_at_idx on public.movilidades (updated_at);

create table public.reglas (
  id text primary key,
  tipo text not null check (tipo in ('semáforo','sustitución','ajuste','movilidad','hipótesis')),
  condicion jsonb not null default '{}'::jsonb,
  accion jsonb not null default '{}'::jsonb,
  peso numeric not null default 1 check (peso >= 0 and peso <= 1),
  explicacion text not null,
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
  constraint reglas_trazabilidad check (
    ((fuente = 'por completar' and estado = 'borrador') or fuente = 'terapia personal' or fuente ~ '^https?://')
    and (estado <> 'borrador' or (revisado_por is null and fecha_revision is null))
    and (not generado_por_modelo or estado = 'borrador')
    and (origen <> 'terapia personal' or aplica_a = 'personal')
    and ((aplica_a = 'personal') = (user_id is not null))
  )
);
create index reglas_user_id_idx on public.reglas (user_id);
create index reglas_updated_at_idx on public.reglas (updated_at);

create table public.aristas (
  id text primary key,
  origen_id text not null,
  destino_id text not null,
  tipo text not null check (tipo in ('carga','evalúa','contribuye a','trabaja','sustituye o progresa a','provocó')),
  peso numeric not null check (peso >= 0 and peso <= 1),
  origen_dato text not null default 'conocimiento' check (origen_dato in ('conocimiento','observada')),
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
  constraint aristas_trazabilidad check (
    ((fuente = 'por completar' and estado = 'borrador') or fuente = 'terapia personal' or fuente ~ '^https?://')
    and (estado <> 'borrador' or (revisado_por is null and fecha_revision is null))
    and (not generado_por_modelo or estado = 'borrador')
    and (origen <> 'terapia personal' or aplica_a = 'personal')
    and ((aplica_a = 'personal') = (user_id is not null))
  )
);
create index aristas_user_id_idx on public.aristas (user_id);
create index aristas_origen_idx on public.aristas (origen_id, tipo);
create index aristas_destino_idx on public.aristas (destino_id, tipo);
create index aristas_updated_at_idx on public.aristas (updated_at);

-- ============ Datos de la usuaria ============

create table public.sesiones (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  inicio timestamptz not null,
  fin timestamptz,
  duracion_min integer check (duracion_min >= 0),
  rpe_global integer check (rpe_global between 1 and 10),
  ejercicio_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index sesiones_user_updated_idx on public.sesiones (user_id, updated_at);

create table public.series (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sesion_id uuid not null references public.sesiones(id) on delete cascade,
  ejercicio_id text not null references public.ejercicios(id),
  orden integer not null check (orden >= 1),
  lado text not null default 'ambos' check (lado in ('ambos','izquierdo','derecho')),
  repeticiones integer not null check (repeticiones >= 1),
  carga numeric not null check (carga >= 0),
  rpe integer check (rpe between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index series_user_updated_idx on public.series (user_id, updated_at);
create index series_sesion_id_idx on public.series (sesion_id);
create index series_ejercicio_id_idx on public.series (ejercicio_id);

create table public.molestias (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha timestamptz not null,
  zona_id text not null references public.zonas(id),
  lado text not null check (lado in ('izquierdo','derecho','central')),
  intensidad integer not null check (intensidad between 0 and 10),
  cualidad text check (cualidad in ('tensión','ardor','punzada','pulsátil','hormigueo o entumecimiento','rigidez','fatiga muscular')),
  momento text check (momento in ('durante el ejercicio','después','a la mañana siguiente')),
  empeora_con text[] not null default '{}',
  alivia_con text[] not null default '{}',
  sesion_id uuid references public.sesiones(id) on delete set null,
  ejercicio_id text references public.ejercicios(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- El 0 explícito no lleva cualidad ni momento; una molestia real exige ambos.
  constraint molestias_cualidad_momento check (
    (intensidad = 0 and cualidad is null and momento is null)
    or (intensidad > 0 and cualidad is not null and momento is not null)
  )
);
create index molestias_user_updated_idx on public.molestias (user_id, updated_at);
create index molestias_zona_id_idx on public.molestias (zona_id);
create index molestias_sesion_id_idx on public.molestias (sesion_id);
create index molestias_ejercicio_id_idx on public.molestias (ejercicio_id);

create table public.resultados_test (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  test_id text not null references public.tests(id),
  fecha timestamptz not null,
  lado text not null check (lado in ('izquierdo','derecho','central')),
  valor numeric not null,
  pasa boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index resultados_test_user_updated_idx on public.resultados_test (user_id, updated_at);
create index resultados_test_test_id_idx on public.resultados_test (test_id);

create table public.hipotesis (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  zona_sintoma_id text not null references public.zonas(id),
  zona_contribuyente_id text not null references public.zonas(id),
  puntaje numeric not null check (puntaje >= 0 and puntaje <= 1),
  evidencias jsonb not null default '[]'::jsonb,
  estado text not null default 'abierta' check (estado in ('abierta','reforzada','debilitada','descartada')),
  fecha timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index hipotesis_user_updated_idx on public.hipotesis (user_id, updated_at);
create index hipotesis_zona_sintoma_idx on public.hipotesis (zona_sintoma_id);
create index hipotesis_zona_contribuyente_idx on public.hipotesis (zona_contribuyente_id);

-- ============ updated_at siempre lo fija el servidor (cursor de sincronización) ============

create trigger zonas_actualizado before insert or update on public.zonas for each row execute function public.tocar_actualizado();
create trigger ejercicios_actualizado before insert or update on public.ejercicios for each row execute function public.tocar_actualizado();
create trigger tests_actualizado before insert or update on public.tests for each row execute function public.tocar_actualizado();
create trigger movilidades_actualizado before insert or update on public.movilidades for each row execute function public.tocar_actualizado();
create trigger reglas_actualizado before insert or update on public.reglas for each row execute function public.tocar_actualizado();
create trigger aristas_actualizado before insert or update on public.aristas for each row execute function public.tocar_actualizado();
create trigger sesiones_actualizado before insert or update on public.sesiones for each row execute function public.tocar_actualizado();
create trigger series_actualizado before insert or update on public.series for each row execute function public.tocar_actualizado();
create trigger molestias_actualizado before insert or update on public.molestias for each row execute function public.tocar_actualizado();
create trigger resultados_test_actualizado before insert or update on public.resultados_test for each row execute function public.tocar_actualizado();
create trigger hipotesis_actualizado before insert or update on public.hipotesis for each row execute function public.tocar_actualizado();

-- ============ Seguridad por fila ============

alter table public.zonas enable row level security;
alter table public.ejercicios enable row level security;
alter table public.tests enable row level security;
alter table public.movilidades enable row level security;
alter table public.reglas enable row level security;
alter table public.aristas enable row level security;
alter table public.sesiones enable row level security;
alter table public.series enable row level security;
alter table public.molestias enable row level security;
alter table public.resultados_test enable row level security;
alter table public.hipotesis enable row level security;

-- Nada para el rol anónimo.
revoke all on table public.zonas, public.ejercicios, public.tests, public.movilidades, public.reglas, public.aristas,
  public.sesiones, public.series, public.molestias, public.resultados_test, public.hipotesis from anon;

-- Zonas: solo lectura.
grant select on public.zonas to authenticated;
create policy zonas_leer on public.zonas for select to authenticated using (true);

-- Catálogo: lectura de lo general y de lo propio; escritura solo de lo propio (capa personal).
grant select, insert, update, delete on public.ejercicios, public.tests, public.movilidades, public.reglas, public.aristas to authenticated;

create policy ejercicios_leer on public.ejercicios for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy ejercicios_crear on public.ejercicios for insert to authenticated with check (user_id = (select auth.uid()));
create policy ejercicios_editar on public.ejercicios for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy ejercicios_borrar on public.ejercicios for delete to authenticated using (user_id = (select auth.uid()));

create policy tests_leer on public.tests for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy tests_crear on public.tests for insert to authenticated with check (user_id = (select auth.uid()));
create policy tests_editar on public.tests for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy tests_borrar on public.tests for delete to authenticated using (user_id = (select auth.uid()));

create policy movilidades_leer on public.movilidades for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy movilidades_crear on public.movilidades for insert to authenticated with check (user_id = (select auth.uid()));
create policy movilidades_editar on public.movilidades for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy movilidades_borrar on public.movilidades for delete to authenticated using (user_id = (select auth.uid()));

create policy reglas_leer on public.reglas for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy reglas_crear on public.reglas for insert to authenticated with check (user_id = (select auth.uid()));
create policy reglas_editar on public.reglas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy reglas_borrar on public.reglas for delete to authenticated using (user_id = (select auth.uid()));

create policy aristas_leer on public.aristas for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy aristas_crear on public.aristas for insert to authenticated with check (user_id = (select auth.uid()));
create policy aristas_editar on public.aristas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy aristas_borrar on public.aristas for delete to authenticated using (user_id = (select auth.uid()));

-- Datos de entrenamiento: solo su dueña.
grant select, insert, update, delete on public.sesiones, public.series, public.molestias, public.resultados_test, public.hipotesis to authenticated;

create policy sesiones_propias on public.sesiones for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy series_propias on public.series for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy molestias_propias on public.molestias for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy resultados_test_propios on public.resultados_test for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy hipotesis_propias on public.hipotesis for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
