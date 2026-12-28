import { useId, useMemo, useState, type ReactNode } from 'react';
import { Figura, resaltadosDe } from './Figura';
import { armarHuesos } from '../domain/huesos/armar';
import { enTabla, type Efecto } from '../domain/huesos/regiones';
import { armarCuerpo } from '../domain/cuerpo/armar';
import type { Esqueleto, Vec } from '../domain/figura';
import { encuadreRX, esqueletoRX, flexionDorsal, leerRX, lupaRX, puntosRX, regionRX, type EstadoRX, type TestRX } from '../domain/testsRX';
import { useVaiven } from './vaiven';

const r2 = (n: number) => Math.round(n * 100) / 100;
const RAD = Math.PI / 180;

/** Flecha rellena con la punta en `p`, hacia `g` (radianes, en el mundo), de largo `l`. */
const flecha = (p: Vec, g: number, l: number): string => {
  const c = Math.cos(g), s = Math.sin(g);
  const q = (a: number, b: number) => `${r2(p[0] + a * c - b * s)},${r2(-(p[1] + a * s + b * c))}`;
  return `M${q(0, 0)}L${q(-l * 0.5, l * 0.34)}L${q(-l * 0.5, l * 0.12)}L${q(-l, l * 0.12)}L${q(-l, -l * 0.12)}L${q(-l * 0.5, -l * 0.12)}L${q(-l * 0.5, -l * 0.34)}Z`;
};

/** Lo que aprieta (dos flechas que se juntan), lo que trabaja y se acorta (igual, en azul), lo que se estira (dos que se separan) y lo que roza (dos que se cruzan). */
function EfectoSVG({ x, id, mas = 1 }: { x: Efecto; id: string; mas?: number }) {
  const f = Math.min(1, Math.max(0, x.fuerza));
  if (f < 0.04) return null;
  const en = (a: number, b = 0): Vec => [x.en[0] + a * Math.cos(x.dir) - b * Math.sin(x.dir), x.en[1] + a * Math.sin(x.dir) + b * Math.cos(x.dir)];
  const l = (0.8 + 1.1 * f) * mas;
  const sep = x.r * 0.55 + 0.35;
  return (
    <g className={`rx-ef ${x.t}`} style={{ opacity: r2(0.25 + 0.75 * f) }}>
      <circle className="halo" cx={r2(x.en[0])} cy={r2(-x.en[1])} r={r2(x.r * (0.7 + 0.75 * f))} fill={`url(#${x.t[0]}${id})`} />
      {(x.t === 'comprime' || x.t === 'tira') && <><path d={flecha(en(-sep), x.dir, l)} /><path d={flecha(en(sep), x.dir + Math.PI, l)} /></>}
      {x.t === 'estira' && <><path d={flecha(en(x.r + l * 0.6), x.dir, l)} /><path d={flecha(en(-x.r - l * 0.6), x.dir + Math.PI, l)} /></>}
      {x.t === 'roza' && <><path d={flecha(en(l * 0.9, 0.5), x.dir, l * 1.3)} /><path d={flecha(en(-l * 0.9, -0.5), x.dir + Math.PI, l * 1.3)} /></>}
    </g>
  );
}

