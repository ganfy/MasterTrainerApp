import { useId } from 'react';
import type { Vec } from '../domain/figura';
import { muneca3D } from '../domain/huesos/muneca3d';

const r2 = (n: number) => Math.round(n * 100) / 100;
const V = { x: -9.5, y: -13.2, w: 19, h: 24.6 } as const;

/** El antebrazo derecho por dentro: el cúbito se queda quieto y el radio, con la mano, gira y lo cruza. */
export function GiroAntebrazo({ giro, titulo }: { giro: number; titulo: string }) {
  const id = useId().replace(/:/g, '');
  const q = muneca3D({ giro, menique: 0, palma: 0 }, 'palma');
  // Cada nombre queda del lado de su hueso, también cuando el radio ya cruzó.
  const cruzado = q.puntos.radio[0] < q.puntos.cubito[0], izq = V.x + 0.5, der = V.x + V.w - 0.5;
  const nombre = (p: Vec, texto: string, clase: string, x: number) => {
    const s = x < 0 ? 'start' : 'end';
    return (
      <g className={`ga-rot ${clase}`}>
        <line x1={r2(p[0])} y1={r2(-p[1])} x2={r2(x - Math.sign(x) * 3)} y2={r2(-p[1] + 0.9)} />
        <text x={x} y={r2(-p[1] + 1.1)} textAnchor={s} dominantBaseline="central">{texto}</text>
      </g>
    );
  };
  return (
    <svg className="rx mp ga-giro" viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`} role="img" aria-label={titulo}>
      <defs>
        <radialGradient id={`f${id}`} cx="50%" cy="45%" r="75%"><stop offset="0" stopColor="#1d3147" /><stop offset="1" stopColor="#0a131f" /></radialGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7f9db4" /><stop offset=".45" stopColor="#c3d8e6" /><stop offset="1" stopColor="#7793aa" /></linearGradient>
      </defs>
      <rect x={V.x} y={V.y} width={V.w} height={V.h} fill={`url(#f${id})`} />
      <g className="mp-piel">{q.piel.map((d, i) => <path key={i} d={d} />)}</g>
      {q.piezas.filter((h) => h.t !== 'mango').map((h) => (
        <g key={h.id} className={`mp-hueso${h.id === 'radio' ? ' radio' : h.id === 'cubito' || h.id === 'estiloides' ? ' cubito' : ''}`}><path className="b" d={h.d} /><path className="r" d={h.d} fill={`url(#h${id})`} /></g>
      ))}
      {nombre(q.puntos.cubito, 'cúbito, quieto', 'cubito', cruzado ? der : izq)}
      {nombre(q.puntos.radio, 'radio', 'radio', cruzado ? izq : der)}
    </svg>
  );
}
