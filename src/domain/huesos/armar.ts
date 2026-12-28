import type { Esqueleto, Vec } from '../figura';
import { trazo } from '../cuerpo/geometria';
import { REF, armarRig, type Hueso } from '../cuerpo/rig';
import { transformar } from '../cuerpo/armar';
import { PIERNA_LATERAL } from './lateral';
import type { PiezaHueso } from './tipos';

export interface FormaHueso { id: string; t: PiezaHueso['t']; d: string; g?: number; lejano: boolean; lado: 0 | 1; centro: Vec; /** Queda detrás o solo da contexto. */ tenue?: boolean }

const ABIERTAS = new Set<PiezaHueso['t']>(['linea', 'cartilago', 'ligamento', 'tendon']);

/**
 * La rótula no gira con el fémur ni con la tibia: resbala por la tróclea sujeta por el tendón, así que recorre algo más
 * de la mitad de la flexión de la rodilla.
 */
function deRotula(e: Esqueleto, i: 0 | 1): (p: Vec) => Vec {
  const cad = e.cadera[i], rod = e.piernas[i].articulacion, tob = e.piernas[i].extremo;
  const gm = Math.atan2(rod[1] - cad[1], rod[0] - cad[0]);
  let flex = Math.atan2(tob[1] - rod[1], tob[0] - rod[0]) - gm;
  while (flex > Math.PI) flex -= 2 * Math.PI;
  while (flex < -Math.PI) flex += 2 * Math.PI;
  const g = gm + Math.PI / 2 + flex * 0.58;
  const c = Math.cos(g), s = Math.sin(g);
  return ([x, y]) => { const dy = y + REF.muslo; return [rod[0] + x * c - dy * s, rod[1] + x * s + dy * c]; };
}

/** De la inserción de arriba (en el primer hueso) a la de abajo (en el segundo), con la curva leve que tiene en reposo. */
function recta(pz: PiezaHueso, T: (h: Hueso) => (p: Vec) => Vec): Vec[] {
  const [ha, hb] = pz.h as readonly [Hueso, Hueso, number, number];
  const q0 = pz.p[0], qn = pz.p[pz.p.length - 1];
  const a = T(ha)([q0[0], q0[1]]), b = T(hb)([qn[0], qn[1]]);
  const dx = qn[0] - q0[0], dy = qn[1] - q0[1];
  const l = Math.hypot(dx, dy) || 1;
  const wx = b[0] - a[0], wy = b[1] - a[1];
  const w = Math.hypot(wx, wy) || 1;
  return pz.p.map(([x, y]) => {
    const u = ((x - q0[0]) * dx + (y - q0[1]) * dy) / (l * l);
    const v = ((y - q0[1]) * dx - (x - q0[0]) * dy) / l;
    return [a[0] + wx * u - (wy / w) * v, a[1] + wy * u + (wx / w) * v];
  });
}

/** Los huesos y las partes blandas que se ven en la vista del esqueleto, ya colocados y en su orden de dibujo. */
export function armarHuesos(e: Esqueleto): FormaHueso[] {
  const rig = armarRig(e);
  const arte: PiezaHueso[] = PIERNA_LATERAL;
  const orden = (p: PiezaHueso) => (p.t === 'musculo' ? 0 : p.t === 'tendon' ? 1 : p.t === 'hueso' ? (p.encima ? 4 : 2) : p.t === 'linea' ? 3 : 5);
  const piezas = [...arte].sort((a, b) => orden(a) - orden(b));
  const r: FormaHueso[] = [];
  for (const lado of [1, 0] as const) {
    for (const pz of piezas) {
      const T = pz.h === 'rotula' ? deRotula(e, lado) : transformar(rig, pz.h, lado);
      const pts = pz.recto && Array.isArray(pz.h) ? recta(pz, (h) => transformar(rig, h, lado)) : pz.p.map((q) => T([q[0], q[1]]));
      const n = pts.length;
      r.push({
        id: pz.id, t: pz.t, lado, lejano: e.lejano[lado], g: pz.g,
        d: trazo(pts, pz.p.map((q) => q.length === 3), !ABIERTAS.has(pz.t), true),
        centro: [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n],
      });
    }
  }
  return r;
}
