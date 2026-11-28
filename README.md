# Master Trainer

App de entrenamiento, prehab y fisio basada en reglas. **Sin IA**: cada recomendación sale de reglas y estadística simple, y se puede explicar.

> Master Trainer es un apoyo para llevar el entrenamiento. No diagnostica ni trata, y no sustituye la atención médica ni fisioterapéutica.

## Estado (v0.5)

Hecho (pasos 1 a 4 del plan de implementación —el semáforo de seguridad—, más la semana de entrenamiento y el prehab):

- Esquema de datos local (IndexedDB con Dexie): las 10 entidades de la especificación, más aristas del grafo, rutinas de prehab y reglas.
- Semilla versionada (`src/seed/*.json`): 15 zonas, 103 ejercicios (42 unilaterales), 59 entradas de prehab, 22 rutinas de prehab, 15 reglas (13 del semáforo, sustitución y movilidad, 1 de patrones y 1 de recomendaciones), 2 tests y aristas de conocimiento, todas con metadatos de trazabilidad. La importación falla si a un registro le falta la fuente, el origen o el estado. Los ejercicios cubren empuje y tracción (horizontal y vertical), dominante de rodilla, bisagra de cadera, impacto, core y aislamiento, con progresiones, regresiones y sustitutos entre ellos. Los unilaterales (una pierna o un brazo: extensión de cuádriceps y curl femoral a una pierna, prensa a una pierna, sentadilla a una pierna a la caja, hip thrust a una pierna, press, jalón y remo a un brazo, entre otros) se registran con una fila por lado.
- Registro de sesiones: ejercicios, series (kg, reps, RPE, lado) y RPE global. Repetir la serie anterior cuesta un toque.
- Registro de molestias con listas cerradas. «Sin molestia» (el 0 explícito) cuesta un toque por ejercicio; el resto, tres pasos.
- Exportar, importar y borrar todos los datos. Descargo en el primer uso.
- Base de datos en la nube (Supabase / Postgres) con sincronización: se registra siempre en el dispositivo y se sube cuando hay internet.

- **Semana** (pantalla de inicio): los 7 días con su rutina precargada, series con un toque (se prellenan con lo planeado o con lo de la última vez), ejercicios unilaterales con una fila por lado, ejercicios medidos en segundos, movilidades con casilla, «Sin molestia» o molestia por ejercicio, RPE al cerrar el día y progreso de la semana. Los días pasados se pueden completar; los futuros son de solo lectura. La rutina se edita desde el propio día. **Libre** sigue sirviendo para entrenar fuera de la rutina.
- **Menú principal** al abrir la app: Entrenamiento, Prehab, Análisis de molestias, Patrones y Mis datos están activos; Hipótesis y Tests aparecen como «En construcción». La navegación usa el hash de la URL (`#/entrenamiento/semana`), así que el botón atrás y recargar funcionan.
- **Tema oscuro** con la paleta del artefacto «Registro de rutina» (fondo `#141114`, acento rosa, verde para lo hecho) y la fuente Barlow, incluida en la propia app: no se piden fuentes a Google.
- **Guía «?»** junto al nombre de cada ejercicio y movilidad, con la figura animada (vistas lateral o frontal, con los puntos de color en las zonas que carga), un **mapa de músculos** (frente y espalda; principales en color pleno, secundarios en suave) y el mapa de zonas. Una **miniatura de músculos** acompaña al nombre del ejercicio. Los músculos se resaltan sobre un cuerpo ilustrado (ver «Gráficos anatómicos»); una prueba exige que todo músculo de la semilla tenga región, salvo los que se avisan expresamente. Las figuras de ejecución (el muñeco que se mueve) se dibujan con matemáticas propias, sin imágenes ni IA. Si un ejercicio no tiene dibujo propio se usa el de su patrón de movimiento y se avisa con la etiqueta «Dibujo genérico»; los de aislamiento sin dibujo no inventan ninguno. El mapa semanal de «Zonas cargadas en la semana» compara lo hecho con lo previsto.

