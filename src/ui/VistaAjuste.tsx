import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { primeraIdea } from '../domain/breve';
import { RESPALDO, type AjusteEjercicio, type Caso, type EscenaFigura, type VistaAjuste as Vista } from '../domain/ajuste';
import { rodilloEn } from '../domain/ajuste/eje';
import { puntosDeEsqueleto } from '../domain/alineacion';
import { calcular, poseEn, type Vec } from '../domain/figura';
import { Chips } from './Chips';
import { Controles } from './Controles';
import { Figura, type Resaltados } from './Figura';
import { FiguraArriba } from './FiguraArriba';
import { useVaiven } from './vaiven';

const r1 = (n: number) => Math.round(n * 10) / 10;
const suavizar = (k: number) => k * k * (3 - 2 * k);
const claseDe = (ok?: boolean) => (ok === undefined ? 'otra' : ok ? 'ok' : 'ng');
const SIGNO = { ok: '✓', ng: '✗', otra: '↔' } as const;
const TITULO = { ok: 'Así', ng: 'Así no', otra: 'También vale' } as const;
const caja = ([x0, x1, h0, h1]: [number, number, number, number]) => ({ x: x0, y: -h1, w: x1 - x0, h: h1 - h0 });

/** Una postura de lado o de frente: la línea que se compara y, en las máquinas, el eje, la palanca y el rodillo. */
function Escena({ f, k, ok, musculos, titulo }: { f: EscenaFigura; k: number; ok?: boolean; musculos: Resaltados; titulo: string }) {
  const escena = useMemo(() => ({ vista: f.vista, poses: f.poses, media: f.media, props: f.props }), [f]);
  const e = calcular(poseEn(f, k), f.vista), p = puntosDeEsqueleto(e), clase = claseDe(ok);
  const linea = f.senal?.map((n) => p[n]);
  const rod = f.eje && rodilloEn(e, f.eje), eje = f.eje?.en, art = f.eje && p[f.eje.junto];
  const lejos = eje && art ? Math.hypot(eje[0] - art[0], eje[1] - art[1]) > 3 : false;
  const xy = (q: Vec) => ({ cx: r1(q[0]), cy: r1(-q[1]) });
  return (
    <Figura ejecucion={escena} k={k} zonas={[]} titulo={titulo} espalda={f.espalda} musculos={musculos} conMarcas={false} marco={caja(f.marco)}>
      {eje && art && (
        <g className="fa-eje">
          {rod && <line className="fig-palanca" x1={r1(eje[0])} y1={r1(-eje[1])} x2={r1(rod.centro[0])} y2={r1(-rod.centro[1])} />}
          {rod && <circle className="fig-rodillo" {...xy(rod.centro)} r={f.eje!.rodillo!.r ?? 4.5} />}
          {lejos && <line className="fa-salto" x1={r1(eje[0])} y1={r1(-eje[1])} x2={r1(art[0])} y2={r1(-art[1])} />}
          <circle className="fa-giro" {...xy(eje)} r={5.4} />
          <path className="fa-cruz" d={`M${r1(eje[0] - 8)},${r1(-eje[1])}h16M${r1(eje[0])},${r1(-eje[1] - 8)}v16`} />
          <circle className={`fa-junta ${lejos ? 'ng' : 'ok'}`} {...xy(art)} r={2.4} />
        </g>
      )}
      {linea && (
        <g className="ec-senal" strokeWidth={1.8}>
          <path className={clase} d={'M' + linea.map((q) => `${r1(q[0])},${r1(-q[1])}`).join('L')} />
          <circle className={clase} {...xy(linea[1])} r={2.4} />
        </g>
      )}
      {f.marca && <circle className={`fa-marca ${clase}`} {...xy(f.marca)} r={5.6} />}
    </Figura>
  );
}

export function Cuadro({ c, k, musculos, nombre }: { c: Caso; k: number; musculos: Resaltados; nombre: string }) {
  const clase = claseDe(c.ok), titulo = `${nombre}. ${TITULO[clase]}: ${c.que}`;
  return (
    <figure className={clase}>
      <figcaption><span aria-hidden="true">{SIGNO[clase]}</span> {c.corto}</figcaption>
      {c.arriba && <FiguraArriba poses={c.arriba.poses} k={k} props={c.arriba.props} musculos={musculos} marco={caja(c.arriba.marco)} ok={c.ok} angulo={!c.arriba.sinAngulo} titulo={titulo} />}
      {c.figura && <Escena f={c.figura} k={k} ok={c.ok} musculos={musculos} titulo={titulo} />}
    </figure>
  );
}

