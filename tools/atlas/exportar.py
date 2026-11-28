"""Genera lo que usa la app a partir de la lámina del atlas: los sprites del cuerpo (WebP, color y gris,
con fondo transparente) y `atlas.json` con los trazos de los músculos y las zonas.

Uso: python3 exportar.py <lamina.png> <carpeta_jsons> <carpeta_sprites> <atlas.json>
  <carpeta_jsons>: donde `trazar.py` dejó atlas_frente.json y atlas_espalda.json
"""
import json
import sys
import numpy as np
from PIL import Image
from comun import cargar, silueta, alfa_suave

lamina, jsons, sprites, salida = sys.argv[1:5]
VISTAS_APP = ('frente', 'espalda')

for vista in VISTAS_APP:
    rgb = cargar(lamina, vista)
    a = alfa_suave(silueta(rgb))
    # Quita el halo blanco del borde: el color sale de mezclar el original con blanco según el alfa.
    af = np.maximum(a, 1e-3)[..., None]
    color = np.clip((rgb - (1 - af) * 255.0) / af, 0, 255)
    color = np.where(a[..., None] > 0.98, rgb, color)
    # Gris: más claro y plano, para que lo resaltado destaque.
    lum = 0.299 * color[..., 0] + 0.587 * color[..., 1] + 0.114 * color[..., 2]
    gris = 255.0 - (255.0 - lum) * 0.68
    gris = np.stack([gris, gris, gris], axis=2)
    for nombre, img in (('', color), ('-gris', gris)):
        rgba = np.dstack([img, a * 255.0]).astype(np.uint8)
        im = Image.fromarray(rgba, 'RGBA')
        im = im.resize((im.width * 2 // 3, im.height * 2 // 3), Image.LANCZOS)  # sprites al doble del tamaño lógico
        im.save(f'{sprites}/{vista}{nombre}.webp', 'WEBP', quality=82, method=6)

datos = {v: json.load(open(f'{jsons}/atlas_{v}.json')) for v in VISTAS_APP}
json.dump(datos, open(salida, 'w'), ensure_ascii=False, separators=(',', ':'))
print('listo:', ', '.join(f'{v} {d["ancho"]}x{d["alto"]}, {len(d["capas"])} capas' for v, d in datos.items()))
