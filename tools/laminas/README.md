# Láminas de referencia → piezas del muñeco

Las tres láminas (`piezas.webp`, `anatomia.webp`, `prensa.webp`) las aportó la persona que desarrolla la app como
referencia visual. Son ilustraciones con imprecisiones anatómicas y biomecánicas: se usan por su apariencia, no como
fuente anatómica. Si tienen condiciones de uso, hay que respetarlas.

`piezas.py` genera, desde la raíz del repositorio:

```bash
python3 -I tools/laminas/piezas.py
```

| Resultado | Qué es |
|---|---|
| `src/assets/piezas/*.webp` | piezas del muñeco: tronco de frente, de espalda y de lado, cadera de frente (la parte baja del tronco), cabeza de frente y de perfil, cuello, puño, muslo y pantorrilla de frente, pie de frente y desde arriba; de la lámina de anatomía, brazo, antebrazo y mano de frente, de lado y de espaldas, y la pierna de perfil (muslo con glúteo, pantorrilla y pie). Sin fondo y sin los puntos de las articulaciones |
| `src/domain/piezas.json` | por pieza: tamaño y anclajes (articulaciones) en píxeles de la pieza |
| `src/assets/laminas/*.webp` | ilustraciones tal cual: la prensa en primera persona por colocación (y con valgo) y las manos en agarre prono, supino y neutro |

Los anclajes salen de los puntos verdes de la lámina; el brazo de la lámina es el brazo entero, así que se parte por el
codo (la fila más estrecha) y cada mitad lleva un casquete redondeado para que la articulación se doble sin cortes.
La pierna de perfil y los brazos salen de figuras enteras (`FIGURAS`), partidas por filas en sus articulaciones (cadera, rodilla, tobillo; hombro, codo, muñeca), con casquetes redondeados. El ancho real de cada pieza (para que todas tengan la misma escala) está en `ANCHO_CM`, en `src/domain/piezas.ts`. Las cajas y los anclajes están en `PIEZAS`, `PARTIR`, `FIGURAS` y `LAMINAS`; si cambian las láminas, hay que revisarlos.
