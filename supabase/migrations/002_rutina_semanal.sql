-- 002: rutina semanal (plan_dias), movilidades hechas por sesión, unidad de medida de los ejercicios
-- y ampliación del catálogo semilla (3 ejercicios + 7 movilidades de la rutina de la usuaria).
-- Todo el contenido nuevo es borrador generado por un modelo: pendiente de fuentes y revisión profesional.

-- Unidad de medida: repeticiones (por defecto) o segundos (isométricos).
alter table public.ejercicios
  add column if not exists medida text not null default 'repeticiones' check (medida in ('repeticiones','segundos'));
update public.ejercicios set medida = 'segundos' where id in ('ej-isometrico-pared', 'ej-plancha', 'ej-plancha-lateral', 'ej-equilibrio-unipodal');

-- Movilidades hechas en una sesión.
alter table public.sesiones add column if not exists movilidad_ids text[] not null default '{}';

-- Rutina semanal de la usuaria: un día por fila, con sus líneas en jsonb.
create table if not exists public.plan_dias (
  id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dia integer not null check (dia between 0 and 6),
  titulo text not null check (length(btrim(titulo)) > 0),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- Los 7 días iniciales llevan los mismos ids en todos los dispositivos (así nacen idénticos sin subir nada);
  -- por eso la clave incluye a la usuaria y el cliente hace upsert por (user_id, id).
  primary key (user_id, id)
);
create index if not exists plan_dias_user_updated_idx on public.plan_dias (user_id, updated_at);
create trigger plan_dias_actualizado before insert or update on public.plan_dias for each row execute function public.tocar_actualizado();
alter table public.plan_dias enable row level security;
revoke all on table public.plan_dias from anon;
grant select, insert, update, delete on public.plan_dias to authenticated;
create policy plan_dias_propios on public.plan_dias for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Ejercicios nuevos del catálogo general.
insert into public.ejercicios (id, nombre, patron, musculos_primarios, musculos_secundarios, zonas_cargadas, tipo_carga, equipo, contraindicado_en, progresion, regresion, sustitutos, unilateral, medida, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('ej-equilibrio-unipodal', 'Equilibrio unipodal', 'core', array['glúteo medio','estabilizadores del tobillo']::text[], array['abdominales']::text[], array['z-tobillo','z-pie','z-cadera']::text[], 'peso corporal', '{}'::text[], '{}'::text[], '{}'::text[], '{}'::text[], '{}'::text[], true, 'segundos', 'De pie sobre una pierna, con la rodilla apenas flexionada y la pelvis nivelada, mantén el equilibrio el tiempo indicado y luego cambia de pierna.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.ejercicios (id, nombre, patron, musculos_primarios, musculos_secundarios, zonas_cargadas, tipo_carga, equipo, contraindicado_en, progresion, regresion, sustitutos, unilateral, medida, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('ej-elevacion-piernas', 'Elevación de piernas o rodillas', 'core', array['abdominales','flexores de cadera']::text[], '{}'::text[], array['z-lumbar','z-cadera']::text[], 'peso corporal', array['barra de dominadas o soporte de antebrazos']::text[], '{}'::text[], '{}'::text[], array['ej-dead-bug']::text[], array['ej-dead-bug']::text[], false, 'repeticiones', 'Colgada o apoyada en antebrazos, sube rodillas o piernas hacia el pecho sin balancearte, curvando ligeramente la pelvis, y baja con control.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.ejercicios (id, nombre, patron, musculos_primarios, musculos_secundarios, zonas_cargadas, tipo_carga, equipo, contraindicado_en, progresion, regresion, sustitutos, unilateral, medida, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('ej-crunch-polea', 'Crunch en polea', 'core', array['abdominales']::text[], '{}'::text[], array['z-lumbar']::text[], 'máquina o polea', array['polea alta','cuerda']::text[], '{}'::text[], '{}'::text[], array['ej-dead-bug']::text[], array['ej-pallof']::text[], false, 'repeticiones', 'De rodillas frente a la polea alta, con la cuerda junto a la cabeza, enrolla el tronco llevando las costillas hacia la pelvis sin tirar con los brazos, y vuelve despacio.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;

-- Movilidades del catálogo general.
insert into public.movilidades (id, nombre, zonas_que_trabaja, duracion, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('mov-gato-camello', 'Gato-camello', array['z-lumbar','z-dorsal']::text[], '10 repeticiones lentas', 'En cuadrupedia, redondea la espalda empujando el suelo y luego déjala caer suavemente hacia abajo, moviendo toda la columna con la respiración.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.movilidades (id, nombre, zonas_que_trabaja, duracion, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('mov-90-90-rotacion', '90/90 con rotación', array['z-cadera']::text[], '8 por lado', 'Sentada con ambas rodillas dobladas a 90 grados hacia un mismo lado, gira el tronco sobre las piernas y cambia de lado, controlando la rotación de cadera.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.movilidades (id, nombre, zonas_que_trabaja, duracion, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('mov-flexor-cadera-arrodillada', 'Flexor de cadera arrodillada', array['z-cadera']::text[], '45 s por lado', 'En media rodilla, aprieta el glúteo de la pierna de atrás y desplaza la pelvis un poco hacia adelante hasta notar estiramiento en la parte delantera de la cadera.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.movilidades (id, nombre, zonas_que_trabaja, duracion, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('mov-sentadilla-profunda-pausa', 'Sentadilla profunda con pausa', array['z-cadera','z-rodilla','z-tobillo']::text[], '3 × 30 s', 'Baja a una sentadilla profunda con los talones apoyados, apoya los codos dentro de las rodillas y mantén la posición respirando, con el pecho abierto.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.movilidades (id, nombre, zonas_que_trabaja, duracion, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('mov-tobillo-pared', 'Tobillo a pared', array['z-tobillo']::text[], '10 por lado', 'Con el pie a pocos centímetros de una pared y el talón apoyado, lleva la rodilla hacia la pared sin levantar el talón; aléjate o acércate para ajustar la dificultad.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.movilidades (id, nombre, zonas_que_trabaja, duracion, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('mov-puente-banda-clamshell', 'Puente de glúteo con banda y almeja', array['z-cadera']::text[], '2 × 12-15', 'Con una banda sobre las rodillas, haz puentes de glúteo empujando las rodillas hacia afuera; luego, de lado, abre y cierra la rodilla de arriba (almeja).', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
insert into public.movilidades (id, nombre, zonas_que_trabaja, duracion, instrucciones, fuente, origen, estado, confianza, aplica_a, revisado_por, fecha_revision, generado_por_modelo)
values ('mov-open-book', 'Open book torácico', array['z-dorsal']::text[], '8 por lado', 'Acostada de lado con las rodillas dobladas, abre el brazo de arriba hacia atrás siguiendo la mano con la mirada, rotando la parte alta de la espalda sin mover la pelvis.', 'por completar', 'investigación', 'borrador', 'bajo', 'general', null, null, true)
on conflict (id) do nothing;
