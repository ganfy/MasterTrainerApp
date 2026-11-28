"""Utilidades comunes para preparar el atlas muscular (lámina de referencia).

La lámina es una ilustración de referencia aportada por la usuaria (`atlas_muscular_extendido.zip`),
no un escaneo ni una fuente clínica. Todo lo que sale de aquí es un borrador visual.
"""
import numpy as np
import cv2
from PIL import Image

# Caja de cada vista en la lámina (x0, y0, x1, y1), con un margen para manos y pies.
VISTAS = {
    'frente': (24, 42, 244, 504),
    'espalda': (426, 42, 628, 504),
    'lateral': (290, 42, 394, 504),
}
ESCALA = 3  # los sprites y la segmentación se calculan al triple de la lámina


def cargar(png: str, vista: str, escala: int = ESCALA) -> np.ndarray:
    """Recorte RGB de la vista, reescalado con Lanczos."""
    x0, y0, x1, y1 = VISTAS[vista]
    im = Image.open(png).convert('RGB').crop((x0, y0, x1, y1))
    im = im.resize((im.width * escala, im.height * escala), Image.LANCZOS)
    return np.asarray(im).astype(np.float32)


def silueta(rgb: np.ndarray) -> np.ndarray:
    """Máscara sólida del cuerpo (sin huecos) a partir de lo que no es blanco."""
    dist = 255.0 - rgb.min(axis=2)
    m = (dist > 22).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    # Rellena los huecos (tendones claros, mallas entre dedos) y quita motas sueltas.
    cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    sol = np.zeros_like(m)
    for c in cont:
        if cv2.contourArea(c) > 60 * ESCALA * ESCALA:
            cv2.drawContours(sol, [c], -1, 1, thickness=cv2.FILLED)
    return sol


def alfa_suave(sol: np.ndarray) -> np.ndarray:
    a = cv2.GaussianBlur(sol.astype(np.float32), (0, 0), 0.9)
    return np.clip(a * 1.15 - 0.075, 0, 1)
