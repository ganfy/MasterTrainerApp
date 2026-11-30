#!/usr/bin/env python3
"""Vectoriza el logo de Master Trainer (tools/logo/logo-fuente.png) en formas SVG separadas.

Cada músculo, cada arco del anillo y cada realce crema es una forma propia (componente conexo de su color), así la
animación de arranque los puede construir de arriba abajo, como la secuencia de la imagen original.

Uso, desde la raíz del repositorio:  python3 -I tools/logo/vectorizar.py
Escribe: tools/logo/logo.json (formas), public/icon.svg (icono estático) y el bloque entre las marcas
`<!-- LOGO:INICIO -->` y `<!-- LOGO:FIN -->` de index.html.
"""
import json, math, re, sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
FUENTE = RAIZ / 'tools/logo/logo-fuente.png'
CAJA = (260, 50, 760, 560)   # el logo principal dentro de la imagen (sin la paleta ni las variantes)
ESC = 4                      # se vectoriza a 4× para que los contornos salgan suaves
ANG_ESQUINA = 52             # giro (grados) a partir del cual un vértice es esquina
AREA_MIN = 60 * ESC * ESC / 4   # descarta motas

def cargar():
    im = Image.open(FUENTE).convert('RGB').crop(CAJA)
    w, h = im.size
    g = im.resize((w * ESC, h * ESC), Image.LANCZOS)
    return np.asarray(g).astype(np.float32), (w, h)

def mascaras(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(axis=2), a.min(axis=2)
    crema = (mn > 150)
    rojo = (r > 70) & ((r - np.maximum(g, b)) > 38) & ~crema
    return crema, rojo

def suavizar(m):
    f = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.2 * ESC / 4 * 1.6)
    return f > 0.5

def a_path(cnt, esc=ESC):
    pts = cv2.approxPolyDP(cnt.reshape(-1, 1, 2).astype(np.float32), 3.2, True).reshape(-1, 2).astype(float) / esc
    n = len(pts)
    if n < 3:
        return ''
    tg, esq = [], []
    for i in range(n):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        v1, v2 = p1 - p0, p2 - p1
        l1, l2 = np.hypot(*v1) or 1e-9, np.hypot(*v2) or 1e-9
        c = np.clip(np.dot(v1, v2) / (l1 * l2), -1, 1)
        esq.append(math.degrees(math.acos(c)) > ANG_ESQUINA)
        t = (p2 - p0)
        tg.append(t / (np.hypot(*t) or 1e-9))
    f = lambda p: f'{p[0]:.1f} {p[1]:.1f}'.replace('.0 ', ' ').replace('.0', '') if False else f'{p[0]:.1f},{p[1]:.1f}'
    d = f'M{f(pts[0])}'
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        L = np.hypot(*(b - a)) / 3
        c1 = a if esq[i] else a + tg[i] * L
        c2 = b if esq[(i + 1) % n] else b - tg[(i + 1) % n] * L
        if esq[i] and esq[(i + 1) % n]:
            d += f'L{f(b)}'
        else:
            d += f'C{f(c1)} {f(c2)} {f(b)}'
    return d + 'Z'

def hex_(c):
    return '#%02x%02x%02x' % tuple(int(round(v)) for v in c)

