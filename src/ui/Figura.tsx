import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Agarre, Ejecucion, Guia, Prop, VistaControl } from '../domain/ejecucion';
import { puntosDeEsqueleto, type Puntos } from '../domain/alineacion';
import { silueta, type NivelMusculo } from '../domain/silueta';
import { curvaVaiven } from './vaiven';
import {
  calcular, enTronco, extremosDe, mezclar, puntoDeAncla, puntos, sobreSegmento, todosLosPuntos,
  type Esqueleto, type Vec,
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
const n1 = (n: number) => Math.round(n * 10) / 10;
export const pt = (v: Vec) => `${n1(v[0])},${n1(-v[1])}`;

/** Cápsula afilada entre dos puntos del mundo, con radio `ra` en `a` y `rb` en `b`. */
export function capsula(a: Vec, b: Vec, ra: number, rb = ra): string {
  const ax = a[0], ay = -a[1], bx = b[0], by = -b[1];
  const dx = bx - ax, dy = by - ay;
  const l = Math.hypot(dx, dy) || 1e-6;
  const nx = -dy / l, ny = dx / l;
  const q = (px: number, py: number) => `${n1(px)},${n1(py)}`;
  return `M${q(ax + nx * ra, ay + ny * ra)}L${q(bx + nx * rb, by + ny * rb)}A${rb},${rb} 0 0 0 ${q(bx - nx * rb, by - ny * rb)}`
    + `L${q(ax - nx * ra, ay - ny * ra)}A${ra},${ra} 0 0 0 ${q(ax + nx * ra, ay + ny * ra)}Z`;
}

/** Banco, respaldos y soportes fijos. */
export function Escenario({ props }: { props: Prop[] }) {
  return (
    <g className="fig-props" strokeLinecap="round">
      {props.map((p, i) => {
        if (p.t === 'banco') {
          return (
            <g key={i}>
              <line className="fig-estructura" x1={p.x[0] + 6} y1={y(p.h) + 3} x2={p.x[0] + 6} y2={0} strokeWidth={4} />
              <line className="fig-estructura" x1={p.x[1] - 6} y1={y(p.h) + 3} x2={p.x[1] - 6} y2={0} strokeWidth={4} />
              <line className="fig-cojin" x1={p.x[0]} y1={y(p.h)} x2={p.x[1]} y2={y(p.h)} strokeWidth={7} />
            </g>
          );
        }
        if (p.t === 'linea') {
          return <line key={i} className={p.rol === 'estructura' ? 'fig-estructura' : 'fig-cojin'} x1={p.de[0]} y1={y(p.de[1])} x2={p.a[0]} y2={y(p.a[1])} strokeWidth={p.ancho ?? 4} />;
        }
        return null;
      })}
    </g>
  );
}

const ladosDe = (p: { i?: 0 | 1 | 'ambos' }, e: Esqueleto): Array<0 | 1> =>
  p.i === 'ambos' || (p.i === undefined && e.vista === 'frontal') ? [0, 1] : [p.i ?? 0];

const manos = (e: Esqueleto) => puntos(e, 'mano').slice(0, e.vista === 'frontal' ? 2 : 1);

/** Palancas de la máquina: van detrás del cuerpo. */
export function Palancas({ props, e }: { props: Prop[]; e: Esqueleto }) {
  return (
    <g className="fig-palancas" strokeLinecap="round">
      {props.map((p, i) => {
        if (p.t === 'asa' && p.pivote) {
          const pv = p.pivote;
          return manos(e).map((m, k) => (
            <g key={`${i}-${k}`}>
              <line className="fig-palanca" x1={pv[0]} y1={y(pv[1])} x2={m[0]} y2={y(m[1])} />
              <circle className="fig-pivote" cx={pv[0]} cy={y(pv[1])} r={2.6} />
            </g>
          ));
        }
        if (p.t === 'rodillo' && p.pivote) {
          return ladosDe(p, e).map((lado) => {
            const a = sobreSegmento(e, p.seg, 0, p.lado, lado);
            const b = sobreSegmento(e, p.seg, p.k, p.lado, lado);
            return (
              <g key={`${i}-${lado}`}>
                <line className="fig-palanca" x1={a[0]} y1={y(a[1])} x2={b[0]} y2={y(b[1])} />
                <circle className="fig-pivote" cx={a[0]} cy={y(a[1])} r={2.6} />
              </g>
            );
          });
        }
        return null;
      })}
    </g>
  );
}

/** Lo que se agarra o se apoya sobre el cuerpo: discos, cables, rodillos y asas. Va encima del muñeco. */
export function Accesorios({ props, e }: { props: Prop[]; e: Esqueleto }) {
  return (
    <g className="fig-accesorios">
      {props.map((p, i) => {
        if (p.t === 'disco') {
          const pts = p.en === 'cadera' ? puntos(e, 'cadera') : p.en === 'mano' ? puntos(e, 'mano') : p.en === 'hombro' ? puntos(e, 'hombro') : p.en === 'rodilla' ? puntos(e, 'rodilla') : puntos(e, 'tobillo');
          const d = p.d ?? [0, 0];
          return pts.slice(0, e.vista === 'frontal' ? 2 : 1).map((q, k) => <circle key={`${i}-${k}`} className="fig-disco" cx={q[0] + d[0]} cy={y(q[1] + d[1])} r={p.r ?? 5} />);
        }
        if (p.t === 'barra') {
          const pts = p.en === 'hombro' ? e.hombro : puntos(e, 'mano');
          const cx = (pts[0][0] + pts[pts.length - 1][0]) / 2;
          const h = (pts[0][1] + pts[pts.length - 1][1]) / 2 + (p.dh ?? 0);
          return (
            <g key={i}>
              <line className="fig-barra" x1={cx - p.ancho} y1={y(h)} x2={cx + p.ancho} y2={y(h)} strokeWidth={2.6} strokeLinecap="round" />
              {[-1, 1].map((s) => <rect key={s} className="fig-disco" x={cx + s * (p.ancho - 6) - 2.5} y={y(h) - 11} width={5} height={22} rx={1.5} />)}
            </g>
          );
        }
        if (p.t === 'banda') {
          const pts = puntosDeEsqueleto(e);
          const a = pts[p.de];
          const b = typeof p.a === 'string' ? pts[p.a] : p.a;
          if (!a || !b) return null;
          return <line key={i} className="fig-banda" x1={a[0]} y1={y(a[1])} x2={b[0]} y2={y(b[1])} strokeWidth={2.2} strokeLinecap="round" />;
        }
        if (p.t === 'cable') {
          const m = p.de === 'tobillo' ? puntos(e, 'tobillo')[0] : puntos(e, 'mano')[0];
          return <line key={i} x1={m[0]} y1={y(m[1])} x2={p.a[0]} y2={y(p.a[1])} strokeWidth={1.6} className="fig-cable" />;
        }
        if (p.t === 'placa') {
          const t = puntos(e, 'tobillo')[0];
          const a = ((p.ang + 90) * Math.PI) / 180;
          const cx = t[0] + 9 * Math.cos((p.ang * Math.PI) / 180);
          const cy = t[1] + 9 * Math.sin((p.ang * Math.PI) / 180);
          return <line key={i} x1={cx + 22 * Math.cos(a)} y1={y(cy + 22 * Math.sin(a))} x2={cx - 22 * Math.cos(a)} y2={y(cy - 22 * Math.sin(a))} strokeWidth={6} strokeLinecap="round" className="fig-placa" />;
        }
        if (p.t === 'rodillo') {
          return ladosDe(p, e).map((lado) => {
            const c = sobreSegmento(e, p.seg, p.k, p.lado, lado);
            const r = p.r ?? 5.5;
            let forma;
            if (p.largo) {
              const [a, b] = extremosDe(e, p.seg, lado);
              const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
              const u: Vec = [((b[0] - a[0]) / l) * (p.largo / 2), ((b[1] - a[1]) / l) * (p.largo / 2)];
              forma = <path className="fig-rodillo" d={capsula([c[0] - u[0], c[1] - u[1]], [c[0] + u[0], c[1] + u[1]], r)} />;
            } else {
              forma = <circle className="fig-rodillo" cx={c[0]} cy={y(c[1])} r={r} />;
            }
            return (
              <g key={`${i}-${lado}`}>
                {p.placa ? <circle className="fig-disco" cx={c[0]} cy={y(c[1])} r={p.placa} /> : null}
                {forma}
              </g>
            );
          });
        }
        if (p.t === 'asa') {
          return manos(e).map((m, k) => <circle key={`${i}-${k}`} className="fig-asa" cx={m[0]} cy={y(m[1])} r={p.r ?? 3.8} />);
        }
        return null;
      })}
    </g>
  );
}

export type Resaltados = Record<string, NivelMusculo>;

/** Músculos principales y secundarios de un ejercicio, para marcarlos sobre el cuerpo. */
export function resaltadosDe(primarios: string[] = [], secundarios: string[] = []): Resaltados {
  const r: Resaltados = {};
  for (const m of secundarios) r[m] = 'secundario';
  for (const m of primarios) r[m] = 'principal';
  return r;
}

/**
 * Cuerpo anatómico (gris, con el relieve de los músculos) a partir del esqueleto. Los músculos que trabajan van en rojo
 * y su intensidad sigue la variable CSS `--esfuerzo` del contenedor. Las zonas que carga el ejercicio se marcan con anillos.
 */
export function Muneco({ e, zonas, musculos = {}, espalda = false }: { e: Esqueleto; zonas: string[]; musculos?: Resaltados; espalda?: boolean }) {
  const s = silueta(e, musculos, espalda);
  const marcas = marcasDeZonas(e, zonas);
  return (
    <g className="fig-cuerpo">
      {s.grupos.map((g) => {
        const d = g.formas.join('');
        return (
          <g key={g.id} className={'sil-grupo' + (g.lejano ? ' lejano' : '')}>
            <path d={d} className="sil-borde" />
            {g.formas.map((f, i) => <path key={i} d={f} className="sil-relleno" />)}
            {g.lineas.length > 0 && <path d={g.lineas.join('')} className="sil-linea" />}
            {g.musculos.map((m, i) => (
              <path key={i} d={m.d} className={`sil-musculo ${m.nivel}`}><title>{m.musculo}</title></path>
            ))}
          </g>
        );
      })}
      {marcas.map((m) => m.puntos.map((q, k) => (
        <circle key={`${m.id}-${k}`} cx={q[0]} cy={y(q[1])} r={m.id === 'z-rotula' || m.id === 'z-aquiles' ? 3.4 : 4.6} className="fig-zona" />
      )))}
    </g>
  );
}

/** Insignias numeradas que apuntan a dónde colocar cada cosa; siguen al cuerpo mientras se mueve. */
function Marcas({ ejecucion, e }: { ejecucion: Ejecucion; e: Esqueleto }) {
  const ajustes = ejecucion.ajustes ?? [];
  return (
    <g className="fig-marcas">
      {ajustes.map((a, i) => {
        const p = puntoDeAncla(e, a.ancla);
        const b: Vec = [p[0] + a.d[0], p[1] + a.d[1]];
        return (
          <g key={i}>
            <line x1={n1(p[0])} y1={n1(y(p[1]))} x2={n1(b[0])} y2={n1(y(b[1]))} />
            <circle className="punto" cx={n1(p[0])} cy={n1(y(p[1]))} r={1.8} />
            <circle className="insignia" cx={n1(b[0])} cy={n1(y(b[1]))} r={6.4} />
            <text x={n1(b[0])} y={n1(y(b[1]))} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
          </g>
        );
      })}
    </g>
  );
}

/** Encuadre que contiene el movimiento completo, con las máquinas y las insignias. */
type Escena = Pick<Ejecucion, 'vista' | 'poses' | 'props' | 'ajustes' | 'guias'>;

export function encuadre(ej: Escena): { x: number; y: number; w: number; h: number } {
  const pts: Vec[] = [];
  for (let k = 0; k <= 4; k++) {
    const e = calcular(mezclar(ej.poses[0], ej.poses[1], k / 4), ej.vista);
    pts.push(...todosLosPuntos(e));
    for (const a of ej.ajustes ?? []) {
      const p = puntoDeAncla(e, a.ancla);
      const b: Vec = [p[0] + a.d[0], p[1] + a.d[1]];
      pts.push([b[0] - 8, b[1] - 8], [b[0] + 8, b[1] + 8]);
    }
    for (const p of ej.props ?? []) {
      if (p.t !== 'rodillo') continue;
      for (const lado of ladosDe(p, e)) {
        const c = sobreSegmento(e, p.seg, p.k, p.lado, lado);
        const r = (p.placa ?? p.r ?? 5.5) + 2;
        pts.push([c[0] - r, c[1] - r], [c[0] + r, c[1] + r]);
      }
    }
  }
  for (const p of ej.props ?? []) {
    if (p.t === 'banco') pts.push([p.x[0], p.h], [p.x[1], p.h]);
    if (p.t === 'linea') pts.push(p.de, p.a);
    if (p.t === 'banda' && typeof p.a !== 'string') pts.push(p.a);
  }
  for (const k of [0, 1]) {
    const e = calcular(ej.poses[k], ej.vista);
    for (const p of ej.props ?? []) {
      if (p.t !== 'barra') continue;
      const q = p.en === 'hombro' ? e.hombro[0] : e.brazos[0].extremo;
      pts.push([q[0] - p.ancho - 26, q[1]], [q[0] + p.ancho + 26, q[1]]);
    }
  }
  pts.push([0, 0]);
  const xs = pts.map((p) => p[0]);
  const hs = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 22, maxX = Math.max(...xs) + 22;
  const minH = Math.min(0, ...hs) - 12, maxH = Math.max(...hs) + 24;
  let w = maxX - minX;
  let h = maxH - minH;
  // Proporción entre cuadrada y 4:3: lo alto no queda perdido en un marco ancho ni lo ancho en uno cuadrado.
  if (w < h) w = h; else if (w / h > 4 / 3) h = (w * 3) / 4;
  const cx = (minX + maxX) / 2;
  // El suelo queda abajo y el espacio que sobra va arriba.
  return { x: cx - w / 2, y: -(minH + h), w, h };
}

const n0 = (v: number) => Math.round(v * 10) / 10;

/** Una guía verde sobre el cuerpo. Los puntos que no existen en esta vista se ignoran. */
function GuiaSVG({ g, p }: { g: Guia; p: Puntos }) {
  if (g.t === 'linea') {
    const a = p[g.de], b = p[g.a];
    if (!a || !b) return null;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const m = g.mas ?? 6;
    const A: Vec = [a[0] - (dx / l) * m, a[1] - (dy / l) * m];
    const B: Vec = [b[0] + (dx / l) * m, b[1] + (dy / l) * m];
    return <line className="fig-guia" x1={n0(A[0])} y1={n0(y(A[1]))} x2={n0(B[0])} y2={n0(y(B[1]))} />;
  }
  if (g.t === 'vertical') {
    const a = p[g.por];
    if (!a) return null;
    const arriba = a[1] + (g.alto ?? 18);
    const abajo = g.alto ? a[1] - g.alto : 0;
    return <line className="fig-guia" x1={n0(a[0])} y1={n0(y(arriba))} x2={n0(a[0])} y2={n0(y(abajo))} />;
  }
  if (g.t === 'nivel') {
    const a = p[g.de], b = p[g.a];
    if (!a || !b) return null;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l, uy = dy / l;
    const A: Vec = [a[0] - ux * 7, a[1] - uy * 7];
    const B: Vec = [b[0] + ux * 7, b[1] + uy * 7];
    const tope = (q: Vec) => <line className="fig-guia tope" x1={n0(q[0] - uy * 3)} y1={n0(y(q[1] + ux * 3))} x2={n0(q[0] + uy * 3)} y2={n0(y(q[1] - ux * 3))} />;
    return <g><line className="fig-guia" x1={n0(A[0])} y1={n0(y(A[1]))} x2={n0(B[0])} y2={n0(y(B[1]))} />{tope(A)}{tope(B)}</g>;
  }
  const v = p[g.vertice], a = p[g.a], b = p[g.b];
  if (!v || !a || !b) return null;
  const ta = Math.atan2(a[1] - v[1], a[0] - v[0]);
  let tb = Math.atan2(b[1] - v[1], b[0] - v[0]);
  let d = tb - ta;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  tb = ta + d;
  const r = g.r ?? 11;
  const P1: Vec = [v[0] + r * Math.cos(ta), v[1] + r * Math.sin(ta)];
  const P2: Vec = [v[0] + r * Math.cos(tb), v[1] + r * Math.sin(tb)];
  const grados = Math.abs((d * 180) / Math.PI);
  const mid = ta + d / 2;
  const T: Vec = [v[0] + (r + 8) * Math.cos(mid), v[1] + (r + 8) * Math.sin(mid)];
  // De pantalla (y hacia abajo) el sentido se invierte: con d > 0 (antihorario en el mundo) el arco va en sentido horario.
  const barrido = d > 0 ? 0 : 1;
  return (
    <g>
      <path className="fig-guia arco" d={`M${n0(P1[0])},${n0(y(P1[1]))}A${r},${r} 0 0 ${barrido} ${n0(P2[0])},${n0(y(P2[1]))}`} />
      <text className="fig-guia-texto" x={n0(T[0])} y={n0(y(T[1]))} textAnchor="middle" dominantBaseline="central">{`≈${Math.round(grados / 5) * 5}°`}</text>
    </g>
  );
}

export function Guias({ guias, e }: { guias: Guia[]; e: Esqueleto }) {
  if (guias.length === 0) return null;
  const p = puntosDeEsqueleto(e);
  return <g className="fig-guias" aria-hidden="true">{guias.map((g, i) => <GuiaSVG key={i} g={g} p={p} />)}</g>;
}

export function Figura({ ejecucion, k, zonas, titulo, musculos, espalda = false, conMarcas = true }: {
  ejecucion: Escena & { ajustes?: Ejecucion['ajustes'] }; k: number; zonas: string[]; titulo: string; musculos?: Resaltados;
  espalda?: boolean;
  /** Insignias numeradas de colocación (solo en la vista principal). */
  conMarcas?: boolean;
}) {
  const marco = useMemo(() => encuadre(ejecucion), [ejecucion]);
  const e = calcular(mezclar(ejecucion.poses[0], ejecucion.poses[1], k), ejecucion.vista);
  const props = ejecucion.props ?? [];
  return (
    <svg className="figura" viewBox={`${marco.x} ${marco.y} ${marco.w} ${marco.h}`} role="img" aria-label={titulo}>
      <line x1={marco.x} y1={0} x2={marco.x + marco.w} y2={0} className="fig-suelo" strokeWidth={2} />
      <Escenario props={props} />
      <Palancas props={props} e={e} />
      <Muneco e={e} zonas={zonas} musculos={musculos} espalda={espalda} />
      <Accesorios props={props} e={e} />
      <Guias guias={ejecucion.guias ?? []} e={e} />
      {conMarcas && <Marcas ejecucion={ejecucion as Ejecucion} e={e} />}
    </svg>
  );
}

/** Lista corta de comprobaciones con ✓, como al pie de cada vista de una lámina. */
function Claves({ claves }: { claves?: string[] }) {
  if (!claves?.length) return null;
  return <ul className="claves-vista">{claves.map((c) => <li key={c}>{c}</li>)}</ul>;
}

/** La vista de control con el formato de una ejecución, para reutilizar el dibujo. */
export const comoEscena = (c: VistaControl): Escena => ({ vista: c.vista, poses: c.poses, props: c.props, guias: c.guias });

// ---------- Esquema del agarre ----------

const MITAD = { estrecho: 16, hombros: 28, ancho: 46 } as const;
const ORIENTACION = {
  prono: 'Prono: nudillos arriba',
  supino: 'Supino: nudillos abajo, palmas hacia ti',
  neutro: 'Neutro: palmas enfrentadas',
} as const;
const ANCHO_TEXTO = { estrecho: 'agarre estrecho', hombros: 'al ancho de los hombros', ancho: 'más ancho que los hombros' } as const;
const CON_TEXTO = { barra: 'barra', asas: 'asas', cuerda: 'cuerda', mancuernas: 'mancuernas', triangulo: 'triángulo' } as const;

/** Vista de frente de las manos sobre lo que se agarra: cuánto se separan y hacia dónde miran los nudillos. */
export function EsquemaAgarre({ g }: { g: Agarre }) {
  const cx = 100;
  const yb = 30;
  const m = MITAD[g.ancho];
  const xs = [cx - m, cx + m];
  const neutro = g.orientacion === 'neutro';
  const nudillos = (x: number, afuera: 1 | -1): Array<[number, number]> => {
    if (g.orientacion === 'prono') return [-4, 0, 4].map((dx) => [x + dx, yb - 4.5]);
    if (g.orientacion === 'supino') return [-4, 0, 4].map((dx) => [x + dx, yb + 4.5]);
    return [-4, 0, 4].map((dy) => [x + afuera * 3.4, yb + dy]);
  };
  const etiqueta = `Agarre ${ORIENTACION[g.orientacion].toLowerCase()}, ${ANCHO_TEXTO[g.ancho]}, con ${CON_TEXTO[g.con]}`;
  return (
    <figure className="agarre">
      <svg viewBox="0 0 200 84" role="img" aria-label={etiqueta}>
        {!neutro && <line className="objeto" x1={14} y1={yb} x2={186} y2={yb} strokeWidth={6} strokeLinecap="round" />}
        {neutro && xs.map((x) => <rect key={x} className="objeto" x={x - 3} y={yb - 15} width={6} height={30} rx={3} />)}
        <line className="ref" x1={cx - 28} y1={yb + 14} x2={cx - 28} y2={60} />
        <line className="ref" x1={cx + 28} y1={yb + 14} x2={cx + 28} y2={60} />
        <line className="ref" x1={cx - 28} y1={60} x2={cx + 28} y2={60} strokeDasharray="none" />
        <text x={cx} y={75} textAnchor="middle">ancho de los hombros</text>
        {xs.map((x, k) => (
          <g key={x}>
            <rect className="mano" x={neutro ? x - 7 : x - 9} y={neutro ? yb - 9 : yb - 7} width={neutro ? 14 : 18} height={neutro ? 18 : 14} rx={5} />
            {nudillos(x, k === 0 ? -1 : 1).map(([px, py], j) => <circle key={j} className="nudillo" cx={px} cy={py} r={1.3} />)}
          </g>
        ))}
      </svg>
      <figcaption>
        <strong>{ORIENTACION[g.orientacion]}</strong> · {ANCHO_TEXTO[g.ancho]} · {CON_TEXTO[g.con]}
        <br />{g.texto}
      </figcaption>
    </figure>
  );
}

/** Lista numerada de colocación (la misma numeración que las insignias del dibujo) y esquema del agarre. */
export function Colocacion({ ejecucion }: { ejecucion: Ejecucion }) {
  const ajustes = ejecucion.ajustes ?? [];
  if (ajustes.length === 0) return null;
  return (
    <section className="ajustes" aria-label="Cómo colocarte">
      <h4>Cómo colocarte</h4>
      <ol>
        {ajustes.map((a, i) => (
          <li key={i}><span className="num" aria-hidden="true">{i + 1}</span><span>{a.texto}</span></li>
        ))}
      </ol>
      {ejecucion.agarre && <EsquemaAgarre g={ejecucion.agarre} />}
      <p className="suave">Orientativo: cada máquina es distinta, ajusta con las palancas de la tuya.</p>
    </section>
  );
}

/** Animación del movimiento: ida y vuelta entre la posición inicial y la final. */
/** Curva suave de 0 a 1: el esfuerzo del músculo crece hacia la posición final del movimiento. */
const suavizar = (k: number) => k * k * (3 - 2 * k);

export function EjecucionAnimada({ ejecucion, zonas, titulo, mapa, musculos }: {
  ejecucion: Ejecucion; zonas: string[]; titulo: string;
  /** Mapa de músculos que se intensifica con la fase del movimiento (la variable `--esfuerzo` baja hasta él). */
  mapa?: ReactNode;
  /** Músculos que se marcan sobre el cuerpo; si no se dan, los de la propia ejecución. */
  musculos?: Resaltados;
}) {
  const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [reproduce, setReproduce] = useState(!reducido && !ejecucion.estatico);
  const [k, setK] = useState(0);
  const reloj = useRef<number | null>(null);

  useEffect(() => {
    if (!reproduce || ejecucion.estatico) return;
    const inicio = performance.now();
    const paso = (ahora: number) => {
      setK(curvaVaiven(ahora - inicio));
      reloj.current = requestAnimationFrame(paso);
    };
    reloj.current = requestAnimationFrame(paso);
    return () => { if (reloj.current !== null) cancelAnimationFrame(reloj.current); };
  }, [reproduce, ejecucion]);

  const fase = ejecucion.estatico ? ejecucion.fases[0] : k < 0.5 ? ejecucion.fases[0] : ejecucion.fases[1];
  // En los ejercicios isométricos el músculo trabaja todo el tiempo.
  const esfuerzo = ejecucion.estatico ? 1 : suavizar(k);
  const kv = ejecucion.estatico ? 0 : k;
  const res = musculos ?? (ejecucion.musculos ? resaltadosDe(ejecucion.musculos.primarios, ejecucion.musculos.secundarios) : undefined);
  const c = ejecucion.control;
  return (
    <div className="ejecucion" style={{ '--esfuerzo': esfuerzo.toFixed(3) } as CSSProperties}>
      <div className={'vistas-fig' + (c ? ' dos' : '')}>
        <figure className="vista-fig">
          {c && <figcaption>{ejecucion.titulo ?? (ejecucion.vista === 'lateral' ? 'Vista lateral' : 'Vista frontal')}</figcaption>}
          <Figura ejecucion={ejecucion} k={kv} zonas={zonas} titulo={titulo} musculos={res} />
          <Claves claves={ejecucion.claves} />
        </figure>
        {c && (
          <figure className="vista-fig">
            <figcaption>{c.titulo}</figcaption>
            <Figura ejecucion={comoEscena(c)} k={kv} zonas={zonas} titulo={`${titulo}: ${c.titulo}`} musculos={res} espalda={c.espalda} conMarcas={false} />
            <Claves claves={c.claves} />
          </figure>
        )}
      </div>
      <div className="fase-fila">
        {mapa && <div className="fase-mapa">{mapa}</div>}
        <p className="fase" aria-live="off">{fase}</p>
      </div>
      {!ejecucion.estatico && (
        <div className="controles-fig">
          <button type="button" className="secundario" onClick={() => setReproduce((r) => !r)} aria-pressed={reproduce}>
            {reproduce ? '⏸ Pausar' : '▶ Animar'}
          </button>
          <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
            onChange={(ev) => { setReproduce(false); setK(Number(ev.target.value)); }} />
        </div>
      )}
      <Colocacion ejecucion={ejecucion} />
    </div>
  );
}
