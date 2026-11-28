# Del atlas muscular a los gráficos de la app

La app dibuja el cuerpo (de frente y de espalda) a partir de **una lámina de referencia** de un atlas muscular
(`lamina_referencia_atlas.png`, del paquete «atlas muscular extendido» que aportó la persona que desarrolla la app).
La lámina es una ilustración: **no es un escaneo ni una fuente clínica**, tiene algún error de dibujo
(por ejemplo, un grupo de músculos de la cara mal dibujado) y su propio LEEME avisa de que cada contorno debe revisarse
a mano antes de publicarlo. Por eso:

- todo lo derivado es **ilustrativo** y las regiones aproximadas se avisan en la app;
- no se dibujan los músculos de la cara;
- no hay región para los rotadores externos de cadera (la guía lo dice en vez de inventarla);
- el repositorio incluye los recortes de la lámina (`src/assets/atlas/*.webp`): si el atlas tiene condiciones de uso, hay que respetarlas.

## Qué se genera

| Resultado | Qué es |
|---|---|
| `src/assets/atlas/{frente,espalda}.webp` | el cuerpo en color, fondo transparente, al doble del tamaño lógico |
| `src/assets/atlas/{frente,espalda}-gris.webp` | el mismo cuerpo, en gris suave (base sobre la que se resalta) |
| `src/domain/atlas.json` | por vista: tamaño, un trazo SVG por músculo (con su caja) y las posiciones de las zonas |

En la app, un músculo resaltado recorta su región de la imagen en color (con su textura natural) y le suma un tinte;
las zonas (rodilla, hombro…) se dibujan como círculos o elipses sobre esas posiciones.

## Cómo se regenera

Necesita Python 3 con `numpy`, `pillow`, `opencv-python`, `scikit-image` y `scipy`. Desde esta carpeta
(`<atlas>` es donde se extrajo el paquete; no se extrae dentro del repositorio):

```bash
for v in frente espalda; do
  python3 segmentar.py <atlas>/lamina_referencia_atlas.png semillas_$v.json $v /tmp/seg_$v   # segmenta con semillas puestas a mano
  python3 trazar.py semillas_$v.json /tmp/seg_$v mapa.json $v /tmp/atlas_$v.json              # contornos, zonas y reglas de reparto
done
python3 exportar.py <atlas>/lamina_referencia_atlas.png /tmp ../../src/assets/atlas ../../src/domain/atlas.json
```

- `semillas_*.json`: trazos puestos a mano sobre la lámina (una etiqueta por región visible) para el *random walker*.
- `mapa.json`: qué etiquetas forman cada músculo y qué reglas se aplican (reparto del deltoides en haces, corte del gemelo y el sóleo, etc.).
- `comun.py`: recortes de cada vista, escala y máscara del cuerpo.