def formas(a, m, tipo):
    m = suavizar(m).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, connectivity=8)
    out = []
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < AREA_MIN:
            continue
        mk = (lab == k).astype(np.uint8)
        cs, jer = cv2.findContours(mk, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        d = ''.join(a_path(c[:, 0, :]) for c in cs if cv2.contourArea(c) > AREA_MIN / 3)
        if not d:
            continue
        ys, xs = np.nonzero(mk)
        px = a[ys, xs]
        lum = px.sum(axis=1)
        oscuros = lum <= np.percentile(lum, 65)
        orden = np.argsort(xs)
        q = max(1, len(orden) // 4)
        def media(ix):
            sel = px[ix][oscuros[ix]]
            return (sel if len(sel) else px[ix]).mean(axis=0)
        c0, c1 = media(orden[:q]), media(orden[-q:])
        x0, y0, x1, y1 = st[k, 0] / ESC, st[k, 1] / ESC, (st[k, 0] + st[k, 2]) / ESC, (st[k, 1] + st[k, 3]) / ESC
        out.append({'tipo': tipo, 'd': d, 'c0': hex_(c0), 'c1': hex_(c1), 'cm': hex_(px[oscuros].mean(axis=0)),
                    'caja': [round(x0, 1), round(y0, 1), round(x1, 1), round(y1, 1)],
                    'cy': round(float(cen[k][1]) / ESC, 1), 'cx': round(float(cen[k][0]) / ESC, 1), 'area': int(st[k, cv2.CC_STAT_AREA] / ESC / ESC)})
    return out

FONDO_ICONO = '#141114'

def casi_igual(a, b):
    return max(abs(int(a[i:i + 2], 16) - int(b[i:i + 2], 16)) for i in (1, 3, 5)) < 16

def relleno(f, i, pref):
    """Degradado horizontal entre los dos extremos del músculo; liso si apenas cambia de color."""
    return f['cm'] if casi_igual(f['c0'], f['c1']) else f'url(#{pref}{i})'

def degradados(fs, pref):
    return ''.join(
        f'<linearGradient id="{pref}{i}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="{f["c0"]}"/>'
        f'<stop offset="1" stop-color="{f["c1"]}"/></linearGradient>' for i, f in enumerate(fs) if not casi_igual(f['c0'], f['c1']))

def icono(d):
    fs = d['formas']
    cuerpo = ''.join(f'<path d="{f["d"]}" fill="{relleno(f, i, "i")}" fill-rule="evenodd"/>' for i, f in enumerate(fs))
    esc = 0.84
    tx, ty = (512 - d['w'] * esc) / 2, (512 - d['h'] * esc) / 2 - 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="104" fill="{FONDO_ICONO}"/>'
            f'<defs>{degradados(fs, "i")}</defs><g transform="translate({tx:.1f} {ty:.1f}) scale({esc})">{cuerpo}</g></svg>\n')

def arranque(d):
    """Logo del arranque: anillo (dos mitades que se revelan de arriba abajo) y una forma por músculo o realce.
    Cada forma lleva `--t`, su retraso en segundos, según la altura a la que está (se construye de arriba abajo)."""
    fs, H = d['formas'], d['h']
    t = lambda f, extra=0: round(0.12 + 1.15 * f['cy'] / H + extra, 2)
    def forma(i, f, clase, extra=0):
        return f'<path class="{clase}" style="--t:{t(f, extra)}" d="{f["d"]}" fill="{relleno(f, i, "lg")}" fill-rule="evenodd"/>'
    sup = ''.join(forma(i, f, 'lg-a') for i, f in enumerate(fs) if f['anillo'] and f['tipo'] == 'crema')
    inf = ''.join(forma(i, f, 'lg-a') for i, f in enumerate(fs) if f['anillo'] and f['tipo'] == 'rojo')
    mus = ''.join(forma(i, f, 'lg-m') for i, f in enumerate(fs) if not f['anillo'] and f['tipo'] == 'rojo')
    real = ''.join(forma(i, f, 'lg-r', 0.08) for i, f in enumerate(fs) if not f['anillo'] and f['tipo'] == 'crema')
    return (f'<svg class="arr-logo" viewBox="0 0 {d["w"]} {d["h"]}" role="img" aria-label="Master Trainer">'
            f'<defs>{degradados(fs, "lg")}</defs><g class="lg-sup">{sup}</g><g class="lg-inf">{inf}</g>'
            f'<g class="lg-cuerpo">{mus}{real}</g></svg>')

def escribir(d):
    (RAIZ / 'public/icon.svg').write_text(icono(d))
    ih = RAIZ / 'index.html'
    txt = ih.read_text()
    bloque = f'<!-- LOGO:INICIO -->\n    {arranque(d)}\n    <!-- LOGO:FIN -->'
    nuevo, n = re.subn(r'<!-- LOGO:INICIO -->.*?<!-- LOGO:FIN -->', lambda _: bloque, txt, flags=re.S)
    if n != 1:
        sys.exit('index.html no tiene las marcas <!-- LOGO:INICIO --> y <!-- LOGO:FIN -->')
    ih.write_text(nuevo)

def main():
    a, (w, h) = cargar()
    crema, rojo = mascaras(a)
    fs = formas(a, rojo, 'rojo') + formas(a, crema, 'crema')
    # El anillo: arcos grandes (crema arriba, carmesí abajo); el resto son músculos y realces.
    for f in fs:
        x0, y0, x1, y1 = f['caja']
        f['anillo'] = bool((x1 - x0 > 150 or y1 - y0 > 150) and f['area'] < 0.2 * w * h and (x0 < 0.2 * w or x1 > 0.8 * w))
    fs.sort(key=lambda f: (f['cy'], f['cx']))
    (RAIZ / 'tools/logo/logo.json').write_text(json.dumps({'w': w, 'h': h, 'formas': fs}, ensure_ascii=False, indent=1))
    escribir({'w': w, 'h': h, 'formas': fs})
    print(len(fs), 'formas', file=sys.stderr)

if __name__ == '__main__':
    main()
