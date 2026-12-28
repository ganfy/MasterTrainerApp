import { erroresRXDe } from '../domain/erroresRX';
import { testRXDe } from '../domain/testsRX';
import { ErroresComparados } from './ErroresComparados';
import { DemostracionRX } from './RayosX';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { db } from '../db/db';
import { eliminarToma, guardarCriterioPersonal, quitarCriterioPersonal, registrarSeguimientoTest, registrarToma, type MolestiaTest } from '../db/tests';
import { condicionDe, type CondicionId } from '../domain/adaptaciones';
import { ejecucionDe } from '../domain/ejecucion';
import { ejecucionDeMovilidad } from '../domain/ejecucionPrehab';
import { CUALIDADES, INTENSIDADES, type Cualidad, type Lado } from '../domain/listas';
import {
  SIMBOLO, agruparTomas, criterioVigente, esSiNo, evaluarToma, frenteABase, ladoPeor, ladosDe, menorEsMejor, molestiaDeToma,
  resultadoDeToma, simetria, testsVisibles, textoCriterio, tocaRepetir, zonasDelTest,
  type CriterioVigente, type EvalToma, type Resultado, type ResultadoMolestia, type Toma, type Valores,
} from '../domain/tests';
import type { Arista, Criterio, Molestia, Test, Zona } from '../domain/types';
import { Chips, Hoja } from './Chips';
import { EjecucionAnimada } from './Figura';
import { MedirHoja } from './Reloj';
import { navegar } from './ruta';
import { usePreferencia } from './preferencias';

const FRECUENCIAS = [7, 14] as const;
const esFrecuencia = (v: unknown): v is number => v === 7 || v === 14;

const LADO_CORTO: Record<Lado, string> = { izquierdo: 'Izq.', derecho: 'Der.', central: '' };
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });
const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
const pct = (n: number) => `${num(Math.round(n))} %`;

function valorTexto(v: number | undefined, t: Test): string {
  if (v === undefined) return '○ sin dato';
  if (esSiNo(t)) return v === 1 ? 'Sí' : 'No';
  return t.unidad === 'cm' ? `${num(v)} cm` : t.unidad === 'segundos' ? `${num(v)} s` : num(v);
}

const CLASE_RESULTADO: Record<Resultado, string> = { superado: 'res-ok', 'no superado': 'res-no', pendiente: 'res-pend', 'sin datos': 'res-sin' };
const CORTO_RESULTADO: Record<Resultado, string> = { superado: 'Sí', 'no superado': 'No', pendiente: '24 h', 'sin datos': 'Sin datos' };
const TEXTO_RESULTADO: Record<Resultado, string> = {
  superado: 'Superado', 'no superado': 'No superado', pendiente: 'Pendiente de las 24 h', 'sin datos': 'Sin datos suficientes',
};

export function ResultadoInsignia({ r }: { r: Resultado }) {
  return <span className={`insignia ${CLASE_RESULTADO[r]}`}><span aria-hidden="true">{SIMBOLO[r]}</span> {TEXTO_RESULTADO[r]}</span>;
}

interface Datos {
  tests: Test[];
  todos: Test[];
  tomas: Toma[];
  molestias: Molestia[];
  zonas: Zona[];
  aristas: Arista[];
}

interface TomaEvaluada {
  toma: Toma;
  ev: EvalToma;
  mol: ResultadoMolestia;
  resultado: Resultado;
}

/** Evalúa cada toma con el criterio vigente (no con el que había al guardarla): el criterio que manda es el de hoy. */
function evaluar(t: Test, d: Datos, vig: CriterioVigente, ahora: Date): TomaEvaluada[] {
  const zt = zonasDelTest(t, d.aristas);
  return d.tomas.filter((x) => x.testId === t.id).map((toma) => {
    const ev = evaluarToma(vig.criterios, t, toma.valores);
    const mol = molestiaDeToma(toma, zt, d.molestias, d.zonas, ahora);
    return { toma, ev, mol, resultado: resultadoDeToma(ev, mol) };
  });
}

