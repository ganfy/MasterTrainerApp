import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { fechaLocal } from '../db/repo';
import {
  aplicarItems, aplicarItemsAFecha, borrarRutina, duplicarRutina, esDePrehab, exportarPaquete, importarPaquete, nuevaRutina, rutinaDesdeDia,
  type ModoAplicar, type ResultadoAplicar,
} from '../db/rutinas';
import { DIAS, diaDeSemana, diaEnPlural } from '../db/semana';
import { aplicanA } from '../domain/consideraciones';
import type { Consideracion, Ejercicio, PlanDia, Rutina } from '../domain/types';
import { Chips, ChipsMultiples, Hoja } from './Chips';
import { EditorRutina } from './EditorDia';
import { navegar } from './ruta';

const textoLineas = (r: Rutina) => {
  const ejercicios = r.items.filter((i) => i.tipo === 'ejercicio');
  const series = ejercicios.reduce((n, i) => n + i.series, 0);
  const movs = r.items.length - ejercicios.length;
  const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  const partes = ejercicios.length ? [plural(ejercicios.length, 'ejercicio', 'ejercicios'), plural(series, 'serie', 'series')] : [];
  if (movs) partes.push(plural(movs, 'movilidad', 'movilidades'));
  return partes.join(' · ');
};

/** Consideraciones activas que afectan a las líneas de una rutina (para avisar antes de ponerla en un día). */
function afectadas(r: Rutina, ejercicios: Map<string, Ejercicio>, consideraciones: Consideracion[]) {
  const filas: { nombre: string; consideraciones: Consideracion[] }[] = [];
  for (const it of r.items) {
    const e = it.tipo === 'ejercicio' ? ejercicios.get(it.refId) : undefined;
    const c = e ? aplicanA(e, consideraciones) : [];
    if (c.length) filas.push({ nombre: it.nombre, consideraciones: c });
  }
  return filas;
}

