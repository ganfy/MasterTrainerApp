import type { ReactNode } from 'react';
import { mezclar, type Vec } from '../domain/figura';
import { cuerpoArriba, puntosArriba, type PoseArriba } from '../domain/cuerpo/arriba';
import type { PropArriba } from '../domain/ajuste/tipos';
import { PlanosCuerpo } from './CuerpoVectorial';
import type { Resaltados } from './Figura';

const r1 = (n: number) => Math.round(n * 10) / 10;
const LADOS = [1, -1] as const;

/** La máquina vista desde arriba. Lo que sigue a la mano se repite en los dos lados. */
function Maquina({ props, p }: { props: PropArriba[]; p: PoseArriba }) {
  const { puno } = puntosArriba(p), dir = p.mu ?? p.f;
  return (
    <>
      {props.map((q, i) => {
        if (q.t === 'caja') {
          return LADOS.filter((s) => s === 1 || q.par).map((s) => {
            const x = s === 1 ? q.x[0] : -q.x[1];
            return <rect key={`${i}${s}`} className={q.rol === 'cojin' ? 'fa-cojin' : 'fa-hierro'} x={x} y={-q.y[1]} width={q.x[1] - q.x[0]} height={q.y[1] - q.y[0]} rx={q.rol === 'cojin' ? 2.6 : 1} />;
          });
        }
        if (q.t === 'barra') return <line key={i} className="fig-barra" x1={-q.ancho} x2={q.ancho} y1={r1(-puno[1])} y2={r1(-puno[1])} strokeWidth={2.8} strokeLinecap="round" />;
        if (q.t === 'cable') {
          return (q.solo ? [1] as const : LADOS).map((s) => <line key={`${i}${s}`} className="fig-cable" x1={r1(q.solo ? 0 : s * puno[0])} y1={r1(-puno[1])} x2={q.a[0] * s} y2={-q.a[1]} strokeWidth={1.4} />);
        }
        return LADOS.map((s) => {
          const c: Vec = [s * puno[0], -puno[1]], giro = s === 1 ? -dir : dir - 180;
          return (
            <g key={`${i}${s}`}>
              {q.t === 'asa' && q.pivote && <line className="fig-palanca" x1={s * q.pivote[0]} y1={-q.pivote[1]} x2={r1(c[0])} y2={r1(c[1])} strokeWidth={3} />}
              <g transform={`translate(${r1(c[0])} ${r1(c[1])}) rotate(${r1(giro)})`}>
                {q.t === 'mancuerna' ? (
                  <>
                    <rect className="fig-acero" x={-1.4} y={-7} width={2.8} height={14} rx={1.2} />
                    {[-11, 5].map((y) => <rect key={y} className="fig-hierro" x={-4.6} y={y} width={9.2} height={6} rx={1.4} />)}
                  </>
                ) : q.vertical ? <circle className="fig-asa" r={2.6} /> : <rect className="fig-asa" x={-1.9} y={-7.4} width={3.8} height={14.8} rx={1.9} />}
              </g>
            </g>
          );
        });
      })}
    </>
  );
}

const de = (g: number, r: number): Vec => [r * Math.cos((g * Math.PI) / 180), r * Math.sin((g * Math.PI) / 180)];

/** El cuerpo desde arriba, con la línea de los hombros y el ángulo que hace el brazo con ella. */
export function FiguraArriba({ poses, k, props = [], musculos, marco, ok, angulo = true, titulo, children }: {
  poses: readonly [PoseArriba, PoseArriba]; k: number; props?: PropArriba[]; musculos: Resaltados;
  marco: { x: number; y: number; w: number; h: number };
  /** `true` va bien, `false` conviene evitarlo; sin él, solo es otra opción. */
  ok?: boolean; angulo?: boolean; titulo: string; children?: ReactNode;
}) {
  const p = mezclar(poses[0], poses[1], k);
  const c = cuerpoArriba(p, musculos, props.some((q) => q.t !== 'caja'));
  const { hombro, codo, puno } = puntosArriba(p);
  const clase = ok === undefined ? 'otra' : ok ? 'ok' : 'ng';
  const g = p.u, R = 21, a = de(0, R), b = de(g, R), t = de(g / 2, R + 8 + Math.max(0, 45 - Math.abs(g)) * 0.5);
  const lineas: number[] = [];
  for (let n = -160; n <= 160; n += 32) lineas.push(n);
  return (
    <svg className="figura" viewBox={`${marco.x} ${marco.y} ${marco.w} ${marco.h}`} role="img" aria-label={titulo}>
      <rect className="fig-piso" x={marco.x} y={marco.y} width={marco.w} height={marco.h} />
      <path className="fig-piso-junta" d={lineas.map((n) => `M${n},-200V200M-200,${n}H200`).join('')} />
      <Maquina props={props.filter((q) => !q.encima)} p={p} />
      {c.piernas.length > 0 && <g transform="rotate(180)"><PlanosCuerpo capas={[c.piernas]} /></g>}
      <PlanosCuerpo capas={[c.cuerpo, [c.cabeza]]} />
      <Maquina props={props.filter((q) => q.encima)} p={p} />
      <g className="fa-marcas">
        <line className="fa-linea" x1={marco.x} x2={marco.x + marco.w} y1={r1(-hombro[1])} y2={r1(-hombro[1])} />
        <g className="ec-senal" strokeWidth={2}>
          <path className={clase} d={`M${r1(hombro[0])},${r1(-hombro[1])}L${r1(codo[0])},${r1(-codo[1])}L${r1(puno[0])},${r1(-puno[1])}`} />
          <circle className={clase} cx={r1(codo[0])} cy={r1(-codo[1])} r={2.6} />
        </g>
        {angulo && Math.abs(g) > 7 && Math.abs(g) < 63 && p.zu > 0.5 && (
          <g className={`fa-angulo ${clase}`}>
            <path d={`M${r1(hombro[0] + a[0])},${r1(-hombro[1] - a[1])}A${R},${R} 0 0 ${g > 0 ? 0 : 1} ${r1(hombro[0] + b[0])},${r1(-hombro[1] - b[1])}`} />
            <text x={r1(hombro[0] + t[0])} y={r1(-hombro[1] - t[1])} textAnchor="middle" dominantBaseline="central">{`${Math.round(Math.abs(g) / 5) * 5}°`}</text>
          </g>
        )}
        {children}
      </g>
      <text className="fa-rotulo" x={marco.x + marco.w - 3} y={marco.y + marco.h - 4} textAnchor="end">↑ Delante</text>
    </svg>
  );
}