function useDatos(): Datos | undefined {
  return useLiveQuery(async () => {
    const [todos, resultados, molestias, zonas, aristas] = await Promise.all([
      db.tests.toArray(), db.resultadosTest.toArray(), db.molestias.toArray(), db.zonas.toArray(),
      db.aristas.where('tipo').equals('evalúa').toArray(),
    ]);
    return { tests: testsVisibles(todos), todos, tomas: agruparTomas(resultados), molestias, zonas, aristas };
  }, []);
}

const nombreCondicion = (id: string) => condicionDe(id as CondicionId)?.nombre ?? id;

export function Tests({ testId }: { testId: string | null }) {
  const d = useDatos();
  const [frecuencia, setFrecuencia] = usePreferencia<number>('mt.tests.frecuencia', 7, esFrecuencia);
  if (!d) return <p className="suave">Cargando…</p>;
  const test = testId ? d.tests.find((t) => t.id === testId) : null;
  // `key`: al pasar a otro test, la ficha empieza de cero (sin hojas abiertas del anterior).
  if (testId && test) return <FichaTest key={test.id} test={test} d={d} frecuencia={frecuencia} />;
  return <ListaTests d={d} frecuencia={frecuencia} setFrecuencia={setFrecuencia} />;
}

function ListaTests({ d, frecuencia, setFrecuencia }: { d: Datos; frecuencia: number; setFrecuencia: (n: number) => void }) {
  const ahora = new Date();
  const [seguir, setSeguir] = useState<{ test: Test; durante: Molestia } | null>(null);
  const filas = d.tests.map((t) => {
    const vig = criterioVigente(t, d.todos);
    const tomas = evaluar(t, d, vig, ahora);
    const ultima = tomas[tomas.length - 1] ?? null;
    return { t, vig, tomas, ultima, rep: tocaRepetir(ultima?.toma.fecha ?? null, frecuencia, ahora) };
  });
  const pendientes = filas.flatMap((f) => f.tomas.filter((x) => x.mol.estado === 'pendiente 24 h').map((x) => ({ f, x })));
  const toca = filas.filter((f) => f.rep.estado !== 'al día');
  const alDia = filas.filter((f) => f.rep.estado === 'al día');

  return (
    <section className="tests">
      <h1>Tests</h1>
      <p className="suave">
        Pruebas para ver cómo estás respecto a ti misma y entre un lado y otro. Los criterios generales son un borrador por validar,
        no una norma clínica: si tienes los de tu fisio, ponlos en cada test y mandan los suyos.
      </p>
      <div className="fila-split">
        <span className="suave">Repetir cada</span>
        <Chips nombre="Frecuencia de los tests" opciones={FRECUENCIAS} valor={frecuencia} onElegir={setFrecuencia} etiqueta={(n) => `${n} días`} />
      </div>

      {pendientes.length > 0 && (
        <article className="tarjeta pendiente-24">
          <h2>¿Cómo está a las 24 h?</h2>
          <p className="suave">Un test con molestia no cuenta como superado hasta saber cómo siguió al día siguiente.</p>
          <ul className="lista">
            {pendientes.map(({ f, x }) => (
              <li key={x.toma.id}>
                <button type="button" className="fila-btn secundario" onClick={() => setSeguir({ test: f.t, durante: x.mol.durante! })}>
                  <strong>{f.t.nombre}</strong>
                  <span className="suave">{fecha(x.toma.fecha)} · molestia {x.mol.durante!.intensidad}/10 al hacerlo</span>
                </button>
              </li>
            ))}
          </ul>
        </article>
      )}

      {toca.length > 0 && <h3 className="bloque-titulo">Toca hacer</h3>}
      <ul className="lista-tests">{toca.map((f) => <FilaTest key={f.t.id} {...f} />)}</ul>
      {alDia.length > 0 && <h3 className="bloque-titulo">Al día</h3>}
      <ul className="lista-tests">{alDia.map((f) => <FilaTest key={f.t.id} {...f} />)}</ul>

      <p className="suave">Los tests no diagnostican. Si un test te da una molestia que no se va, para y consulta a un profesional.</p>
      {seguir && <SeguimientoHoja test={seguir.test} durante={seguir.durante} onCerrar={() => setSeguir(null)} />}
    </section>
  );
}

