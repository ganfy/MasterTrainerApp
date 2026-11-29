#!/usr/bin/env python3
"""Recorta las piezas del muñeco y las ilustraciones de las láminas de referencia (tools/laminas/*.webp).

Uso, desde la raíz del repositorio: python3 -I tools/laminas/piezas.py

- Piezas (src/assets/piezas/*.webp + src/domain/piezas.json): cada pieza modular (tronco, brazo, muslo…) con el fondo
  transparente, sin los puntos verdes de las articulaciones y con esos puntos guardados como anclajes (en píxeles de la
  pieza). La app coloca cada pieza haciendo coincidir sus anclajes con las articulaciones del esqueleto.
- Ilustraciones (src/assets/laminas/*.webp): los paneles de la prensa en primera persona y los agarres, recortados tal
  cual (los agarres, sin fondo).

Las láminas las aportó la persona que desarrolla la app. Son ilustraciones de referencia, con imprecisiones
anatómicas: se usan por su apariencia, no como fuente anatómica.
"""
import json
import pathlib
from collections import deque

import numpy as np
from PIL import Image

RAIZ = pathlib.Path(__file__).resolve().parents[2]
LAM = RAIZ / 'tools' / 'laminas'
SAL_P = RAIZ / 'src' / 'assets' / 'piezas'
SAL_L = RAIZ / 'src' / 'assets' / 'laminas'

# nombre: (lámina, caja [x0, y0, x1, y1] en la lámina, anclajes en coordenadas de la lámina, espejo)
PIEZAS = {
    'torso-frente': ('piezas', (616, 66, 723, 234), {'cuello': (669.7, 76.2), 'hombroI': (622.7, 109.6), 'hombroD': (716.9, 110.0), 'base': (668.9, 227.3)}, False),
    'torso-espalda': ('piezas', (740, 66, 849, 234), {'cuello': (794.1, 73.9), 'hombroI': (747.2, 110.2), 'hombroD': (842.5, 110.5), 'base': (794.1, 227.4)}, False),
    'torso-lado': ('piezas', (872, 66, 941, 234), {'cuello': (913.2, 75.8), 'hombro': (893.0, 101.5), 'cadera': (904.9, 225.4)}, False),
    # Cadera de frente: la parte baja del tronco (bajo abdomen, ingle), para unir los muslos en las vistas de pierna.
    'cadera-frente': ('piezas', (616, 176, 723, 234), {'ombligo': (668.9, 190.0), 'base': (668.9, 227.3)}, False),
    'cabeza-frente': ('piezas', (1073, 63, 1134, 145), {'arriba': (1103.5, 65.0), 'centro': (1103.5, 101.0), 'barbilla': (1103.5, 142.5)}, False),
    'cuello-frente': ('piezas', (1077, 164, 1130, 217), {'arriba': (1103.2, 174.4), 'base': (1103.5, 212.0)}, False),
    'cabeza-perfil': ('piezas', (213, 61, 279, 128), {'cabeza': (243.0, 88.0), 'cuello': (240.0, 127.0)}, False),
    'puno': ('piezas', (1462, 317, 1496, 357), {'muneca': (1479.0, 354.0), 'nudillos': (1479.0, 321.0)}, False),
    'muslo-izq': ('piezas', (643, 424, 712, 559), {'cadera': (682.1, 435.1), 'rodilla': (673.9, 547.8)}, False),
    'muslo-der': ('piezas', (744, 424, 815, 559), {'cadera': (776.6, 435.4), 'rodilla': (783.2, 548.2)}, False),
    'pantorrilla-izq': ('piezas', (882, 428, 935, 559), {'rodilla': (908.7, 438.3), 'tobillo': (907.4, 548.7)}, False),
    'pantorrilla-der': ('piezas', (982, 428, 1035, 559), {'rodilla': (1008.0, 438.0), 'tobillo': (1010.1, 548.5)}, False),
    'pie-arriba': ('piezas', (1346, 448, 1393, 559), {'punta': (1369.5, 452.0), 'tobillo': (1369.5, 548.0)}, False),
}

PARTIR: dict = {}

