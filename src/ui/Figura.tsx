import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Ejecucion, Guia, Prop, VistaControl } from '../domain/ejecucion';
import { EsquemaAgarre } from './AgarreEsquema';
import { puntosDeEsqueleto, type Puntos } from '../domain/alineacion';
import { colocarPiezas } from '../domain/piezas';
import { CuerpoVectorial } from './CuerpoVectorial';
import type { Capa } from '../domain/primeraPersona';
import { delanteDelPecho, silueta, type NivelMusculo } from '../domain/silueta';
import { alCruzar, caraEnFigura, centroPuno, enEspejo, type Cara } from '../domain/caraMano';
import type { Orientacion } from '../domain/manos';
import { ManoYAgarre, type LoAgarrado, type ManoPuesta } from './Manos';
import { curvaVaiven } from './vaiven';
import {
  centroMano, calcular, enColumna, enTronco, extremosDe, pie, poseEn, puntoDeAncla, puntos, sobreSegmento, todosLosPuntos,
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

/** Con esto en escena las manos van cerradas. */
const AGARRA = new Set<Prop['t']>(['barra', 'asa', 'cable', 'mancuerna', 'kettlebell', 'agarre']);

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
        if (p.t === 'bancoFrente') {
          const a = p.ancho, b = p.ancho * 0.9;
          return (
            <g key={i}>
              {[-1, 1].map((s) => <line key={s} className="fig-estructura" x1={s * (a - 6)} y1={y(p.h - 6)} x2={s * (a - 6)} y2={y(p.h - p.patas)} strokeWidth={4} />)}
              <path className="fig-banco-canto" d={`M${-a},${y(p.h)}L${a},${y(p.h)}L${a},${y(p.h - 7)}L${-a},${y(p.h - 7)}Z`} />
              <path className="fig-banco-tapa" d={`M${-a},${y(p.h)}L${a},${y(p.h)}L${b},${y(p.h + p.fondo)}L${-b},${y(p.h + p.fondo)}Z`} />
            </g>
          );
        }
        if (p.t === 'pared') {
          const alto = p.alto ?? 190;
          const x0 = p.hacia === 1 ? p.x : p.x - 9;
          return (
            <g key={i}>
              <rect className="fig-pared" x={x0} y={y(alto)} width={9} height={alto} />
              <path className="fig-pared-trama" d={Array.from({ length: Math.floor(alto / 12) }, (_, k) => `M${x0},${-12 * k - 9}l9,-9`).join('')} />
              <line className="fig-pared-cara" x1={p.x} y1={y(alto)} x2={p.x} y2={0} />
            </g>
          );
        }
        if (p.t === 'cajon') {
          return (
            <g key={i}>
              <rect className="fig-cajon" x={p.x[0]} y={y(p.h)} width={p.x[1] - p.x[0]} height={p.h} rx={1.6} />
              <rect className="fig-cajon-tapa" x={p.x[0]} y={y(p.h)} width={p.x[1] - p.x[0]} height={3} rx={1.5} />
            </g>
          );
        }
        if (p.t === 'colchoneta') return <rect key={i} className="fig-colchoneta" x={p.x[0]} y={-1.6} width={p.x[1] - p.x[0]} height={2.6} rx={1.3} />;
        if (p.t === 'torre') {
          const alto = p.alto ?? Math.max(p.polea[1] + 8, 60);
          return (
            <g key={i}>
              <line className="fig-estructura" x1={p.x} y1={y(alto)} x2={p.x} y2={0} strokeWidth={5} />
              <line className="fig-estructura" x1={p.x - 14} y1={-1.5} x2={p.x + 14} y2={-1.5} strokeWidth={4} />
              <line className="fig-estructura" x1={p.x} y1={y(p.polea[1])} x2={p.polea[0]} y2={y(p.polea[1])} strokeWidth={3.4} />
              <circle className="fig-polea" cx={p.polea[0]} cy={y(p.polea[1])} r={4.2} />
              <circle className="fig-polea-eje" cx={p.polea[0]} cy={y(p.polea[1])} r={1.3} />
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

/** Centro del puño de cada mano visible: ahí va lo que se agarra. */
const manos = (e: Esqueleto) => [0, 1].slice(0, e.vista === 'frontal' ? 2 : 1).map((i) => centroMano(e, i));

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

const medio = (a: Vec, b: Vec): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Mancuerna, kettlebell o barra en el puño: gira con la mano. */
function Pesa({ p, e, k }: { p: Extract<Prop, { t: 'mancuerna' | 'agarre' | 'kettlebell' }>; e: Esqueleto; k: 0 | 1 }) {
  const c = centroMano(e, k);
  const giro = `translate(${n1(c[0])} ${n1(y(c[1]))}) rotate(${n1(-e.manos[k].dir)})`;
  if (p.t === 'agarre') {
    if (p.oculto) return null;
    return (
      <g transform={giro}>
        {p.disco ? <><circle className="fig-hierro" r={p.disco} /><circle className="fig-hierro-luz" r={p.disco * 0.62} /></> : null}
        <circle className="fig-acero" r={1.9} />
      </g>
    );
  }
  if (p.t === 'kettlebell') {
    const r = p.r ?? 8.5;
    return (
      <g transform={giro}>
        <path className="fig-asa-kb" d={`M${r * 0.75},${-r * 0.55}C-1,${-r * 0.75} -2,${-r * 0.3} -1.6,0C-2,${r * 0.3} -1,${r * 0.75} ${r * 0.75},${r * 0.55}`} />
        <circle className="fig-hierro" cx={r * 1.35} r={r} />
        <path className="fig-hierro-luz" d={`M${r * 1.35 - r * 0.5},${-r * 0.55}a${r * 0.75},${r * 0.75} 0 0 1 ${r},0`} />
      </g>
    );
  }
  const r = p.r ?? 4.6;
  if (p.hueca) return <g transform={giro}><circle className="fig-hierro hueca" r={r + 1.4} /><circle className="fig-acero" r={1.5} /></g>;
  if (!p.largo) return <g transform={giro}><circle className="fig-hierro" r={r} /><circle className="fig-hierro-luz" r={r * 0.6} /><circle className="fig-acero" r={1.4} /></g>;
  return (
    <g transform={giro}>
      <rect className="fig-acero" x={-1.4} y={-7} width={2.8} height={14} rx={1.2} />
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect className="fig-hierro" x={-r} y={s === 1 ? 5 : -11} width={2 * r} height={6} rx={1.4} />
          <rect className="fig-hierro" x={-r * 0.75} y={s === 1 ? 10.6 : -13.2} width={1.5 * r} height={2.6} rx={1} />
        </g>
      ))}
    </g>
  );
}

