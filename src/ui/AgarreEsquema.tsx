import { useMemo } from 'react';
import type { Agarre } from '../domain/ejecucion';
import { anchoDe, type Caja } from '../domain/agarre3d';
import type { Vec } from '../domain/figura';
import { CapaSvg } from './Figura';
import { BrazosAgarre } from './BrazosAgarre';
import { CuerpoAgarre } from './CuerpoAgarre';
import { ManosAgarre, TresAgarres } from './Manos';

export const ANCHO_FRASE = {
  estrecho: 'Manos juntas, por dentro de los hombros',
  hombros: 'Manos al ancho de los hombros',
  ancho: 'Manos más abiertas que los hombros (≈1,5 veces)',
} as const;
export const PALMA_FRASE = {
  prono: 'Prono: palmas hacia abajo o hacia delante; ves el dorso y los nudillos',
  supino: 'Supino: palmas hacia arriba o hacia ti; ves la palma',
  neutro: 'Neutro: palmas enfrentadas, pulgares hacia arriba',
} as const;
const CON = { barra: 'Barra', asas: 'Asas', cuerda: 'Cuerda', mancuernas: 'Mancuernas', triangulo: 'Triángulo', banda: 'Banda o polea', suelo: 'Manos en el suelo' } as const;
const TITULO = { prono: 'Prono', supino: 'Supino', neutro: 'Neutro' } as const;
const VES = {
  prono: 'Prono: ves el dorso y los nudillos, con los pulgares por dentro.',
  supino: 'Supino: ves la palma y las uñas, con los pulgares por fuera.',
  neutro: 'Neutro: ves los pulgares de frente; las palmas se miran.',
} as const;
const VES_UNA = {
  prono: 'Prono: ves el dorso y los nudillos, con el pulgar por dentro.',
  supino: 'Supino: ves la palma y las uñas, con el pulgar por fuera.',
  neutro: 'Neutro: ves el pulgar de frente; la palma mira hacia tu cuerpo.',
} as const;

const n1 = (n: number) => Math.round(n * 10) / 10;
const xy = (v: Vec) => ({ x: n1(v[0]), y: n1(-v[1]) });
const vb = (c: Caja) => `${n1(c.x)} ${n1(c.y)} ${n1(c.w)} ${n1(c.h)}`;

/** Corchete con topes en los extremos, perpendiculares a él. */
function Corchete({ de, a, clase }: { de: Vec; a: Vec; clase: string }) {
  const dx = a[0] - de[0], dy = a[1] - de[1];
  const l = Math.hypot(dx, dy) || 1;
  const n: Vec = [(-dy / l) * 4, (dx / l) * 4];
  const p = (q: Vec, s: number) => xy([q[0] + n[0] * s, q[1] + n[1] * s]);
  return (
    <g className={clase}>
      <line x1={xy(de).x} y1={xy(de).y} x2={xy(a).x} y2={xy(a).y} />
      {[de, a].map((q, i) => <line key={i} x1={p(q, -1).x} y1={p(q, -1).y} x2={p(q, 1).x} y2={p(q, 1).y} />)}
    </g>
  );
}

/**
 * Esquema del agarre con el mismo cuerpo que las demás figuras: a la izquierda, de frente y en
 * la postura del ejercicio, la línea de cada hombro y los corchetes «tus manos» / «tus hombros»; a la derecha, tus
 * manos de cerca, vistas desde tus ojos. Debajo, los tres agarres juntos con el tuyo marcado y lo mismo con palabras.
 */
export function EsquemaAgarre({ g, ejercicioId, enfoque, breve = false }: { g: Agarre; ejercicioId?: string; enfoque?: string; /** Solo los dibujos y una frase. */ breve?: boolean }) {
  const una = !!g.una;
  const ancho = useMemo(() => anchoDe(g, ejercicioId, enfoque), [g, ejercicioId, enfoque]);
  const ves = g.con === 'suelo' ? 'Palmas apoyadas: ves los nudillos y los dedos estirados.' : una ? VES_UNA[g.orientacion] : VES[g.orientacion];
  const etiqueta = `${PALMA_FRASE[g.orientacion]}. ${una ? 'Una mano' : ANCHO_FRASE[g.ancho]}. ${CON[g.con]}.`;
  const escala = ancho.caja.w / 200;
  return (
    <figure className="agarre" aria-label={`Agarre. ${etiqueta}`}>
      <div className={una ? 'ag-paneles una' : 'ag-paneles'}>
        {!una && <div className="ag-panel">
          <p className="ag-titulo">Ancho</p>
          <svg viewBox={vb(ancho.caja)} role="img" aria-label={`${ANCHO_FRASE[g.ancho]}, comparado con tus hombros`}
            style={{ ['--ag-trazo' as string]: n1(escala), fontSize: n1(ancho.caja.w * 0.08) } as React.CSSProperties}>
            {ancho.dibujo.capas.map((c, i) => <CapaSvg key={i} c={c} />)}
            {ancho.desdeCabeza ? <BrazosAgarre c={ancho.cuadro} /> : <CuerpoAgarre c={ancho.cuadro} camara={ancho.cuadro.camara} soloBrazos />}
            <g aria-hidden="true">
              {ancho.lineasHombro.map(([a, b], i) => <line key={i} className="ag-ref" x1={xy(a).x} y1={xy(a).y} x2={xy(b).x} y2={xy(b).y} />)}
              <Corchete de={ancho.corcheteManos[0]} a={ancho.corcheteManos[1]} clase="ag-corchete mano" />
              <Corchete de={ancho.corcheteHombros[0]} a={ancho.corcheteHombros[1]} clase="ag-corchete" />
              <text {...xy(ancho.rotuloManos)} className="ag-texto mano" textAnchor="middle" dominantBaseline="central">tus manos</text>
              <text {...xy(ancho.rotuloHombros)} className="ag-texto" textAnchor="middle" dominantBaseline="central">tus hombros</text>
            </g>
          </svg>
        </div>}
        <div className="ag-panel">
          <p className="ag-titulo">{una ? 'Tu mano' : 'Tus manos'}, desde tus ojos</p>
          <ManosAgarre g={g} titulo={`Agarre ${TITULO[g.orientacion].toLowerCase()} con ${CON[g.con].toLowerCase()}. ${ves}`} />
          <p className="ag-ves">{ves}</p>
        </div>
      </div>
      {!breve && <TresAgarres actual={g.orientacion} />}
      <figcaption>
        {!breve && <dl className="ag-leyenda">
          {!una && <div><dt>Ancho</dt><dd>{ANCHO_FRASE[g.ancho]}</dd></div>}
          <div><dt>Palmas</dt><dd><strong>{TITULO[g.orientacion]}</strong>{PALMA_FRASE[g.orientacion].slice(TITULO[g.orientacion].length)}</dd></div>
          <div><dt>Con</dt><dd>{CON[g.con]}</dd></div>
        </dl>}
        <p className="suave ag-nota">{g.texto}</p>
      </figcaption>
    </figure>
  );
}
