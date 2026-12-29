import { calcular, type Pose, type Vec } from '../domain/figura';
import { proyector, type Camara, type V3 } from '../domain/primeraPersona';
import { resolverBrazo, v3, type CuadroSup, type Implemento } from '../domain/superior3d';
import { caraDe } from '../domain/caraMano';
import { EnLaMano, ManoCuerpo, type LoAgarrado, type ManoPuesta } from './Manos';
import { CuerpoVectorial } from './CuerpoVectorial';
import type { Resaltados } from './Figura';

const n1 = (n: number) => Math.round(n * 10) / 10;

/** Lo que se agarra, proyectado en el plano del dibujo (cm, y hacia arriba). Las mancuernas y las asas van con su mano (`EnLaMano`). */
function Pieza({ im, P }: { im: Implemento; P: (q: V3) => Vec }) {
  const linea = (de: V3, hasta: V3, clase: string, w: number) => { const a = P(de), b = P(hasta); return <line x1={n1(a[0])} y1={n1(-a[1])} x2={n1(b[0])} y2={n1(-b[1])} className={clase} strokeWidth={w} strokeLinecap={clase === 'fig-cable' ? 'round' : 'butt'} />; };
  if (im.t === 'cable') return linea(im.de, im.a, 'fig-cable', 1.6);
  if (im.t === 'barra') return im.cuerda ? linea(im.de, im.a, 'mn-cuerda', 2.4) : linea(im.de, im.a, 'fig-barra', 2 * (im.r ?? 1.4));
  return null;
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
  const manos: Array<{ i: 0 | 1; m: ManoPuesta; con: LoAgarrado }> = [];
  const haciaMi = v3.uni(v3.res(camara.ojo, camara.mira));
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
    if (r.mano !== 'plana') {
      // Qué cara se ve: hacia dónde miran la palma y el pulgar (en la mano izquierda, al revés).
      const palma = v3.uni(v3.sinComponente(r.palma, dedos)), pulgar = v3.esc(v3.cruz(dedos, palma), lado === 0 ? 1 : -1);
      const im = (c.implementos ?? []).find((q) => (q.t === 'mancuerna' || q.t === 'asa') && v3.norma(v3.res(q.centro, r.agarre)) < 5);
      manos.push({ i, m: { c: [m[0] + 6 * u[0], m[1] + 6 * u[1]], dir: mu, cara: caraDe(v3.pto(palma, haciaMi), v3.pto(pulgar, haciaMi)), espejo: lado === 1 }, con: im?.t === 'mancuerna' ? 'mancuerna' : im?.t === 'asa' ? 'asa' : (c.implementos ?? []).some((q) => q.t === 'barra' && q.cuerda) ? 'cuerda' : 'barra' });
    }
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
  const piezas = (c.implementos ?? []).map((im, i) => ({ im, i, z: hondo(im.t === 'mancuerna' || im.t === 'asa' ? im.centro : v3.mez3(im.de, im.a, 0.5)) })).filter((p) => p.im.t === 'barra' || p.im.t === 'cable');
  const atras = (z: number) => !soloBrazos && z > centro + 2;
  const detras = piezas.filter((p) => atras(p.z)), delante = piezas.filter((p) => !atras(p.z));
  /** Las manos con lo que agarran: la barra pasa entre la palma y los dedos. */
  const conManos = (l: typeof manos, ps: typeof piezas) => (
    <>
      {l.map((q) => <g key={`a${q.i}`}><EnLaMano m={q.m} con={q.con} capa="detras" /><ManoCuerpo m={q.m} capa="detras" /></g>)}
      {ps.map((p) => <Pieza key={p.i} im={p.im} P={P} />)}
      {l.map((q) => <g key={`d${q.i}`}>{/* Una barra cruzada ya está dibujada; de punta, se ve su extremo. */}{(q.con !== 'barra' || q.m.cara === 'neutro' || q.m.cara === 'canto') && <EnLaMano m={q.m} con={q.con} capa="entre" />}<ManoCuerpo m={q.m} capa="delante" /></g>)}
    </>
  );
  const alFondo = (q: (typeof manos)[number]) => !soloBrazos && lejos[q.i];
  return (
    <g transform={`scale(${Math.round(k * 1000) / 1000})`} className="cuerpo-agarre">
      {conManos(manos.filter(alFondo), detras)}
      <CuerpoVectorial e={e} musculos={musculos} espalda={!mira} agarra={!c.brazos.some((x) => x.mano === 'plana')}
        tenue={soloBrazos} sinMano={manos.map((q) => q.i)}
        plano={(id) => {
          const ante = id.startsWith('antebrazo'), atras = ante && lejos[Number(id.slice(-1))];
          // Del más lejano al más cercano. Con el cuerpo tenue: tronco, antebrazo lejano, brazo y antebrazo cercano.
          if (!soloBrazos) return atras ? 0 : 1;
          return ante && !largoDel[Number(id.slice(-1))] ? (atras ? 1 : 3) : ante || id.startsWith('brazo') ? 2 : 0;
        }} />
      {conManos(manos.filter((q) => !alFondo(q)), delante)}
    </g>
  );
}
