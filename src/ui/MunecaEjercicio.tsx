import { useId } from 'react';
import type { MunecaError } from '../domain/errores/tipos';
import type { Vec } from '../domain/figura';
import { muneca3D, type PosturaMuneca } from '../domain/huesos/muneca3d';

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Encuadres: de frente al dorso, y por el canto, que necesita sitio a los lados para la mano doblada. */
const MARCO = { dorso: { x: -9.2, y: -13.6, w: 15.8, h: 21 }, canto: { x: -10.2, y: -13.6, w: 20.4, h: 21 } } as const;
const NOMBRES = { dorso: ['pulgar', 'meñique'], canto: ['dorso', 'palma'] } as const;

/** La postura de la muñeca cuando la mano se vence una parte `f` (0–1). */
export const posturaDe = (m: MunecaError, f: number, k = 0): PosturaMuneca => ({ giro: m.giro, menique: (m.menique ?? 0) * f, palma: (m.palma ?? 0) * f + (m.mueve ? m.mueve[0] + (m.mueve[1] - m.mueve[0]) * k : 0) });

/** Qué lado se estira y cuál se aprieta: sale de hacia dónde va la mano. */
const lados = (m: MunecaError) => (m.menique
  ? m.menique > 0 ? { estira: 'bordePulgar', aprieta: 'almohadilla' } as const : { estira: 'cinta', aprieta: 'bordePulgar' } as const
  : (m.palma ?? 0) > 0 ? { estira: 'dorso', aprieta: 'cierra' } as const : { estira: 'cierra', aprieta: 'dorso' } as const);

/** La muñeca por dentro, girada como en el ejercicio: la línea dice si la mano sigue al antebrazo, y el color, qué se estira. */
export function MunecaEjercicio({ m, k, ok, titulo }: { m: MunecaError; k: number; ok: boolean; titulo: string }) {
  const [de, a] = m.va ?? [0, 1], f = ok ? 0 : de + (a - de) * k;
  const id = useId().replace(/:/g, '');
  const vista = m.menique ? 'dorso' : 'canto', V = MARCO[vista], q = muneca3D(posturaDe(m, f, k), vista), { estira, aprieta } = lados(m);
  const e = m.espejo ? -1 : 1, P = Object.fromEntries(Object.entries(q.puntos).map(([n, p]) => [n, [e * p[0], p[1]]])) as typeof q.puntos;
  const xy = (p: Vec) => `${r2(p[0])},${r2(-p[1])}`;
  const mas = (a: Vec, b: Vec, l: number): Vec => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + ((b[0] - a[0]) / d) * l, b[1] + ((b[1] - a[1]) / d) * l]; };
  const largo = Math.hypot(P.nudillos[0] - P.centro[0], P.nudillos[1] - P.centro[1]);
  const debia = mas(P.codo, P.centro, largo + 3), va = mas(P.centro, P.nudillos, 3);
  const caminos: Record<string, string> = { dorso: q.dorso, cierra: q.cierra, bordePulgar: q.bordePulgar, cinta: q.salida };
  const pe = P[estira], pa = P[aprieta];
  // Los rótulos van fuera de la mano, a su lado: el del lado que se estira y el del que se aprieta.
  const lado = (p: Vec) => (p[0] < P.centro[0] ? -1 : 1);
  const rotulo = (p: Vec, texto: string, clase: string, h: number) => {
    const s = lado(p), x = s < 0 ? V.x + 0.35 : V.x + V.w - 0.35;
    return (
      <g className={`me-rot ${clase}`}>
        <line x1={r2(p[0])} y1={r2(-p[1])} x2={r2(x - s * 1.2)} y2={r2(-h - 0.9)} />
        <text x={x} y={-h} textAnchor={s < 0 ? 'start' : 'end'} dominantBaseline="central">{texto}</text>
      </g>
    );
  };
  const [izq, der] = m.espejo ? [...NOMBRES[vista]].reverse() : NOMBRES[vista];
  return (
    <svg className="rx mp me" viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`} role="img" aria-label={titulo}>
      <defs>
        <radialGradient id={`f${id}`} cx="50%" cy="45%" r="75%"><stop offset="0" stopColor="#1d3147" /><stop offset="1" stopColor="#0a131f" /></radialGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7f9db4" /><stop offset=".45" stopColor="#c3d8e6" /><stop offset="1" stopColor="#7793aa" /></linearGradient>
        <radialGradient id={`r${id}`}><stop offset="0" stopColor="#ff4b40" stopOpacity=".9" /><stop offset="1" stopColor="#ff4b40" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={V.x} y={V.y} width={V.w} height={V.h} fill={`url(#f${id})`} />
      <g transform={m.espejo ? 'scale(-1 1)' : undefined}>
      <g className="mp-piel">{q.piel.map((d, i) => <path key={i} d={d} />)}</g>
      {q.piezas.map((h) => (h.t === 'mango' ? <path key={h.id} className="mp-mango" d={h.d} />
        : <g key={h.id} className="mp-hueso"><path className="b" d={h.d} /><path d={h.d} fill={`url(#h${id})`} /></g>))}
      </g>
      {!ok && <circle cx={r2(pa[0])} cy={r2(-pa[1])} r={r2(0.6 + 1.7 * f)} fill={`url(#r${id})`} opacity={r2(f)} />}
      {Object.entries(caminos).filter(([n]) => (vista === 'canto' ? n === 'dorso' || n === 'cierra' : n === 'cinta' || n === 'bordePulgar')).map(([n, d]) => (
        <path key={n} className="mp-tendon" d={d} stroke={!ok && n === estira ? `hsl(${Math.round(42 - 36 * f)} 100% 62%)` : '#ffd08a'} strokeWidth={r2(0.42 + (!ok && n === estira ? 0.38 * f : 0))} strokeOpacity={!ok && n === estira ? 1 : 0.7} transform={m.espejo ? 'scale(-1 1)' : undefined} />
      ))}
      <g className="me-linea">
        {!ok && <path className="debia" d={`M${xy(P.centro)}L${xy(debia)}`} />}
        <path className={ok ? 'ok' : 'ng'} d={`M${xy(P.codo)}L${xy(P.centro)}L${xy(va)}`} />
        <circle className={ok ? 'ok' : 'ng'} cx={r2(P.centro[0])} cy={r2(-P.centro[1])} r={0.5} />
      </g>
      <g className="me-lados">
        <text x={V.x + 0.35} y={V.y + V.h - 0.8}>{izq}</text>
        <text x={V.x + V.w - 0.35} y={V.y + V.h - 0.8} textAnchor="end">{der}</text>
      </g>
      {!ok && f > 0.35 && <g opacity={r2(Math.min(1, (f - 0.35) / 0.25))}>{rotulo(pe, 'se estira', 'estira', -2.2)}{rotulo(pa, 'se aprieta', 'aprieta', -2.2)}</g>}
    </svg>
  );
}
