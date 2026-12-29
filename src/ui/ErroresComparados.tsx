import { useMemo, useState } from 'react';
import { Chips } from './Chips';
import { Figura, resaltadosDe } from './Figura';
import { Controles } from './Controles';
import { MunecaEjercicio } from './MunecaEjercicio';
import { MunecaPasos } from './MunecaPasos';
import { primeraFrase } from '../domain/breve';
import { VERBO, NIVEL, ZoomRX } from './RayosX';
import { puntosDeEsqueleto } from '../domain/alineacion';
import { centroMano, type Vec } from '../domain/figura';
import type { ErrorRX } from '../domain/erroresRX';
import { esqueletoRX, regionRX, type EstadoRX } from '../domain/testsRX';
import type { Orientacion } from '../domain/manos';
import { useVaiven } from './vaiven';

const r1 = (n: number) => Math.round(n * 10) / 10;

const puntosDe = (x: ErrorRX, s: EstadoRX, k: number): Record<string, Vec> => {
  const e = esqueletoRX(x, s, k);
  return { ...puntosDeEsqueleto(e), 'nudillos.0': centroMano(e, 0), 'nudillos.1': centroMano(e, 1) };
};

const trazo = (ps: Vec[]) => 'M' + ps.map((p) => `${r1(p[0])},${r1(-p[1])}`).join('L');

/** Una de las dos posturas, de cerca, con su línea: verde si va recta; en el error, roja junto a la verde de donde debía ir. */
function Postura({ x, s, k, mano }: { x: ErrorRX; s: EstadoRX; k: number; mano?: Orientacion }) {
  const escena = useMemo(() => ({ vista: x.vista, poses: s.poses, props: s.props ?? x.props }), [x, s]);
  const musculos = useMemo(() => resaltadosDe(x.musculos.primarios, x.musculos.secundarios), [x]);
  const p = puntosDe(x, s, k), bien = puntosDe(x, x.estados[0], k);
  // El encuadre es el mismo en las dos: quieto, o siguiendo a la articulación.
  const q0 = puntosDe(x, x.estados[0], 0)[x.marco.punto], q1 = puntosDe(x, x.estados[0], 1)[x.marco.punto];
  const c: Vec = x.marco.sigue ? p[x.marco.punto] : [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2];
  const r = x.marco.r;
  const marco = { x: r1(c[0] + x.marco.d[0] - r), y: r1(-(c[1] + x.marco.d[1]) - r), w: 2 * r, h: 2 * r };
  // En el puño la línea se alarga: así se ve hacia dónde apunta la mano.
  const alarga = (q: Vec[]): Vec[] => (x.senal[2].startsWith('nudillos') ? [q[0], q[1], [q[1][0] + (q[2][0] - q[1][0]) * 2.1, q[1][1] + (q[2][1] - q[1][1]) * 2.1]] : q);
  const linea = alarga(x.senal.map((n) => p[n]));
  // La línea buena se lleva al punto de giro del error, para que se vea cuánto se aparta.
  const giro = x.senal[1], o: Vec = x.marco.sigue ? [p[giro][0] - bien[giro][0], p[giro][1] - bien[giro][1]] : [0, 0];
  const debia = alarga(x.senal.map((n): Vec => [bien[n][0] + o[0], bien[n][1] + o[1]]));
  const g = r / 19;
  return (
    <Figura ejecucion={escena} k={k} zonas={[]} titulo={`${s.ok ? 'Forma correcta' : x.corto}: ${s.que}`} espalda={x.espalda} musculos={musculos} conMarcas={false} mano={mano} marco={marco}>
      <g className="ec-senal" strokeWidth={r1(1.1 * g)}>
        {!s.ok && <path className="debia" d={trazo(debia)} strokeDasharray={`${r1(2.2 * g)} ${r1(1.8 * g)}`} />}
        <path className={s.ok ? 'ok' : 'ng'} d={trazo(linea)} />
        <circle className={s.ok ? 'ok' : 'ng'} cx={r1(linea[1][0])} cy={r1(-linea[1][1])} r={r1((s.ok ? 1.3 : 1.8) * g)} />
      </g>
    </Figura>
  );
}

/** Los errores de un ejercicio, cada uno al lado de la forma correcta: por fuera y por dentro. */
export function ErroresComparados({ lista, mano }: { lista: ErrorRX[]; /** El agarre elegido, para dibujar las manos. */ mano?: Orientacion }) {
  const [id, setId] = useState(lista[0].id);
  const x = lista.find((e) => e.id === id) ?? lista[0];
  const v = useVaiven(true, x.id);
  const chips = lista.length > 1 && <Chips nombre="Error" opciones={lista.map((e) => e.id)} valor={x.id} onElegir={setId} etiqueta={(n) => lista.find((e) => e.id === n)?.corto ?? n} />;
  return <ErrorComparado x={x} k={v.k} reproduce={v.reproduce} onReproduce={v.setReproduce} onK={v.setK} chips={chips} mano={mano} />;
}