/** Una vista (desde arriba, de lado o de frente): la referencia al lado de lo que se elige comparar. */
function Comparacion({ v, musculos, nombre }: { v: Vista; musculos: Resaltados; nombre: string }) {
  const [id, setId] = useState(v.casos[1].id);
  const { k, setK, reproduce, setReproduce } = useVaiven(true, `${nombre}-${v.id}`);
  const bien = v.casos[0], otros = v.casos.slice(1), otro = otros.find((c) => c.id === id) ?? otros[0];
  return (
    <section className="aj-vista" aria-label={v.titulo}>
      <div className="ec-par" style={{ '--esfuerzo': suavizar(k).toFixed(3) } as CSSProperties}>
        <Cuadro c={bien} k={k} musculos={musculos} nombre={nombre} />
        <Cuadro c={otro} k={k} musculos={musculos} nombre={nombre} />
      </div>
      {otros.length > 1 && <Chips nombre="Comparar con" opciones={otros.map((c) => c.id)} valor={otro.id} onElegir={setId} etiqueta={(n) => { const c = otros.find((x) => x.id === n)!; return `${SIGNO[claseDe(c.ok)]} ${c.corto}`; }} />}
      <Controles k={k} reproduce={reproduce} onReproduce={setReproduce} onK={setK} />
      {v.casos.some((c) => c.figura?.eje) && <p className="suave"><i className="lf-eje" aria-hidden="true" /> Eje: donde gira la máquina.</p>}
    </section>
  );
}

const partes = (t: string) => { const [donde, que = ''] = t.split(/:\s+/); return { donde, que }; };
const AGARRE = 'agarre';

/** Cómo colocarse: una comparación a la vez (la máquina, los ángulos o las manos) y, debajo, dónde va cada cosa en pocas palabras. */
export function Colocacion({ a, agarre, musculos, nombre }: { a?: AjusteEjercicio | null; /** El dibujo de las manos con el agarre elegido. */ agarre?: ReactNode; musculos: Resaltados; nombre: string }) {
  const ids = [...(a?.vistas.map((v) => v.id) ?? []), ...(agarre ? [AGARRE] : [])];
  const [id, setId] = useState(ids[0]);
  const actual = ids.includes(id) ? id : ids[0], v = a?.vistas.find((x) => x.id === actual);
  const usados = (['estudio', 'fabricante', 'habitual'] as const).filter((r) => a?.puntos.some((p) => p.respaldo === r));
  return (
    <section className="ejecucion aj" aria-label={`Cómo colocarte: ${nombre}`}>
      {ids.length > 1 && <Chips nombre="Qué mirar" opciones={ids} valor={actual} onElegir={setId} etiqueta={(n) => (n === AGARRE ? 'Tus manos' : partes(a!.vistas.find((x) => x.id === n)!.titulo).donde)} />}
      {v ? <><p className="pp-titulo">{partes(v.titulo).que.replace(/^./, (c) => c.toUpperCase())}</p><Comparacion key={v.id} v={v} musculos={musculos} nombre={nombre} /></> : agarre}
      {a && v && (
        <>
          <ul className="aj-breve">{a.puntos.map((p) => <li key={p.que}><strong>{p.que}</strong><span>{primeraIdea(p.como)}</span></li>)}</ul>
          {a.siMolesta && <p className="aj-molesta"><strong>Si te incomoda:</strong> {a.siMolesta}</p>}
          <details className="detalle">
            <summary>Detalle y de dónde sale</summary>
            {v.casos.map((c) => <p key={c.id} className="aj-caso"><strong>{SIGNO[claseDe(c.ok)]} {c.corto}.</strong> {c.que}</p>)}
            <ul className="aj-puntos">
              {a.puntos.map((p) => (
                <li key={p.que}>
                  <span><strong>{p.que}:</strong> {p.como}</span>
                  <span className={`insignia ${RESPALDO[p.respaldo].clase}`}>{RESPALDO[p.respaldo].corto}</span>
                  {p.nota && <small className="suave">{p.nota}</small>}
                </li>
              ))}
            </ul>
            <p className="suave">{usados.map((r) => `${RESPALDO[r].corto}: ${RESPALDO[r].que}`).join('. ')}. Son puntos de partida: cada cuerpo y cada máquina miden distinto.</p>
            {a.fuentes.length > 0 && <ul className="aj-fuentes">{a.fuentes.map((f) => <li key={f.url}><a href={f.url} target="_blank" rel="noreferrer">{f.nombre}</a></li>)}</ul>}
          </details>
        </>
      )}
    </section>
  );
}
