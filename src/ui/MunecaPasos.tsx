import { useId, useState } from 'react';
import { Chips } from './Chips';
import { useVaiven } from './vaiven';
import { aprietaBorde, corteMuneca, estiraBorde, muneca3D, tiraFunda, VISTA_CORTE, VISTA_CORTE_BAJA, VISTA_MUNECA, type PosturaMuneca } from '../domain/huesos/muneca3d';
import { LADOS_MUNECA, MARTILLO, NUMEROS_MUNECA, PASOS_MUNECA, SUPINO, SUPINO_ENROLLADO, type PasoMuneca } from '../domain/munecaPasos';
import type { Vec } from '../domain/figura';

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Del ámbar de la calma al rojo de lo que más tira. */
const tono = (f: number) => `hsl(${Math.round(44 - 42 * Math.min(1, Math.max(0, (f - 0.15) / 0.75)))} 100% ${Math.round(66 - 6 * f)}%)`;
const suave = (k: number) => k * k * (3 - 2 * k);
const media = (a: PosturaMuneca, b: PosturaMuneca, k: number): PosturaMuneca => ({
  giro: a.giro + (b.giro - a.giro) * k, menique: a.menique + (b.menique - a.menique) * k, palma: a.palma + (b.palma - a.palma) * k,
});
const LUGAR: Record<keyof typeof NUMEROS_MUNECA, Vec> = { tendon: [6.9, 3.6], funda: [6.9, -3.2], almohadilla: [6.9, 0.2], palma: [6.9, -4], cinta: [6.9, -0.2] };

