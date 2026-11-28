import type { Agarre } from '../domain/ejecucion';

/** Medio ancho de las manos (en el dibujo) y frase clara para cada anchura. */
const MANOS = { estrecho: 17, hombros: 34, ancho: 54 } as const;
const HOMBRO = 31;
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
const CON = { barra: 'barra', asas: 'asas', cuerda: 'cuerda', mancuernas: 'mancuernas', triangulo: 'triángulo' } as const;
const TITULO = { prono: 'Prono', supino: 'Supino', neutro: 'Neutro' } as const;

/** De frente: una persona sosteniendo el agarre, con la línea de cada hombro bajando hasta las manos. */
function Anchura({ g }: { g: Agarre }) {
  const cx = 92;
  const yb = 92;
  const m = MANOS[g.ancho];
  const manos = [cx - m, cx + m];
  const hombros = [cx - HOMBRO, cx + HOMBRO];
  const vertical = g.orientacion === 'neutro';
  return (
    <g>
      <text x={8} y={14} className="ag-titulo">1 · ANCHO DE LAS MANOS</text>
      {/* Líneas de los hombros: bajan hasta debajo de la barra. */}
      {hombros.map((x) => <line key={x} className="ag-ref" x1={x} y1={46} x2={x} y2={150} />)}
      {/* Cuerpo de frente. */}
      <path className="ag-cuerpo" d={`M${cx - 34},56 Q${cx - 33},45 ${cx - 22},44 L${cx + 22},44 Q${cx + 33},45 ${cx + 34},56 L${cx + 27},120 L${cx - 27},120 Z`} />
      <rect className="ag-cuerpo" x={cx - 5} y={33} width={10} height={13} rx={3} />
      <circle className="ag-cuerpo" cx={cx} cy={25} r={11} />
      {/* Brazos: del hombro a la mano. */}
      {manos.map((x, i) => (
        <path key={x} className="ag-cuerpo" d={`M${hombros[i] - 4.5},50 L${x - 4},${yb - 3} L${x + 4},${yb - 3} L${hombros[i] + 4.5},50 Z`} strokeLinejoin="round" />
      ))}
      {/* Lo que se agarra. */}
      {g.con === 'barra' && <line className="ag-objeto" x1={10} y1={yb} x2={174} y2={yb} strokeWidth={4} strokeLinecap="round" />}
      {g.con === 'triangulo' && <path className="ag-objeto-l" d={`M${manos[0]},${yb + 8} L${cx},${yb - 12} L${manos[1]},${yb + 8}`} />}
      {g.con === 'cuerda' && <path className="ag-objeto-l" d={`M${manos[0]},${yb + 8} Q${cx},${yb - 14} ${manos[1]},${yb + 8}`} />}
      {(g.con === 'mancuernas' || g.con === 'asas' || g.con === 'triangulo' || g.con === 'cuerda') && manos.map((x) => (
        vertical
          ? <g key={x}><rect className="ag-objeto" x={x - 2} y={yb - 12} width={4} height={24} rx={2} />{g.con === 'mancuernas' && <><rect className="ag-objeto" x={x - 6} y={yb - 19} width={12} height={7} rx={2} /><rect className="ag-objeto" x={x - 6} y={yb + 12} width={12} height={7} rx={2} /></>}</g>
          : <g key={x}><rect className="ag-objeto" x={x - 12} y={yb - 2} width={24} height={4} rx={2} />{g.con === 'mancuernas' && <><rect className="ag-objeto" x={x - 19} y={yb - 6} width={7} height={12} rx={2} /><rect className="ag-objeto" x={x + 12} y={yb - 6} width={7} height={12} rx={2} /></>}</g>
      ))}
      {manos.map((x) => <rect key={x} className="ag-mano" x={vertical ? x - 5 : x - 6.5} y={vertical ? yb - 7 : yb - 5.5} width={vertical ? 10 : 13} height={vertical ? 14 : 11} rx={4} />)}
      {/* Corchetes: tus manos (ámbar) frente a tus hombros (gris). */}
      <g className="ag-corchete mano">
        <line x1={manos[0]} y1={112} x2={manos[1]} y2={112} />
        <line x1={manos[0]} y1={107} x2={manos[0]} y2={117} />
        <line x1={manos[1]} y1={107} x2={manos[1]} y2={117} />
      </g>
      <text x={cx} y={127} textAnchor="middle" className="ag-texto mano">tus manos</text>
      <g className="ag-corchete">
        <line x1={hombros[0]} y1={140} x2={hombros[1]} y2={140} />
        <line x1={hombros[0]} y1={135} x2={hombros[0]} y2={145} />
        <line x1={hombros[1]} y1={135} x2={hombros[1]} y2={145} />
      </g>
      <text x={cx} y={157} textAnchor="middle" className="ag-texto">tus hombros</text>
    </g>
  );
}