- **Gráficos anatómicos** (v0.5): el cuerpo de frente y de espalda sale de una lámina de referencia de un atlas muscular (`tools/atlas`, con el paso a paso para regenerarlo): cuerpo en gris y, encima, cada músculo resaltado con su color y su textura originales (principales en color pleno, secundarios más suaves y con borde punteado). Lo usan el mapa de músculos, las miniaturas, el mapa de zonas y la guía de cada ejercicio, donde un mapa pequeño se intensifica con la fase del movimiento (referencia visual, no una medición) y se detiene con «movimiento reducido». Es una ilustración para orientarte, no anatomía exacta: la lámina no es un escaneo ni una fuente clínica, tiene imprecisiones y varias regiones son aproximadas (braquial, romboides, glúteo menor, flexores de cadera, erectores espinales). Los rotadores externos de cadera no tienen región y la guía lo dice. Las imágenes viajan en el repositorio: si el atlas tiene condiciones de uso, hay que respetarlas.
- **Semáforo de seguridad** (v0.5, «Análisis de molestias»): cada zona del cuerpo tiene un estado según lo que registras, mostrado con color, forma y texto (■ rojo, ▲ amarillo, ● verde, ○ sin registro: el color nunca va solo). «Sin registro» no es verde: significa que no hay datos, y la app lo dice. Las reglas son datos del catálogo (`reglas.json`, 13 reglas) y cada estado muestra qué reglas se cumplieron, su explicación, los registros que las activaron, su fuente y confianza, y hasta cuándo cuentan. **Rojo:** una señal de alarma marcada al registrar (hormigueo o entumecimiento que se irradia, dolor nocturno o en reposo que aumenta, golpe o lesión reciente; ventana de 14 días), una molestia de 7/10 o más, o una tendencia al alza (tres registros seguidos y el último de 3/10 o más): no se recomiendan ejercicios que carguen la zona y se sugiere consultar a un profesional. **Amarillo:** 4 a 6/10 durante o después del ejercicio, 3/10 o más a la mañana siguiente (la molestia no se asienta) u hormigueo sin irradiación: regresar o sustituir el ejercicio, reducir carga o volumen y priorizar movilidad. **Verde:** 0 a 3/10. Las zonas se influyen entre sí: la que forma parte de otra en alerta toma su color, y la que contiene a otra en rojo queda en amarillo. Con una zona en amarillo la app propone hasta tres sustitutos o regresiones que no la carguen (salvo con historial limpio: cinco o más veces con molestia de 3/10 o menos) y hasta tres movilizaciones de la zona o de las que contribuyen a ella con peso alto. Se ve al guardar una molestia, en «Análisis de molestias», en Prehab y al reemplazar un ejercicio. Los umbrales y las ventanas de tiempo son valores iniciales razonables, no una norma clínica: están pendientes de validación profesional. El semáforo ayuda a ajustar el entrenamiento; no diagnostica ni sustituye la valoración de un profesional.
- **Prehab** (v0.5): 59 entradas en cuatro categorías (12 de calentamiento, 24 de movilidad, 13 de activación y 10 de rehabilitación suave, con isométricos y excéntricos) y 22 rutinas: un calentamiento general, uno para días de impacto y, por cada uno de los diez grupos (glúteos, cuádriceps, isquiotibiales, aductores, pantorrillas y tobillo, pecho, espalda, hombros, brazos y core), una rutina «antes de entrenar» y otra «después de entrenar o en un día libre». Las rutinas son bloques ordenados (calentamiento, movilidad, activación, rehabilitación) y cada entrada tiene su guía «?» con la figura. La pantalla ofrece «Sugerido para ti» (movilidad de las zonas en amarillo), las rutinas por grupo y el catálogo completo con buscador y filtro por categoría, y permite marcar lo hecho. Cada entrada avisa según el semáforo de las zonas que trabaja: en rojo («No recomendado ahora») se indica consultar a un profesional; en amarillo se prioriza la movilidad y la activación y el calentamiento y la rehabilitación se hacen con precaución. La rehabilitación es genérica y suave: no es un tratamiento ni sustituye una pauta profesional.
- **Técnica y alineación** (v0.5): 17 guías (press de pecho, flexiones, press de hombro, elevaciones laterales, jalón y dominada, remo, prensa de piernas, sentadilla, extensión de cuádriceps, curl femoral, zancada y sentadilla dividida, apoyo a una pierna, aterrizaje, bisagra de cadera, hip thrust, puente de glúteo y plancha) que cubren 56 de los 103 ejercicios, 23 de ellos unilaterales. En la hoja de cada ejercicio con guía, la sección «Técnica y alineación» deja elegir una vista (de lado, de frente, desde arriba o la plataforma, hasta 24 en total) y un estado: la ejecución correcta o uno de los 57 errores comunes que más cargan las articulaciones (por ejemplo, codos abiertos en el press, rodillas hacia dentro en la sentadilla, pelvis que se despega en la prensa). La figura se anima entre el inicio y el final del movimiento, dibuja las marcas de ángulo, desvío o alineación (codos, rodillas, pies) y una leyenda indica si cada medida está dentro del rango en ese momento; cada error explica qué se ve, por qué importa (con fórmulas como «puede aumentar la carga sobre…», nunca como diagnóstico) y cómo corregirlo. Una prueba exige que la ejecución correcta cumpla todas sus marcas y que cada error incumpla exactamente las que declara. El contenido es biomecánica general redactada por un modelo, **no** copiado ni derivado de ningún canal o curso; los rangos son referencias orientativas de entrenamiento, no umbrales clínicos, y todo queda en borrador hasta que lo revise un profesional. Algunas guías muestran la versión a dos apoyos de un ejercicio unilateral (por ejemplo, el puente a una pierna) y la nivelación de la pelvis solo se explica con texto.
- **Cómo colocarte** (v0.4): en la figura animada de cada ejercicio, marcas numeradas en ámbar indican dónde van los rodillos y almohadillas de la máquina (rodillo sobre el empeine o el muslo, eje de giro a la altura de la rodilla, respaldo, banco, barra en la cadera) y un recuadro muestra el agarre (prono, supino o neutro, y a qué ancho). El texto de cada marca se muestra debajo. Son indicaciones orientativas y genéricas: cada máquina es distinta, y quedan como borrador hasta que las revise un profesional. Los dibujos de patrón (genéricos) no muestran marcas de ninguna máquina.
- **Reemplazar ejercicio** (v0.4): en cada ejercicio del día (botón «⇄ Reemplazar»), en el editor de rutina («Cambiar del catálogo») y en la sesión libre. Al abrir, la lista empieza por los más parecidos, con el motivo de cada uno («Mismos músculos principales: glúteo mayor», «Mismo patrón…», «Alternativa indicada en el catálogo», «Versión más fácil»); debajo, el resto del catálogo en el mismo orden y un buscador (nombre, músculo o patrón, sin acentos). El parecido es una regla, no una opinión: compara los músculos (los principales pesan más), el grupo muscular, el patrón de movimiento y lo que el catálogo ya indica (`src/domain/similitud.ts`). Un ejercicio de otro grupo muscular no pasa de «sin etiqueta» salvo que el catálogo lo enlace. Si registraste una molestia en las últimas dos semanas y el catálogo contraindica el ejercicio en esa zona, baja en la lista y lleva un aviso (una advertencia de las reglas, no un diagnóstico).
  - *Solo hoy* guarda el reemplazo en la sesión de esa fecha (`sesiones.sustituciones`) y no toca la rutina; *En la rutina* cambia la línea de todos los días de esa semana. Se conservan las series y repeticiones previstas (salvo que cambie la unidad entre repeticiones y segundos) y se borra la carga de referencia, que es de cada ejercicio.
  - Solo se reemplaza un ejercicio que aún no tiene series ese día: lo ya registrado no cambia de ejercicio. Los días futuros no se reemplazan (se edita la rutina). El progreso, las series previstas y el mapa de zonas usan el ejercicio que se hace ese día.

