-- 017: permisos de la función de borde «registro» (016). Usa el rol service_role, que en este proyecto no recibe
-- permisos de tabla por defecto. Solo lo justo: leer el código en perfiles, y contar y crear amistades.
grant select on public.perfiles to service_role;
grant select, insert on public.amistades to service_role;
