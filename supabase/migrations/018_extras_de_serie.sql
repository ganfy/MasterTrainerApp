-- 018: extras de una serie (pulsos, isométrico). Aditivo: columna opcional, así los clientes anteriores siguen subiendo y bajando igual.
-- Una serie puede llevar, tras las repeticiones y con el mismo peso: [{"tipo": "pulsos", "cantidad": 10}, {"tipo": "isometrico", "cantidad": 10}].
-- "cantidad" son pulsos (tipo pulsos) o segundos (tipo isometrico).
alter table public.series add column if not exists extras jsonb
  check (extras is null or (jsonb_typeof(extras) = 'array' and jsonb_array_length(extras) <= 4));
comment on column public.series.extras is 'Pulsos o isométrico al final de las repeticiones, mismo peso y sin descanso: [{tipo: pulsos|isometrico, cantidad}].';
