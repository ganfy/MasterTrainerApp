-- 003: reemplazos de ejercicio solo para un día.
-- Cada sesión puede llevar, por línea de la rutina, el ejercicio que se hizo en su lugar ese día:
--   { "<id de la línea>": { "refId": "ej-...", "nombre": "...", "repeticiones": "...", "carga": "" } }
-- Es aditivo y tiene valor por defecto, así que los clientes anteriores siguen funcionando sin cambios.
alter table public.sesiones
  add column if not exists sustituciones jsonb not null default '{}'::jsonb
  check (jsonb_typeof(sustituciones) = 'object');
