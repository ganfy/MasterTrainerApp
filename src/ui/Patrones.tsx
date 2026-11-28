import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { db } from '../db/db';
import { leerPatrones, type LecturaPatrones } from '../db/patrones';
import { ID_REGLA_PATRONES, type Exposicion, type Patron } from '../domain/patrones';
import { AVISO_PROFESIONAL, ETIQUETA_ESTADO, alertasDe, estadoDeMovilidad } from '../domain/semaforo';
import { ordenarPorSimilitud } from '../domain/similitud';
import { alternativasParaPatron, personalizar } from '../domain/recomendaciones';
import { DIAS } from '../db/semana';
import type { Ejercicio, Movilidad } from '../domain/types';
import { EjercicioHoja, MovilidadHoja } from './EjercicioHoja';
import { BotonGuia } from './Musculos';
import { FilaMovilidad, useHoy } from './Prehab';
import { navegar } from './ruta';
import { LoQueTeAlivia } from './Seguimiento';
import { leerAlivio } from '../db/alivio';
import { Insignia, nombreDe } from './Semaforo';

const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

const CLASE_EXP: Record<Exposicion['resultado'], string> = {
  molestia: 'molestia', 'sin molestia': 'sin-molestia', 'sin registro': 'sin-registro', pendiente: 'pendiente',
};

function LineaTiempo({ exps }: { exps: Exposicion[] }) {
  return (
    <ul className="linea-tiempo" aria-label="Sesiones con el ejercicio, de la más antigua a la más reciente">
      {exps.map((x) => (
        <li key={x.sesionId} title={`${fechaCorta(x.fecha)}: ${x.resultado}${x.intensidad ? ` (${x.intensidad}/10)` : ''}`}>
          <span className={`punto-exp ${CLASE_EXP[x.resultado]}`} aria-label={`${fechaCorta(x.fecha)}: ${x.resultado}`}>
            {x.intensidad ?? ''}
          </span>
          {fechaCorta(x.fecha)}
        </li>
      ))}
    </ul>
  );
}

const leyenda = (
  <ul className="leyenda-tiempo" aria-label="Significado de los puntos">
    <li><span className="punto-exp molestia" /> molestia (con su intensidad)</li>
    <li><span className="punto-exp sin-molestia" /> sin molestia</li>
    <li><span className="punto-exp sin-registro" /> sin registro</li>
    <li><span className="punto-exp pendiente" /> aún no pasaron 48 h</li>
  </ul>
);