export function Rutinas() {
  const datos = useLiveQuery(async () => ({
    rutinas: (await db.rutinas.toArray()).sort((a, b) => a.creada.localeCompare(b.creada) || a.nombre.localeCompare(b.nombre, 'es')),
    ejercicios: await db.ejercicios.toArray(),
    movilidades: await db.movilidades.toArray(),
    plan: (await db.planDias.toArray()).sort((a, b) => a.dia - b.dia),
    consideraciones: await db.consideraciones.toArray(),
  }), []);
  const [editando, setEditando] = useState<Rutina | null>(null);
  const [usando, setUsando] = useState<Rutina | null>(null);
  const [guardandoDia, setGuardandoDia] = useState(false);
  const [borrar, setBorrar] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!datos) return <p className="suave">Cargando…</p>;
  const mapaEj = new Map(datos.ejercicios.map((e) => [e.id, e]));

  async function duplicar(id: string) {
    try { await duplicarRutina(db, id); setError(null); } catch (e) { setError((e as Error).message); }
  }

  return (
    <section>
      <h1>Rutinas</h1>
      <p className="suave">Guarda una rutina y ponla en los días que quieras. Lo que pongas en un día de la semana se repite todas las semanas; también puedes ponerla solo en una fecha. Lo ya registrado no se modifica.</p>
      <div className="fila">
        <button type="button" className="principal" onClick={() => setEditando(nuevaRutina())}>＋ Nueva rutina</button>
        <button type="button" className="secundario" onClick={() => setGuardandoDia(true)}>Guardar un día como rutina</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {datos.rutinas.length === 0 && (
        <article className="tarjeta">
          <strong>Aún no tienes rutinas guardadas</strong>
          <p className="suave">Crea una, guarda un día de tu semana como rutina o importa un archivo con tus rutinas.</p>
        </article>
      )}

      {datos.rutinas.map((r) => {
        const enSemana = datos.plan.filter((p) => p.titulo === r.nombre && p.items.length > 0).map((p) => DIAS[p.dia]);
        const avisos = afectadas(r, mapaEj, datos.consideraciones);
        const restricciones = avisos.filter((a) => a.consideraciones.some((c) => c.tipo === 'restriccion')).length;
        return (
          <article key={r.id} className="tarjeta">
            <div>
              <h2>{r.nombre}{esDePrehab(r) && <span className="etiqueta"> Prehab</span>}</h2>
              {r.enfoque && <p className="suave">{r.enfoque}</p>}
              <p className="suave">{textoLineas(r)}{enSemana.length > 0 ? ` · En tu semana: ${enSemana.join(', ').toLowerCase()}` : ''}</p>
              {avisos.length > 0 && (
                <p className="aviso-linea">
                  <span aria-hidden="true">{restricciones > 0 ? '■' : '▲'}</span>
                  {restricciones > 0 ? `${restricciones} ejercicio${restricciones === 1 ? '' : 's'} en «No por ahora». ` : ''}
                  {avisos.length} línea{avisos.length === 1 ? '' : 's'} con consideraciones.
                </p>
              )}
            </div>
            <details>
              <summary>Ver ejercicios</summary>
              <ol className="lista-rutina">
                {r.items.map((i) => (
                  <li key={i.id}>
                    <strong>{i.nombre}</strong>
                    <span className="suave"> · {i.tipo === 'movilidad' ? (i.repeticiones || 'movilidad') : `${i.series} × ${i.repeticiones || '—'}`}</span>
                    {i.nota?.trim() && <span className="suave"> · {i.nota}</span>}
                  </li>
                ))}
              </ol>
            </details>
            <div className="fila">
              <button type="button" className="principal" onClick={() => setUsando(r)}>Usar en…</button>
              <button type="button" className="secundario" onClick={() => setEditando(r)}>Editar</button>
              <button type="button" className="ghost" onClick={() => void duplicar(r.id)}>Duplicar</button>
              {borrar === r.id
                ? <button type="button" className="peligro" onClick={() => { void borrarRutina(db, r.id); setBorrar(null); }}>Confirmar</button>
                : <button type="button" className="peligro-suave" onClick={() => setBorrar(r.id)}>Borrar</button>}
            </div>
          </article>
        );
      })}

      <Archivo />

      {editando && <EditorRutina rutina={editando} ejercicios={datos.ejercicios} movilidades={datos.movilidades} onCerrar={() => setEditando(null)} />}
      {usando && <UsarHoja rutina={usando} plan={datos.plan} ejercicios={mapaEj} consideraciones={datos.consideraciones} onCerrar={() => setUsando(null)} />}
      {guardandoDia && <GuardarDiaHoja plan={datos.plan} onCerrar={() => setGuardandoDia(false)} />}
    </section>
  );
}

// ---------- Poner una rutina en uno o varios días ----------