/** Lo que se agarra o se apoya sobre el cuerpo: discos, cables, rodillos y asas. Va encima del muñeco. */
export function Accesorios({ props, e }: { props: Prop[]; e: Esqueleto }) {
  return (
    <g className="fig-accesorios">
      {props.map((p, i) => {
        if (p.t === 'disco') {
          const pts = p.en === 'cadera' ? puntos(e, 'cadera') : p.en === 'mano' ? [0, 1].map((k) => centroMano(e, k)) : p.en === 'hombro' ? puntos(e, 'hombro') : p.en === 'rodilla' ? puntos(e, 'rodilla') : puntos(e, 'tobillo');
          const d = p.d ?? [0, 0];
          if (p.canto) {
            // Entre la mano y el pecho, paralelo a la parte alta del tronco.
            const a = enColumna(e, 0.6), b = enColumna(e, 0.98), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            const u: Vec = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], r = p.r ?? 10;
            const c: Vec = [pts[0][0] - u[1] * 2.6, pts[0][1] + u[0] * 2.6];
            return <line key={i} className="fig-canto" x1={c[0] - u[0] * r} y1={y(c[1] - u[1] * r)} x2={c[0] + u[0] * r} y2={y(c[1] + u[1] * r)} strokeWidth={4.4} strokeLinecap="round" />;
          }
          return (p.i !== undefined ? pts.slice(p.i, p.i + 1) : pts.slice(0, e.vista === 'frontal' ? 2 : 1)).map((q, k) => <circle key={`${i}-${k}`} className="fig-disco" cx={q[0] + d[0]} cy={y(q[1] + d[1])} r={p.r ?? 5} />);
        }
        if (p.t === 'plataforma') {
          const h = Math.max(...puntos(e, 'tobillo').map((q) => q[1])), [abajo, arriba] = p.alto;
          return (
            <g key={i}>
              <rect className="fig-placa-frente" x={-p.ancho} y={y(h + arriba)} width={2 * p.ancho} height={arriba + abajo} rx={3} />
              {[0.25, 0.5, 0.75].map((f) => <line key={f} className="fig-placa-raya" x1={-p.ancho + 3} x2={p.ancho - 3} y1={y(h - abajo + f * (arriba + abajo))} y2={y(h - abajo + f * (arriba + abajo))} />)}
              <line className="fig-placa-raya" x1={0} x2={0} y1={y(h + arriba - 2)} y2={y(h - abajo + 2)} />
            </g>
          );
        }
        if (p.t === 'barra') {
          const pts = p.en === 'hombro' ? e.hombro : p.en === 'cadera' ? e.cadera : [0, 1].map((k) => centroMano(e, k));
          const cx = (pts[0][0] + pts[pts.length - 1][0]) / 2;
          const h = (pts[0][1] + pts[pts.length - 1][1]) / 2 + (p.dh ?? 0);
          return (
            <g key={i}>
              <line className="fig-barra" x1={cx - p.ancho} y1={y(h)} x2={cx + p.ancho} y2={y(h)} strokeWidth={2.6} strokeLinecap="round" />
              {!p.lisa && [-1, 1].map((s) => <rect key={s} className="fig-disco" x={cx + s * (p.ancho - 6) - 2.5} y={y(h) - 11} width={5} height={22} rx={1.5} />)}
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
          const m = p.de === 'barra' ? medio(centroMano(e, 0), centroMano(e, 1)) : p.de === 'tobillo' ? puntos(e, 'tobillo')[p.i ?? 0] : centroMano(e, p.i ?? 0);
          return <line key={i} x1={m[0]} y1={y(m[1])} x2={p.a[0]} y2={y(p.a[1])} strokeWidth={1.6} className="fig-cable" />;
        }
        if (p.t === 'mancuerna' || p.t === 'agarre' || p.t === 'kettlebell') {
          const lados: Array<0 | 1> = p.i === 0 || p.i === 1 ? [p.i] : p.t !== 'kettlebell' && e.vista === 'frontal' ? [0, 1] : [0];
          return lados.map((k) => <Pesa key={`${i}-${k}`} p={p} e={e} k={k} />);
        }
        if (p.t === 'comba') {
          const m = [0, 1].map((k) => centroMano(e, k)), aire = Math.max(0, Math.min(1, (puntos(e, 'tobillo')[0][1] - 8) / 8));
          // El punto más lejano de la cuerda, y los tiradores que la llevan hasta él (la curva llega a 3/4 de ellos).
          const lejos = 212 - 211 * aire, media = (m[0][1] + m[1][1]) / 2, t = media + (lejos - media) / 0.75;
          return <path key={i} className="fig-cable" fill="none" d={`M${n1(m[0][0])},${n1(y(m[0][1]))}C${n1(m[0][0] + 18)},${n1(y(t))} ${n1(m[1][0] - 18)},${n1(y(t))} ${n1(m[1][0])},${n1(y(m[1][1]))}`} />;
        }
        if (p.t === 'placa') {
          const t = puntos(e, 'tobillo')[0];
          const a = ((p.ang + 90) * Math.PI) / 180;
          const b = p.bola ? pie(e, 0).bola : null;
          const cx = (b ? b[0] : t[0]) + (b ? 3 : 11) * Math.cos((p.ang * Math.PI) / 180);
          const cy = (b ? b[1] : t[1]) + (b ? 3 : 11) * Math.sin((p.ang * Math.PI) / 180);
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

/** Nombres de músculo que se escriben de otra forma en los ejercicios propios. */
const ALIAS: Record<string, string> = { dorsales: 'dorsal ancho', antebrazos: 'antebrazo', 'glúteos': 'glúteo mayor' };

/** Músculos principales y secundarios de un ejercicio, para marcarlos sobre el cuerpo. */
export function resaltadosDe(primarios: string[] = [], secundarios: string[] = []): Resaltados {
  const r: Resaltados = {};
  for (const m of secundarios) r[ALIAS[m] ?? m] = 'secundario';
  for (const m of primarios) r[ALIAS[m] ?? m] = 'principal';
  return r;
}

/**
 * Cuerpo anatómico (gris, con el relieve de los músculos) a partir del esqueleto. Los músculos que trabajan van en rojo
 * y su intensidad sigue la variable CSS `--esfuerzo` del contenedor. Las zonas que carga el ejercicio se marcan con anillos.
 */
/** Las imágenes de las piezas (Vite resuelve sus URL). */
const URL_PIEZA = import.meta.glob('../assets/piezas/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urlPieza = (n: string) => URL_PIEZA[`../assets/piezas/${n}.webp`];

/** Una capa de un dibujo 3D. */
export function CapaSvg({ c }: { c: Capa }) {
  return <path d={c.d} className={c.clase}>{c.titulo && <title>{c.titulo}</title>}</path>;
}

/**
 * Cuerpo armado con las piezas ilustradas (tronco, brazos, piernas, cabeza), en gris; encima, los músculos que trabajan
 * en rojo (con fusión «multiplicar», así se ve la textura de la ilustración) y su intensidad sigue `--esfuerzo`.
 * Las zonas que carga el ejercicio se marcan con anillos.
 */
/** Músculos del tren inferior: si el ejercicio trabaja uno como principal, su figura usa el muñeco vectorial. */
const TREN_INFERIOR = new Set([
  'cuádriceps', 'isquiotibiales', 'glúteo mayor', 'glúteo medio', 'glúteo menor', 'aductores', 'gemelos', 'sóleo',
  'tibial anterior', 'estabilizadores del tobillo', 'flexores de cadera', 'tensor de la fascia lata', 'rotadores externos de cadera',
]);
export const esTrenInferior = (m: Resaltados): boolean => Object.entries(m).some(([k, n]) => n === 'principal' && TREN_INFERIOR.has(k));

export function Muneco({ e, zonas, musculos = {}, espalda = false, agarra = false, vectorial, sinMano }: {
  e: Esqueleto; zonas: string[]; musculos?: Resaltados; espalda?: boolean;
  /** Las manos sostienen algo: puño en vez de mano abierta. */
  agarra?: boolean;
  /** Cuerpo vectorial (cada músculo una pieza) en vez de las piezas ilustradas; por defecto, en los ejercicios de tren inferior. */
  vectorial?: boolean;
  /** Brazos cuya mano se dibuja aparte, con su agarre. */
  sinMano?: ReadonlyArray<0 | 1>;
}) {
  const marcas = marcasDeZonas(e, zonas);
  if (vectorial ?? true) {
    return (
      <g className="fig-cuerpo">
        <CuerpoVectorial e={e} musculos={musculos} espalda={espalda} agarra={agarra} sinMano={sinMano} />
        {marcas.map((m) => m.puntos.map((q, k) => (
          <circle key={`${m.id}-${k}`} cx={q[0]} cy={y(q[1])} r={m.id === 'z-rotula' || m.id === 'z-aquiles' ? 3.4 : 4.6} className="fig-zona" />
        )))}
      </g>
    );
  }
  const piezas = colocarPiezas(e, { espalda, agarra });
  const s = silueta(e, musculos, espalda);
  return (
    <g className="fig-cuerpo">
      {piezas.map((p, i) => (
        <image key={i} href={urlPieza(p.pieza)} width={p.w} height={p.h} preserveAspectRatio="none"
          transform={`matrix(${p.m.map((v) => Math.round(v * 1000) / 1000).join(' ')})`}
          className={'pz' + (p.lejano ? ' lejano' : '')} />
      ))}
      <g className="pz-musculos">
        {s.grupos.flatMap((g) => g.musculos.map((m, i) => (
          <path key={`${g.id}-${i}`} d={m.d} className={`sil-musculo ${m.nivel}` + (g.lejano ? ' lejano' : '')}><title>{m.musculo}</title></path>
        )))}
      </g>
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
type Escena = Pick<Ejecucion, 'vista' | 'poses' | 'media' | 'props' | 'ajustes' | 'guias' | 'cerca'>;

export function encuadre(ej: Escena): { x: number; y: number; w: number; h: number } {
  const pts: Vec[] = [];
  for (let k = 0; k <= 4; k++) {
    const e = calcular(poseEn(ej, k / 4), ej.vista);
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
    if (p.t === 'cajon') pts.push([p.x[0], p.h], [p.x[1], p.h]);
    if (p.t === 'pared') pts.push([p.x + p.hacia * 6 - p.hacia * 22, 0]);
    if (p.t === 'torre') pts.push([p.x, p.polea[1]], p.polea);
    if (p.t === 'comba') pts.push([0, 212]);
    if (p.t === 'bancoFrente') pts.push([-p.ancho, p.h], [p.ancho, p.h + p.fondo]);
    if (p.t === 'banda' && typeof p.a !== 'string') pts.push(p.a);
  }
  for (const k of [0, 1]) {
    const e = calcular(ej.poses[k], ej.vista);
    for (const p of ej.props ?? []) {
      if (p.t !== 'barra') continue;
      const q = p.en === 'hombro' ? e.hombro[0] : p.en === 'cadera' ? e.cadera[0] : e.brazos[0].extremo;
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

/** Dónde se apoya y se aplasta el cuerpo: los bancos y el suelo. */
const apoyosDe = (props: Prop[] = []): Esqueleto['apoyos'] => [
  ...props.flatMap((p) => (p.t === 'banco' ? [{ x: p.x, h: p.h + 3.5 }] : p.t === 'cajon' ? [{ x: p.x, h: p.h }] : [])),
  { x: [-600, 600], h: 0 },
];

const detras = (p: Prop): boolean => 'detras' in p && !!p.detras;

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

interface Sitio { x: number; y: number; r: number; /** De qué mano es. */ i: 0 | 1 }
/** El rincón del encuadre más despejado durante todo el movimiento, para poner la mano de cerca. */
function sitioLupa(ej: Escena, lados: Array<0 | 1>): Sitio {
  const b = marcoDe(ej), r = Math.min(b.w, b.h) * 0.145, pts: Array<[number, number, number]> = [];
  /** Un tramo del dibujo con su medio grosor. */
  const tramo = (a: Vec, c: Vec, g: number) => { for (let t = 0; t <= 1; t += 0.125) pts.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, g]); };
  const manosEn: Vec[][] = lados.map(() => []);
  for (const k of [0, 0.25, 0.5, 0.75, 1]) {
    const e = calcular(poseEn(ej, k), ej.vista);
    e.brazos.forEach((q, i) => { tramo(e.hombro[i], q.articulacion, 5); tramo(q.articulacion, centroMano(e, i), 5); });
    e.piernas.forEach((q, i) => { tramo(e.cadera[i], q.articulacion, 9); tramo(q.articulacion, q.extremo, 6); });
    tramo(e.cadera[0], e.base, 13); pts.push([...e.cabeza, 11]);
    lados.forEach((i, n) => { const m = centroMano(e, i); pts.push([...m, 11]); manosEn[n].push(m); });
    for (const a of ej.ajustes ?? []) { const p = puntoDeAncla(e, a.ancla); pts.push([p[0] + a.d[0], p[1] + a.d[1], 7]); }
    for (const p of ej.props ?? []) {
      if (p.t === 'cable') tramo(centroMano(e, p.i ?? 0), p.a, 1);
      if (p.t === 'asa' && p.pivote) for (const i of lados) tramo(centroMano(e, i), p.pivote, 3);
    }
  }
  for (const p of ej.props ?? []) {
    if (p.t === 'linea') tramo(p.de, p.a, 3);
    if (p.t === 'banco') tramo([p.x[0], p.h], [p.x[1], p.h], 4);
    if (p.t === 'torre') { tramo([p.x, 0], [p.x, p.polea[1]], 3); tramo([p.x, p.polea[1]], p.polea, 3); }
  }
  const m = r + b.w * 0.02, entre = (a: number, c: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n);
  const sitios = entre(b.x + m, b.x + b.w - m, 8).flatMap((x) => entre(b.y + m, b.y + b.h - m - b.h * 0.06, 8).flatMap((q) => lados.map((i): Sitio => ({ x, y: q, r, i }))));
  const libre = (s: Sitio) => Math.min(r * 0.18, ...pts.map((p) => Math.hypot(p[0] - s.x, -p[1] - s.y) - p[2] - r));
  const cerca = (s: Sitio) => Math.max(...manosEn[lados.indexOf(s.i)].map((p) => Math.hypot(p[0] - s.x, -p[1] - s.y)));
  // Primero, que no tape nada; entre los despejados, el más cercano a la mano.
  return sitios.sort((p, q) => libre(q) - libre(p) || cerca(p) - cerca(q))[0];
}
const marcoDe = (ej: Escena) => { if (!ej.cerca) return encuadre(ej); const [[x0, h0], [x1, h1]] = ej.cerca; return { x: x0, y: -h1, w: x1 - x0, h: h1 - h0 }; };

/** La mano de cerca, girada como en el cuerpo: en una pantalla de teléfono es donde se distingue el agarre. */
function LupaMano({ sitio: s, m, con, recta }: { sitio: Sitio; m: ManoPuesta; con: LoAgarrado; recta: boolean }) {
  const id = useId().replace(/:/g, ''), escala = s.r / 8.6;
  // El dibujo va de la muñeca a la punta de los dedos: se centra en el puño, algo hacia la muñeca.
  const g = (m.dir * Math.PI) / 180, c: Vec = [m.c[0], -m.c[1]], d = Math.hypot(c[0] - s.x, c[1] - s.y) || 1;
  const de: Vec = [s.x + ((c[0] - s.x) / d) * s.r, s.y + ((c[1] - s.y) / d) * s.r];
  return (
    <g className="lupa-mano" aria-hidden="true">
      <line x1={n1(de[0])} y1={n1(de[1])} x2={n1(c[0])} y2={n1(c[1])} className="lm-hilo" />
      <clipPath id={`lm${id}`}><circle cx={n1(s.x)} cy={n1(s.y)} r={n1(s.r)} /></clipPath>
      <circle cx={n1(s.x)} cy={n1(s.y)} r={n1(s.r)} className="lm-fondo" />
      <g clipPath={`url(#lm${id})`}><ManoYAgarre m={{ ...m, c: [s.x + 2 * escala * Math.cos(g), -s.y + 2 * escala * Math.sin(g)], escala }} con={con} recta={recta} /></g>
      <circle cx={n1(s.x)} cy={n1(s.y)} r={n1(s.r)} className="lm-aro" />
    </g>
  );
}

/** Qué manos del dibujo llevan el agarre elegido, con qué y qué cara enseñan. De lado, solo la cercana. */
function manosConAgarre(ej: Escena, espalda: boolean, o: Orientacion): { lados: Array<0 | 1>; con: LoAgarrado; cara: Cara; lupa: Sitio } | null {
  const props = ej.props ?? [], p = props.find((q) => q.t === 'mancuerna' || q.t === 'agarre' || q.t === 'asa');
  if (!p && !props.some((q) => q.t === 'barra' && q.en === 'mano')) return null;
  const i = p && 'i' in p ? p.i : undefined, brazosArriba = Math.sin((calcular(ej.poses[0], ej.vista).manos[0].dir * Math.PI) / 180) > 0.5;
  // En un remo visto por detrás, el cuerpo tapa las manos.
  if (espalda && p?.t === 'agarre' && p.oculto && !brazosArriba) return null;
  const lados: Array<0 | 1> = ej.vista === 'lateral' ? [0] : i === 0 || i === 1 ? [i] : [0, 1];
  return { lados, con: p?.t === 'mancuerna' ? 'mancuerna' : p?.t === 'asa' ? 'asa' : 'barra', cara: caraEnFigura(o, ej.vista, espalda, ej.poses), lupa: sitioLupa(ej, lados) };
}

export function Figura({ ejecucion, k, zonas, titulo, musculos, espalda = false, conMarcas = true, mano, lupa, marco: fijo, children }: {
  ejecucion: Escena & { ajustes?: Ejecucion['ajustes']; cerca?: Ejecucion['cerca'] }; k: number; zonas: string[]; titulo: string; musculos?: Resaltados;
  espalda?: boolean;
  /** Insignias numeradas de colocación (solo en la vista principal). */
  conMarcas?: boolean;
  /** Con qué agarre se dibujan las manos: enseñan la palma, el dorso o el canto según desde dónde se mira. */
  mano?: Orientacion;
  /** Zona que se amplía al lado: se marca con un recuadro. */
  lupa?: { x: number; y: number; w: number; h: number };
  /** Encuadre propio, para mirar de cerca una parte. */
  marco?: { x: number; y: number; w: number; h: number };
  /** Marcas que van encima del dibujo. */
  children?: ReactNode;
}) {
  const entero = useMemo(() => marcoDe(ejecucion), [ejecucion]);
  const marco = fijo ?? entero;
  const e = { ...calcular(poseEn(ejecucion, k), ejecucion.vista), apoyos: apoyosDe(ejecucion.props) };
  const props = ejecucion.props ?? [];
  const piso = props.find((p) => p.t === 'piso');
  const conMano = useMemo(() => (mano ? manosConAgarre(ejecucion, espalda, mano) : null), [ejecucion, espalda, mano]);
  const conBarra = props.some((p) => p.t === 'barra' && p.en === 'mano');
  // Por detrás, las manos que están delante del pecho no se ven.
  const puestas = (conMano?.lados ?? []).filter((i) => !(espalda && delanteDelPecho(e, i, 22, 64))).map((i) => ({ i, m: { c: centroPuno(e, i), dir: e.manos[i].dir, cara: alCruzar(conMano!.cara, e, i, ejecucion.poses), espejo: enEspejo(ejecucion.vista, espalda, i) } }));
  // Lo que se agarra va entre los dedos: se dibuja con la mano, y no encima de ella.
  const sueltos = conMano ? props.filter((p) => p.t !== 'mancuerna' && p.t !== 'agarre' && p.t !== 'asa') : props;
  return (
    <svg className="figura" viewBox={`${marco.x} ${marco.y} ${marco.w} ${marco.h}`} role="img" aria-label={titulo}>
      {piso ? (
        <>
          <rect className="fig-piso" x={marco.x} y={marco.y} width={marco.w} height={marco.h} />
          {/* Baldosas: se juntan hacia el fondo, y así se ve que el cuerpo está tumbado y no de pie. */}
          <path className="fig-piso-junta" d={[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((n) => `M${n * 40},${y(-20)}L${n * 26},${y(piso.h)}`).join('') + [0, 32, 61, 87, 111, 133, 153, 171].map((h) => `M-300,${y(h)}L300,${y(h)}`).join('')} />
        </>
      ) : <line x1={marco.x} y1={0} x2={marco.x + marco.w} y2={0} className="fig-suelo" strokeWidth={2} />}
      <Escenario props={props} />
      <Palancas props={props} e={e} />
      <Accesorios props={sueltos.filter(detras)} e={e} />
      <Muneco e={e} zonas={zonas} musculos={musculos} espalda={espalda} agarra={props.some((p) => AGARRA.has(p.t) && (p.t !== 'cable' || p.de !== 'tobillo') || (p.t === 'disco' && p.en === 'mano'))} sinMano={conMano?.lados} />
      <Accesorios props={sueltos.filter((p) => !detras(p))} e={e} />
      {puestas.map(({ i, m }) => (
        <g key={i}><ManoYAgarre m={m} con={conMano!.con} recta={conBarra} /></g>
      ))}
      {conMano && !fijo && <LupaMano sitio={conMano.lupa} m={{ c: centroPuno(e, conMano.lupa.i), dir: e.manos[conMano.lupa.i].dir, cara: alCruzar(conMano.cara, e, conMano.lupa.i, ejecucion.poses), espejo: enEspejo(ejecucion.vista, espalda, conMano.lupa.i) }} con={conMano.con} recta={conBarra} />}
      <Guias guias={ejecucion.guias ?? []} e={e} />
      {conMarcas && <Marcas ejecucion={ejecucion as Ejecucion} e={e} />}
      {lupa && <rect className="fig-lupa" x={n1(lupa.x)} y={n1(lupa.y)} width={n1(lupa.w)} height={n1(lupa.h)} rx={3} />}
      {children}
    </svg>
  );
}

/** Lista corta de comprobaciones con ✓, como al pie de cada vista de una lámina. */
function Claves({ claves }: { claves?: string[] }) {
  if (!claves?.length) return null;
  return <ul className="claves-vista">{claves.map((c) => <li key={c}>{c}</li>)}</ul>;
}

/** La vista de control con el formato de una ejecución, para reutilizar el dibujo. */
export const comoEscena = (c: VistaControl): Escena => ({ vista: c.vista, poses: c.poses, media: c.media, props: c.props, guias: c.guias, cerca: c.cerca });

// El esquema del agarre vive en AgarreEsquema.tsx.
export { EsquemaAgarre } from './AgarreEsquema';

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

export function EjecucionAnimada({ ejecucion, zonas, titulo, mapa, musculos, conColocacion = true }: {
  ejecucion: Ejecucion; zonas: string[]; titulo: string;
  /** Lista de colocación y agarre debajo del dibujo (la hoja del ejercicio la muestra en sus pasos). */
  conColocacion?: boolean;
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
          <Figura ejecucion={ejecucion} k={kv} zonas={zonas} titulo={titulo} musculos={res} espalda={ejecucion.espalda} />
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
      {conColocacion && <Colocacion ejecucion={ejecucion} />}
    </div>
  );
}
