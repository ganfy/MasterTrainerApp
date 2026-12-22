-- 019: molestias fuera del entrenamiento (en el auto, de pie mucho rato…) y una nota corta de contexto.
-- Aditivo: el CHECK de momento solo gana un valor y la columna nueva es opcional, así los clientes anteriores
-- siguen subiendo y bajando igual y los registros existentes quedan intactos.
alter table public.molestias drop constraint if exists molestias_momento_check;
alter table public.molestias add constraint molestias_momento_check
  check (momento in ('durante el ejercicio','después','a la mañana siguiente','fuera del entrenamiento'));
alter table public.molestias add column if not exists contexto text
  check (contexto is null or char_length(contexto) <= 120);
comment on column public.molestias.contexto is 'Nota corta de qué estabas haciendo cuando apareció (opcional, hasta 120 caracteres).';
