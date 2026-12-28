import { useId, type CSSProperties } from 'react';
import type { Agarre } from '../domain/ejecucion';
import { EJE_AGARRE, manoDe, type DibujoMano, type Orientacion } from '../domain/manos';

const n1 = (n: number) => Math.round(n * 100) / 100;

/** Una mano (derecha, o izquierda en espejo) en dos planos: lo que va detrás de la barra y lo que la cierra por delante. */
export function Mano({ o, detras, antebrazo }: { o: DibujoMano; detras: boolean; antebrazo?: number }) {
  return <>{manoDe(o, antebrazo).filter((c) => !!c.detras === detras).map((c, i) => <path key={i} d={c.d} className={`mn-${c.t}`} />)}</>;
}

/** Degradados de la mano y del metal, y el estilo que los aplica al grupo que los usa. */
export const ColoresMano = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={`mp${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdf3ef" /><stop offset="1" stopColor="#efd3cb" /></linearGradient>
    <linearGradient id={`mm${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f5bdb5" /><stop offset="1" stopColor="#e08a83" /></linearGradient>
    <linearGradient id={`mb${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d97a5" /><stop offset=".5" stopColor="#5b6573" /><stop offset="1" stopColor="#3f4754" /></linearGradient>
  </defs>
);
export const estiloMano = (id: string) => ({ '--mn-piel': `url(#mp${id})`, '--mn-musculo': `url(#mm${id})`, '--mn-barra': `url(#mb${id})` }) as CSSProperties;

/** Medio ancho entre las muñecas en el dibujo (cm). No es a escala: el ancho se compara en el otro panel. */
const SEPARA = { barra: 9.5, asas: 8.6, cuerda: 6.6, mancuernas: 11, triangulo: 6.6, banda: 8.6, suelo: 9.5 } as const;

/** Lo que se agarra, visto desde tus ojos. `y` crece hacia abajo. */
function Implemento({ g, x, y, capa }: { g: Agarre; x: number; y: number; capa: 'detras' | 'delante' }) {
  const punta = g.orientacion === 'neutro', manos = g.una ? [0] : [-x, x];
  if (g.con === 'suelo') return capa === 'detras' ? <rect x={-20} y={-18.6} width={40} height={24} rx={1.5} className="mn-suelo" /> : null;
  if (capa === 'detras') {
    if (g.con === 'banda') return <><rect x={-40} y={y - 1.5} width={40 + x} height={3} className="mn-banda" /><rect x={x - 2.5} y={y - 2.7} width={5} height={5.4} rx={2} className="mn-banda" /></>;
    if (punta && g.con === 'triangulo') {
      return (
        <g className="mn-hierro">
          <path d={`M${-x - 0.4},${y}L${-1.2},${y - 11.5}M${x + 0.4},${y}L1.2,${y - 11.5}`} className="mn-placa" />
          <circle cx={0} cy={y - 12} r={1.9} className="mn-aro" />
          <path d={`M0,${y - 13.9}V-40`} className="mn-cable" />
        </g>
      );
    }
    if (punta && g.con === 'cuerda') return <path d={`M${-x},${y}Q${-x * 0.8},${y - 8} 0,${y - 13}Q${x * 0.8},${y - 8} ${x},${y}M0,${y - 13}V-40`} className="mn-cuerda" />;
    if (punta && g.con === 'mancuernas') return <>{manos.map((c) => <polygon key={c} className="mn-pesa" points={hex(c, y, 7.2)} />)}</>;
    return null;
  }
  if (punta) return null;
  const tubo = (x0: number, x1: number, r = 1.4) => (
    <g key={x0}>
      <rect x={x0} y={y - r} width={x1 - x0} height={2 * r} rx={0.5} className="mn-barra" />
      <line x1={x0 + 0.4} x2={x1 - 0.4} y1={y - r * 0.45} y2={y - r * 0.45} className="mn-brillo" />
    </g>
  );
  if (g.con === 'mancuernas') {
    return <>{manos.map((c) => (
      <g key={c}>
        {tubo(c - 6.6, c + 6.6)}
        {[-1, 1].map((s) => <g key={s}><rect className="mn-pesa" x={c + s * 7.7 - 1.7} y={y - 4.6} width={3.4} height={9.2} rx={0.9} /><rect className="mn-pesa" x={c + s * 9.9 - 0.7} y={y - 3.4} width={1.4} height={6.8} rx={0.5} /></g>)}
      </g>
    ))}</>;
  }
  if (g.con === 'asas') return <>{manos.map((c) => tubo(c - 7, c + 7, 1.6))}</>;
  return tubo(-26, 26);
}
const hex = (cx: number, cy: number, r: number) => Array.from({ length: 6 }, (_, i) => `${n1(cx + r * Math.cos((i * Math.PI) / 3))},${n1(cy + r * Math.sin((i * Math.PI) / 3))}`).join(' ');

/** El asa vista de punta, entre el pulgar y el índice (agarre neutro). */
function Punta({ g, manos, y }: { g: Agarre; manos: number[]; y: number }) {
  if (g.orientacion !== 'neutro') return null;
  return <>{manos.map((c) => (
    <g key={c}><circle cx={c} cy={y} r={1.85} className={g.con === 'cuerda' ? 'mn-nudo' : 'mn-barra'} /><circle cx={c} cy={y} r={0.9} className={g.con === 'cuerda' ? 'mn-trenza' : 'mn-brillo'} /></g>
  ))}</>;
}

/** Tus dos manos sobre lo que agarras, tal como las ves. */
export function ManosAgarre({ g, titulo }: { g: Agarre; titulo: string }) {
  const id = useId().replace(/:/g, '');
  // Con una sola mano, la derecha en el centro.
  const x = g.una ? 0 : SEPARA[g.con], y = -EJE_AGARRE[g.orientacion];
  // En neutro, el centro del asa queda algo hacia la palma.
  const dx = g.orientacion === 'neutro' ? 0.2 : 0;
  const o = g.con === 'suelo' ? 'apoyada' : g.orientacion;
  const mano = (detras: boolean) => (
    <>
      <g transform={`translate(${x + dx} 0)`}><Mano o={o} detras={detras} /></g>
      {!g.una && <g transform={`translate(${-x - dx} 0) scale(-1 1)`}><Mano o={o} detras={detras} /></g>}
    </>
  );
  return (
    <svg className="manos" viewBox="-22 -20 44 31" role="img" aria-label={titulo}>
      <ColoresMano id={id} />
      <g style={estiloMano(id)}>
        <Implemento g={g} x={x} y={y} capa="detras" />
        {mano(true)}
        <Implemento g={g} x={x} y={y} capa="delante" />
        <Punta g={g} manos={g.una ? [0] : [-x, x]} y={y} />
        {mano(false)}
      </g>
    </svg>
  );
}

const AGARRES: Array<{ o: Orientacion; nombre: string; pista: string }> = [
  { o: 'prono', nombre: 'Prono', pista: 'ves los nudillos' },
  { o: 'neutro', nombre: 'Neutro', pista: 'ves el pulgar' },
  { o: 'supino', nombre: 'Supino', pista: 'ves las uñas' },
];

/** Los tres agarres juntos, con el de este ejercicio marcado: para no confundirlos. */
export function TresAgarres({ actual }: { actual: Orientacion }) {
  const id = useId().replace(/:/g, '');
  return (
    <ul className="tres-agarres" aria-label="Los tres agarres">
      {AGARRES.map(({ o, nombre, pista }) => (
        <li key={o} className={o === actual ? 'on' : ''} aria-current={o === actual || undefined}>
          <svg viewBox="-7.5 -14 15 19" aria-hidden="true">
            <defs>
              <linearGradient id={`tp${id}${o}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdf3ef" /><stop offset="1" stopColor="#efd3cb" /></linearGradient>
              <linearGradient id={`tb${id}${o}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d97a5" /><stop offset="1" stopColor="#3f4754" /></linearGradient>
            </defs>
            <g style={{ '--mn-piel': `url(#tp${id}${o})`, '--mn-barra': `url(#tb${id}${o})` } as CSSProperties}>
              <Mano o={o} detras />
              {o === 'neutro'
                ? <><circle cx={0} cy={-EJE_AGARRE.neutro} r={1.85} className="mn-barra" /><circle cx={0} cy={-EJE_AGARRE.neutro} r={0.9} className="mn-brillo" /></>
                : <rect x={-9} y={-EJE_AGARRE[o] - 1.4} width={18} height={2.8} className="mn-barra" />}
              <Mano o={o} detras={false} />
            </g>
          </svg>
          <strong>{nombre}</strong>
          <span>{pista}</span>
        </li>
      ))}
    </ul>
  );
}
