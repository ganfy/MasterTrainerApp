import { calcular, type Pose, type Vec } from '../domain/figura';
import { proyector, type Camara, type V3 } from '../domain/primeraPersona';
import { resolverBrazo, v3, type CuadroSup, type Implemento } from '../domain/superior3d';
import { CuerpoVectorial } from './CuerpoVectorial';
import type { Resaltados } from './Figura';

const n1 = (n: number) => Math.round(n * 10) / 10;

/** Medio ancho del puño (cm): donde la mano rodea la barra o el mango, lo que se ve es la mano. */
const PUNO = 3.8;

/** Lo que se agarra, proyectado en el plano del dibujo (cm, y hacia arriba). `manos`: centros de los puños ya colocados. */
function Pieza({ im, P, hondo, manos }: { im: Implemento; P: (q: V3) => Vec; hondo: (q: V3) => number; manos: Vec[] }) {
  const linea = (a: Vec, b: Vec, clase: string, w: number, k = 0) => <line key={k} x1={n1(a[0])} y1={n1(-a[1])} x2={n1(b[0])} y2={n1(-b[1])} className={clase} strokeWidth={w} strokeLinecap={clase === 'fig-cable' ? 'round' : 'butt'} />;
  /** Una barra con huecos donde la tapan los puños. */
  const conHuecos = (a: Vec, b: Vec, w: number) => {
    const d: Vec = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1;
    const cortes = manos.map((m) => {
      const t = ((m[0] - a[0]) * d[0] + (m[1] - a[1]) * d[1]) / l, lejos = Math.abs((m[0] - a[0]) * d[1] - (m[1] - a[1]) * d[0]) / l;
      return lejos < 4 ? [t - PUNO, t + PUNO] : [0, 0];
    }).filter(([x, y]) => y > x).sort((x, y) => x[0] - y[0]);
    const tramos: Array<[number, number]> = [];
    let x = 0;
    for (const [c0, c1] of cortes) { if (c0 > x) tramos.push([x, Math.min(c0, l)]); x = Math.max(x, c1); }
    if (x < l) tramos.push([x, l]);
    const en = (t: number): Vec => [a[0] + (d[0] * t) / l, a[1] + (d[1] * t) / l];
    return <g>{tramos.map(([p, q], i) => linea(en(p), en(q), 'fig-barra', w, i))}</g>;
  };
  if (im.t === 'cable') return linea(P(im.de), P(im.a), 'fig-cable', 1.6);
  if (im.t === 'barra') return im.cuerda ? linea(P(im.de), P(im.a), 'mn-cuerda', 2.4) : conHuecos(P(im.de), P(im.a), 2 * (im.r ?? 1.4));
  const u = v3.uni(im.eje), medio = im.t === 'asa' ? (im.largo ?? 11) / 2 + 1 : 9.5;
  const a = P(v3.sum(im.centro, v3.esc(u, medio))), b = P(v3.sum(im.centro, v3.esc(u, -medio))), c = P(im.centro);
  const largo = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (im.t === 'asa') return largo < medio * 0.7 ? <circle cx={n1(c[0])} cy={n1(-c[1])} r={1.9} className="fig-acero" /> : conHuecos(a, b, 3);
  // Mancuerna: dos cabezales; cuanto más de punta se mira, más redondos se ven.
  const g = (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI;
  const rx = n1(Math.max(2.4, 5.6 * Math.sqrt(Math.max(0, 1 - (largo / (2 * medio)) ** 2))));
  const cabezal = (p: Vec, k: number) => <ellipse key={k} cx={n1(p[0])} cy={n1(-p[1])} rx={rx} ry={5.6} transform={`rotate(${n1(-g)} ${n1(p[0])} ${n1(-p[1])})`} className="fig-hierro" />;
  return <g>{conHuecos(a, b, 2.6)}{(hondo(v3.sum(im.centro, u)) > hondo(im.centro) ? [a, b] : [b, a]).map(cabezal)}</g>;
}

/**
 * El tren superior de las vistas de agarre, con el mismo cuerpo que el resto de dibujos: se toman hombros, codos y muñecas de
 * la escena y se colocan en el plano desde el que se mira (de frente o de espaldas).
 */
export function CuerpoAgarre({ c, camara, musculos = {}, soloBrazos = false }: {
  c: CuadroSup; camara: Camara; musculos?: Resaltados;
  /** El tronco taparía las manos: queda casi transparente y los brazos, enteros por delante. */
  soloBrazos?: boolean;
}) {
  const proy = proyector(camara), k = camara.escala ?? 1;
  const P = (q: V3): Vec => { const { s } = proy(q); return [s[0] / k, s[1] / k]; };
  const t = c.torso;
  const mira = v3.pto(t.delante, v3.res(camara.ojo, camara.mira)) >= 0;
  const hondo = (q: V3) => proy(q).z;
  const b = c.brazos.map((x) => resolverBrazo(t, x));
  const base = P(v3.sum(t.centro, v3.esc(t.arriba, -1)));
  /** Lejos: el antebrazo queda al otro lado del brazo, así que el brazo y el tronco lo tapan. */
  const lejos: Record<number, boolean> = {};
  /** Con el codo casi estirado, brazo y antebrazo van fundidos; doblado, el antebrazo se separa para que se vea por delante. */
  const largoDel: Record<number, boolean> = {};
  const manos: Vec[] = [];
  const brazo = (lado: 0 | 1, i: 0 | 1) => {
    const r = b.find((x) => x.lado === lado);
    if (!r) return undefined;
    const dedos = v3.uni(r.dedos), co = P(r.codo), w = P(r.muneca), a = P(r.agarre), g = P(v3.sum(r.muneca, v3.esc(dedos, 10)));
    const h = P(r.hombro), vb: Vec = [co[0] - h[0], co[1] - h[1]], va: Vec = [a[0] - co[0], a[1] - co[1]];
    largoDel[i] = vb[0] * va[0] + vb[1] * va[1] > 0.35 * Math.hypot(...vb) * Math.hypot(...va) && Math.hypot(...va) > 16;
    lejos[i] = hondo(r.muneca) > hondo(r.hombro) + 3;
    // La mano apunta a donde los dedos; si apuntan hacia quien mira, manda la línea del antebrazo.
    const dx = g[0] - w[0] + 0.3 * (a[0] - co[0]), dy = g[1] - w[1] + 0.3 * (a[1] - co[1]);
    const mu = Math.hypot(dx, dy) < 0.5 ? 90 : (Math.atan2(dy, dx) * 180) / Math.PI;
    // El puño se centra en lo que agarra: en el dibujo plano, la mano lo rodea.
    const u: Vec = [Math.cos((mu * Math.PI) / 180), Math.sin((mu * Math.PI) / 180)];
    const m: Vec = r.mano === 'plana' ? w : [a[0] - 6 * u[0], a[1] - 6 * u[1]];
    manos[i] = [m[0] + 6 * u[0], m[1] + 6 * u[1]];
    return { m, codo: co, es: t.elevacion ?? 0, mu };
  };
  // De frente, el brazo derecho de la persona queda a la izquierda del dibujo; de espaldas, a la derecha.
  const [B1, B2] = mira ? [brazo(1, 0), brazo(0, 1)] : [brazo(0, 0), brazo(1, 1)];
  const pose: Pose = {
    h: [base[0], base[1] - 56], T: 90, P1: { a: [base[0] + 9, base[1] - 146], d: 1 }, P2: { a: [base[0] - 9, base[1] - 146], d: -1 },
    B1: B1 ?? { u: -84, f: -82 }, B2: B2 ?? { u: -96, f: -98 },
  };
  const e = calcular(pose, 'frontal');
  const centro = hondo(t.centro);
  const piezas = (c.implementos ?? []).map((im, i) => ({ im, i, z: hondo(im.t === 'mancuerna' || im.t === 'asa' ? im.centro : v3.mez3(im.de, im.a, 0.5)) }));
  const atras = (z: number) => !soloBrazos && z > centro + 2;
  const detras = piezas.filter((p) => atras(p.z)), delante = piezas.filter((p) => !atras(p.z));
  return (
    <g transform={`scale(${Math.round(k * 1000) / 1000})`} className="cuerpo-agarre">
      {detras.map((p) => <Pieza key={p.i} im={p.im} P={P} hondo={hondo} manos={manos} />)}
      <CuerpoVectorial e={e} musculos={musculos} espalda={!mira} agarra={!c.brazos.some((x) => x.mano === 'plana')}
        tenue={soloBrazos}
        plano={(id) => {
          const ante = id.startsWith('antebrazo'), atras = ante && lejos[Number(id.slice(-1))];
          // Del más lejano al más cercano. Con el cuerpo tenue: tronco, antebrazo lejano, brazo y antebrazo cercano.
          if (!soloBrazos) return atras ? 0 : 1;
          return ante && !largoDel[Number(id.slice(-1))] ? (atras ? 1 : 3) : ante || id.startsWith('brazo') ? 2 : 0;
        }} />
      {delante.map((p) => <Pieza key={p.i} im={p.im} P={P} hondo={hondo} manos={manos} />)}
    </g>
  );
}