const MODOS: readonly ModoAplicar[] = ['inicio', 'anadir', 'reemplazar'];
type DondeVale = 'semana' | 'fecha';
const fmtFecha = (f: string) => new Date(`${f}T00:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
const ETIQUETA_MODO: Record<ModoAplicar, string> = { inicio: 'Al inicio del día', anadir: 'Añadir al final', reemplazar: 'Reemplazar el día' };

/** Hoja para poner una rutina (guardada o del catálogo de prehab) en los días. El prehab va al inicio por defecto. */
export function UsarHoja({ rutina, plan, ejercicios, consideraciones, onCerrar }: {
  rutina: Rutina; plan: PlanDia[]; ejercicios: Map<string, Ejercicio>; consideraciones: Consideracion[]; onCerrar: () => void;
}) {
  const [dias, setDias] = useState<string[]>([]);
  const [modo, setModo] = useState<ModoAplicar>(esDePrehab(rutina) ? 'inicio' : 'reemplazar');
  const [resultado, setResultado] = useState<ResultadoAplicar[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const avisos = afectadas(rutina, ejercicios, consideraciones);
  // «Solo una fecha»: la rutina se ve en lugar de la del día de la semana ese día y nada más. Una rutina de prehab no: se suma al día.
  const [donde, setDonde] = useState<DondeVale>('semana');
  const hoy = fechaLocal();
  const [fecha, setFecha] = useState(hoy);
  const [puestaEnFecha, setPuestaEnFecha] = useState<string | null>(null);
  const valida = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha >= hoy;
  const base = valida ? plan.find((p) => p.dia === diaDeSemana(fecha)) : undefined;

  async function poner() {
    try {
      setResultado(await aplicarItems(db, rutina.nombre, rutina.items, dias.map(Number), modo));
      setError(null);
    } catch (e) { setError((e as Error).message); }
  }

  async function ponerEnFecha() {
    try {
      const r = await aplicarItemsAFecha(db, rutina.nombre, rutina.items, fecha);
      setPuestaEnFecha(r.fecha);
      setError(null);
    } catch (e) { setError((e as Error).message); }
  }

  if (puestaEnFecha) {
    return (
      <Hoja titulo="Rutina puesta" onCerrar={onCerrar}>
        <p className="ok-texto">Solo el {fmtFecha(puestaEnFecha)}: «{rutina.nombre}». La rutina de los {diaEnPlural(diaDeSemana(puestaEnFecha))} no cambió.</p>
        <button type="button" className="principal grande" onClick={() => { onCerrar(); navegar({ zona: 'entrenamiento', pestaña: 'semana' }); }}>Ver mi semana</button>
      </Hoja>
    );
  }

  if (resultado) {
    return (
      <Hoja titulo="Rutina puesta" onCerrar={onCerrar}>
        <ul className="lista">
          {resultado.map((r) => (
            <li key={r.dia} className="ok-texto">
              {DIAS[r.dia]}: {r.puestas} línea{r.puestas === 1 ? '' : 's'}{r.omitidas ? ` (${r.omitidas} ya estaba${r.omitidas === 1 ? '' : 'n'} en el día)` : ''}
            </li>
          ))}
        </ul>
        <button type="button" className="principal grande" onClick={() => { onCerrar(); navegar({ zona: 'entrenamiento', pestaña: 'semana' }); }}>Ver mi semana</button>
      </Hoja>
    );
  }
  return (
    <Hoja titulo={`Usar «${rutina.nombre}»`} onCerrar={onCerrar}>
      {!esDePrehab(rutina) && (
        <Chips nombre="Dónde vale" opciones={['semana', 'fecha'] as const} valor={donde} onElegir={setDonde}
          etiqueta={(d) => (d === 'semana' ? 'Todas las semanas' : 'Solo una fecha')} />
      )}
      {donde === 'fecha' ? (
        <>
          <p className="suave">Elige la fecha. Ese día verás esta rutina en lugar de la del día de la semana, que no cambia. Vale para hoy o para un día que todavía no llega.</p>
          <label className="formulario">Fecha
            <input className="campo" type="date" min={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          {valida && (
            <p className="suave">
              {base && base.items.length > 0
                ? `El ${fmtFecha(fecha)} verás «${rutina.nombre}» en lugar de «${base.titulo}» (${base.items.length} líneas). Los demás ${diaEnPlural(diaDeSemana(fecha))} siguen igual.`
                : `El ${fmtFecha(fecha)} verás «${rutina.nombre}». Los demás ${diaEnPlural(diaDeSemana(fecha))} siguen igual.`}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="suave">Elige los días. Vale para ese día de todas las semanas; lo ya registrado no se modifica.</p>
          <ChipsMultiples nombre="Días" opciones={['0', '1', '2', '3', '4', '5', '6']} valores={dias} onCambiar={setDias} etiqueta={(d) => DIAS[Number(d)]} />
          <Chips nombre="Qué hacer con el día" opciones={esDePrehab(rutina) ? MODOS.filter((m) => m !== 'reemplazar') : MODOS} valor={modo} onElegir={setModo} etiqueta={(m) => ETIQUETA_MODO[m]} />
        </>
      )}
      {donde === 'semana' && dias.length > 0 && (
        <ul className="lista">
          {[...dias].sort().map((d) => {
            const p = plan.find((x) => x.dia === Number(d));
            const lleva = p?.items.length ?? 0;
            return (
              <li key={d} className="suave">
                Los {diaEnPlural(Number(d))} {lleva === 0 ? 'no tienen rutina.' : modo === 'reemplazar' ? `pasan de «${p!.titulo}» (${lleva} líneas) a «${rutina.nombre}».` : `suman estas líneas ${modo === 'inicio' ? 'antes de' : 'a'} «${p!.titulo}» (${lleva} líneas).`}
              </li>
            );
          })}
        </ul>
      )}
      {avisos.length > 0 && (
        <div className="aviso" role="note">
          <strong>Esta rutina tiene ejercicios con consideraciones:</strong>
          <ul className="lista">
            {avisos.map((a) => (
              <li key={a.nombre}>{a.nombre}: {a.consideraciones.map((c) => (c.tipo === 'restriccion' ? '■ ' : '▲ ') + c.titulo).join(' · ')}</li>
            ))}
          </ul>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {donde === 'fecha'
        ? <button type="button" className="principal grande" disabled={!valida} onClick={() => void ponerEnFecha()}>{valida ? `Poner solo el ${fmtFecha(fecha)}` : 'Elige una fecha de hoy en adelante'}</button>
        : <button type="button" className="principal grande" disabled={dias.length === 0} onClick={() => void poner()}>Poner en {dias.length || 'los'} día{dias.length === 1 ? '' : 's'}</button>}
    </Hoja>
  );
}

// ---------- Guardar un día como rutina ----------

function GuardarDiaHoja({ plan, onCerrar }: { plan: PlanDia[]; onCerrar: () => void }) {
  const conRutina = plan.filter((p) => p.items.length > 0);
  const [dia, setDia] = useState<string | null>(conRutina[0] ? String(conRutina[0].dia) : null);
  const elegido = conRutina.find((p) => String(p.dia) === dia);
  const [nombre, setNombre] = useState(elegido?.titulo ?? '');
  const [enfoque, setEnfoque] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function guardar() {
    try {
      await rutinaDesdeDia(db, Number(dia), nombre.trim(), enfoque.trim());
      onCerrar();
    } catch (e) { setError((e as Error).message); }
  }
  if (conRutina.length === 0) {
    return <Hoja titulo="Guardar un día" onCerrar={onCerrar}><p className="suave">Ningún día de tu semana tiene rutina todavía.</p></Hoja>;
  }
  return (
    <Hoja titulo="Guardar un día como rutina" onCerrar={onCerrar}>
      <Chips nombre="Día" opciones={conRutina.map((p) => String(p.dia))} valor={dia} etiqueta={(d) => `${DIAS[Number(d)]} · ${plan.find((p) => String(p.dia) === d)!.titulo}`}
        onElegir={(d) => { setDia(d); setNombre(plan.find((p) => String(p.dia) === d)?.titulo ?? ''); }} />
      <label className="formulario">Nombre de la rutina
        <input className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </label>
      <label className="formulario">Enfoque (opcional)
        <input className="campo" value={enfoque} placeholder="Glúteo y cuádriceps" onChange={(e) => setEnfoque(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" disabled={!dia || !nombre.trim()} onClick={() => void guardar()}>Guardar rutina</button>
    </Hoja>
  );
}

// ---------- Archivo con rutinas y consideraciones ----------

function Archivo() {
  const entrada = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  async function importar(f: File | undefined) {
    if (!f) return;
    try {
      const r = await importarPaquete(db, JSON.parse(await f.text()));
      const aviso = r.desconocidos.length ? ` Hay ${r.desconocidos.length} ejercicio(s) que este catálogo no tiene: ${r.desconocidos.join(', ')}.` : '';
      setMensaje({ tipo: 'ok', texto: `Importado: ${r.rutinas} rutina(s) y ${r.consideraciones} consideración(es). Si ya las tenías, se actualizaron.${aviso}` });
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e instanceof SyntaxError ? 'No pude leer ese archivo como JSON.' : (e as Error).message });
    }
    if (entrada.current) entrada.current.value = '';
  }

  async function exportar() {
    const blob = new Blob([JSON.stringify(await exportarPaquete(db), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `master-trainer-rutinas-${fechaLocal()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMensaje({ tipo: 'ok', texto: 'Archivo descargado.' });
  }

  return (
    <article className="tarjeta">
      <h2>Archivo de rutinas</h2>
      <p className="suave">Importa un archivo con rutinas y consideraciones (se suman a las que tienes), o descarga las tuyas. Es aparte de la copia completa de «Mis datos».</p>
      <input ref={entrada} type="file" accept="application/json,.json" aria-label="Archivo de rutinas" onChange={(e) => void importar(e.target.files?.[0])} />
      <button type="button" className="secundario" onClick={() => void exportar()}>Descargar mis rutinas y consideraciones</button>
      {mensaje && <p className={mensaje.tipo === 'ok' ? 'ok-texto' : 'error'} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>{mensaje.texto}</p>}
    </article>
  );
}