Semilla pendiente: batería de 8 tests y más reglas (el catálogo trae 15 y el plan prevé 20 a 30), más guías de técnica (faltan, por ejemplo, curls, tríceps, elevaciones de talones, face pull, hiperextensión y los ejercicios de estabilidad de core como bird dog o dead bug) y dibujo propio para los ejercicios que hoy usan el de su patrón o no tienen ninguno.

- **Patrones** (zona «Patrones», regla `pat-ejercicio-molestia`): para cada ejercicio y cada zona con molestias en las últimas 8 semanas, cada sesión con el ejercicio cuenta como una vez y su resultado es «molestia» (registro > 0 en la zona, o en una zona contenida en ella, en esa sesión o en las 48 h siguientes), «sin molestia» (solo registros a 0), «sin registro» (no se toma como 0) o «pendiente» (aún no pasaron 48 h). Es **posible contribuyente** con 4 o más sesiones, 3 o más con molestia, la mitad o más, y al menos 30 puntos más que tras las sesiones sin el ejercicio; con menos, **a vigilar**. Si el ejercicio no carga la zona ni una zona que contribuya a ella, o no hay sesiones con las que comparar, no pasa de «a vigilar». Cada patrón muestra la línea de tiempo de sesiones, su explicación con cifras, si la carga era mayor las veces con molestia, las subidas bruscas de carga, los ejercicios que van siempre en las mismas sesiones (no se pueden separar) y su confianza. No es una causa ni un diagnóstico. Los umbrales son iniciales y están pendientes de validación profesional (`src/domain/patrones.ts`).
- **Prehab por patrones**: para cada patrón, hasta tres entradas de activación y movilidad de la zona o de sus zonas contribuyentes (la mejor de cada tipo primero; nunca una que trabaje una zona en rojo), con antes de qué ejercicio hacerlas y qué días de la rutina toca. Se ven en «Patrones» y, en Prehab, en la tarjeta «Por tus patrones», que avisa si hoy toca ese ejercicio.

