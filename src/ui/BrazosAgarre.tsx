import { useId } from 'react';
import type { Vec } from '../domain/figura';
import type { Agarre } from '../domain/ejecucion';
import { EJE_AGARRE, type Orientacion } from '../domain/manos';
import { proyector, type V3 } from '../domain/primeraPersona';
import { derechaDe, resolverBrazo, v3, type CuadroSup } from '../domain/superior3d';
import { ColoresMano, Mano, estiloMano } from './Manos';

const n2 = (n: number) => Math.round(n * 100) / 100;
const GRADO = 180 / Math.PI;

/**
 * Solo los brazos, las manos y lo que agarran, vistos desde la cabeza: así te ves tú al remar. La mano es la misma que en
 * «Tus manos», con su antebrazo hasta el codo. El tronco queda en una línea de puntos, para saber dónde está el cuerpo.
 */
export function BrazosAgarre({ c, alto, agarre }: { c: CuadroSup; /** Alto del dibujo (el ancho es 200); sin él no se rotula el cuerpo. */ alto?: number; agarre?: Agarre }) {
  const id = useId().replace(/:/g, '');
  const proy = proyector(c.camara), k = c.camara.escala ?? 1, t = c.torso;
  const P = (q: V3): Vec => { const { s } = proy(q); return [s[0] / k, s[1] / k]; };
  const mira = v3.uni(v3.res(c.camara.mira, c.camara.ojo));
  const im = c.implementos ?? [];
  const piezas = im.filter((i) => i.t === 'asa' || i.t === 'mancuerna');
  const barra = im.find((i) => i.t === 'barra'), cable = im.find((i) => i.t === 'cable');
  const manos = c.brazos.map((b) => resolverBrazo(t, b)).filter((b) => barra || piezas.some((i) => v3.norma(v3.res(i.centro, b.agarre)) < 5)).map((b) => {
    const G = P(b.agarre), E = P(b.codo), H = P(b.hombro);
    const pieza = piezas.find((i) => v3.norma(v3.res(i.centro, b.agarre)) < 5);
    const dePunta = !!pieza && Math.abs(v3.pto(v3.uni(pieza.eje), mira)) > 0.7;
    // Lo que se ve de la mano: el pulgar si lo agarrado está de punta; si no, el dorso o los dedos cerrados.
    const o: Orientacion = dePunta ? 'neutro' : v3.pto(b.palma, mira) > 0 ? 'prono' : 'supino';
    return { b, G, E, H, pieza, dePunta, o, giro: Math.atan2(G[1] - E[1], G[0] - E[0]) * GRADO - 90, largo: Math.hypot(G[0] - E[0], G[1] - E[1]) - EJE_AGARRE[o] };
  });
  const xy = (v: Vec) => `${n2(v[0])},${n2(-v[1])}`;
  const mano = (m: (typeof manos)[number], detras: boolean) => (
    <g key={m.b.lado} transform={`translate(${n2(m.G[0])} ${n2(-m.G[1])}) rotate(${n2(-m.giro)}) translate(0 ${EJE_AGARRE[m.o]})${m.b.lado === 1 ? ' scale(-1 1)' : ''}`}>
      <Mano o={m.o} detras={detras} antebrazo={m.largo} />
    </g>
  );
  /** Tubo entre dos puntos, con su brillo. */
  const tubo = (a: Vec, b: Vec, r: number, clave?: number) => {
    const g = Math.atan2(b[1] - a[1], b[0] - a[0]) * GRADO, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return (
      <g key={clave} transform={`translate(${n2(a[0])} ${n2(-a[1])}) rotate(${n2(-g)})`}>
        <rect y={-r} width={n2(l)} height={2 * r} rx={0.5} className="mn-barra" /><line x1={0.5} x2={n2(l - 0.5)} y1={-r * 0.45} y2={-r * 0.45} className="mn-brillo" />
      </g>
    );
  };
  const extremos = (q: { centro: V3; eje: V3 }, d: number): [Vec, Vec] => [P(v3.sum(q.centro, v3.esc(v3.uni(q.eje), -d))), P(v3.sum(q.centro, v3.esc(v3.uni(q.eje), d)))];
  const medio: Vec = manos.length ? [manos.reduce((s, m) => s + m.G[0], 0) / manos.length, manos.reduce((s, m) => s + m.G[1], 0) / manos.length] : [0, 0];
  const aro: Vec = [medio[0], medio[1] + (barra ? 0 : manos.length > 1 ? 13 : 10)];
  // Contorno del tronco a la altura del abdomen.
  const der = derechaDe(t), base = v3.sum(t.centro, v3.esc(t.arriba, -20));
  const tronco = Array.from({ length: 24 }, (_, i) => { const g = (i * Math.PI) / 12; return P(v3.sum(v3.sum(base, v3.esc(der, 15.5 * Math.cos(g))), v3.esc(t.delante, 10 * Math.sin(g)))); });
  const rotulo = P(base), dentro = alto !== undefined && Math.abs(rotulo[0]) < 100 / k - 9 && Math.abs(rotulo[1]) < alto / 2 / k - 3;
  return (
    <g transform={`scale(${n2(k)})`} className="brazos-agarre">
      <ColoresMano id={id} />
      <g style={estiloMano(id)}>
        <path d={`M${tronco.map(xy).join('L')}Z`} className="br-cuerpo" />
        {dentro && <text x={n2(rotulo[0])} y={n2(-rotulo[1])} className="br-texto" textAnchor="middle" dominantBaseline="central">tu cuerpo</text>}
        {cable && <path d={`M${xy(aro)}L${xy(P(cable.a))}`} className="mn-cable" />}
        {cable && !barra && manos.map((m) => <path key={m.b.lado} d={`M${xy(m.G)}L${xy(aro)}`} className="mn-placa" />)}
        {cable && !barra && <circle cx={n2(aro[0])} cy={n2(-aro[1])} r={1.7} className="mn-aro" />}
        {manos.map((m) => m.dePunta && m.pieza?.t === 'mancuerna' && (
          <polygon key={m.b.lado} className="mn-pesa" points={Array.from({ length: 6 }, (_, i) => `${n2(m.G[0] + 7 * Math.cos((i * Math.PI) / 3))},${n2(-m.G[1] + 7 * Math.sin((i * Math.PI) / 3))}`).join(' ')} />
        ))}
        {/* Brazo: del hombro al codo, por debajo del antebrazo. */}
        {manos.map((m) => {
          const g = Math.atan2(m.E[1] - m.H[1], m.E[0] - m.H[0]) * GRADO, l = Math.hypot(m.E[0] - m.H[0], m.E[1] - m.H[1]);
          // Deltoides y bíceps, solo si el brazo no se ve de punta.
          const vientre = (de: number, a: number, w: number) => { const x = (q: number) => n2(l * (de + (a - de) * q)); return `M${x(0)},0C${x(0.05)},${-w * 0.7} ${x(0.2)},${-w} ${x(0.45)},${-w}S${x(0.9)},${-w * 0.45} ${x(1)},0S${x(0.7)},${w} ${x(0.45)},${w}S${x(0.05)},${w * 0.7} ${x(0)},0Z`; };
          return (
            <g key={m.b.lado} transform={`translate(${n2(m.H[0])} ${n2(-m.H[1])}) rotate(${n2(-g)})`}>
              <path className="mn-piel" d={`M0,-5.6C${n2(l * 0.35)},-5.8 ${n2(l * 0.75)},-4.4 ${n2(l)},-4.1A4.1,4.1 0 0 1 ${n2(l)},4.1C${n2(l * 0.75)},4.4 ${n2(l * 0.35)},5.8 0,5.6A5.6,5.6 0 0 1 0,-5.6Z`} />
              {l > 10 && <><path className="mn-musculo" d={vientre(0.24, 0.93, 3.3)} /><path className="mn-musculo" d={`M-3.9,0C-3.9,-5.6 ${n2(l * 0.12)},-5.6 ${n2(l * 0.3)},-3.4Q${n2(l * 0.5)},-0.8 ${n2(l * 0.52)},0Q${n2(l * 0.5)},0.8 ${n2(l * 0.3)},3.4C${n2(l * 0.12)},5.6 -3.9,5.6 -3.9,0Z`} /></>}
            </g>
          );
        })}
        {manos.map((m) => mano(m, true))}
        {/* El codo une el antebrazo con el brazo. */}
        {manos.map((m) => <circle key={m.b.lado} cx={n2(m.E[0])} cy={n2(-m.E[1])} r={3.75} className="mn-funde" />)}
        {barra?.t === 'barra' && tubo(P(barra.de), P(barra.a), 1.4)}
        {manos.map((m, i) => {
          if (!m.pieza || (m.pieza.t !== 'asa' && m.pieza.t !== 'mancuerna')) return null;
          if (m.dePunta) return <g key={i}><circle cx={n2(m.G[0])} cy={n2(-m.G[1])} r={1.85} className="mn-barra" /><circle cx={n2(m.G[0])} cy={n2(-m.G[1])} r={0.9} className="mn-brillo" /></g>;
          const [a, b] = extremos(m.pieza, m.pieza.t === 'asa' ? 7 : 6.6);
          if (m.pieza.t === 'asa') return tubo(a, b, 1.6, i);
          const g = Math.atan2(b[1] - a[1], b[0] - a[0]) * GRADO;
          return <g key={i}>{tubo(a, b, 1.4)}{[a, b].map((q, j) => <g key={j} transform={`translate(${n2(q[0])} ${n2(-q[1])}) rotate(${n2(-g)})`}><rect className="mn-pesa" x={j ? 0 : -3.4} y={-4.6} width={3.4} height={9.2} rx={0.9} /><rect className="mn-pesa" x={j ? 3.2 : -4.6} y={-3.4} width={1.4} height={6.8} rx={0.5} /></g>)}</g>;
        })}
        {manos.map((m) => mano(m, false))}
      </g>
      {agarre && <title>{agarre.texto}</title>}
    </g>
  );
}
