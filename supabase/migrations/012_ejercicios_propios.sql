-- 012: ejercicios propios. La usuaria puede crear ejercicios que el catálogo no tiene (filas personales,
-- aplica_a = 'personal'). Las políticas de seguridad por fila de 001 ya permiten que cada usuaria lea, cree, edite y
-- borre solo sus filas personales; aquí user_id toma por defecto la usuaria que inserta, como en tests (009), para
-- que la app pueda subir el ejercicio sin enviarla. Aditiva: no cambia ninguna fila.

alter table public.ejercicios alter column user_id set default auth.uid();

comment on column public.ejercicios.user_id is 'Nulo en el catálogo general; en un ejercicio propio, su dueña (por defecto, quien lo inserta).';
