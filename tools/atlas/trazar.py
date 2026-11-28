"""Convierte las etiquetas segmentadas en trazos SVG por músculo y zona.

Uso: python3 trazar.py <semillas.json> <carpeta_segmentacion> <mapa.json> <vista> <salida.json>

Las coordenadas de salida están en «unidades de sprite»: los píxeles de la lámina, con el origen en la
esquina del recorte de la vista (el sprite se dibuja a ese tamaño).
"""
import json
import sys
import numpy as np
import cv2
from skimage.measure import find_contours, approximate_polygon
from comun import VISTAS, ESCALA

semillas_json, carpeta, mapa_json, vista, salida = sys.argv[1:6]
cfg = json.load(open(semillas_json))
mapa = json.load(open(mapa_json))[vista]
x0, y0, x1, y1 = VISTAS[vista]
etq = np.load(f'{carpeta}/etiquetas.npy')
alto, ancho = etq.shape
nombres = list(cfg['etiquetas'].keys())
ids = {n: i + 1 for i, n in enumerate(nombres)}
eje = mapa['eje'] - x0  # en unidades de sprite

yy, xx = np.mgrid[0:alto, 0:ancho]
X = xx / ESCALA
Y = yy / ESCALA


def union(etiquetas):
    m = np.zeros(etq.shape, bool)
    for e in etiquetas:
        m |= etq == ids[e]
    return m


def componentes(m, minimo=40, maximo=None):
    """Componentes conexos de la máscara, de mayor a menor área (los `maximo` primeros)."""
    n, lab, stats, cent = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
    comp = [(stats[i, cv2.CC_STAT_AREA], lab == i, cent[i] / ESCALA) for i in range(1, n)
            if stats[i, cv2.CC_STAT_AREA] >= minimo * ESCALA * ESCALA / 9]
    comp.sort(key=lambda t: -t[0])
    return [(m_, c_) for _, m_, c_ in (comp[:maximo] if maximo else comp)]


def aplicar_reglas(capa, m):
    if 'reparto' in capa:
        # Se reparte el músculo a lo ancho respecto de su eje principal: la parte medial es la que mira al eje del cuerpo.
        r = capa['reparto']
        sal = np.zeros_like(m)
        for comp, c in componentes(m):
            pts = np.stack([X[comp], Y[comp]], axis=1)
            cen = pts.mean(axis=0)
            u, s_, vt = np.linalg.svd(pts - cen, full_matrices=False)
            eje_m = vt[0]
            perp = np.array([-eje_m[1], eje_m[0]])
            if perp[0] * (eje - cen[0]) < 0:
                perp = -perp  # apunta hacia el eje del cuerpo
            d = (pts - cen) @ perp
            lo, hi = d.min(), d.max()
            # `fraccion`: qué parte del ancho (medida desde el borde medial o desde el lateral) se queda
            sel = (d >= hi - r['fraccion'] * (hi - lo)) if r['parte'] == 'medial' else (d <= lo + r['fraccion'] * (hi - lo))
            tmp = np.zeros_like(m)
            idx = np.nonzero(comp)
            tmp[idx[0][sel], idx[1][sel]] = True
            sal |= tmp
        m = sal
    if capa.get('mitad') in ('inferior', 'superior'):
        sal = np.zeros_like(m)
        for comp, _ in componentes(m):
            ys = Y[comp]
            medio = (ys.min() + ys.max()) / 2
            sal |= comp & ((Y >= medio) if capa['mitad'] == 'inferior' else (Y <= medio))
        m = sal
    if 'corte_v' in capa:
        # Corte en V (más bajo hacia los lados de cada pierna): el vientre de los gemelos termina en el tendón.
        cv_ = capa['corte_v']
        ejes = np.array([e - x0 for e in cv_['ejes']])
        dist = np.min(np.abs(X[..., None] - ejes[None, None, :]), axis=2)
        limite = cv_['y'] - y0 + cv_['pendiente'] * dist
        m = m & ((Y <= limite) if cv_['parte'] == 'arriba' else (Y > limite))
    return m


AREA_MIN = 24  # unidades de sprite al cuadrado: lo más pequeño que se dibuja como isla (lo demás son restos de la segmentación)


def trazos(m, tolerancia=0.4, nombre=''):
    """Contornos suavizados de la máscara, como un solo trazo `d` (relleno par-impar) y su caja."""
    f = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.2)
    f = np.pad(f, 2)
    ds, xs, ys = [], [], []
    for c in find_contours(f, 0.5):
        pts = approximate_polygon(c, tolerancia * ESCALA)
        if len(pts) < 4:
            continue
        pts = [((p[1] - 2) / ESCALA, (p[0] - 2) / ESCALA) for p in pts]
        area = cv2.contourArea(np.array(pts, np.float32))
        if area < AREA_MIN:
            if area >= 3:
                print(f'  descartada isla de {area:.1f} u² en {nombre}')
            continue
        xs += [p[0] for p in pts]
        ys += [p[1] for p in pts]
        ds.append('M' + 'L'.join(f'{px:.1f},{py:.1f}' for px, py in pts[:-1]) + 'Z')
    if not ds:
        return None
    return ''.join(ds), [round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1)]


capas = []
for capa in mapa['capas']:
    m = aplicar_reglas(capa, union(capa['etiquetas']))
    t = trazos(m, nombre=capa['id'])
    if t is None:
        print('¡sin región!', capa['id'])
        continue
    capas.append({'id': capa['id'], 'musculo': capa['id'], 'd': t[0], 'caja': t[1]})

zonas = []
for z in mapa['zonas']:
    puntos = []
    if 'punto' in z:
        puntos = [[z['punto'][0] - x0, z['punto'][1] - y0]]
    elif 'puntos' in z:
        puntos = [[p[0] - x0, p[1] - y0] for p in z['puntos']]
    else:
        for comp, c in componentes(union([z['etiqueta']]), minimo=6, maximo=z.get('n', 2)):
            ys = Y[comp]
            xs = X[comp]
            px, py = float(c[0]), float(c[1])
            if z.get('ancla') == 'arriba':
                py = float(ys.min()) + 0.28 * float(ys.max() - ys.min())
            if z.get('ancla') == 'interior':
                px = float(xs.max() if c[0] < eje else xs.min())
            puntos.append([px, py])
    forma = ({'tipo': 'c', 'r': z['r']} if 'r' in z else {'tipo': 'e', 'rx': z['rx'], 'ry': z['ry']})
    zonas.append({'id': z['id'], 'puntos': [[round(p[0], 1), round(p[1], 1)] for p in puntos], **forma})

res = {'ancho': x1 - x0, 'alto': y1 - y0, 'capas': capas, 'zonas': zonas}
json.dump(res, open(salida, 'w'), ensure_ascii=False, separators=(',', ':'))
print(vista, len(capas), 'capas,', len(zonas), 'zonas,', sum(len(c['d']) for c in capas) // 1024, 'KB de trazos')
