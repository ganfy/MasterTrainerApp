# Master Trainer

App de entrenamiento, prehab y fisio basada en reglas. **Sin IA**: cada recomendación sale de reglas y estadística simple, y se puede explicar.

> Master Trainer es un apoyo para llevar el entrenamiento. No diagnostica ni trata, y no sustituye la atención médica ni fisioterapéutica.

## Estado (v0.1)

Hecho (pasos 1 a 3 del plan de implementación):

- Esquema de datos local (IndexedDB con Dexie): las 10 entidades de la especificación, más aristas del grafo.
- Semilla mínima versionada (`src/seed/*.json`): 3 zonas, 5 ejercicios, 2 tests y aristas de conocimiento, todas con metadatos de trazabilidad. La importación falla si a un registro le falta la fuente, el origen o el estado.
- Registro de sesiones: ejercicios, series (kg, reps, RPE, lado) y RPE global. Repetir la serie anterior cuesta un toque.
- Registro de molestias con listas cerradas. «Sin molestia» (el 0 explícito) cuesta un toque por ejercicio; el resto, tres pasos.
- Exportar, importar y borrar todos los datos. Descargo en el primer uso.

Pendiente: semáforo de seguridad (paso 4), sustitución y movilidad (5), grafo y consultas (6), patrones (7), hipótesis (8).

**Aviso:** el semáforo todavía no está activo. La app lo dice cuando se registra una molestia.

## Contenido en borrador

Todo el contenido de la semilla está en estado `borrador`, con la fuente `por completar` y confianza `baja`, hasta que se contraste con fuentes y lo revise un profesional. Las descripciones están escritas con palabras propias.

## Privacidad

Los datos son de salud. Se guardan **solo en el navegador del dispositivo** (IndexedDB); no hay servidor ni cuentas. El repositorio es público: **no subas aquí tus exportaciones ni las notas de tus terapias**. La carpeta `personal/` está en `.gitignore` por eso. La capa personal se importará desde la propia app y se queda en tu dispositivo.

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

Los datos viven en cada navegador por separado. Para pasarlos del celular a la laptop, usa **Mis datos → Descargar / Importar**.

## Estructura

```
src/domain/   tipos, listas cerradas y validación de trazabilidad
src/db/       esquema Dexie y operaciones (sesiones, series, molestias, exportar/importar)
src/seed/     contenido versionado (JSON) e importador
src/ui/       pantallas (React)
```
