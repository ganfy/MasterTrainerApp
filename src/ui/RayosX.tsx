import { useId, useMemo, useState } from 'react';
import { Figura, resaltadosDe } from './Figura';
import { armarHuesos } from '../domain/huesos/armar';
import { armarCuerpo } from '../domain/cuerpo/armar';
import type { Esqueleto, Vec } from '../domain/figura';
import { encuadreRX, esqueletoRX, flexionDorsal, leerRX, puntosRX, type EstadoRX, type TestRX } from '../domain/testsRX';
import { useVaiven } from './vaiven';

const r2 = (n: number) => Math.round(n * 100) / 100;

/** El zoom: piel en transparencia, huesos y las estructuras que importan en este test. */
export function ZoomRX({ t, estado, k }: { t: TestRX; estado: EstadoRX; k: number }) {
  const id = useId().replace(/:/g, '');
  const m = useMemo(() => encuadreRX(t), [t]);
  const e: Esqueleto = esqueletoRX(t, estado, k);
  const p = puntosRX(t, e);
  const huesos = armarHuesos(e).filter((h) => !h.lejano);
  const piel = armarCuerpo(e, {}).filter((g) => !g.lejano && g.id !== 'cabeza' && !g.id.startsWith('brazo')).flatMap((g) => g.base);
  const foco: Vec = [m.x + m.w / 2, -(m.y + m.h / 2)];
  const color = new Map(t.estructuras.flatMap((s) => s.piezas.map((x) => [x, s.color] as const)));
  const pared = t.props?.find((x) => x.t === 'pared');
  const talon = p['talon.0'];
  const fd = flexionDorsal(e, 0);
  const tob = p['tobillo.0'], rod = p['rodilla.0'];
  const arribaPierna = Math.atan2(rod[1] - tob[1], rod[0] - tob[0]);
  const R = 17;
  const mal = !estado.ok && talon[1] > 0.6;
  return (
    <svg className="rx" viewBox={`${r2(m.x)} ${r2(m.y)} ${r2(m.w)} ${r2(m.h)}`} role="img" aria-label={`Rayos X, ${t.titulo}: ${estado.titulo}. ${estado.que}`}>
      <defs>
        <radialGradient id={`f${id}`} cx="50%" cy="52%" r="75%"><stop offset="0" stopColor="#1d3147" /><stop offset="1" stopColor="#0a131f" /></radialGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="1" y2="0.25"><stop offset="0" stopColor="#dcecf7" stopOpacity=".82" /><stop offset=".5" stopColor="#a9c6dc" stopOpacity=".5" /><stop offset="1" stopColor="#e6f3fb" stopOpacity=".78" /></linearGradient>
      </defs>
      <rect x={m.x} y={m.y} width={m.w} height={m.h} fill={`url(#f${id})`} />
      <g className="rx-piel">{piel.map((d, i) => <path key={i} d={d} />)}</g>
      {pared?.t === 'pared' && <rect className="rx-pared" x={pared.x} y={m.y} width={m.w} height={-m.y} />}
      <rect className="rx-suelo" x={m.x} y={0} width={m.w} height={m.h} />
      {huesos.map((h) => {
        const c = color.get(h.id);
        if (h.t === 'hueso') return <path key={h.id} d={h.d} className={'rx-hueso' + (c ? ' marca' : '') + (h.id === 'perone' ? ' fino' : '')} fill={`url(#h${id})`} />;
        if (h.t === 'linea') return <path key={h.id} d={h.d} className="rx-linea" />;
        if (h.t === 'musculo') return <path key={h.id} d={h.d} className="rx-musculo" />;
        return <path key={h.id} d={h.d} className={`rx-${h.t}` + (c ? ' marca' : '')} strokeWidth={h.g} />;
      })}
      {/* Vertical del pie, inclinación de la pierna y arco entre las dos. */}
      <g className="rx-angulo">
        {(() => {
          const pl = arribaPierna + (fd * Math.PI) / 180;
          const q = (a: number, r: number): Vec => [tob[0] + r * Math.cos(a), tob[1] + r * Math.sin(a)];
          const a = q(pl, R), b = q(arribaPierna, R), tx = q((pl + arribaPierna) / 2, R + 2.4);
          return (
            <>
              <line className="ref" x1={r2(tob[0])} y1={r2(-tob[1])} x2={r2(q(pl, R + 1.5)[0])} y2={r2(-q(pl, R + 1.5)[1])} />
              <line x1={r2(tob[0])} y1={r2(-tob[1])} x2={r2(q(arribaPierna, R + 1.5)[0])} y2={r2(-q(arribaPierna, R + 1.5)[1])} />
              <path d={`M${r2(a[0])},${r2(-a[1])}A${R},${R} 0 0 1 ${r2(b[0])},${r2(-b[1])}`} />
              <text x={r2(tx[0])} y={r2(-tx[1])} textAnchor="middle" dominantBaseline="central">{Math.round(fd)}°</text>
            </>
          );
        })()}
      </g>
      {mal && (
        <g className="rx-mal">
          <line x1={r2(talon[0])} y1={0} x2={r2(talon[0])} y2={r2(-talon[1])} />
          <text x={r2(talon[0] + 1)} y={-1} >talón en el aire</text>
        </g>
      )}
      {t.medida && (() => {
        const a = p[t.medida.de], b = p[t.medida.a];
        return (
          <g className="rx-medida">
            <path d={`M${r2(a[0])},1v1.6M${r2(b[0])},1v1.6M${r2(a[0])},1.8H${r2(b[0])}`} />
            <text x={r2((a[0] + b[0]) / 2)} y={4.4} textAnchor="middle">{t.medida.texto}</text>
          </g>
        );
      })()}
      <g className="rx-num">
        {t.estructuras.map((s, i) => {
          const h = huesos.find((x) => x.id === s.piezas[0]);
          if (!h) return null;
          const b: Vec = [foco[0] + s.d[0] - t.foco.d[0], foco[1] + s.d[1] - t.foco.d[1]];
          return (
            <g key={s.nombre} className={`c-${s.color}`}>
              <line x1={r2(h.centro[0])} y1={r2(-h.centro[1])} x2={r2(b[0])} y2={r2(-b[1])} />
              <circle className="p" cx={r2(h.centro[0])} cy={r2(-h.centro[1])} r={0.32} />
              <circle cx={r2(b[0])} cy={r2(-b[1])} r={1.55} />
              <text x={r2(b[0])} y={r2(-b[1])} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** Demostración de un test: cuerpo entero con la lupa marcada, el zoom de rayos X y el cambio entre bien hecho y compensado. */
export function DemostracionRX({ t }: { t: TestRX }) {
  const [i, setI] = useState(0);
  const estado = t.estados[i];
  const { k, setK, reproduce, setReproduce } = useVaiven(true, estado.id);
  return <VistaRX t={t} estado={estado} k={k} i={i} onEstado={setI} reproduce={reproduce} onReproduce={setReproduce} onK={setK} />;
}

export function VistaRX({ t, estado, k, i, onEstado, reproduce, onReproduce, onK }: {
  t: TestRX; estado: EstadoRX; k: number; i: number; onEstado: (i: number) => void;
  reproduce: boolean; onReproduce: (v: boolean) => void; onK: (k: number) => void;
}) {
  const escena = useMemo(() => ({ vista: t.vista, poses: estado.poses, props: t.props }), [t, estado]);
  const lecturas = leerRX(t, estado, k);
  return (
    <div className="ejecucion rx-demo">
      <div className="rx-estados" role="group" aria-label="Cómo se ve">
        {t.estados.map((s, n) => (
          <button key={s.id} type="button" className={(n === i ? 'on ' : '') + (s.ok ? 'si' : 'no')} aria-pressed={n === i} onClick={() => onEstado(n)}>
            <span aria-hidden="true">{s.ok ? '✓' : '✗'}</span> {s.titulo}
          </button>
        ))}
      </div>
      <div className="vistas-fig dos">
        <figure className="vista-fig">
          <figcaption>Cuerpo entero</figcaption>
          <Figura ejecucion={escena} k={k} zonas={[]} titulo={estado.que} musculos={resaltadosDe(t.musculos.primarios, t.musculos.secundarios)} conMarcas={false} lupa={encuadreRX(t)} />
        </figure>
        <figure className="vista-fig">
          <figcaption>Zoom · {t.titulo.toLowerCase()} con rayos X</figcaption>
          <ZoomRX t={t} estado={estado} k={k} />
        </figure>
      </div>
      <p className="fase">{estado.que}</p>
      <ul className="rx-lecturas">
        {t.marcas.map((m, n) => <li key={m.texto} className={!lecturas[n].activa ? 'espera' : lecturas[n].ok ? 'si' : 'no'}><span aria-hidden="true">{!lecturas[n].activa ? '·' : lecturas[n].ok ? '✓' : '✗'}</span> {m.texto}</li>)}
      </ul>
      <div className="controles-fig">
        <button type="button" className="secundario" onClick={() => onReproduce(!reproduce)} aria-pressed={reproduce}>{reproduce ? '⏸ Pausar' : '▶ Animar'}</button>
        <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
          onChange={(ev) => { onReproduce(false); onK(Number(ev.target.value)); }} />
      </div>
      <ol className="rx-lista">
        {t.estructuras.map((s) => <li key={s.nombre} className={`c-${s.color}`}><span><strong>{s.nombre}:</strong> {s.texto}</span></li>)}
      </ol>
      <p className="suave">Ilustración de la anatomía general: no es una radiografía tuya ni un diagnóstico.</p>
    </div>
  );
}