/** El zoom: piel en transparencia, huesos y las estructuras que importan. */
export function ZoomRX({ t, estado, k, grande = false }: { t: TestRX; estado: EstadoRX; k: number; /** Números y flechas más grandes, para verlo a media pantalla. */ grande?: boolean }) {
  const id = useId().replace(/:/g, '');
  const e: Esqueleto = esqueletoRX(t, estado, k);
  const reg = regionRX(t, estado, k);
  // La cámara de una región sigue a la articulación y puede girar con el hueso; la del pie está quieta.
  const cam = reg?.camara;
  const m = cam ? { x: -cam.r, y: -cam.r, w: 2 * cam.r, h: 2 * cam.r } : encuadreRX(t);
  const u = (m.w / 42) * (grande ? 1.5 : 1);
  const vista = (p: Vec): Vec => {
    if (!cam) return p;
    const x = p[0] - cam.c[0], y = p[1] - cam.c[1], c = Math.cos(-cam.g), s = Math.sin(-cam.g);
    return [x * c - y * s, x * s + y * c];
  };
  const mueve = cam ? `rotate(${r2(cam.g / RAD)}) translate(${r2(-cam.c[0])} ${r2(cam.c[1])})` : undefined;
  const formas = reg ? reg.formas : armarHuesos(e).filter((h) => !h.lejano);
  const piel = armarCuerpo(e, {}, false, !!t.props?.some((p) => p.t === 'mancuerna'))
    .filter((g) => (reg ? reg.piel.includes(g.id) : !g.lejano && g.id !== 'cabeza' && !g.id.startsWith('brazo'))).flatMap((g) => g.base);
  const foco: Vec = [m.x + m.w / 2, -(m.y + m.h / 2)];
  // Solo se dibuja lo que se explica al lado, en una u otra forma de hacerlo.
  const explicados = new Set(t.estados.flatMap((s) => s.procesos?.map((p) => p.efecto) ?? []));
  const color = new Map(t.estructuras.flatMap((s) => s.piezas.map((x) => [x, s.color] as const)));
  const pared = t.props?.find((x) => x.t === 'pared');
  return (
    <svg className="rx" viewBox={`${r2(m.x)} ${r2(m.y)} ${r2(m.w)} ${r2(m.h)}`} role="img" aria-label={`Rayos X, ${t.titulo}: ${estado.titulo}. ${estado.que}`}>
      <defs>
        <radialGradient id={`f${id}`} cx="50%" cy="52%" r="75%"><stop offset="0" stopColor="#1d3147" /><stop offset="1" stopColor="#0a131f" /></radialGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="1" y2="0.25"><stop offset="0" stopColor="#dcecf7" stopOpacity=".82" /><stop offset=".5" stopColor="#a9c6dc" stopOpacity=".5" /><stop offset="1" stopColor="#e6f3fb" stopOpacity=".78" /></linearGradient>
        <radialGradient id={`c${id}`}><stop offset="0" stopColor="#ff3b3b" stopOpacity=".95" /><stop offset=".45" stopColor="#ff5a4d" stopOpacity=".5" /><stop offset="1" stopColor="#ff5a4d" stopOpacity="0" /></radialGradient>
        <radialGradient id={`e${id}`}><stop offset="0" stopColor="#ffc14d" stopOpacity=".55" /><stop offset="1" stopColor="#ffc14d" stopOpacity="0" /></radialGradient>
        <radialGradient id={`r${id}`}><stop offset="0" stopColor="#ff7ad1" stopOpacity=".85" /><stop offset="1" stopColor="#ff7ad1" stopOpacity="0" /></radialGradient>
        <radialGradient id={`t${id}`}><stop offset="0" stopColor="#6fd3ff" stopOpacity=".6" /><stop offset="1" stopColor="#6fd3ff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={m.x} y={m.y} width={m.w} height={m.h} fill={`url(#f${id})`} />
      <g transform={mueve}>
        <g className="rx-piel">{piel.map((d, i) => <path key={i} d={d} />)}</g>
        {pared?.t === 'pared' && <rect className="rx-pared" x={pared.x} y={m.y} width={m.w} height={-m.y} />}
        {!reg && <rect className="rx-suelo" x={m.x} y={0} width={m.w} height={m.h} />}
        {formas.map((h) => {
          const c = color.get(h.id);
          const marca = c ? ' marca' : '';
          if (h.t === 'hueso') return <path key={h.id} d={h.d} className={'rx-hueso' + marca + (h.id === 'perone' || h.tenue ? ' fino' : '')} fill={`url(#h${id})`} />;
          if (h.t === 'linea') return <path key={h.id} d={h.d} className={'rx-linea' + (h.tenue ? ' tenue' : '')} />;
          if (h.t === 'musculo' || h.t === 'mango') return <path key={h.id} d={h.d} className={`rx-${h.t}`} />;
          return <path key={h.id} d={h.d} className={`rx-${h.t}${marca}`} strokeWidth={h.g} />;
        })}
        {reg && reg.efectos.filter((x) => explicados.has(x.id)).map((x) => <EfectoSVG key={x.id} x={x} id={id} mas={grande ? m.w / 15 : 1} />)}
      </g>
      {!reg && <MedidasPie t={t} estado={estado} e={e} />}
      <g className="rx-num">
        {t.estructuras.map((s, i) => {
          const h = formas.find((x) => x.id === s.piezas[0]);
          if (!h) return null;
          const a = vista(h.centro);
          const b: Vec = reg ? s.d : [foco[0] + s.d[0] - t.foco.d[0], foco[1] + s.d[1] - t.foco.d[1]];
          return (
            <g key={s.nombre} className={`c-${s.color}`}>
              <line x1={r2(a[0])} y1={r2(-a[1])} x2={r2(b[0])} y2={r2(-b[1])} strokeWidth={r2(0.14 * u)} />
              <circle className="p" cx={r2(a[0])} cy={r2(-a[1])} r={r2(0.36 * u)} />
              <circle cx={r2(b[0])} cy={r2(-b[1])} r={r2(1.55 * u)} strokeWidth={r2(0.2 * u)} />
              <text x={r2(b[0])} y={r2(-b[1])} textAnchor="middle" dominantBaseline="central" style={{ fontSize: `${r2(1.9 * u)}px` }}>{i + 1}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** En el test de rodilla a la pared: ángulo del tobillo, talón en el aire y lo que se mide. */
function MedidasPie({ t, estado, e }: { t: TestRX; estado: EstadoRX; e: Esqueleto }) {
  const p = puntosRX(t, e);
  const talon = p['talon.0'], tob = p['tobillo.0'], rod = p['rodilla.0'];
  const fd = flexionDorsal(e, 0);
  const pierna = Math.atan2(rod[1] - tob[1], rod[0] - tob[0]);
  const R = 17, pl = pierna + fd * RAD;
  const q = (a: number, r: number): Vec => [tob[0] + r * Math.cos(a), tob[1] + r * Math.sin(a)];
  const a = q(pl, R), b = q(pierna, R), tx = q((pl + pierna) / 2, R + 2.4);
  const medida = t.medida && ([p[t.medida.de], p[t.medida.a]] as const);
  return (
    <g>
      <g className="rx-angulo">
        <line className="ref" x1={r2(tob[0])} y1={r2(-tob[1])} x2={r2(q(pl, R + 1.5)[0])} y2={r2(-q(pl, R + 1.5)[1])} />
        <line x1={r2(tob[0])} y1={r2(-tob[1])} x2={r2(q(pierna, R + 1.5)[0])} y2={r2(-q(pierna, R + 1.5)[1])} />
        <path d={`M${r2(a[0])},${r2(-a[1])}A${R},${R} 0 0 1 ${r2(b[0])},${r2(-b[1])}`} />
        <text x={r2(tx[0])} y={r2(-tx[1])} textAnchor="middle" dominantBaseline="central">{Math.round(fd)}°</text>
      </g>
      {!estado.ok && talon[1] > 0.6 && (
        <g className="rx-mal">
          <line x1={r2(talon[0])} y1={0} x2={r2(talon[0])} y2={r2(-talon[1])} />
          <text x={r2(talon[0] + 1)} y={-1}>talón en el aire</text>
        </g>
      )}
      {t.medida && medida && (
        <g className="rx-medida">
          <path d={`M${r2(medida[0][0])},1v1.6M${r2(medida[1][0])},1v1.6M${r2(medida[0][0])},1.8H${r2(medida[1][0])}`} />
          <text x={r2((medida[0][0] + medida[1][0]) / 2)} y={4.4} textAnchor="middle">{t.medida.texto}</text>
        </g>
      )}
    </g>
  );
}

/** Curva medida en un estudio, con el punto de este momento y el tramo recomendado sombreado. */
export function CurvaRX({ t, estado, k }: { t: TestRX; estado: EstadoRX; k: number }) {
  const c = t.curva;
  if (!c) return null;
  const W = 320, H = 128, x0 = 34, x1 = W - 10, y0 = H - 26, y1 = 14;
  const xs = c.puntos.map((p) => p[0]), max = Math.max(...[...c.puntos, ...(c.otra?.puntos ?? [])].map((p) => p[1]));
  const [a, b] = [Math.min(...xs), Math.max(...xs)];
  // De izquierda a derecha, como se mueve: de la rodilla doblada a la estirada.
  const X = (v: number) => r2(x1 - ((v - a) / (b - a)) * (x1 - x0)), Y = (v: number) => r2(y0 - (v / max) * (y0 - y1));
  const v = Math.min(b, Math.max(a, c.x(esqueletoRX(t, estado, k))));
  const y = enTabla(c.puntos, v);
  const zona = c.zona ?? (c.hasta !== undefined ? [c.hasta, b] as const : undefined);
  const linea = (q: Array<[number, number]>) => [...q].sort((m, n) => n[0] - m[0]).map((p, i) => `${i ? 'L' : 'M'}${X(p[0])},${Y(p[1])}`).join('');
  return (
    <figure className="rx-curva">
      <figcaption>{c.titulo}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.titulo}. Ahora, ${Math.round(v)} ${c.eje} y ${y.toFixed(1)} ${c.unidad}`}>
        {zona && <rect className="zona" x={X(zona[1])} y={y1} width={r2(X(zona[0]) - X(zona[1]))} height={y0 - y1} />}
        <line className="eje" x1={x0} y1={y0} x2={x1} y2={y0} />
        <path className="dato" d={linea(c.puntos)} />
        {c.otra && <path className="dato otra" d={linea(c.otra.puntos)} />}
        {[90, 45, 0].map((g) => <text key={g} x={X(g)} y={H - 10} textAnchor={g === 0 ? 'end' : g === 90 ? 'start' : 'middle'}>{g}°</text>)}
        <text x={x0 - 6} y={Y(max) + 4} textAnchor="end">{max.toFixed(1)}</text>
        <text x={x0 - 6} y={y0} textAnchor="end">0</text>
        <line className="guia" x1={X(v)} y1={y0} x2={X(v)} y2={Y(y)} />
        <circle cx={X(v)} cy={Y(y)} r={5} />
        <text className="valor" x={X(v) + (v < 25 ? -9 : 9)} y={Y(y) - 8} textAnchor={v < 25 ? 'end' : 'start'}>{y.toFixed(1)} {c.unidad}</text>
      </svg>
      {c.otra && <p className="suave rx-clave"><span className="i" /> {c.nombre} <span className="i otra" /> {c.otra.nombre}</p>}
    </figure>
  );
}

export const VERBO = { comprime: 'Se comprime', estira: 'Se estira', roza: 'Roza', tira: 'Trabaja' } as const;
export const NIVEL = { firme: 'Medido en estudios', parcial: 'Medido en parte', discutido: 'En discusión' } as const;

/** Demostración de un test o un ejercicio: cuerpo entero con la lupa marcada, el zoom de rayos X y las dos formas de hacerlo. */
export function DemostracionRX({ t }: { t: TestRX }) {
  const [i, setI] = useState(0);
  const estado = t.estados[i];
  const { k, setK, reproduce, setReproduce } = useVaiven(true, estado.id);
  return <VistaRX t={t} estado={estado} k={k} i={i} onEstado={setI} reproduce={reproduce} onReproduce={setReproduce} onK={setK} />;
}

export function VistaRX({ t, estado, k, i, onEstado, reproduce, onReproduce, onK, pie }: {
  t: TestRX; estado: EstadoRX; k: number; i: number; onEstado: (i: number) => void;
  reproduce: boolean; onReproduce: (v: boolean) => void; onK: (k: number) => void; pie?: ReactNode;
}) {
  const escena = useMemo(() => ({ vista: t.vista, poses: estado.poses, props: t.props }), [t, estado]);
  const lecturas = leerRX(t, estado, k);
  const efectos = regionRX(t, estado, k)?.efectos ?? [];
  return (
    <div className="ejecucion rx-demo">
      <div className="rx-estados" role="group" aria-label="Forma de hacerlo">
        {t.estados.map((s, n) => (
          <button key={s.id} type="button" className={(n === i ? 'on ' : '') + (s.ok ? 'si' : 'no')} aria-pressed={n === i} onClick={() => onEstado(n)}>
            <span aria-hidden="true">{s.ok ? '✓' : '✗'}</span> {s.titulo}
          </button>
        ))}
      </div>
      <div className="vistas-fig dos">
        <figure className="vista-fig">
          <figcaption>Cuerpo entero</figcaption>
          <Figura ejecucion={escena} k={k} zonas={[]} titulo={estado.que} musculos={resaltadosDe(t.musculos.primarios, t.musculos.secundarios)} conMarcas={false} lupa={lupaRX(t, estado, k)} />
        </figure>
        <figure className="vista-fig">
          <figcaption>Zoom · {t.titulo.toLowerCase()} con rayos X</figcaption>
          <ZoomRX t={t} estado={estado} k={k} />
        </figure>
      </div>
      <div className="controles-fig">
        <button type="button" className="secundario" onClick={() => onReproduce(!reproduce)} aria-pressed={reproduce}>{reproduce ? '⏸ Pausar' : '▶ Animar'}</button>
        <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
          onChange={(ev) => { onReproduce(false); onK(Number(ev.target.value)); }} />
      </div>
      <p className="fase">{estado.que}</p>
      {estado.procesos && (
        <ul className="rx-procesos">
          {estado.procesos.map((p) => (
            <li key={p.efecto} className={p.t}>
              <span className="barra" aria-hidden="true"><i style={{ width: `${Math.round(100 * (efectos.find((x) => x.id === p.efecto)?.fuerza ?? 0))}%` }} /></span>
              <span><strong>{VERBO[p.t]}.</strong> {p.texto}</span>
            </li>
          ))}
        </ul>
      )}
      <CurvaRX t={t} estado={estado} k={k} />
      {t.marcas.length > 0 && (
        <ul className="rx-lecturas">
          {t.marcas.map((m, n) => <li key={m.texto} className={!lecturas[n].activa ? 'espera' : lecturas[n].ok ? 'si' : 'no'}><span aria-hidden="true">{!lecturas[n].activa ? '·' : lecturas[n].ok ? '✓' : '✗'}</span> {m.texto}</li>)}
        </ul>
      )}
      <ol className="rx-lista">
        {t.estructuras.map((s) => <li key={s.nombre} className={`c-${s.color}`}><span><strong>{s.nombre}:</strong> {s.texto}</span></li>)}
      </ol>
      {t.porque && <p>{t.porque}</p>}
      {t.certeza && <p className="suave"><strong>{NIVEL[t.certeza.nivel]}.</strong> {t.certeza.texto}</p>}
      {pie}
      <p className="suave">Ilustración de la anatomía general: no es una radiografía tuya ni un diagnóstico.</p>
    </div>
  );
}