function FilaTest({ t, vig, ultima, rep }: { t: Test; vig: CriterioVigente; ultima: TomaEvaluada | null; rep: ReturnType<typeof tocaRepetir> }) {
  const sim = ultima && t.conLado ? simetria(ultima.toma.valores, menorEsMejor(vig.criterios)) : null;
  return (
    <li>
      <button type="button" className="fila-test" onClick={() => navegar({ zona: 'tests', testId: t.id })}>
        <span className="fila-split">
          <strong>{t.nombre}</strong>
          {rep.estado === 'sin registro' && <span className="insignia sin">○ Sin registro</span>}
          {rep.estado === 'toca' && <span className="insignia toca">↻ Toca repetir</span>}
          {rep.estado === 'al día' && <span className="suave">en {rep.faltan} {rep.faltan === 1 ? 'día' : 'días'}</span>}
        </span>
        <span className="suave">{(t.condicionIds ?? []).map(nombreCondicion).join(' · ')}</span>
        {ultima ? (
          <span className="fila-test-ultima">
            <ResultadoInsignia r={ultima.resultado} />
            <span>
              {ladosDe(t).map((l) => `${LADO_CORTO[l]} ${valorTexto(ultima.toma.valores[l], t)}`.trim()).join(' · ')}
              {sim !== null && ` · simetría ${pct(sim)}`}
            </span>
            <span className="suave">{fecha(ultima.toma.fecha)}</span>
          </span>
        ) : (
          <span className="suave">Haz la primera toma: será tu línea base.</span>
        )}
        {vig.origen === 'personal' && <span className="insignia">Tu criterio</span>}
      </button>
    </li>
  );
}

function Demostracion({ test, zonas }: { test: Test; zonas: string[] }) {
  const ej = useLiveQuery(async () => (test.demoId ? (await db.ejercicios.get(test.demoId)) ?? null : null), [test.demoId]);
  const ejecucion = useMemo(() => {
    if (!test.demoId) return null;
    if (test.demoId.startsWith('mov-')) return ejecucionDeMovilidad(test.demoId);
    return ej ? ejecucionDe(ej) : null;
  }, [test.demoId, ej]);
  const rx = testRXDe(test.id);
  if (rx) return <DemostracionRX t={rx} />;
  const errores = erroresRXDe(test.id);
  if (!ejecucion) return errores.length ? <ErroresComparados lista={errores} /> : null;
  return (
    <>
    <figure className="demo-test">
      <EjecucionAnimada ejecucion={ejecucion} zonas={zonas} titulo={`Demostración: ${test.nombre}`} conColocacion={false} />
      <figcaption className="suave">
        Dibujo de referencia{ej ? ` («${ej.nombre}»)` : ''}{ejecucion.generica ? ', genérico del patrón' : ''}: sigue el procedimiento escrito.
      </figcaption>
    </figure>
    {errores.length > 0 && <><h3>Cuándo deja de contar{errores.some((x) => x.region) ? ', con rayos X' : ''}</h3><ErroresComparados lista={errores} /></>}
    </>
  );
}

