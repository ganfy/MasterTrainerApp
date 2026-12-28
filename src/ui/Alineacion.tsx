import { useMemo, useState, type CSSProperties } from 'react';
import {
  LARGO_PIE, leer, medicion, objetivoTexto,
  type EstadoTecnica, type GuiaTecnica, type Lectura, type Marca, type Medicion, type VistaTecnica,
} from '../domain/alineacion';
import { RADIOS, todosLosPuntos, type Esqueleto, type Vec } from '../domain/figura';
import type { Zona } from '../domain/types';
import { Chips } from './Chips';
import { Accesorios, Escenario, Muneco, Palancas, capsula, pt } from './Figura';
import { useVaiven } from './vaiven';

interface Marco { x: number; y: number; w: number; h: number }

const MUESTRAS = [0, 0.25, 0.5, 0.75, 1];
const PLATAFORMA = { w: 64, h: 46 };
const hy = (v: Vec): Vec => [v[0], -v[1]];
const rad = (g: number) => (g * Math.PI) / 180;

/** Encuadre fijo para todos los estados de una vista: el dibujo no salta al cambiar de uno a otro. */
export function marcoDe(v: VistaTecnica): Marco {
  const pts: Vec[] = [[0, 0]];
  for (let i = 0; i < v.estados.length; i++) {
    for (const k of MUESTRAS) {
      const med = medicion(v, i, k);
      if (med.esqueleto) pts.push(...todosLosPuntos(med.esqueleto));
      else pts.push(...Object.values(med.puntos));
      if (v.tipo === 'superior') {
        const [cx, cy] = med.puntos['codo.0'];
        pts.push([-(Math.abs(cx) + 18), cy], [Math.abs(cx) + 18, cy], [-20, 30], [20, -70]);
      }
    }
  }
  if (v.tipo === 'lateral' || v.tipo === 'frontal') {
    for (const p of v.props ?? []) {
      if (p.t === 'banco') pts.push([p.x[0], p.h], [p.x[1], p.h]);
      if (p.t === 'linea') pts.push(p.de, p.a);
      if (p.t === 'placa') {
        // La placa de la máquina acompaña al tobillo: se cuentan sus dos extremos en cada momento.
        for (let i = 0; i < v.estados.length; i++) {
          for (const k of MUESTRAS) {
            const t = medicion(v, i, k).puntos['tobillo.0'];
            const c: Vec = [t[0] + 9 * Math.cos(rad(p.ang)), t[1] + 9 * Math.sin(rad(p.ang))];
            const u: Vec = [22 * Math.cos(rad(p.ang + 90)), 22 * Math.sin(rad(p.ang + 90))];
            pts.push([c[0] + u[0], c[1] + u[1]], [c[0] - u[0], c[1] - u[1]]);
          }
        }
      }
    }
  }
  if (v.tipo === 'plataforma') {
    const pl = v.plataforma ?? PLATAFORMA;
    pts.push([-pl.w / 2 - 8, 0], [pl.w / 2 + 8, pl.h]);
  }
  for (const f of Object.values(v.fijos ?? {})) pts.push(f);
  const xs = pts.map((p) => p[0]);
  const hs = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 20, maxX = Math.max(...xs) + 20;
  const minH = Math.min(0, ...hs) - 10, maxH = Math.max(...hs) + 16;
  let w = maxX - minX;
  let h = maxH - minH;
  // Entre 3:4 (vertical) y 2:1 (horizontal): la figura llena el marco sin dejar mucho vacío.
  if (w / h < 0.75) w = h * 0.75; else if (w / h > 2) h = w / 2;
  const cx = (minX + maxX) / 2;
  return { x: cx - w / 2, y: -(minH + h), w, h };
}

// ---------- Marcas ----------

function Insignia({ i, en, ok }: { i: number; en: Vec; ok: boolean }) {
  const [x, y] = hy(en);
  return (
    <g>
      {ok
        ? <circle className="al-insignia ok" cx={x} cy={y} r={5.8} />
        : <rect className="al-insignia ng" x={x - 5} y={y - 5} width={10} height={10} transform={`rotate(45 ${x} ${y})`} />}
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
    </g>
  );
}

const suma = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];

const normaliza = (d: number) => {
  let r = d;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r <= -Math.PI) r += 2 * Math.PI;
  return r;
};