# Una figura entera que se parte en varias piezas por filas, con casquetes redondeados en las articulaciones:
# la pierna de perfil (tren inferior de la lámina de anatomía), sin brazos encima.
# (lámina, caja, articulaciones en la lámina, piezas: nombre → (fila desde, fila hasta, casquetes, anclajes))
FIGURAS = {
    'pierna-perfil': ('anatomia', (130, 466, 200, 712),
                      {'cadera': (163.3, 499.3), 'rodilla': (159.0, 588.0), 'tobillo': (152.7, 686.0), 'talon': (141.7, 703.0), 'punta': (195.0, 702.0)},
                      {'muslo-perfil': (None, 'rodilla', [('rodilla', 17)], ('cadera', 'rodilla')),
                       'pantorrilla-perfil': ('rodilla', 'tobillo', [('rodilla', 17), ('tobillo', 9)], ('rodilla', 'tobillo')),
                       'pie-perfil': (676.0, None, [], ('tobillo', 'talon', 'punta'))}),
    # Brazos completos de la lámina de anatomía (de frente, de lado y de espaldas): brazo, antebrazo y mano.
    'brazo-frente': ('anatomia', (500, 52, 580, 378),
                     {'hombro': (537.6, 63.9), 'codo': (539.0, 177.4), 'muneca': (541.7, 287.9), 'dedos': (541.0, 368.0)},
                     {'brazo-frente': (None, 'codo', [('codo', 14)], ('hombro', 'codo')),
                      'antebrazo-frente': ('codo', 'muneca', [('codo', 14), ('muneca', 9)], ('codo', 'muneca')),
                      'mano-frente': ('muneca', None, [('muneca', 9)], ('muneca', 'dedos'))}),
    'brazo-lado': ('anatomia', (598, 46, 650, 378),
                   {'hombro': (624.7, 59.8), 'codo': (617.1, 165.8), 'muneca': (623.0, 288.6), 'dedos': (622.0, 370.0)},
                   {'brazo-lado': (None, 'codo', [('codo', 13)], ('hombro', 'codo')),
                    'antebrazo-lado': ('codo', 'muneca', [('codo', 13), ('muneca', 8)], ('codo', 'muneca')),
                    'mano-lado': ('muneca', None, [('muneca', 8)], ('muneca', 'dedos'))}),
    'brazo-atras': ('anatomia', (670, 50, 726, 378),
                    {'hombro': (698.5, 62.0), 'codo': (698.6, 163.8), 'muneca': (700.3, 288.3), 'dedos': (700.0, 370.0)},
                    {'brazo-atras': (None, 'codo', [('codo', 14)], ('hombro', 'codo')),
                     'antebrazo-atras': ('codo', 'muneca', [('codo', 14), ('muneca', 9)], ('codo', 'muneca')),
                     'mano-atras': ('muneca', None, [('muneca', 9)], ('muneca', 'dedos'))}),
    # Pie visto de frente (para las figuras de frente; el tobillo arriba y la punta abajo).
    'pie-frente': ('anatomia', (592, 631, 640, 708), {'tobillo': (616.0, 642.0), 'punta': (616.0, 704.0)},
                   {'pie-frente': (None, None, [], ('tobillo', 'punta'))}),
}

# Ilustraciones: nombre: (lámina, caja, sin fondo)
LAMINAS = {
    'prensa-bajos': ('prensa', (20, 100, 221, 309), False),
    'prensa-medio': ('prensa', (229, 100, 429, 309), False),
    'prensa-altos': ('prensa', (437, 100, 639, 309), False),
    'prensa-estrecho': ('prensa', (656, 100, 851, 309), False),
    'prensa-ancho': ('prensa', (861, 100, 1057, 309), False),
    'prensa-valgo': ('prensa', (219, 368, 382, 596), False),
    'prensa-correcta': ('prensa', (20, 368, 210, 596), False),
    'agarre-prono': ('anatomia', (1219, 60, 1354, 148), True),
    'agarre-supino': ('anatomia', (1368, 58, 1519, 148), True),
    'agarre-neutro': ('anatomia', (1219, 197, 1354, 283), True),
}


