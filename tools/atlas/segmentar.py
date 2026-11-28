"""Segmenta los músculos de una vista a partir de puntos semilla (andamio de «caminante aleatorio»).

Uso: python3 segmentar.py <lamina.png> <semillas.json> <vista> <carpeta_salida>

Las semillas están en coordenadas de la lámina. Cada etiqueta tiene una lista de trazos; un trazo es una
lista de puntos [x, y] unidos por líneas. Con `"espejo": X` (en la raíz) se reflejan los trazos de las
etiquetas marcadas `"par": true` respecto al eje x = X (o a un eje propio de la etiqueta con `"eje"`).
Escribe: etiquetas.npy (mapa de etiquetas), qa.png (revisión visual) y mascaras/<etiqueta>.png.
"""
import json
import sys
import os
import numpy as np
import cv2
from skimage.segmentation import random_walker
from skimage import color as skcolor
from comun import VISTAS, ESCALA, cargar, silueta

png, semillas_json, vista, salida = sys.argv[1:5]
os.makedirs(f'{salida}/mascaras', exist_ok=True)
cfg = json.load(open(semillas_json))
x0, y0, _, _ = VISTAS[vista]
rgb = cargar(png, vista)
cuerpo = silueta(rgb)
alto, ancho = cuerpo.shape

# --- etiquetas y trazos (con reflejo) ---
nombres = list(cfg['etiquetas'].keys())
ids = {n: i + 1 for i, n in enumerate(nombres)}
marcas = np.zeros((alto, ancho), np.uint8)
eje_global = cfg.get('espejo')
for n, e in cfg['etiquetas'].items():
    trazos = [list(map(list, t)) for t in e['trazos']]
    if e.get('par') and (e.get('eje') or eje_global) is not None:
        eje = e.get('eje', eje_global)
        trazos += [[[2 * eje - p[0], p[1]] for p in t] for t in trazos]
    grosor = int(round(e.get('grosor', 1.6) * ESCALA))
    for t in trazos:
        pts = np.array([[(p[0] - x0) * ESCALA, (p[1] - y0) * ESCALA] for p in t], np.int32).reshape(-1, 1, 2)
        if len(pts) == 1:
            cv2.circle(marcas, tuple(pts[0, 0]), grosor, ids[n], -1)
        else:
            cv2.polylines(marcas, [pts], False, ids[n], grosor)

# Las semillas fuera del cuerpo no valen; fuera del cuerpo los píxeles quedan inactivos.
marcas[cuerpo == 0] = 0
datos = marcas.astype(np.int32)
datos[cuerpo == 0] = -1

# --- características: color Lab suavizado un poco ---
lab = skcolor.rgb2lab(np.clip(rgb, 0, 255).astype(np.uint8))
lab = cv2.GaussianBlur(lab.astype(np.float32), (0, 0), 0.8)
beta = cfg.get('beta', 160)
etq = random_walker(lab, datos, beta=beta, mode='cg_j', tol=1e-3, channel_axis=-1)
etq = np.where(cuerpo == 1, etq, 0).astype(np.int32)
np.save(f'{salida}/etiquetas.npy', etq)

# --- revisión visual: colores por etiqueta sobre la imagen gris ---
rng = np.random.RandomState(7)
paleta = rng.randint(40, 255, (len(nombres) + 1, 3))
vis = np.clip(rgb, 0, 255).astype(np.uint8).copy()
tinte = paleta[etq]
vis = (0.45 * vis + 0.55 * tinte).astype(np.uint8)
# contorno de cada región en negro
for i in range(1, len(nombres) + 1):
    m = (etq == i).astype(np.uint8)
    cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(vis, cont, -1, (0, 0, 0), 1)
    if m.sum() > 0:
        ys, xs = np.nonzero(m)
        cv2.putText(vis, str(i), (int(xs.mean()) - 6, int(ys.mean()) + 4), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 0, 0), 1, cv2.LINE_AA)
cv2.imwrite(f'{salida}/qa.png', cv2.cvtColor(vis, cv2.COLOR_RGB2BGR))
with open(f'{salida}/leyenda.txt', 'w') as f:
    for n in nombres:
        f.write(f'{ids[n]:3d} {n}  ({int((etq == ids[n]).sum() / ESCALA / ESCALA)} px²)\n')
print('listo', len(nombres), 'etiquetas')