- **Recomendaciones personalizadas** (regla `rec-historial-personal`, `src/domain/recomendaciones.ts`): al reemplazar un ejercicio manda el parecido de siempre, y se ajusta un poco con tus registros de las últimas 8 semanas. Sube lo que ya haces (con tu última carga) y lo que se hace con equipo que ya usas; si el ejercicio que cambias es un patrón con una zona, sube lo que no la carga o la carga con 3 o más sesiones sin molestia, y baja lo que la carga sin ese historial; baja lo que en tus registros coincide con molestias. Cada ajuste se ve como motivo o aviso. Cada patrón muestra además hasta tres alternativas que cuidan la zona.

Pendiente: sustitución y movilidad con más reglas (5), grafo y consultas (6), hipótesis (8).

**Aviso:** los umbrales y ventanas del semáforo, las señales de alarma, las rutinas de prehab y las guías de técnica son un primer borrador generado por un modelo de lenguaje. Hasta que un profesional los revise, tómalos como orientación para ajustar el entrenamiento, no como indicación clínica.

## Contenido en borrador

Todo el contenido de la semilla está en estado `borrador`, con la fuente `por completar` y confianza `baja`. Fue redactado por un modelo de lenguaje (`generadoPorModelo: true`) con palabras propias y debe contrastarse con fuentes y revisarlo un profesional antes de pasar a `revisado`. La validación impide que un registro generado por un modelo salga de borrador sin pasar por esa revisión.

## Privacidad

Los datos son de salud. Se guardan primero en el navegador del dispositivo (IndexedDB) y, si inicias sesión, se sincronizan con tu proyecto de Supabase, donde cada fila solo la puede leer su dueña (seguridad por fila). El rol anónimo no tiene acceso a nada.

El repositorio es público: **no subas aquí tus exportaciones ni las notas de tus terapias**. La carpeta `personal/` está en `.gitignore` por eso. La URL y la clave *publishable* de Supabase que están en `src/sync/config.ts` son públicas por diseño; **nunca** pongas en el repo la clave `service_role` ni la contraseña de la base de datos.

## Base de datos y sincronización

