import type { Zona } from '../domain/types';

type Forma = { tipo: 'c'; x: number; y: number; r: number } | { tipo: 'e'; x: number; y: number; rx: number; ry: number };

interface ZonaDibujo { id: string; formas: Forma[] }

const par = (f: (lado: 1 | -1) => Forma): Forma[] => [f(-1), f(1)];
const c = (x: number, y: number, r: number): Forma => ({ tipo: 'c', x, y, r });
const e = (x: number, y: number, rx: number, ry: number): Forma => ({ tipo: 'e', x, y, rx, ry });

/** Posición de cada zona sobre la silueta (coordenadas locales de una figura de 300 de alto, centrada en x = 0). */
const FRENTE: ZonaDibujo[] = [
  { id: 'z-cervical', formas: [c(0, 42, 9)] },
  { id: 'z-hombro', formas: par((l) => c(34 * l, 56, 11)) },
  { id: 'z-codo', formas: par((l) => c(44 * l, 100, 8)) },
  { id: 'z-muneca', formas: par((l) => c(48 * l, 146, 7)) },
  { id: 'z-cadera', formas: par((l) => c(19 * l, 156, 12)) },
  { id: 'z-ingle', formas: par((l) => e(8 * l, 176, 7, 11)) },
  { id: 'z-rodilla', formas: par((l) => c(14 * l, 214, 11)) },
  { id: 'z-rotula', formas: par((l) => c(14 * l, 216, 6)) },
  { id: 'z-tobillo', formas: par((l) => c(14 * l, 270, 8)) },
  { id: 'z-pie', formas: par((l) => e(15 * l, 287, 9, 5)) },
];
const ESPALDA: ZonaDibujo[] = [
  { id: 'z-cervical', formas: [c(0, 42, 9)] },
  { id: 'z-hombro', formas: par((l) => c(34 * l, 56, 11)) },
  { id: 'z-escapula', formas: par((l) => c(16 * l, 72, 10)) },
  { id: 'z-dorsal', formas: [e(0, 94, 22, 11)] },
  { id: 'z-lumbar', formas: [e(0, 124, 18, 10)] },
  { id: 'z-codo', formas: par((l) => c(44 * l, 100, 8)) },
  { id: 'z-muneca', formas: par((l) => c(48 * l, 146, 7)) },
  { id: 'z-cadera', formas: par((l) => c(19 * l, 156, 12)) },
  { id: 'z-isquiotibial', formas: par((l) => e(14 * l, 184, 9, 19)) },
  { id: 'z-rodilla', formas: par((l) => c(14 * l, 214, 10)) },
  { id: 'z-aquiles', formas: par((l) => e(14 * l, 262, 4, 10)) },
  { id: 'z-tobillo', formas: par((l) => c(14 * l, 272, 8)) },
  { id: 'z-pie', formas: par((l) => e(14 * l, 287, 8, 5)) },
];

export function Silueta() {
  return (
    <g className="cuerpo-silueta" strokeLinecap="round" strokeLinejoin="round">
      <circle cx={0} cy={22} r={14} />
      <line x1={0} y1={34} x2={0} y2={48} strokeWidth={11} />
      <path d="M -31 52 Q -34 62 -27 100 L -21 152 L 21 152 L 27 100 Q 34 62 31 52 Q 0 44 -31 52 Z" />
      {[-1, 1].map((l) => (
        <g key={l}>
          <polyline points={`${34 * l},56 ${44 * l},100 ${48 * l},146`} fill="none" strokeWidth={12} />
          <polyline points={`${12 * l},152 ${14 * l},214`} fill="none" strokeWidth={22} />
          <polyline points={`${14 * l},214 ${14 * l},272`} fill="none" strokeWidth={15} />
          <ellipse cx={15 * l} cy={287} rx={9} ry={5} />
        </g>
      ))}
    </g>
  );
}

function Capa({ zonas, valores, planificado, nombres }: {
  zonas: ZonaDibujo[]; valores: Record<string, number>; planificado: Record<string, number>; nombres: Map<string, string>;
}) {
  return (
    <g>
      {zonas.map((z) => {
        const v = valores[z.id] ?? 0;
        const p = planificado[z.id] ?? 0;
        if (v <= 0 && p <= 0) return null;
        return z.formas.map((f, i) => {
          const comun = {
            className: 'cuerpo-zona' + (v > 0 ? ' on' : '') + (p > 0 ? ' plan' : ''),
            style: v > 0 ? { fillOpacity: 0.3 + 0.62 * Math.min(1, v) } : undefined,
          };
          const t = <title>{nombres.get(z.id) ?? z.id}</title>;
          return f.tipo === 'c'
            ? <circle key={`${z.id}-${i}`} cx={f.x} cy={f.y} r={f.r} {...comun}>{t}</circle>
            : <ellipse key={`${z.id}-${i}`} cx={f.x} cy={f.y} rx={f.rx} ry={f.ry} {...comun}>{t}</ellipse>;
        });
      })}
    </g>
  );
}

/**
 * Silueta de frente y de espalda con las zonas resaltadas.
 * `valores`: de 0 a 1, intensidad con que se carga cada zona. `planificado`: zonas previstas (contorno punteado).
 */
export function Cuerpo({ zonas, valores, planificado = {}, titulo }: {
  zonas: Zona[]; valores: Record<string, number>; planificado?: Record<string, number>; titulo: string;
}) {
  const nombres = new Map(zonas.map((z) => [z.id, z.nombre]));
  return (
    <svg className="cuerpo" viewBox="0 0 300 322" role="img" aria-label={titulo}>
      <g transform="translate(75 6)">
        <Silueta />
        <Capa zonas={FRENTE} valores={valores} planificado={planificado} nombres={nombres} />
        <text x={0} y={314} textAnchor="middle" className="cuerpo-rotulo">Frente</text>
      </g>
      <g transform="translate(225 6)">
        <Silueta />
        <Capa zonas={ESPALDA} valores={valores} planificado={planificado} nombres={nombres} />
        <text x={0} y={314} textAnchor="middle" className="cuerpo-rotulo">Espalda</text>
      </g>
    </svg>
  );
}
