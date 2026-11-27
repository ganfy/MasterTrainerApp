import { useEffect, useMemo, useRef, useState } from 'react';
import type { Ejecucion, Prop } from '../domain/ejecucion';
import {
  calcular, enTronco, mezclar, puntos, todosLosPuntos, type Esqueleto, type Vec,
} from '../domain/figura';

interface Marca { id: string; puntos: Vec[] }

/** Dónde cae cada zona sobre el muñeco. */
function marcasDeZonas(e: Esqueleto, zonas: string[]): Marca[] {
  const r: Marca[] = [];
  for (const id of zonas) {
    switch (id) {
      case 'z-rodilla': case 'z-rotula': r.push({ id, puntos: puntos(e, 'rodilla') }); break;
      case 'z-cadera': case 'z-ingle': r.push({ id, puntos: puntos(e, 'cadera') }); break;
      case 'z-isquiotibial': r.push({ id, puntos: e.piernas.map((p, i) => {
        const c = e.cadera[i];
        return [(c[0] + p.articulacion[0]) / 2, (c[1] + p.articulacion[1]) / 2] as Vec;
      }) }); break;
      case 'z-tobillo': case 'z-aquiles': case 'z-pie': r.push({ id, puntos: puntos(e, 'tobillo') }); break;
      case 'z-lumbar': r.push({ id, puntos: [enTronco(e, 0.22)] }); break;
      case 'z-dorsal': r.push({ id, puntos: [enTronco(e, 0.65)] }); break;
      case 'z-escapula': r.push({ id, puntos: [enTronco(e, 0.85)] }); break;
      case 'z-cervical': r.push({ id, puntos: puntos(e, 'cuello') }); break;
      case 'z-hombro': r.push({ id, puntos: puntos(e, 'hombro') }); break;
      case 'z-codo': r.push({ id, puntos: puntos(e, 'codo') }); break;
      case 'z-muneca': r.push({ id, puntos: puntos(e, 'mano') }); break;
    }
  }
  return r;
}

const y = (h: number) => -h;

function pie(e: Esqueleto, i: number): { talon: Vec; punta: Vec } {
  const tob = e.piernas[i].extremo;
  const rod = e.piernas[i].articulacion;
  if (e.vista === 'frontal') {
    const lado = i === 0 ? 1 : -1;
    return { talon: [tob[0], tob[1] - 0], punta: [tob[0] + 11 * lado, tob[1] - 7] };
  }
  const apoyado = tob[1] <= 9;
  if (apoyado) return { talon: [tob[0] - 4, tob[1] - 8], punta: [tob[0] + 13, tob[1] - 8] };
  // En el aire el pie queda perpendicular a la pierna.
  const ang = Math.atan2(tob[1] - rod[1], tob[0] - rod[0]) + Math.PI / 2;
  return { talon: [tob[0], tob[1]], punta: [tob[0] + 13 * Math.cos(ang), tob[1] + 13 * Math.sin(ang)] };
}

function Escenario({ props }: { props: Prop[] }) {
  return (
    <g className="fig-props">
      {props.map((p, i) => {
        if (p.t === 'banco') {
          return (
            <g key={i}>
              <line x1={p.x[0]} y1={y(p.h)} x2={p.x[1]} y2={y(p.h)} strokeWidth={7} />
              <line x1={p.x[0] + 6} y1={y(p.h)} x2={p.x[0] + 6} y2={0} strokeWidth={4} />
              <line x1={p.x[1] - 6} y1={y(p.h)} x2={p.x[1] - 6} y2={0} strokeWidth={4} />
            </g>
          );
        }
        if (p.t === 'linea') return <line key={i} x1={p.de[0]} y1={y(p.de[1])} x2={p.a[0]} y2={y(p.a[1])} strokeWidth={p.ancho ?? 4} />;
        return null;
      })}
    </g>
  );
}

