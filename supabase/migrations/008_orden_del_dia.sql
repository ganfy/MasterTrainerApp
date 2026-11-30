-- 008: orden de las líneas de un día, solo para esa fecha.
-- Cada sesión puede llevar la lista de ids de las líneas de la rutina en el orden en que se hicieron ese día
-- (vacía = el orden de la rutina). Es aditivo y tiene valor por defecto, así que los clientes anteriores siguen funcionando.
alter table public.sesiones
  add column if not exists orden jsonb not null default '[]'::jsonb
  check (jsonb_typeof(orden) = 'array');