/** Arco entre dos direcciones desde un vértice, con sus dos rayos punteados y la insignia en la bisectriz. */
function ArcoAngulo({ i, v, ta, tb, ok, r = 14, d = [0, 0] }: { i: number; v: Vec; ta: number; tb: number; ok: boolean; r?: number; d?: Vec }) {
  let giro = normaliza(tb - ta);
  // Con dos rayos casi opuestos (cuerpo en línea recta) el arco y la insignia van siempre por arriba.
  if (Math.abs(giro) > 2.8 && Math.sin(ta + giro / 2) < 0) giro += giro > 0 ? -2 * Math.PI : 2 * Math.PI;
  const en = (t: number, rr: number): Vec => [v[0] + rr * Math.cos(t), v[1] + rr * Math.sin(t)];
  const tm = ta + giro / 2;
  return (
    <g className={'al-marca ' + (ok ? 'ok' : 'ng')}>
      <line className="rayo" x1={pt(v).split(',')[0]} y1={pt(v).split(',')[1]} x2={pt(en(ta, r + 12)).split(',')[0]} y2={pt(en(ta, r + 12)).split(',')[1]} />
      <line className="rayo" x1={pt(v).split(',')[0]} y1={pt(v).split(',')[1]} x2={pt(en(tb, r + 12)).split(',')[0]} y2={pt(en(tb, r + 12)).split(',')[1]} />
      <path className="arco" d={`M${pt(en(ta, r))}A${r},${r} 0 0 ${giro > 0 ? 0 : 1} ${pt(en(tb, r))}`} />
      <Insignia i={i} en={suma(en(tm, r + 10), d)} ok={ok} />
    </g>
  );
}

const dirDe = (a: Vec, b: Vec) => Math.atan2(b[1] - a[1], b[0] - a[0]);

function MarcaSVG({ i, m, med, l }: { i: number; m: Marca; med: Medicion; l: Lectura }) {
  const p = (n: string) => med.puntos[n];
  const cls = 'al-marca ' + (l.ok ? 'ok' : 'ng');
  const off: Vec = m.d ?? [0, 0];
  /** La insignia, desplazada lo que pida la marca. */
  const ins = (en: Vec) => <Insignia i={i} en={suma(en, off)} ok={l.ok} />;
  switch (m.t) {
    case 'angulo': {
      const v = p(m.vertice);
      return <ArcoAngulo i={i} v={v} ta={dirDe(v, p(m.a))} tb={dirDe(v, p(m.b))} ok={l.ok} d={off} />;
    }
    case 'inclinacion': {
      const de = p(m.de);
      return <ArcoAngulo i={i} v={de} ta={Math.PI / 2} tb={dirDe(de, p(m.a))} ok={l.ok} r={12} d={off} />;
    }
    case 'desvio': {
      const de = p(m.de);
      const a = p(m.a);
      if ((m.eje ?? 'x') === 'x') {
        const top = Math.max(de[1], a[1]) + 12;
        const bot = Math.min(de[1], a[1]) - 12;
        // La insignia va hacia el lado de la referencia, no del desvío: así no se cruzan las de dos piernas.
        const lado = de[0] !== 0 ? Math.sign(de[0]) : a[0] >= de[0] ? 1 : -1;
        return (
          <g className={cls}>
            <line className="rayo" x1={de[0]} y1={-top} x2={de[0]} y2={-bot} />
            <line className="traza" x1={de[0]} y1={-a[1]} x2={a[0]} y2={-a[1]} />
            <circle className="anillo" cx={a[0]} cy={-a[1]} r={3.4} />
            {ins([a[0] + lado * 10, a[1]])}
          </g>
        );
      }
      const izq = Math.min(de[0], a[0]) - 12;
      const der = Math.max(de[0], a[0]) + 12;
      const lado = a[1] >= de[1] ? 1 : -1;
      return (
        <g className={cls}>
          <line className="rayo" x1={izq} y1={-de[1]} x2={der} y2={-de[1]} />
          <line className="traza" x1={a[0]} y1={-de[1]} x2={a[0]} y2={-a[1]} />
          <circle className="anillo" cx={a[0]} cy={-a[1]} r={3.4} />
          {ins([a[0], a[1] + lado * 10])}
        </g>
      );
    }
    case 'nivel': {
      const de = p(m.de);
      const a = p(m.a);
      const mid: Vec = [(de[0] + a[0]) / 2, (de[1] + a[1]) / 2];
      return (
        <g className={cls}>
          <line className="rayo" x1={Math.min(de[0], a[0]) - 8} y1={-de[1]} x2={Math.max(de[0], a[0]) + 8} y2={-de[1]} />
          <line className="traza" x1={de[0]} y1={-de[1]} x2={a[0]} y2={-a[1]} />
          <circle className="anillo" cx={de[0]} cy={-de[1]} r={2.6} />
          <circle className="anillo" cx={a[0]} cy={-a[1]} r={2.6} />
          {ins([mid[0], mid[1] + 11])}
        </g>
      );
    }
    case 'coincide': {
      const a = p(m.a);
      const b = p(m.b);
      const mid: Vec = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      return (
        <g className={cls}>
          <line className="traza" x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} />
          <circle className="anillo" cx={a[0]} cy={-a[1]} r={4} />
          <circle className="anillo" cx={b[0]} cy={-b[1]} r={2.4} />
          {ins([mid[0] + 11, mid[1] + 4])}
        </g>
      );
    }
    case 'columna': {
      const c = p('cadera');
      const h = p('hombro');
      const mid = p('columna');
      // La insignia queda a un lado de la columna: hacia atrás (la izquierda de cadera→hombro), o hacia donde diga `d`.
      const dx = h[0] - c[0], dy = h[1] - c[1];
      const n = Math.hypot(dx, dy) || 1;
      return (
        <g className={cls}>
          <line className="rayo" x1={c[0]} y1={-c[1]} x2={h[0]} y2={-h[1]} />
          {ins([mid[0] - (dy / n) * 14, mid[1] + (dx / n) * 14])}
        </g>
      );
    }
    case 'paralelo': {
      const prolonga = (a: Vec, b: Vec, mas: number): [Vec, Vec] => {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const n = Math.hypot(dx, dy) || 1;
        return [[a[0] - (dx / n) * mas, a[1] - (dy / n) * mas], [b[0] + (dx / n) * mas, b[1] + (dy / n) * mas]];
      };
      const s1 = prolonga(p(m.de), p(m.a), 8);
      const s2 = prolonga(p(m.con), p(m.hasta), 8);
      const mid: Vec = [(p(m.con)[0] + p(m.hasta)[0]) / 2, (p(m.con)[1] + p(m.hasta)[1]) / 2];
      return (
        <g className={cls}>
          <line className="traza" x1={s1[0][0]} y1={-s1[0][1]} x2={s1[1][0]} y2={-s1[1][1]} />
          <line className="traza" x1={s2[0][0]} y1={-s2[0][1]} x2={s2[1][0]} y2={-s2[1][1]} />
          {ins([mid[0] + 12, mid[1]])}
        </g>
      );
    }
  }
}

