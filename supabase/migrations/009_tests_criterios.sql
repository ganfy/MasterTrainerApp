-- 009: tests con criterio estructurado, condiciones vinculadas, demostración y criterio personal.
-- Aditiva: todas las columnas nuevas tienen valor por defecto o son opcionales, así que los clientes anteriores siguen funcionando.
--
-- tests.criterios: lista jsonb de criterios; el test pasa si cumple todos.
--   {"tipo":"minimo","valor":n} · {"tipo":"maximo","valor":n} · {"tipo":"simetria","minPct":p} (lado peor / lado mejor × 100) · {"tipo":"si-no"}
-- tests.sustituye_id: una fila personal (aplica_a = 'personal') que sustituye el criterio de un test general. Manda sobre él.
-- tests.user_id toma por defecto la usuaria que inserta, para que la app pueda subir su criterio personal sin enviarlo.
-- resultados_test.toma agrupa los lados de una misma toma; molestia_id enlaza la molestia (o el «sin molestia») del test.

create or replace function public.criterios_test_validos(c jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(c) <> 'array' then false else coalesce((
    select bool_and(
      case
        when jsonb_typeof(e) <> 'object' then false
        when not (e->>'tipo' in ('minimo','maximo','simetria','si-no')) then false
        when e->>'tipo' in ('minimo','maximo') then
          case when jsonb_typeof(e->'valor') = 'number' then (e->>'valor')::numeric >= 0 else false end
        when e->>'tipo' = 'simetria' then
          case when jsonb_typeof(e->'minPct') = 'number' then (e->>'minPct')::numeric > 0 and (e->>'minPct')::numeric <= 100 else false end
        else true
      end)
    from jsonb_array_elements(c) e), true) end
$$;

alter table public.tests
  add column if not exists criterios jsonb not null default '[]'::jsonb,
  add column if not exists condicion_ids text[] not null default '{}',
  add column if not exists demo_id text,
  add column if not exists sustituye_id text references public.tests(id);

alter table public.tests alter column user_id set default auth.uid();

alter table public.tests drop constraint if exists tests_criterios_validos;
alter table public.tests add constraint tests_criterios_validos check (public.criterios_test_validos(criterios));

alter table public.tests drop constraint if exists tests_unidad_valida;
alter table public.tests add constraint tests_unidad_valida check (unidad in ('cm','repeticiones','segundos','sí/no'));

-- Solo una fila personal puede sustituir a otra, y solo a una del catálogo general.
alter table public.tests drop constraint if exists tests_sustituye_personal;
alter table public.tests add constraint tests_sustituye_personal check (sustituye_id is null or aplica_a = 'personal');

create index if not exists tests_sustituye_id_idx on public.tests (sustituye_id);

alter table public.resultados_test
  add column if not exists toma uuid,
  add column if not exists molestia_id uuid;

create index if not exists resultados_test_toma_idx on public.resultados_test (toma);