function Accesorios({ props, e }: { props: Prop[]; e: Esqueleto }) {
  return (
    <g className="fig-accesorios">
      {props.map((p, i) => {
        if (p.t === 'disco') {
          const pts = p.en === 'cadera' ? puntos(e, 'cadera') : p.en === 'mano' ? puntos(e, 'mano') : puntos(e, 'tobillo');
          return pts.slice(0, e.vista === 'frontal' ? 2 : 1).map((q, k) => <circle key={`${i}-${k}`} cx={q[0]} cy={y(q[1])} r={p.r ?? 5} />);
        }
        if (p.t === 'cable') {
          const m = puntos(e, 'mano')[0];
          return <line key={i} x1={m[0]} y1={y(m[1])} x2={p.a[0]} y2={y(p.a[1])} strokeWidth={1.6} className="fig-cable" />;
        }
        if (p.t === 'placa') {
          const t = puntos(e, 'tobillo')[0];
          const a = ((p.ang + 90) * Math.PI) / 180;
          const cx = t[0] + 9 * Math.cos((p.ang * Math.PI) / 180);
          const cy = t[1] + 9 * Math.sin((p.ang * Math.PI) / 180);
          return <line key={i} x1={cx + 22 * Math.cos(a)} y1={y(cy + 22 * Math.sin(a))} x2={cx - 22 * Math.cos(a)} y2={y(cy - 22 * Math.sin(a))} strokeWidth={6} className="fig-placa" />;
        }
        return null;
      })}
    </g>
  );
}

function Muneco({ e, zonas }: { e: Esqueleto; zonas: string[] }) {
  const orden = e.vista === 'lateral' ? [1, 0] : [0, 1]; // lateral: primero el miembro lejano
  const marcas = marcasDeZonas(e, zonas);
  const L = (a: Vec, b: Vec, cls: string, w: number) => (
    <line x1={a[0]} y1={y(a[1])} x2={b[0]} y2={y(b[1])} className={cls} strokeWidth={w} />
  );
  return (
    <g className="fig-cuerpo" strokeLinecap="round" strokeLinejoin="round">
      {orden.map((i) => {
        const cls = 'fig-hueso' + (e.lejano[i] ? ' lejano' : '');
        const pierna = e.piernas[i];
        const f = pie(e, i);
        return (
          <g key={`p${i}`}>
            {L(e.cadera[i], pierna.articulacion, cls, 7)}
            {L(pierna.articulacion, pierna.extremo, cls, 6)}
            {L(f.talon, f.punta, cls, 5)}
            {L(pierna.extremo, f.talon, cls, 5)}
          </g>
        );
      })}
      {e.vista === 'frontal' && L(e.cadera[1], e.cadera[0], 'fig-hueso', 7)}
      {L(e.cadera[0], e.hombro[0], 'fig-hueso tronco', 9)}
      {e.vista === 'frontal' && L(e.hombro[1], e.hombro[0], 'fig-hueso', 8)}
      {L(e.hombro[0], e.cuello, 'fig-hueso', 5)}
      <circle cx={e.cabeza[0]} cy={y(e.cabeza[1])} r={10} className="fig-cabeza" strokeWidth={4} />
      {orden.map((i) => {
        const cls = 'fig-hueso' + (e.lejano[i] ? ' lejano' : '');
        const b = e.brazos[i];
        const hombro = e.vista === 'frontal' ? e.hombro[i] : e.hombro[0];
        return (
          <g key={`b${i}`}>
            {L(hombro, b.articulacion, cls, 5)}
            {L(b.articulacion, b.extremo, cls, 4.5)}
          </g>
        );
      })}
      {marcas.map((m) => m.puntos.map((q, k) => (
        <circle key={`${m.id}-${k}`} cx={q[0]} cy={y(q[1])} r={m.id === 'z-rotula' || m.id === 'z-aquiles' ? 5 : 7} className="fig-zona" />
      )))}
    </g>
  );
}