function CapaMarcas({ v, med, lecturas }: { v: VistaTecnica; med: Medicion; lecturas: Lectura[] }) {
  return (
    <g className="al-marcas">
      {v.marcas.map((m, i) => (lecturas[i].activa ? <MarcaSVG key={i} i={i} m={m} med={med} l={lecturas[i]} /> : null))}
    </g>
  );
}

// ---------- Figuras ----------

/** La ejecución correcta, de fondo y punteada, para ver cuánto se aparta el error. */
function FantasmaMuneco({ e }: { e: Esqueleto }) {
  const tramo = (...ps: Vec[]) => 'M' + ps.map(pt).join('L');
  const [c, ctrl, h] = e.columna;
  const lados = e.vista === 'frontal' ? [0, 1] : [0];
  return (
    <g className="al-fantasma">
      <path d={`M${pt(c)}Q${pt(ctrl)} ${pt(h)}`} />
      <path d={tramo(e.cuello, e.cabeza)} />
      {lados.map((i) => (
        <g key={i}>
          <path d={tramo(e.cadera[i], e.piernas[i].articulacion, e.piernas[i].extremo)} />
          <path d={tramo(e.hombro[i], e.brazos[i].articulacion, e.brazos[i].extremo)} />
          {[e.piernas[i].articulacion, e.piernas[i].extremo, e.brazos[i].articulacion].map((q, j) => (
            <circle key={j} className="punto" cx={q[0]} cy={-q[1]} r={1.7} />
          ))}
        </g>
      ))}
    </g>
  );
}