/** Primer plano de tu mano derecha, como la ves: el dorso con los nudillos, la palma o el puño de lado. */
function Palma({ g }: { g: Agarre }) {
  const x0 = 196;
  const cx = x0 + 62;
  return (
    <g>
      <text x={x0 + 4} y={14} className="ag-titulo">2 · LO QUE VES DE TU MANO</text>
      {g.orientacion === 'prono' && (
        <g>
          <line className="ag-objeto" x1={x0 + 6} y1={72} x2={x0 + 118} y2={72} strokeWidth={7} strokeLinecap="round" />
          {/* Dorso: la barra queda bajo los dedos. */}
          <rect className="ag-mano" x={cx - 24} y={74} width={48} height={42} rx={11} />
          {[-17, -6, 5, 16].map((dx) => <rect key={dx} className="ag-mano" x={cx + dx - 5} y={56} width={10} height={22} rx={5} />)}
          {[-17, -6, 5, 16].map((dx) => <circle key={dx} className="ag-nudillo" cx={cx + dx} cy={80} r={2.6} />)}
          <path className="ag-mano" d={`M${cx - 24},${94} Q${cx - 38},${90} ${cx - 36},${78} Q${cx - 33},${70} ${cx - 26},${76}`} />
          <text x={cx} y={140} textAnchor="middle" className="ag-texto mano">ves los nudillos</text>
        </g>
      )}
      {g.orientacion === 'supino' && (
        <g>
          {/* Palma: los dedos envuelven la barra por delante. */}
          <rect className="ag-mano palma" x={cx - 24} y={74} width={48} height={42} rx={11} />
          <path className="ag-pliegue" d={`M${cx - 18},${92} Q${cx},${86} ${cx + 18},${90}`} />
          <path className="ag-pliegue" d={`M${cx - 16},${102} Q${cx - 4},${96} ${cx + 8},${100}`} />
          <line className="ag-objeto" x1={x0 + 6} y1={66} x2={x0 + 118} y2={66} strokeWidth={7} strokeLinecap="round" />
          {[-17, -6, 5, 16].map((dx) => <rect key={dx} className="ag-mano palma" x={cx + dx - 5} y={58} width={10} height={20} rx={5} />)}
          <path className="ag-mano palma" d={`M${cx + 24},${96} Q${cx + 38},${92} ${cx + 36},${78} Q${cx + 33},${70} ${cx + 26},${76}`} />
          <text x={cx} y={140} textAnchor="middle" className="ag-texto mano">ves la palma</text>
        </g>
      )}
      {g.orientacion === 'neutro' && (
        <g>
          {/* Puño de lado sobre un asa vertical: el pulgar arriba. */}
          <line className="ag-objeto" x1={cx} y1={30} x2={cx} y2={130} strokeWidth={7} strokeLinecap="round" />
          <rect className="ag-mano" x={cx - 20} y={60} width={40} height={46} rx={12} />
          {[66, 76, 86, 96].map((y) => <line key={y} className="ag-pliegue" x1={cx - 14} y1={y + 4} x2={cx + 4} y2={y + 4} />)}
          <ellipse className="ag-mano" cx={cx + 3} cy={56} rx={12} ry={6} />
          <text x={cx + 26} y={52} className="ag-texto mano">pulgar</text>
          <text x={cx} y={140} textAnchor="middle" className="ag-texto mano">pulgar arriba</text>
        </g>
      )}
    </g>
  );
}

/** Esquema del agarre: de frente, el ancho de las manos respecto de tus hombros; al lado, lo que ves de tu mano. */
export function EsquemaAgarre({ g }: { g: Agarre }) {
  const etiqueta = `${PALMA_FRASE[g.orientacion]}. ${ANCHO_FRASE[g.ancho]}. Con ${CON[g.con]}.`;
  return (
    <figure className="agarre">
      <svg viewBox="0 0 320 162" role="img" aria-label={`Agarre. ${etiqueta}`}>
        <Anchura g={g} />
        <line className="ag-sep" x1={190} y1={8} x2={190} y2={154} />
        <Palma g={g} />
      </svg>
      <figcaption>
        <dl className="ag-leyenda">
          <div><dt>Ancho</dt><dd>{ANCHO_FRASE[g.ancho]}</dd></div>
          <div><dt>Palmas</dt><dd><strong>{TITULO[g.orientacion]}</strong>{PALMA_FRASE[g.orientacion].slice(TITULO[g.orientacion].length)}</dd></div>
          <div><dt>Con</dt><dd>{CON[g.con].charAt(0).toUpperCase() + CON[g.con].slice(1)}</dd></div>
        </dl>
        <p className="suave ag-nota">{g.texto}</p>
      </figcaption>
    </figure>
  );
}