function TarjetaPatron({ p, datos, onEjercicio }: { p: Patron; datos: LecturaPatrones; onEjercicio: (e: Ejercicio) => void }) {
  const e = datos.lectura.ejercicios.find((x) => x.id === p.ejercicioId);
  const zona = nombreDe(datos.lectura.zonas, p.zonaId);
  const semaforo = datos.lectura.semaforos.get(p.zonaId);
  const alternativas = useMemo(() => {
    if (!e) return [];
    const { lectura } = datos;
    const parecidos = ordenarPorSimilitud(e, lectura.ejercicios, { zonas: lectura.zonas, alertas: alertasDe(lectura.semaforos) });
    const rec = personalizar(e, parecidos, {
      reglas: lectura.reglas, ejercicios: lectura.ejercicios, zonas: lectura.zonas, sesiones: datos.sesiones, series: datos.series,
      molestias: lectura.molestias, patrones: datos.resumen.patrones, ahora: lectura.ahora,
    });
    return alternativasParaPatron(p, rec, lectura.zonas);
  }, [e, datos, p]);
  return (
    <article className="tarjeta patron" aria-label={`${e?.nombre ?? p.ejercicioId} y ${zona}`}>
      <header className="patron-titulo">
        <strong>{e?.nombre ?? p.ejercicioId} → {zona.toLowerCase()}</strong>
        <span className={`nivel-patron ${p.nivel === 'posible contribuyente' ? 'posible' : 'vigilar'}`}>
          {p.nivel === 'posible contribuyente' ? 'Posible contribuyente' : 'A vigilar'}
        </span>
        {e && <BotonGuia nombre={e.nombre} onClick={() => onEjercicio(e)} />}
      </header>
      {semaforo && <span><Insignia estado={semaforo.estado} texto={`${zona} ahora: ${ETIQUETA_ESTADO[semaforo.estado].toLowerCase()}`} /></span>}
      {semaforo?.estado === 'rojo' && <div className="aviso-rojo" role="note">{AVISO_PROFESIONAL}</div>}
      <LineaTiempo exps={p.exposiciones} />
      <ul className="patron-expl">{p.explicacion.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="suave">
        Confianza {p.confianza}
        {p.confianza === 'baja' ? ': pocas sesiones, muchos días sin registro o ejercicios que van siempre juntos.' : '.'}
        {' '}Para afinarla, usa «Sin molestia» en los ejercicios que no te molestan.
      </p>
      {alternativas.length > 0 && (
        <div className="alternativas-patron">
          <strong>Alternativas que cuidan {zona.toLowerCase()}</strong>
          <ul className="lista">
            {alternativas.map((r) => (
              <li key={r.ejercicio.id} className="fila-alternativa">
                <span>
                  <span><strong>{r.ejercicio.nombre}</strong>{r.etiqueta ? <span className="suave"> · {r.etiqueta}</span> : null}</span>
                  <span className="suave fr-razones">{r.razones.slice(0, 3).join(' · ')}</span>
                  {r.falta.length > 0 && <span className="suave">Necesita: {r.falta.join(', ')}</span>}
                </span>
                <BotonGuia nombre={r.ejercicio.nombre} onClick={() => onEjercicio(r.ejercicio)} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {e && (
        <button type="button" className="secundario" onClick={() => navegar({ zona: 'entrenamiento', pestaña: 'semana' })}>
          Cambiarlo en la rutina (⇄ Reemplazar)
        </button>
      )}
    </article>
  );
}

export function Patrones() {
  const datos = useLiveQuery(() => leerPatrones(db).then((d) => ({ d, error: null as string | null })).catch((e: Error) => ({ d: null, error: e.message })), []);
  const { hechas, alternar } = useHoy();
  const alivio = useLiveQuery(() => leerAlivio(db).catch(() => null), []);
  const [ejercicio, setEjercicio] = useState<Ejercicio | null>(null);
  const [movilidad, setMovilidad] = useState<Movilidad | null>(null);

  if (!datos) return <p className="suave">Calculando…</p>;
  if (datos.error || !datos.d) return <p className="error" role="alert">No pude calcular los patrones: {datos.error}</p>;
  const d = datos.d;
  const { resumen, lectura } = d;
  const regla = lectura.reglas.find((r) => r.id === ID_REGLA_PATRONES);
  const semanas = Math.round(resumen.parametros.ventanaDias / 7);

  return (
    <section className="patrones">
      <p className="suave">
        Coincidencias entre lo que entrenas y las molestias que registras, en las últimas {semanas} semanas. Un patrón no es una causa ni un
        diagnóstico: indica un posible contribuyente que vale la pena vigilar o ajustar.
      </p>

      {resumen.sesiones === 0 ? (
        <div className="vacio">
          <p>Todavía no hay sesiones en este periodo.</p>
          <p className="suave">Registra tus entrenamientos y, en cada ejercicio, «Sin molestia» o la molestia que notes. Con unas semanas de datos aparecerán los patrones.</p>
        </div>
      ) : resumen.patrones.length === 0 ? (
        <div className="vacio">
          <p>No se ve ningún patrón con {resumen.sesiones} {resumen.sesiones === 1 ? 'sesión' : 'sesiones'}.</p>
          <p className="suave">
            Hace falta repetir un ejercicio al menos {resumen.parametros.minExposiciones} veces y que la molestia lo siga a menudo. Registrar también
            «Sin molestia» ayuda a distinguir.
          </p>
        </div>
      ) : (
        <>
          <h2 className="subtitulo">Ejercicios que coinciden con tus molestias</h2>
          {leyenda}
          {resumen.patrones.map((p) => <TarjetaPatron key={p.id} p={p} datos={d} onEjercicio={setEjercicio} />)}
        </>
      )}

      {d.prehab.length > 0 && (
        <section className="tarjeta sugerido" aria-label="Prehab por tus patrones">
          <header className="tarjeta-cab">
            <strong>Prehab antes de esos ejercicios</strong>
            <span className="suave">
              Activación y movilidad para las zonas de los patrones o las que contribuyen a ellas. Hasta {resumen.parametros.prehab.maximo} por patrón;
              nunca entradas que trabajen una zona en rojo.
            </span>
          </header>
          <ul className="lista-prehab">
            {d.prehab.map((x) => (
              <FilaMovilidad key={x.movilidad.id} m={x.movilidad} estado={estadoDeMovilidad(x.movilidad, lectura.semaforos)} lectura={lectura}
                hecha={hechas.has(x.movilidad.id)} onAlternar={() => void alternar(x.movilidad.id)} onGuia={() => setMovilidad(x.movilidad)}
                mostrarCategoria aviso="insignia"
                nota={[`Antes de ${x.antesDe.join(', ')}`, x.dias.length ? `toca el ${x.dias.map((n) => DIAS[n].toLowerCase()).join(', ')}` : null, x.razones.join('; ')].filter(Boolean).join(' · ')} />
            ))}
          </ul>
          <p className="suave">Son pautas suaves, no un tratamiento. Si la molestia aumenta, para y regístralo.</p>
        </section>
      )}

      <h2 className="subtitulo">Lo que te alivia</h2>
      {alivio && alivio.efectos.length > 0 ? (
        <>
          <p className="suave">
            Sale de tus seguimientos («¿Cómo va ahora?» en Prehab o en Análisis de molestias): cuántas veces bajó la molestia después de cada
            cosa que hiciste. Muchas molestias bajan solas, por eso se compara con las veces que no hiciste nada.
          </p>
          <LoQueTeAlivia resumen={alivio} zonas={lectura.zonas} movilidades={lectura.movilidades} onMovilidad={setMovilidad} />
        </>
      ) : (
        <p className="suave">
          Aún no hay seguimientos. Cuando registres una molestia, vuelve a registrar cómo va después del prehab (o de descansar) con «¿Cómo va ahora?»:
          con unas pocas veces se verá qué te alivia y subirá en tus sugerencias.
        </p>
      )}

      {resumen.zonasSinPatron.length > 0 && (
        <>
          <h2 className="subtitulo">Molestias sin patrón claro</h2>
          <ul className="lista">
            {resumen.zonasSinPatron.map((z) => (
              <li key={z.zonaId}>
                <strong>{nombreDe(lectura.zonas, z.zonaId)}</strong> · {z.molestias} {z.molestias === 1 ? 'registro' : 'registros'} con molestia.{' '}
                <span className="suave">{z.motivo}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <details className="detalle">
        <summary>Cómo se calcula</summary>
        <p>{regla?.explicacion ?? 'Se usan los valores por defecto de la regla de patrones.'}</p>
        <ul className="suave">
          <li>Cada sesión con el ejercicio cuenta como una vez. Si en las {resumen.parametros.horasTras} h siguientes registras molestia en la zona (o en una zona contenida en ella), cuenta como «con molestia».</li>
          <li>«Sin registro» no se toma como «sin molestia»: se muestra aparte y baja la confianza.</li>
          <li>Se compara con las sesiones sin ese ejercicio. Si las molestias aparecen igual, no hay patrón.</li>
          <li>Si el ejercicio no carga la zona ni una zona que contribuya a ella, como mucho queda «a vigilar».</li>
        </ul>
        <p className="suave">
          Regla {regla?.id ?? ID_REGLA_PATRONES} · estado: {regla?.estado ?? 'borrador'} · fuente: {regla?.fuente ?? 'por completar'} · confianza: {regla?.confianza ?? 'bajo'}.
          Umbrales iniciales, pendientes de validación profesional.
        </p>
      </details>

      {ejercicio && <EjercicioHoja ejercicio={ejercicio} onCerrar={() => setEjercicio(null)} />}
      {movilidad && <MovilidadHoja movilidad={movilidad} onCerrar={() => setMovilidad(null)} />}
    </section>
  );
}
