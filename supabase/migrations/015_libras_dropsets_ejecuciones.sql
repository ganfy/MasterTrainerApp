-- 015: libras, dropsets y ejecuciones alternativas. Todo es aditivo: columnas nuevas con valor por defecto u opcionales,
-- así los clientes anteriores siguen subiendo y bajando igual.

-- Unidad en la que se lee el peso de un ejercicio (lo anotado y la base). Las cuentas de la app siempre van en kilos.
alter table public.formas_carga add column if not exists unidad text not null default 'kg' check (unidad in ('kg', 'lb'));

-- La forma que guarda cada serie (013) puede llevar ahora "unidad": "kg" | "lb". Ausente = kilos.
alter table public.series drop constraint if exists series_forma_check;
alter table public.series add constraint series_forma_check check (
  forma is null or (jsonb_typeof(forma) = 'object' and forma->>'modo' in ('total','lado','unidad')
    and (forma->>'unidad' is null or forma->>'unidad' in ('kg','lb'))));

-- Dropset: tramos que siguen a la serie sin descanso, con menos peso: [{"carga": 30, "repeticiones": 8}, ...].
alter table public.series add column if not exists drops jsonb
  check (drops is null or (jsonb_typeof(drops) = 'array' and jsonb_array_length(drops) <= 6));

-- Ejecución alternativa: el mismo ejercicio con otro equipo apunta al principal de su familia (texto, como los demás
-- vínculos del catálogo; sin clave foránea para que un ejercicio propio pueda apuntar a uno general).
alter table public.ejercicios add column if not exists ejecucion_de text;
comment on column public.ejercicios.ejecucion_de is 'Otra forma de hacer el ejercicio indicado (el principal de su familia). Nulo = es el principal o no tiene otras.';