function FichaTest({ test, d, frecuencia }: { test: Test; d: Datos; frecuencia: number }) {
  const ahora = new Date();
  const vig = criterioVigente(test, d.todos);
  const tomas = evaluar(test, d, vig, ahora);
  const zt = zonasDelTest(test, d.aristas);
  const [registrar, setRegistrar] = useState(false);
  const [editarCriterio, setEditarCriterio] = useState(false);
  const [seguir, setSeguir] = useState<Molestia | null>(null);
  const [borrar, setBorrar] = useState<string | null>(null);
  const ultima = tomas[tomas.length - 1] ?? null;
  const rep = tocaRepetir(ultima?.toma.fecha ?? null, frecuencia, ahora);
  const lados = ladosDe(test);
  const base = frenteABase(tomas.map((x) => x.toma), lados, vig.criterios);
  const menor = menorEsMejor(vig.criterios);
  const origen = vig.origen === 'general'
    ? 'Criterio general · borrador por validar'
    : vig.personal?.origen === 'terapia personal' ? 'Criterio de tu fisio' : 'Tu criterio';

  return (
    <section className="ficha-test">
      <button type="button" className="atras-local" onClick={() => navegar({ zona: 'tests', testId: null })}>‹ Todos los tests</button>
      <h1>{test.nombre}</h1>
      <p className="suave">
        Evalúa: {zt.map((z) => d.zonas.find((x) => x.id === z)?.nombre ?? z).join(', ')}
        {(test.condicionIds ?? []).length > 0 && <> · Para: {(test.condicionIds ?? []).map(nombreCondicion).join(', ')}</>}
      </p>

      <article className="tarjeta">
        <div className="fila-split"><h2>Criterio</h2><span className="insignia">{origen}</span></div>
        {vig.criterios.length
          ? <ul className="criterios-test">{vig.criterios.map((c, i) => <li key={i}>{textoCriterio(c, test.unidad)}</li>)}</ul>
          : <p className="suave">○ Sin criterio: se guarda la toma, pero no se puede decir si pasa.</p>}
        <p className="suave">Pasa si cumple todo. Si te da molestia, tiene que estar por debajo de 3/10 al día siguiente y no haber subido.</p>
        <button type="button" className="secundario" onClick={() => setEditarCriterio(true)}>
          {vig.origen === 'personal' ? 'Cambiar mi criterio' : 'Poner mi criterio (o el de mi fisio)'}
        </button>
      </article>

      <h3>Cómo se hace</h3>
      <p>{test.procedimiento}</p>
      <Demostracion test={test} zonas={zt} />

      <button type="button" className="principal grande" onClick={() => setRegistrar(true)}>
        {rep.estado === 'sin registro' ? 'Registrar la primera toma' : rep.estado === 'toca' ? 'Registrar (toca repetir)' : 'Registrar una toma'}
      </button>
      {rep.estado === 'al día' && <p className="suave">Próxima toma recomendada en {rep.faltan} {rep.faltan === 1 ? 'día' : 'días'} (cada {frecuencia}).</p>}

      {ultima && (
        <article className="tarjeta">
          <h2>Última toma · {fecha(ultima.toma.fecha)}</h2>
          <ResultadoInsignia r={ultima.resultado} />
          <ul className="lista pequeña">
            {ultima.ev.criterios.map((c, i) => (
              <li key={i}><span aria-hidden="true">{c.veredicto === 'cumple' ? '✓' : c.veredicto === 'no cumple' ? '✗' : '○'}</span> {c.explicacion}</li>
            ))}
            <li><span aria-hidden="true">{ultima.mol.estado === 'sin molestia' || ultima.mol.estado === 'tolerada' ? '✓' : ultima.mol.estado === 'molestia al día siguiente' ? '✗' : ultima.mol.estado === 'pendiente 24 h' ? '◷' : '○'}</span> {ultima.mol.explicacion}</li>
          </ul>
          {test.conLado && ladoPeor(ultima.toma.valores, menor) && <p>Lado más flojo: <strong>{ladoPeor(ultima.toma.valores, menor)}</strong>.</p>}
          {ultima.mol.estado === 'pendiente 24 h' && (
            <button type="button" className="secundario" onClick={() => setSeguir(ultima.mol.durante)}>¿Cómo está a las 24 h?</button>
          )}
        </article>
      )}

      {base.length > 0 && (
        <article className="tarjeta">
          <h2>Frente a tu primer registro</h2>
          <ul className="lista">
            {base.map((c) => (
              <li key={c.lado}>
                {c.lado !== 'central' && <strong>{c.lado[0].toUpperCase() + c.lado.slice(1)}: </strong>}
                {valorTexto(c.base, test)} → {valorTexto(c.ultimo, test)}
                {' '}({c.diferencia > 0 ? '+' : ''}{num(c.diferencia)}{c.pct !== null ? `, ${c.pct > 0 ? '+' : ''}${num(Math.round(c.pct))} %` : ''})
                {' '}<span className={c.mejora === true ? 'mejora' : c.mejora === false ? 'empeora' : 'suave'}>
                  {c.mejora === true ? '▲ mejor' : c.mejora === false ? '▼ peor' : '= igual'}
                </span>
              </li>
            ))}
          </ul>
        </article>
      )}

      {tomas.length > 0 && (
        <>
          <h3>Historial</h3>
          <div className="tabla-scroll">
            <table className="tabla-tests">
              <caption className="visualmente-oculto">Historial de {test.nombre} por lado</caption>
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  {lados.map((l) => <th key={l} scope="col">{LADO_CORTO[l] || 'Valor'}</th>)}
                  {test.conLado && <th scope="col">Simetría</th>}
                  <th scope="col">¿Pasa?</th>
                  <th scope="col"><span className="visualmente-oculto">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {[...tomas].reverse().map((x, i) => {
                  const s = test.conLado ? simetria(x.toma.valores, menor) : null;
                  return (
                    <tr key={x.toma.id}>
                      <th scope="row">{fecha(x.toma.fecha)}{i === tomas.length - 1 && <span className="suave"> · base</span>}</th>
                      {lados.map((l) => <td key={l}>{valorTexto(x.toma.valores[l], test)}</td>)}
                      {test.conLado && <td>{s === null ? '○' : pct(s)}</td>}
                      <td><span className={CLASE_RESULTADO[x.resultado]}><span aria-hidden="true">{SIMBOLO[x.resultado]}</span> <span className="visualmente-oculto">{TEXTO_RESULTADO[x.resultado]}</span><span aria-hidden="true">{CORTO_RESULTADO[x.resultado]}</span></span></td>
                      <td>
                        {borrar === x.toma.id
                          ? <button type="button" className="peligro" onClick={() => { void eliminarToma(db, x.toma.id); setBorrar(null); }}>Borrar</button>
                          : <button type="button" className="icono" aria-label={`Borrar la toma del ${fecha(x.toma.fecha)}`} onClick={() => setBorrar(x.toma.id)}>✕</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {registrar && <RegistroHoja test={test} vig={vig} zonasTest={zt} zonas={d.zonas} ultima={ultima?.toma ?? null} onCerrar={() => setRegistrar(false)} />}
      {editarCriterio && <CriterioHoja test={test} vig={vig} onCerrar={() => setEditarCriterio(false)} />}
      {seguir && <SeguimientoHoja test={test} durante={seguir} onCerrar={() => setSeguir(null)} />}
    </section>
  );
}

/** Registro en menos de 30 s: el valor de cada lado (prellenado con el de la última vez) y si hubo molestia. */
function RegistroHoja({ test, vig, zonasTest, zonas, ultima, onCerrar }: {
  test: Test; vig: CriterioVigente; zonasTest: string[]; zonas: Zona[]; ultima: Toma | null; onCerrar: () => void;
}) {
  const lados = ladosDe(test);
  const siNo = esSiNo(test);
  const [valores, setValores] = useState<Partial<Record<Lado, string>>>(() =>
    Object.fromEntries(lados.map((l) => [l, siNo || ultima?.valores[l] === undefined ? '' : num(ultima.valores[l])])));
  const [conMolestia, setConMolestia] = useState<boolean | null>(null);
  const [zonaId, setZonaId] = useState(zonasTest[0]);
  const [lado, setLado] = useState<Lado>(test.conLado ? 'izquierdo' : 'central');
  const [intensidad, setIntensidad] = useState<number | null>(null);
  const [cualidad, setCualidad] = useState<Cualidad | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [midiendo, setMidiendo] = useState<Lado | null>(null);
  const minimo = vig.criterios.find((c) => c.tipo === 'minimo');

  const numeros: Valores = {};
  for (const l of lados) {
    const s = (valores[l] ?? '').replace(',', '.').trim();
    if (s !== '' && Number.isFinite(Number(s))) numeros[l] = Number(s);
  }
  const ev = evaluarToma(vig.criterios, test, numeros);
  const molestiaLista = conMolestia === false || (conMolestia === true && intensidad !== null && cualidad !== null);
  const listo = Object.keys(numeros).length > 0 && molestiaLista;
  const paso = test.unidad === 'cm' ? 0.5 : 1;

  async function guardar() {
    try {
      setError(null);
      const m: MolestiaTest = conMolestia ? { intensidad: intensidad!, zonaId, lado, cualidad: cualidad! } : { intensidad: 0 };
      await registrarToma(db, test.id, numeros, m);
      onCerrar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const cambiar = (l: Lado, delta: number) => {
    const actual = numeros[l] ?? 0;
    setValores({ ...valores, [l]: num(Math.max(0, Math.round((actual + delta) * 10) / 10)) });
  };

  return (
    <Hoja titulo={`Registrar: ${test.nombre}`} onCerrar={onCerrar}>
      {lados.map((l) => (
        <div key={l} className="registro-lado">
          <span className="registro-etiqueta">{l === 'central' ? (siNo ? '¿Lo conseguiste?' : 'Valor') : `Lado ${l}`}</span>
          {siNo ? (
            <Chips nombre={`Resultado, lado ${l}`} opciones={['Sí', 'No'] as const} valor={valores[l] === '1' ? 'Sí' : valores[l] === '0' ? 'No' : null}
              onElegir={(v) => setValores({ ...valores, [l]: v === 'Sí' ? '1' : '0' })} />
          ) : (
            <div className="valor-test">
              <button type="button" aria-label={`Menos, lado ${l}`} onClick={() => cambiar(l, -paso)}>−</button>
              <input className="campo num" inputMode="decimal" aria-label={`${test.unidad}, lado ${l}`} value={valores[l] ?? ''}
                onChange={(e) => setValores({ ...valores, [l]: e.target.value })} placeholder="—" />
              <button type="button" aria-label={`Más, lado ${l}`} onClick={() => cambiar(l, paso)}>＋</button>
              <span className="suave">{test.unidad === 'repeticiones' ? 'rep.' : test.unidad === 'segundos' ? 's' : test.unidad}</span>
            </div>
          )}
          {test.unidad === 'segundos' && (
            <button type="button" className="secundario" onClick={() => setMidiendo(l)}>⏱ Medir{l === 'central' ? '' : ` lado ${l}`}</button>
          )}
        </div>
      ))}
      {midiendo && (
        <MedirHoja titulo={`${test.nombre}${midiendo === 'central' ? '' : ` · lado ${midiendo}`}`}
          objetivo={minimo && 'valor' in minimo ? minimo.valor : null} accion="Parar"
          onListo={(s) => { setValores((v) => ({ ...v, [midiendo]: String(s) })); setMidiendo(null); }} onCerrar={() => setMidiendo(null)} />
      )}
      {!siNo && ultima && <p className="suave">Viene escrito el valor de la última vez: cámbialo por el de hoy.</p>}

      <h3>¿Te dio molestia?</h3>
      <Chips nombre="Molestia al hacer el test" opciones={['Sin molestia', 'Con molestia'] as const}
        valor={conMolestia === null ? null : conMolestia ? 'Con molestia' : 'Sin molestia'} onElegir={(v) => setConMolestia(v === 'Con molestia')} />
      {conMolestia && (
        <>
          {zonasTest.length > 1 && <h3>Dónde</h3>}
          {zonasTest.length > 1 && (
            <Chips nombre="Zona" opciones={zonasTest} valor={zonaId} onElegir={setZonaId} etiqueta={(z) => zonas.find((x) => x.id === z)?.nombre ?? z} />
          )}
          {test.conLado && <h3>Lado</h3>}
          {test.conLado && <Chips nombre="Lado de la molestia" opciones={['izquierdo', 'derecho', 'central'] as const} valor={lado} onElegir={setLado}
            etiqueta={(l) => (l === 'central' ? 'Los dos / centro' : l)} />}
          <h3>Intensidad (0–10)</h3>
          <Chips nombre="Intensidad" opciones={INTENSIDADES.filter((i) => i > 0)} valor={intensidad} onElegir={setIntensidad} />
          <h3>Cómo se siente</h3>
          <Chips nombre="Tipo de molestia" opciones={CUALIDADES} valor={cualidad} onElegir={setCualidad} />
          <p className="suave">Mañana te preguntará cómo está: hasta entonces, el test queda pendiente.</p>
        </>
      )}

      {Object.keys(numeros).length > 0 && (
        <p className="vista-previa" aria-live="polite">
          Con estos valores: {ev.veredicto === 'cumple' ? '✓ cumple el criterio' : ev.veredicto === 'no cumple' ? '✗ no cumple el criterio' : '○ faltan datos para decidir'}
          {test.conLado && simetria(numeros, menorEsMejor(vig.criterios)) !== null && ` · simetría ${pct(simetria(numeros, menorEsMejor(vig.criterios))!)}`}
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" disabled={!listo} onClick={() => void guardar()}>Guardar</button>
    </Hoja>
  );
}

function SeguimientoHoja({ test, durante, onCerrar }: { test: Test; durante: Molestia; onCerrar: () => void }) {
  const [intensidad, setIntensidad] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function guardar() {
    try { await registrarSeguimientoTest(db, durante.id, intensidad!); onCerrar(); } catch (e) { setError((e as Error).message); }
  }
  return (
    <Hoja titulo="¿Cómo está a las 24 h?" onCerrar={onCerrar}>
      <p>{test.nombre}: al hacerlo, {durante.intensidad}/10 ({fecha(durante.fecha)}).</p>
      <h3>¿Cuánta molestia ahora? (0 = nada)</h3>
      <Chips nombre="Intensidad ahora" opciones={INTENSIDADES} valor={intensidad} onElegir={setIntensidad} />
      <p className="suave">Si está en 3/10 o más, o más alta que durante el test, esa toma no cuenta como superada.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" disabled={intensidad === null} onClick={() => void guardar()}>Guardar</button>
    </Hoja>
  );
}

/** Tu criterio (o el de tu fisio) para este test: manda sobre el general. Se puede volver al general en cualquier momento. */
function CriterioHoja({ test, vig, onCerrar }: { test: Test; vig: CriterioVigente; onCerrar: () => void }) {
  const actual = (tipo: Criterio['tipo']) => vig.criterios.find((c) => c.tipo === tipo);
  const minimo = actual('minimo'), maximo = actual('maximo'), sim = actual('simetria');
  const [min, setMin] = useState(minimo && 'valor' in minimo ? String(minimo.valor) : '');
  const [max, setMax] = useState(maximo && 'valor' in maximo ? String(maximo.valor) : '');
  const [simPct, setSimPct] = useState(sim && 'minPct' in sim ? String(sim.minPct) : '');
  const [deFisio, setDeFisio] = useState(vig.personal?.origen === 'terapia personal');
  const [error, setError] = useState<string | null>(null);
  const siNo = esSiNo(test);
  const n = (s: string) => Number(s.replace(',', '.'));

  async function guardar() {
    const cs: Criterio[] = [];
    if (siNo) cs.push({ tipo: 'si-no' });
    if (!siNo && min.trim()) cs.push({ tipo: 'minimo', valor: n(min) });
    if (!siNo && max.trim()) cs.push({ tipo: 'maximo', valor: n(max) });
    if (!siNo && test.conLado && simPct.trim()) cs.push({ tipo: 'simetria', minPct: n(simPct) });
    try { await guardarCriterioPersonal(db, test.id, cs, deFisio); onCerrar(); } catch (e) { setError((e as Error).message); }
  }

  return (
    <Hoja titulo="Mi criterio" onCerrar={onCerrar}>
      <p className="suave">
        Manda sobre el criterio general. Se guarda en este dispositivo y en tu nube, nunca en el repositorio. Deja vacío lo que no quieras exigir.
      </p>
      {siNo ? (
        <p>Este test es de sí o no: el criterio es conseguirlo. Puedes marcar que es el de tu fisio.</p>
      ) : (
        <>
          <label className="formulario">Mínimo por lado ({test.unidad})
            <input className="campo num" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} />
          </label>
          <label className="formulario">Máximo por lado ({test.unidad}; solo si menos es mejor)
            <input className="campo num" inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} />
          </label>
          {test.conLado && (
            <label className="formulario">Simetría mínima (%: lado peor / lado mejor)
              <input className="campo num" inputMode="decimal" value={simPct} onChange={(e) => setSimPct(e.target.value)} />
            </label>
          )}
        </>
      )}
      <label className="casilla">
        <input type="checkbox" checked={deFisio} onChange={(e) => setDeFisio(e.target.checked)} /> Es el criterio de mi fisio
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" onClick={() => void guardar()}>Guardar mi criterio</button>
      {vig.origen === 'personal' && (
        <button type="button" className="secundario grande" onClick={() => { void quitarCriterioPersonal(db, test.id).then(onCerrar); }}>
          Volver al criterio general
        </button>
      )}
    </Hoja>
  );
}