function FiguraEsqueleto({ v, idx, k, zonas, ghost }: { v: Extract<VistaTecnica, { tipo: 'lateral' | 'frontal' }>; idx: number; k: number; zonas: string[]; ghost: boolean }) {
  const med = medicion(v, idx, k);
  const e = med.esqueleto!;
  const props = v.props ?? [];
  const fantasma = ghost ? medicion(v, 0, k).esqueleto : undefined;
  return (
    <>
      <Escenario props={props} />
      <Palancas props={props} e={e} />
      {fantasma && <FantasmaMuneco e={fantasma} />}
      <Muneco e={e} zonas={zonas} vectorial />
      <Accesorios props={props} e={e} />
      {Object.entries(v.fijos ?? {}).filter(([nombre]) => !nombre.startsWith('_')).map(([nombre, q]) => <circle key={nombre} className="al-fijo" cx={q[0]} cy={-q[1]} r={2.4} />)}
      <CapaMarcas v={v} med={med} lecturas={v.marcas.map((m) => leer(m, med, k))} />
    </>
  );
}

function FiguraSuperior({ v, idx, k, ghost }: { v: Extract<VistaTecnica, { tipo: 'superior' }>; idx: number; k: number; ghost: boolean }) {
  const med = medicion(v, idx, k);
  const p = med.puntos;
  const fantasma = ghost ? medicion(v, 0, k).puntos : undefined;
  const [cx, cy] = p['codo.0'];
  const ancho = Math.abs(cx) + 16;
  return (
    <>
      {!v.suelo && <rect className="al-banco" x={-15} y={-14} width={30} height={84} rx={3} />}
      <rect className="fig-miembro" x={-19} y={-4} width={38} height={62} rx={11} />
      <circle className="fig-miembro" cx={0} cy={-18} r={9.6} />
      {fantasma && (
        <g className="al-fantasma">
          {[0, 1].map((i) => <path key={i} d={`M${pt(fantasma[`hombro.${i}`])}L${pt(fantasma[`codo.${i}`])}`} />)}
        </g>
      )}
      {[0, 1].map((i) => <path key={i} className="fig-miembro" d={capsula(p[`hombro.${i}`], p[`codo.${i}`], ...RADIOS.brazo)} />)}
      {!v.suelo && <line className="fig-estructura" x1={-ancho} y1={-cy} x2={ancho} y2={-cy} strokeWidth={3} strokeLinecap="round" />}
      {[0, 1].map((i) => <circle key={i} className={v.suelo ? 'fig-miembro' : 'fig-asa'} cx={p[`codo.${i}`][0]} cy={-p[`codo.${i}`][1]} r={v.suelo ? 4.6 : 3.6} />)}
      <CapaMarcas v={v} med={med} lecturas={v.marcas.map((m) => leer(m, med, k))} />
    </>
  );
}

function FiguraPlataforma({ v, idx, k, ghost }: { v: Extract<VistaTecnica, { tipo: 'plataforma' }>; idx: number; k: number; ghost: boolean }) {
  const med = medicion(v, idx, k);
  const fantasma = ghost ? medicion(v, 0, k) : undefined;
  const pl = v.plataforma ?? PLATAFORMA;
  const p = med.puntos;
  const suela = (puntos: typeof p, i: number, clase: string) => {
    const c = puntos[`pie.${i}`];
    const d = puntos[`dedo.${i}`];
    const angulo = (Math.atan2(d[0] - c[0], d[1] - c[1]) * 180) / Math.PI;
    return <ellipse key={`${clase}${i}`} className={clase} cx={c[0]} cy={-c[1]} rx={5.6} ry={LARGO_PIE / 2} transform={`rotate(${-angulo} ${c[0]} ${-c[1]})`} />;
  };
  return (
    <>
      <rect className="al-plataforma" x={-pl.w / 2} y={-pl.h} width={pl.w} height={pl.h} rx={4} />
      {Object.entries(v.fijos ?? {}).filter(([nombre]) => !nombre.startsWith('_')).map(([nombre, q]) => <circle key={nombre} className="al-fijo" cx={q[0]} cy={-q[1]} r={2.4} />)}
      {fantasma && (
        <g className="al-fantasma">
          {[0, 1].map((i) => suela(fantasma.puntos, i, 'sombra'))}
          {[0, 1].map((i) => <circle key={`r${i}`} cx={fantasma.puntos[`rodilla.${i}`][0]} cy={-fantasma.puntos[`rodilla.${i}`][1]} r={5.2} />)}
        </g>
      )}
      {[0, 1].map((i) => (
        <path key={`l${i}`} className="al-hueso" d={`M${pt(p[`cadera.${i}`])}L${pt(p[`rodilla.${i}`])}L${pt(p[`pie.${i}`])}`} />
      ))}
      {[0, 1].map((i) => suela(p, i, 'fig-miembro'))}
      {[0, 1].map((i) => <circle key={`d${i}`} className="al-dedo" cx={p[`dedo.${i}`][0]} cy={-p[`dedo.${i}`][1]} r={1.8} />)}
      {[0, 1].map((i) => <circle key={`k${i}`} className="fig-miembro" cx={p[`rodilla.${i}`][0]} cy={-p[`rodilla.${i}`][1]} r={5.2} />)}
      {[0, 1].map((i) => <circle key={`c${i}`} className="fig-miembro" cx={p[`cadera.${i}`][0]} cy={-p[`cadera.${i}`][1]} r={4.2} />)}
      <CapaMarcas v={v} med={med} lecturas={v.marcas.map((m) => leer(m, med, k))} />
    </>
  );
}