/** Encuadre que contiene el movimiento completo. */
function encuadre(ej: Ejecucion): { x: number; y: number; w: number; h: number } {
  const pts: Vec[] = [];
  for (let k = 0; k <= 4; k++) pts.push(...todosLosPuntos(calcular(mezclar(ej.poses[0], ej.poses[1], k / 4), ej.vista)));
  for (const p of ej.props ?? []) {
    if (p.t === 'banco') pts.push([p.x[0], p.h], [p.x[1], p.h]);
    if (p.t === 'linea') pts.push(p.de, p.a);
  }
  pts.push([0, 0]);
  const xs = pts.map((p) => p[0]);
  const hs = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 22, maxX = Math.max(...xs) + 22;
  const minH = Math.min(0, ...hs) - 12, maxH = Math.max(...hs) + 24;
  let w = maxX - minX;
  let h = maxH - minH;
  const aspecto = 4 / 3;
  if (w / h < aspecto) w = h * aspecto; else h = w / aspecto;
  const cx = (minX + maxX) / 2;
  return { x: cx - w / 2, y: -(maxH + (h - (maxH - minH)) / 2), w, h };
}

export function Figura({ ejecucion, k, zonas, titulo }: { ejecucion: Ejecucion; k: number; zonas: string[]; titulo: string }) {
  const marco = useMemo(() => encuadre(ejecucion), [ejecucion]);
  const e = calcular(mezclar(ejecucion.poses[0], ejecucion.poses[1], k), ejecucion.vista);
  const props = ejecucion.props ?? [];
  return (
    <svg className="figura" viewBox={`${marco.x} ${marco.y} ${marco.w} ${marco.h}`} role="img" aria-label={titulo}>
      <line x1={marco.x} y1={0} x2={marco.x + marco.w} y2={0} className="fig-suelo" strokeWidth={2} />
      <Escenario props={props} />
      <Muneco e={e} zonas={zonas} />
      <Accesorios props={props} e={e} />
    </svg>
  );
}

/** Animación del movimiento: ida y vuelta entre la posición inicial y la final. */
export function EjecucionAnimada({ ejecucion, zonas, titulo }: { ejecucion: Ejecucion; zonas: string[]; titulo: string }) {
  const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [reproduce, setReproduce] = useState(!reducido && !ejecucion.estatico);
  const [k, setK] = useState(0);
  const reloj = useRef<number | null>(null);

  useEffect(() => {
    if (!reproduce || ejecucion.estatico) return;
    const inicio = performance.now();
    const DUR = { pausa: 500, mov: 1300 };
    const ciclo = 2 * (DUR.pausa + DUR.mov);
    const paso = (ahora: number) => {
      const t = (ahora - inicio) % ciclo;
      let v: number;
      if (t < DUR.pausa) v = 0;
      else if (t < DUR.pausa + DUR.mov) v = (t - DUR.pausa) / DUR.mov;
      else if (t < 2 * DUR.pausa + DUR.mov) v = 1;
      else v = 1 - (t - 2 * DUR.pausa - DUR.mov) / DUR.mov;
      setK(v);
      reloj.current = requestAnimationFrame(paso);
    };
    reloj.current = requestAnimationFrame(paso);
    return () => { if (reloj.current !== null) cancelAnimationFrame(reloj.current); };
  }, [reproduce, ejecucion]);

  const fase = ejecucion.estatico ? ejecucion.fases[0] : k < 0.5 ? ejecucion.fases[0] : ejecucion.fases[1];
  return (
    <div className="ejecucion">
      <Figura ejecucion={ejecucion} k={ejecucion.estatico ? 0 : k} zonas={zonas} titulo={titulo} />
      <p className="fase" aria-live="off">{fase}</p>
      {!ejecucion.estatico && (
        <div className="controles-fig">
          <button type="button" className="secundario" onClick={() => setReproduce((r) => !r)} aria-pressed={reproduce}>
            {reproduce ? '⏸ Pausar' : '▶ Animar'}
          </button>
          <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
            onChange={(ev) => { setReproduce(false); setK(Number(ev.target.value)); }} />
        </div>
      )}
    </div>
  );
}