def sin_fondo(a: np.ndarray, tol: int = 18) -> np.ndarray:
    """Alfa: transparente lo conectado al borde con el color del fondo; borde suavizado 1 px."""
    h, w, _ = a.shape
    borde = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    fondo = np.median(borde, axis=0)
    cerca = np.abs(a.astype(int) - fondo).max(axis=2) <= tol
    visto = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if cerca[y, x] and not visto[y, x]:
                visto[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if cerca[y, x] and not visto[y, x]:
                visto[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and cerca[ny, nx] and not visto[ny, nx]:
                visto[ny, nx] = True; q.append((ny, nx))
    alfa = (~visto).astype(float)
    # Fuera el halo claro del borde (1 px) y suavizado: media 3×3.
    p = np.pad(alfa, 1, mode='edge')
    erosion = np.min([p[dy:dy + h, dx:dx + w] for dy in range(3) for dx in range(3)], axis=0)
    p = np.pad(erosion, 1, mode='edge')
    suave = sum(p[dy:dy + h, dx:dx + w] for dy in range(3) for dx in range(3)) / 9
    return np.minimum(np.maximum(erosion, suave * 0.9), 1).clip(0, 1)


def sin_puntos_verdes(a: np.ndarray, alfa: np.ndarray) -> np.ndarray:
    """Rellena los puntos verdes de las articulaciones con el color de alrededor."""
    a = a.astype(float).copy()
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # Verdes y turquesas (según la lámina): verde y azul por encima del rojo.
    verde = (g > r + 14) & ((g > b + 2) | (b > r + 14)) & (alfa > 0.5)
    # Un poco más amplio: el halo blanco del punto.
    p = np.pad(verde, 2)
    ancho = np.zeros_like(verde)
    for dy in range(5):
        for dx in range(5):
            ancho |= p[dy:dy + verde.shape[0], dx:dx + verde.shape[1]]
    pend = ancho & (alfa > 0.5)
    for _ in range(12):
        if not pend.any():
            break
        ys, xs = np.nonzero(pend)
        nuevo = pend.copy()
        for y, x in zip(ys, xs):
            y0, y1, x0, x1 = max(0, y - 2), y + 3, max(0, x - 2), x + 3
            m = (~pend[y0:y1, x0:x1]) & (alfa[y0:y1, x0:x1] > 0.5)
            if m.sum() >= 3:
                a[y, x] = a[y0:y1, x0:x1][m].mean(axis=0)
                nuevo[y, x] = False
        pend = nuevo
    return a


def main() -> None:
    SAL_P.mkdir(parents=True, exist_ok=True)
    SAL_L.mkdir(parents=True, exist_ok=True)
    fuentes = {n: np.asarray(Image.open(LAM / f'{n}.webp').convert('RGB')) for n in ('piezas', 'anatomia', 'prensa')}
    datos = {}
    for nombre, (lam, (x0, y0, x1, y1), anclas, espejo) in PIEZAS.items():
        a = fuentes[lam][y0:y1, x0:x1]
        alfa = sin_fondo(a)
        a = sin_puntos_verdes(a, alfa)
        rgba = np.dstack([a, alfa * 255]).clip(0, 255).astype(np.uint8)
        img = Image.fromarray(rgba, 'RGBA')
        loc = {k: [round(x - x0, 1), round(y - y0, 1)] for k, (x, y) in anclas.items()}
        if espejo:
            img = img.transpose(Image.FLIP_LEFT_RIGHT)
            loc = {k: [round((x1 - x0) - v[0], 1), v[1]] for k, v in loc.items()}
        if nombre in PARTIR:
            art, fila, (a0, a1), (n0, n1) = PARTIR[nombre]
            arr = np.asarray(img).astype(float)
            al = arr[..., 3] > 128
            xs = np.nonzero(al[fila])[0]
            cx, ancho = (xs.min() + xs.max()) / 2, xs.max() - xs.min()
            # Los ejes van por el centro de la silueta (los puntos de la lámina están en el borde del hueso).
            def centro(y: int) -> list:
                f = np.nonzero(al[y])[0]
                return [round(float((f.min() + f.max()) / 2), 1), float(y)]
            filas = np.nonzero(al.any(axis=1))[0]
            loc = {a0: centro(int(filas.min()) + 12), a1: centro(int(filas.max()) - 12)}
            r = ancho * 0.55
            yy, xx = np.mgrid[0:arr.shape[0], 0:arr.shape[1]]
            disco = (xx - cx) ** 2 + (yy - fila) ** 2 <= r * r
            for nn, mitad, anc in ((n0, yy <= fila, {a0: loc[a0], art: [round(cx, 1), fila]}), (n1, yy >= fila, {art: [round(cx, 1), fila], a1: loc[a1]})):
                parte = arr.copy()
                parte[..., 3] *= (mitad | disco)
                ys = np.nonzero(parte[..., 3].max(axis=1) > 0)[0]
                y_0, y_1 = int(ys.min()), int(ys.max()) + 1
                recorte = Image.fromarray(parte[y_0:y_1].clip(0, 255).astype(np.uint8), 'RGBA')
                recorte.save(SAL_P / f'{nn}.webp', 'WEBP', quality=92, method=6)
                datos[nn] = {'w': recorte.width, 'h': recorte.height, 'anclas': {k: [v[0], round(v[1] - y_0, 1)] for k, v in anc.items()}}
            continue
        if nombre == 'cadera-frente':
            # El borde de arriba es un corte: se difumina para que no se vea la línea.
            arr = np.asarray(img).astype(float)
            rampa = np.clip(np.arange(arr.shape[0]) / 12.0, 0, 1)[:, None]
            arr[..., 3] *= rampa
            img = Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGBA')
        img.save(SAL_P / f'{nombre}.webp', 'WEBP', quality=92, method=6)
        datos[nombre] = {'w': x1 - x0, 'h': y1 - y0, 'anclas': loc}
    for (lam, (x0, y0, x1, y1), arts, partes) in FIGURAS.values():
        a = fuentes[lam][y0:y1, x0:x1]
        alfa = sin_fondo(a)
        a = sin_puntos_verdes(a, alfa)
        loc = {k: (x - x0, y - y0) for k, (x, y) in arts.items()}
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        fila = lambda v: (loc[v][1] if isinstance(v, str) else v - y0) if v is not None else None
        for nombre, (desde, hasta, casquetes, anclas) in partes.items():
            f0, f1 = fila(desde), fila(hasta)
            dentro = np.ones_like(alfa, bool)
            if f0 is not None: dentro &= yy >= f0
            if f1 is not None: dentro &= yy <= f1
            for (art, r) in casquetes:
                cx, cy = loc[art]
                dentro |= (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
            al = alfa * dentro
            ys = np.nonzero(al.max(axis=1) > 0)[0]
            q0, q1 = int(ys.min()), int(ys.max()) + 1
            rgba = np.dstack([a, al * 255])[q0:q1].clip(0, 255).astype(np.uint8)
            img = Image.fromarray(rgba, 'RGBA')
            img.save(SAL_P / f'{nombre}.webp', 'WEBP', quality=92, method=6)
            datos[nombre] = {'w': img.width, 'h': img.height, 'anclas': {k: [round(loc[k][0], 1), round(min(max(loc[k][1] - q0, 0.0), img.height), 1)] for k in anclas}}
    (RAIZ / 'src' / 'domain' / 'piezas.json').write_text(json.dumps(datos, ensure_ascii=False, indent=1) + '\n')
    for nombre, (lam, (x0, y0, x1, y1), quitar) in LAMINAS.items():
        a = fuentes[lam][y0:y1, x0:x1]
        if quitar:
            alfa = sin_fondo(a)
            img = Image.fromarray(np.dstack([a, alfa * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
        else:
            img = Image.fromarray(a, 'RGB')
        img.save(SAL_L / f'{nombre}.webp', 'WEBP', quality=86, method=6)
    print(f'{len(datos)} piezas y {len(LAMINAS)} ilustraciones')


if __name__ == '__main__':
    main()
