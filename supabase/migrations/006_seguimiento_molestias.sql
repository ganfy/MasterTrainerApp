-- 006: seguimiento de molestias («¿cómo va ahora?»).
-- Un registro puede continuar a otro anterior de la misma molestia (previa_id) y guardar lo que se hizo entre ambos
-- (tras_hacer: ids de entradas de prehab o de ejercicios). Si la molestia bajó, lo hecho también va a alivia_con; si
-- subió, a empeora_con. Columnas opcionales sin clave foránea: los clientes anteriores siguen funcionando y el orden de
-- subida de la cola no importa.
alter table public.molestias add column if not exists previa_id uuid;
alter table public.molestias add column if not exists tras_hacer text[] default '{}';
comment on column public.molestias.previa_id is 'Seguimiento: registro anterior de la misma molestia.';
comment on column public.molestias.tras_hacer is 'Seguimiento: lo hecho desde el registro anterior (prehab o ejercicios).';