- **Esquema:** `supabase/migrations/001_esquema_inicial.sql` (11 tablas, seguridad por fila y restricciones de trazabilidad en la base), `002_rutina_semanal.sql` (tabla `plan_dias`, `ejercicios.medida`, `sesiones.movilidad_ids` y el catálogo nuevo), `003_reemplazos_por_dia.sql` (`sesiones.sustituciones`, jsonb con los reemplazos de un día), `004_semaforo_y_prehab.sql` (`molestias.senales`, `movilidades.categoria` y la tabla `rutinas_prehab`, con la misma trazabilidad y seguridad por fila; solo añade columnas con valor por defecto, así que los clientes anteriores siguen funcionando) y `005_semilla_catalogo_v3.sql` (103 ejercicios, 59 entradas de prehab, 22 rutinas y 15 reglas). Es lo mismo que está aplicado en el proyecto (la 005 se subió en trozos, solo con lo nuevo o cambiado, y se comprobó fila por fila que el resultado coincide con la semilla). **Aplica las migraciones antes de desplegar una versión que las necesite**: las series tienen clave foránea al catálogo, así que un ejercicio nuevo debe existir primero en la nube.
- **La migración 005 se genera, no se escribe a mano:** tras editar `src/seed/*.json`, regenérala con `python3 tools/semilla_sql.py completo`. Las pruebas de `src/sync/migraciones.test.ts` fallan si la semilla y la 005 se desalinean, o si una lista cerrada de la app (`src/domain/listas.ts`) deja de coincidir con los `CHECK` de la base; además exigen que toda tabla nueva tenga seguridad por fila. Para comprobar la nube, `python3 tools/semilla_sql.py hashes` imprime una consulta (un resumen por tabla de cada fila del catálogo) y `agregados` imprime lo que debe devolver si la nube es idéntica a la semilla.
- **Catálogo** (zonas, ejercicios, movilidades, rutinas de prehab, reglas, tests, aristas): vive en la nube con `user_id` nulo, es de solo lectura para la app y se baja al dispositivo. Lo personal (`aplica_a = 'personal'`) solo es visible para su dueña.
- **Datos de la usuaria** (sesiones, series, molestias, resultados de tests, hipótesis, rutina semanal): se escriben primero en local; una cola de cambios los sube. Cada dispositivo guarda un cursor por tabla y baja solo lo nuevo. Los borrados viajan como marcas (`deleted_at`). Si dos dispositivos editan lo mismo, gana la última subida.
- **La rutina semanal** nace igual en todos los dispositivos (siete días con ids fijos, que no se suben) y solo viaja a la nube lo que edites. Por eso su clave en la nube es `(user_id, id)`.
- **Borrar todo** elimina de forma definitiva los datos de la nube y de este dispositivo; otros dispositivos conservan su copia local hasta que también borres ahí.
- **Sin conexión** todo funciona igual y se sube después.

### Puesta en marcha (una vez, en el panel de Supabase)

1. **Authentication → Users → Add user → Create new user:** tu correo y una contraseña, marcando «Auto Confirm User».
2. **Authentication → Sign In / Providers:** desactiva *Allow new users to sign up*, para que nadie más pueda crear cuentas.
3. **Authentication → URL Configuration:** pon como *Site URL* `https://<usuario>.github.io/MasterTrainerApp/`.
4. En la app: **Mis datos → Cuenta y sincronización → Iniciar sesión** con ese correo y contraseña.

La app no crea cuentas.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # pruebas (vitest)
npm run build    # compila a dist/
```

La app se compila con la ruta base `/MasterTrainerApp/`. Para otra ruta: `BASE_PATH=/ npm run build`.

## Despliegue en GitHub Pages

1. En el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Cada push a `main` ejecuta `.github/workflows/deploy.yml`: instala, corre las pruebas, compila y publica.
3. La app queda en `https://<usuario>.github.io/MasterTrainerApp/`.

Es una PWA: en el celular se puede instalar desde el menú del navegador («Añadir a la pantalla de inicio») y funciona sin conexión.

Con sesión iniciada, los datos se sincronizan entre dispositivos. Sin sesión, viven en cada navegador por separado; para pasarlos, usa **Mis datos → Descargar / Importar**.

## Estructura

```
src/domain/   tipos, listas cerradas, validación de trazabilidad, semáforo de seguridad y prehab (reglas como datos), dibujo de figuras (figura, ejecucion, anatomia), guías de técnica y alineación (alineacion, tecnica/) y similitud entre ejercicios
src/db/       esquema Dexie y operaciones (sesiones, series, molestias, semana, semáforo, exportar/importar)
src/seed/     contenido versionado (JSON) e importador
src/sync/     cliente de Supabase, cola de cambios y motor de sincronización; pruebas de las migraciones
src/ui/       pantallas (React): menú, semana, libre, historial, datos, análisis de molestias, prehab, reemplazar ejercicio; mapas de zonas y de músculos; figura animada y guías de alineación
supabase/     migraciones SQL del proyecto
tools/        atlas (regenerar las imágenes anatómicas) y semilla_sql.py (genera la migración del catálogo)
```