/** Una vista de la guía en un estado y en un momento del movimiento. */
export function FiguraGuia({ vista, idx, k, titulo, ghost = true }: { vista: VistaTecnica; idx: number; k: number; titulo: string; ghost?: boolean }) {
  const marco = useMemo(() => marcoDe(vista), [vista]);
  const estado = vista.estados[idx];
  const mostrarFantasma = ghost && idx > 0;
  return (
    <svg className="figura al-figura" viewBox={`${marco.x} ${marco.y} ${marco.w} ${marco.h}`} role="img" aria-label={`${titulo}. ${estado.titulo}: ${estado.que}`}>
      {vista.tipo !== 'plataforma' && vista.tipo !== 'superior' && <line x1={marco.x} y1={0} x2={marco.x + marco.w} y2={0} className="fig-suelo" strokeWidth={2} />}
      {(vista.tipo === 'lateral' || vista.tipo === 'frontal') && <FiguraEsqueleto v={vista} idx={idx} k={k} zonas={estado.zonas ?? []} ghost={mostrarFantasma} />}
      {vista.tipo === 'superior' && <FiguraSuperior v={vista} idx={idx} k={k} ghost={mostrarFantasma} />}
      {vista.tipo === 'plataforma' && <FiguraPlataforma v={vista} idx={idx} k={k} ghost={mostrarFantasma} />}
    </svg>
  );
}

// ---------- Panel de la guía ----------

const nombreZona = (zonas: Zona[], id: string) => zonas.find((z) => z.id === id)?.nombre ?? id;