export function ErrorComparado({ x, k, reproduce, onReproduce, onK, chips, mano }: {
  x: ErrorRX; k: number; reproduce: boolean; onReproduce: (v: boolean) => void; onK: (k: number) => void; chips?: React.ReactNode; mano?: Orientacion;
}) {
  const [bien, mal] = x.estados;
  const ks = x.estados.map((s) => s.ritmo?.(k) ?? k);
  const fuerza = (n: 0 | 1, efecto: string) => regionRX(x, x.estados[n], ks[n])?.efectos.find((e) => e.id === efecto)?.fuerza ?? 0;
  return (
    <section className="ejecucion ec" aria-label={`Error: ${x.corto}`}>
      {chips}
      <div className="ec-par">
        {x.estados.map((s, n) => (
          <figure key={s.id} className={s.ok ? 'ok' : 'ng'}>
            <figcaption><span aria-hidden="true">{s.ok ? '✓' : '✗'}</span> {s.ok ? 'Así' : x.corto}</figcaption>
            {!x.soloRX && <Postura x={x} s={s} k={ks[n]} mano={mano} />}
            {x.muneca ? <MunecaEjercicio m={x.muneca} k={ks[n]} ok={s.ok} titulo={`La muñeca por dentro. ${s.que}`} /> : x.region && <ZoomRX t={x} estado={s} k={ks[n]} grande />}
          </figure>
        ))}
      </div>
      <Controles k={k} reproduce={reproduce} onReproduce={onReproduce} onK={onK} />
      <p className="ec-corrige"><strong>Corrígelo.</strong> {primeraFrase(x.corrige)}</p>
      <p className="ec-zona">
        {x.tipo === 'cuida'
          ? <span className="insignia amarillo"><span aria-hidden="true">▲</span> Puede cargar: {x.zona}</span>
          : <span className="insignia sin">No lesiona: {x.zona}</span>}
        {x.laxitud && <span className="insignia sin">Cuídalo más con hiperlaxitud</span>}
        {x.certeza && <span className="insignia sin">{NIVEL[x.certeza.nivel]}</span>}
      </p>
      <details className="detalle">
        <summary>Por qué, y qué dicen los estudios</summary>
        <div className="ec-que">
          <p className="ok"><strong>Así.</strong> {bien.que}</p>
          <p className="ng"><strong>{x.corto}.</strong> {mal.que}</p>
          <p><strong>Cómo corregirlo.</strong> {x.corrige}</p>
        </div>
        {x.muneca && x.region && (
          <>
            <div className="ec-par">
              {x.estados.map((s, n) => <figure key={s.id} className={s.ok ? 'ok' : 'ng'}><ZoomRX t={x} estado={s} k={ks[n]} grande /></figure>)}
            </div>
            <p className="suave">Aquí el antebrazo está tumbado, para comparar mejor la muñeca.</p>
          </>
        )}
        {mal.procesos && (
          <ul className="rx-procesos ec-procesos">
            {mal.procesos.map((p) => (
              <li key={p.efecto} className={p.t}>
                <span className="ec-barras" role="img" aria-label={`Así ${Math.round(100 * fuerza(0, p.efecto))}%, así no ${Math.round(100 * fuerza(1, p.efecto))}%`}>
                  {([0, 1] as const).map((n) => (
                    <span key={n}><b aria-hidden="true">{n ? '✗' : '✓'}</b><span className="barra"><i style={{ width: `${Math.round(100 * fuerza(n, p.efecto))}%` }} /></span></span>
                  ))}
                </span>
                <span><strong>{VERBO[p.t]}.</strong> {p.texto}</span>
              </li>
            ))}
          </ul>
        )}
        {x.region && (
          <ol className="rx-lista">
            {x.estructuras.map((s) => <li key={s.nombre} className={`c-${s.color}`}><span><strong>{s.nombre}:</strong> {s.texto}</span></li>)}
          </ol>
        )}
        {x.certeza && <p className="suave"><strong>{NIVEL[x.certeza.nivel]}.</strong> {x.certeza.texto}</p>}
        <p className="suave">El error está exagerado para que se vea. Las barras comparan, no son medidas.</p>
      </details>
      {x.muneca?.pasos && <details className="detalle"><summary>El lado del meñique, paso a paso</summary><MunecaPasos /></details>}
    </section>
  );
}