/** La muñeca derecha por el dorso y el lado del meñique. `u`, tamaño de letras y números. */
export function MunecaSVG({ p, numeros = [], u = 1, titulo, borde = false, pequeno = false }: {
  p: PosturaMuneca; numeros?: PasoMuneca['numeros']; u?: number; titulo: string;
  /** Enseña qué se estira y qué se aprieta en el borde del meñique, no cómo tira la funda. */ borde?: boolean;
  /** Con poco sitio solo se nombra el meñique. */ pequeno?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const m = muneca3D(p), tira = tiraFunda(p), aprieta = aprietaBorde(p), V = VISTA_MUNECA, c = tono(tira);
  // Los nombres van arriba, separados, y una línea lleva a cada dedo.
  const nombre = (q: Vec, x: number, texto: string, clase = '') => (
    <g className={clase}>
      <line x1={r2(x)} y1={r2(V.y + 1.7 * u)} x2={r2(q[0])} y2={r2(-q[1])} strokeWidth={r2(0.1 * u)} />
      <circle cx={r2(q[0])} cy={r2(-q[1])} r={r2(0.2 * u)} />
      <text x={r2(x)} y={r2(V.y + 1 * u)} textAnchor="middle" dominantBaseline="central" style={{ fontSize: `${r2(1.05 * u)}px` }}>{texto}</text>
    </g>
  );
  const a = m.puntos.almohadilla;
  const estira = estiraBorde(p), largo = tono(estira);
  const cs = borde ? largo : c;
  return (
    <svg className="rx mp" viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`} role="img" aria-label={titulo}>
      <defs>
        <radialGradient id={`f${id}`} cx="50%" cy="45%" r="75%"><stop offset="0" stopColor="#1d3147" /><stop offset="1" stopColor="#0a131f" /></radialGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7f9db4" /><stop offset=".45" stopColor="#c3d8e6" /><stop offset="1" stopColor="#7793aa" /></linearGradient>
        <radialGradient id={`r${id}`}><stop offset="0" stopColor="#ff4b40" stopOpacity=".85" /><stop offset="1" stopColor="#ff4b40" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={V.x} y={V.y} width={V.w} height={V.h} fill={`url(#f${id})`} />
      <g className="mp-piel">{m.piel.map((d, i) => <path key={i} d={d} />)}</g>
      {m.piezas.map((h) => (h.t === 'mango'
        ? <path key={h.id} className="mp-mango" d={h.d} />
        : <g key={h.id} className="mp-hueso"><path className="b" d={h.d} /><path d={h.d} fill={`url(#h${id})`} /></g>))}
      <path className="mp-tendon palma" d={m.tendonPalma} stroke={borde ? largo : '#ffd08a'} strokeOpacity={borde ? 0.95 : 0.35} />
      <path className="mp-cinta" d={m.cinta} stroke={borde ? largo : '#5ff0c6'} strokeOpacity={borde ? 1 : 0.5} />
      <path className="mp-almohadilla" d={m.almohadilla} style={{ fillOpacity: numeros.includes('almohadilla') ? 0.95 : 0.55 }} />
      {numeros.includes('almohadilla') && <circle cx={r2(a[0])} cy={r2(-a[1])} r={r2(0.6 + 1.2 * aprieta)} fill={`url(#r${id})`} opacity={r2(aprieta)} />}
      <path className="mp-vientre" d={m.vientre} />
      {!borde && <><path className="mp-cuna" d={m.cuna} fill={c} /><path className="mp-recto" d={m.recto} strokeWidth={r2(0.16 * u)} /></>}
      <path className="mp-tendon" d={m.tendon} stroke="#ffd08a" />
      <path className="mp-tendon" d={m.salida} stroke={cs} />
      <path className="mp-funda" d={m.funda} style={{ fillOpacity: r2(0.2 + 0.3 * tira) }} />
      {m.aros.map((d, i) => <path key={i} className="mp-aro" d={d} stroke={i === 2 && !borde ? c : '#5ff0c6'} strokeWidth={r2(0.16 + 0.12 * tira)} />)}
      {borde && [-1, 1].map((d) => {
        // Separándose, por fuera del borde que se estira; juntándose, sobre la almohadilla que se aprieta.
        const [q, f, g] = p.menique < 0 ? [m.puntos.cinta, estira, 0.7] as const : [a, aprieta, 0.25] as const;
        const fuera = p.menique < 0 ? 1.15 : 0.35, l = 0.6 + 1.1 * f;
        return f > 0.25 && <path key={d} className="mp-flecha" fill={p.menique < 0 ? largo : '#ff5a4d'} d="M0,-.3H.7V-.8L1.8,0L.7,.8V.3H0Z"
          transform={`translate(${r2(q[0] + fuera)} ${r2(-q[1] - d * (p.menique < 0 ? g : g + 1.9 * l))}) rotate(${p.menique < 0 ? -90 * d : 90 * d}) scale(${r2(l)})`} />;
      })}
      <g className="mp-letras">
        {!pequeno && nombre(m.puntos.pulgar, V.x + 2.3 * u, 'pulgar')}
        {nombre(m.puntos.menique, V.x + V.w - 2.6 * u, 'meñique', 'fuerte')}
      </g>
      <g className="rx-num">
        {numeros.map((n) => {
          const q = m.puntos[n], b = LUGAR[n];
          return (
            <g key={n} className={`c-${NUMEROS_MUNECA[n].color}`}>
              <line x1={r2(q[0])} y1={r2(-q[1])} x2={b[0]} y2={-b[1]} strokeWidth={r2(0.09 * u)} />
              <circle cx={b[0]} cy={-b[1]} r={r2(0.85 * u)} strokeWidth={r2(0.12 * u)} />
              <text x={b[0]} y={-b[1]} textAnchor="middle" dominantBaseline="central" style={{ fontSize: `${r2(1.05 * u)}px` }}>{Object.keys(NUMEROS_MUNECA).indexOf(n) + 1}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** El corte a la altura de la funda: el tendón en su surco, y hacia dónde empuja. */
export function CorteSVG({ p, u = 1, titulo, bajo = false }: { p: PosturaMuneca; u?: number; titulo: string; /** Sin la parte de abajo, que con la palma arriba queda vacía. */ bajo?: boolean }) {
  const c = corteMuneca(p), V = bajo ? VISTA_CORTE_BAJA : VISTA_CORTE, tira = tiraFunda(p), color = tono(tira), l = 0.35 + 0.75 * tira;
  const [x, y] = c.tiro.en;
  return (
    <svg className="rx mp corte" viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`} role="img" aria-label={titulo}>
      <rect x={V.x} y={V.y} width={V.w} height={V.h} fill="#101e2d" />
      <path className="mp-seccion" d={c.radio} />
      <path className="mp-seccion" d={c.cubito} />
      <ellipse className="mp-tendon-c" cx={r2(c.tendon.c[0])} cy={r2(-c.tendon.c[1])} rx={0.42} ry={0.27} transform={`rotate(${r2(-c.tendon.g)} ${r2(c.tendon.c[0])} ${r2(-c.tendon.c[1])})`} fill={color} />
      <path className="mp-aro" d={c.funda} stroke="#5ff0c6" strokeWidth={0.13} />
      <path className="mp-aro" d={c.pared} stroke={color} strokeWidth={r2(0.12 + 0.12 * tira)} />
      {tira > 0.2 && <path className="mp-flecha" fill={color} transform={`translate(${r2(x)} ${r2(-y)}) rotate(${r2((-c.tiro.g * 180) / Math.PI)}) scale(${r2(l)})`} d="M0,-.16H.5V-.42L1.1,0L.5,.42V.16H0Z" />}
      <g className="mp-letras">
        <text x={V.x + 0.25} y={r2(V.y + 0.12 + 0.36 * u)} style={{ fontSize: `${r2(0.4 * u)}px` }}>dorso</text>
        <text x={V.x + 0.25} y={V.y + V.h - 0.25} style={{ fontSize: `${r2(0.4 * u)}px` }}>palma</text>
        <text x={0} y={0.4} textAnchor="middle" style={{ fontSize: `${r2(0.4 * u)}px` }}>cúbito</text>
        <text x={r2(c.centroRadio[0])} y={r2(-c.centroRadio[1] + 0.12)} textAnchor="middle" style={{ fontSize: `${r2(0.4 * u)}px` }}>radio</text>
      </g>
    </svg>
  );
}

const Barra = ({ v, nombre }: { v: number; nombre: string }) => (
  <span className="mp-barra"><small>{nombre}</small><span className="barra" role="img" aria-label={`${nombre}: ${Math.round(v * 100)} de 100, para comparar`}><i style={{ width: `${Math.round(v * 100)}%`, background: tono(v) }} /></span></span>
);

function Panel({ p, titulo, ok, numeros, u, tres = false }: { p: PosturaMuneca; titulo: string; ok?: boolean; numeros: PasoMuneca['numeros']; u: number; tres?: boolean }) {
  return (
    <figure className={ok === undefined ? 'mp-solo' : ok ? 'ok' : 'ng'}>
      <figcaption>{ok !== undefined && <span aria-hidden="true">{ok ? '✓ ' : '✗ '}</span>}{titulo}</figcaption>
      <MunecaSVG p={p} numeros={numeros} u={u} pequeno={tres} titulo={`Muñeca por el lado del meñique. ${titulo}`} />
      <CorteSVG p={p} bajo={ok !== undefined && !tres} u={ok === undefined ? 1.7 : u * 0.95} titulo={`Corte del antebrazo con el tendón en su surco. ${titulo}`} />
      <div className="mp-barras">
        <Barra v={tiraFunda(p)} nombre="Tira la funda" />
        {numeros.includes('almohadilla') && <Barra v={aprietaBorde(p)} nombre="Aprieta la almohadilla" />}
      </div>
    </figure>
  );
}

const TODOS = [...PASOS_MUNECA.map((x) => x.id), 'lados', 'comparar'];
const CORTO: Record<string, string> = { lados: '5. Los dos lados', comparar: '6. Compara' };

/** El lado del meñique en agarre supino, paso a paso. */
export function MunecaPasos({ inicial = TODOS[0] }: { inicial?: string }) {
  const [id, setId] = useState(inicial);
  const v = useVaiven(true, id);
  return <VistaMunecaPasos id={id} onId={setId} k={v.k} reproduce={v.reproduce} onReproduce={v.setReproduce} onK={v.setK} />;
}

export function VistaMunecaPasos({ id, onId, k, reproduce, onReproduce, onK }: {
  id: string; onId: (id: string) => void; k: number; reproduce: boolean; onReproduce: (v: boolean) => void; onK: (k: number) => void;
}) {
  const n = TODOS.indexOf(id), paso = PASOS_MUNECA[n];
  const p = paso && media(paso.mueve[0], paso.mueve[1], suave(k));
  const lados = id === 'lados', L = LADOS_MUNECA;
  const quieto = lados ? false : !paso || paso.mueve[0] === paso.mueve[1];
  return (
    <section className="ejecucion ec mp-pasos" aria-label="La muñeca por el lado del meñique, paso a paso">
      <h4>Palma hacia arriba: qué pasa en el lado del meñique</h4>
      <Chips nombre="Paso" opciones={TODOS} valor={id} onElegir={onId} etiqueta={(x) => PASOS_MUNECA.find((q) => q.id === x)?.corto ?? CORTO[x]} />
      {n === 0 && <p className="suave">Miras el dorso de la mano derecha, con el codo abajo. El meñique queda de tu lado.</p>}
      {p && paso && (paso.comparado ? (
        <div className="ec-par">
          <Panel p={SUPINO} titulo="Muñeca recta" ok numeros={paso.numeros} u={1.35} />
          <Panel p={p} titulo={paso.corto.slice(3)} ok={false} numeros={paso.numeros} u={1.35} />
        </div>
      ) : <Panel p={p} titulo={paso.titulo} numeros={paso.numeros} u={1} />)}
      {lados && (
        <div className="ec-par neutro">
          {([L.al_pulgar, L.al_menique] as const).map((x) => (
            <figure key={x.titulo}>
              <figcaption>{x.titulo}</figcaption>
              <MunecaSVG p={media(SUPINO, x.p, suave(k))} borde numeros={[...x.numeros]} u={1.35} titulo={`Muñeca por el lado del meñique. ${x.titulo}`} />
              <div className="mp-barras">
                <Barra v={estiraBorde(media(SUPINO, x.p, suave(k)))} nombre="Se estira el borde" />
                <Barra v={aprietaBorde(media(SUPINO, x.p, suave(k)))} nombre="Se aprieta la almohadilla" />
              </div>
            </figure>
          ))}
        </div>
      )}
      {!paso && !lados && (
        <div className="mp-tres">
          <Panel p={MARTILLO} titulo="Martillo" ok numeros={[]} u={1.9} tres />
          <Panel p={SUPINO} titulo="Palma arriba, recta" ok numeros={[]} u={1.9} tres />
          <Panel p={SUPINO_ENROLLADO} titulo="Palma arriba, doblada" ok={false} numeros={[]} u={1.9} tres />
        </div>
      )}
      {!quieto && (
        <div className="controles-fig">
          <button type="button" className="secundario" onClick={() => onReproduce(!reproduce)} aria-pressed={reproduce}>{reproduce ? '⏸ Pausar' : '▶ Animar'}</button>
          <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final" onChange={(ev) => { onReproduce(false); onK(Number(ev.target.value)); }} />
        </div>
      )}
      {(paso || lados) && (
        <ol className="mp-numeros">
          {(paso?.numeros ?? [...L.al_pulgar.numeros, ...L.al_menique.numeros]).map((x) => {
            const s = NUMEROS_MUNECA[x];
            return <li key={x} className={`c-${s.color}`}><b>{Object.keys(NUMEROS_MUNECA).indexOf(x) + 1}</b><span>{s.nombre} <span className="suave">({s.tecnico})</span></span></li>;
          })}
        </ol>
      )}
      {lados ? (
        <dl className="mp-que">
          <dt>Hacia el pulgar</dt><dd>{L.al_pulgar.dentro}</dd>
          <dt>Hacia el meñique</dt><dd>{L.al_menique.dentro}</dd>
          <dt>Mejor</dt><dd>{L.mejor}</dd>
        </dl>
      ) : paso ? (
          <dl className="mp-que">
            <dt>Qué haces</dt><dd>{paso.haces}</dd>
            <dt>Qué cambia dentro</dt><dd>{paso.dentro}</dd>
            <dt>Mejor</dt><dd>{paso.mejor}</dd>
          </dl>
      ) : (
        <dl className="mp-que">
          <dt>Qué se ve</dt><dd>La palma arriba ya pide más a la funda; doblar la muñeca encima es lo que más le suma.</dd>
          <dt>Mejor</dt><dd>Martillo primero. Vuelve a la palma arriba con poco peso y la muñeca recta, solo si no molesta.</dd>
          <dt>Ojo</dt><dd>Si duele al girar o al agarrar, chasquea o notas menos fuerza, para y que te la revisen.</dd>
        </dl>
      )}
      <button type="button" className="secundario" onClick={() => onId(TODOS[(n + 1) % TODOS.length])}>{n + 1 < TODOS.length ? 'Siguiente paso' : 'Volver al primero'}</button>
      <p className="suave"><strong>Medido en parte.</strong> Son revisiones sobre deportistas, sobre todo de tenis, golf y rugby: nadie lo ha medido haciendo curl. En ese lado hay varias estructuras y el dibujo no dice cuál te duele.</p>
      <p className="suave">Ilustración de la anatomía general, no es una radiografía tuya ni un diagnóstico. Las barras comparan, no son medidas.</p>
    </section>
  );
}