function Leyenda({ vista, lecturas }: { vista: VistaTecnica; lecturas: Lectura[] }) {
  return (
    <ul className="al-leyenda" aria-label="Qué se mide">
      {vista.marcas.map((m, i) => {
        const l = lecturas[i];
        const clase = !l.activa ? 'inactiva' : l.ok ? 'ok' : 'ng';
        return (
          <li key={i} className={'al-fila ' + clase}>
            <span className={'al-num ' + (l.ok || !l.activa ? 'ok' : 'ng')} aria-hidden="true">{i + 1}</span>
            <span className="al-texto">{m.texto}<span className="suave"> · referencia {objetivoTexto(m)}</span></span>
            <span className="al-valor">
              {l.activa ? `${l.ok ? '✓' : '✗'} ${Math.round(l.valor)}${l.unidad}` : 'en otra fase'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function PanelEstado({ estado, zonas }: { estado: EstadoTecnica<unknown>; zonas: Zona[] }) {
  if (!estado.riesgo) {
    return <p className="al-que"><strong>Así debe verse.</strong> {estado.que}</p>;
  }
  return (
    <div className={'al-error ' + (estado.gravedad ?? 'eficacia')}>
      <p className="al-etiqueta">
        <span className="insignia rojo"><span aria-hidden="true">✗</span> Error común</span>
        {estado.gravedad === 'riesgo'
          ? <span className="insignia amarillo"><span aria-hidden="true">▲</span> Puede cargar de más: {(estado.zonas ?? []).map((z) => nombreZona(zonas, z).toLowerCase()).join(', ')}</span>
          : <span className="insignia sin">Resta trabajo útil</span>}
      </p>
      <p><strong>Qué se ve.</strong> {estado.que}</p>
      <p><strong>Por qué importa.</strong> {estado.riesgo}</p>
      <p><strong>Cómo corregirlo.</strong> {estado.correccion}</p>
    </div>
  );
}

/** Guía de técnica de un ejercicio: puntos clave y, por vista, la alineación correcta y sus errores comunes, medidos. */
export function TecnicaGuia({ guia, zonas, compacta = false }: {
  guia: GuiaTecnica; zonas: Zona[];
  /** Dentro de una pestaña: sin título ni lista de claves (ya están en «Claves»). */
  compacta?: boolean;
}) {
  const [vistaId, setVistaId] = useState(guia.vistas[0].id);
  const [estadoId, setEstadoId] = useState('correcto');
  const vista = guia.vistas.find((v) => v.id === vistaId) ?? guia.vistas[0];
  const idx = Math.max(0, vista.estados.findIndex((s) => s.id === estadoId));
  const estado = vista.estados[idx];
  const animada = !vista.estatica;
  const { k, setK, reproduce, setReproduce } = useVaiven(animada, vista.id);

  const med = medicion(vista, idx, k);
  const lecturas = vista.marcas.map((m) => leer(m, med, k));
  const elegirVista = (id: string) => { setVistaId(id); setEstadoId('correcto'); };

  return (
    <section className="tecnica" aria-label={`Técnica y alineación: ${guia.nombre}`}>
      {!compacta && (
        <>
          <h3>Técnica y alineación</h3>
          <p className="suave guia-nombre">Guía: {guia.nombre}</p>
          <ul className="claves">
            {guia.claves.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </>
      )}

      {guia.vistas.length > 1 && (
        <Chips nombre="Vista" opciones={guia.vistas.map((v) => v.id)} valor={vista.id} onElegir={elegirVista}
          etiqueta={(id) => guia.vistas.find((v) => v.id === id)?.titulo ?? id} />
      )}
      <Chips nombre="Estado" opciones={vista.estados.map((s) => s.id)} valor={estado.id} onElegir={setEstadoId}
        etiqueta={(id) => (id === 'correcto' ? '✓ Correcto' : `✗ ${vista.estados.find((s) => s.id === id)?.titulo ?? id}`)} />

      {idx === 0 ? (
        <div className="al-marco ok" style={{ '--k': k.toFixed(3) } as CSSProperties}>
          <FiguraGuia vista={vista} idx={0} k={k} titulo={`${guia.nombre}, ${vista.titulo}`} />
        </div>
      ) : (
        <div className="ec-par" style={{ '--k': k.toFixed(3) } as CSSProperties}>
          {[0, idx].map((n) => (
            <figure key={n} className={n === 0 ? 'ok' : 'ng'}>
              <figcaption><span aria-hidden="true">{n === 0 ? '✓' : '✗'}</span> {n === 0 ? 'Así' : 'Así no'}</figcaption>
              <div className={'al-marco sin-borde ' + (n === 0 ? 'ok' : 'ng')}>
                <FiguraGuia vista={vista} idx={n} k={k} titulo={`${guia.nombre}, ${vista.titulo}`} />
              </div>
            </figure>
          ))}
        </div>
      )}
      {animada && (
        <>
          <p className="fase">{k < 0.5 ? vista.fases[0] : vista.fases[1]}</p>
          <div className="controles-fig">
            <button type="button" className="secundario" onClick={() => setReproduce(!reproduce)} aria-pressed={reproduce}>
              {reproduce ? '⏸ Pausar' : '▶ Animar'}
            </button>
            <input type="range" min={0} max={1} step={0.01} value={k} aria-label="Posición del movimiento: de la inicial a la final"
              onChange={(ev) => { setReproduce(false); setK(Number(ev.target.value)); }} />
          </div>
        </>
      )}
      {idx > 0 && <p className="suave">La línea verde punteada es la ejecución correcta, para comparar.</p>}

      <Leyenda vista={vista} lecturas={lecturas} />
      <PanelEstado estado={estado as EstadoTecnica<unknown>} zonas={zonas} />
      <p className="suave">
        Referencias orientativas de entrenamiento: no son umbrales clínicos y cada cuerpo es distinto. Si una posición duele, no la fuerces.
        {compacta ? '' : ` Estado «${guia.estado}», fuente: ${guia.fuente}, confianza: ${guia.confianza}${guia.generadoPorModelo ? '; redactado con ayuda de un modelo de lenguaje, pendiente de revisión profesional.' : '.'}`}
      </p>
    </section>
  );
}
