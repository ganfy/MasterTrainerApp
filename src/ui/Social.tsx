import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { fechaLocal } from '../db/repo';
import { anotarNivel, fuerzaPorEjercicio, guardarPerfil, leerPerfil, pesoParaConsulta, quitarNivel, type FuerzaEjercicio } from '../db/social';
import {
  CREDITO_SL, NIVELES, URL_SL, camposConsultaSL, etiquetaNivel, leerResultadoPegado,
  type Nivel, type Perfil, type Sexo,
} from '../domain/fuerza';
import { amistades, dejarAmistad, progresoDeAmistad, unirseConCodigo, type Amistad, type PasoProgreso } from '../sync/social';
import { useEstadoSync } from '../sync/cliente';
import { Hoja } from './Chips';
import { navegar } from './ruta';

const fmt = (f: string) => new Date(`${f}T00:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' });
const kgTxt = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('es')} kg`;

/** Abre la calculadora de Strength Level en otra pestaña con el formulario ya enviado (como si se llenara allá). */
function consultarEnSL(campos: Record<string, string>) {
  const f = document.createElement('form');
  f.method = 'post';
  f.action = URL_SL;
  f.target = '_blank';
  f.rel = 'noopener';
  for (const [k, v] of Object.entries(campos)) {
    const i = document.createElement('input');
    i.type = 'hidden';
    i.name = k;
    i.value = v;
    f.appendChild(i);
  }
  document.body.appendChild(f);
  f.submit();
  f.remove();
}

interface Consulta { f: FuerzaEjercicio; kg: number; repeticiones: number; peso: number }

export function Social() {
  const [pestaña, setPestaña] = useState<'niveles' | 'amigos'>('niveles');
  const hoy = fechaLocal();
  const datos = useLiveQuery(async () => ({
    perfil: await leerPerfil(db),
    peso: await pesoParaConsulta(db, hoy),
    fuerza: await fuerzaPorEjercicio(db),
  }), [hoy]);

  if (!datos) return <p className="suave">Cargando…</p>;
  return (
    <section className="social">
      <h1>Social</h1>
      <div className="segmentos" role="tablist" aria-label="Secciones de Social">
        <button type="button" role="tab" aria-selected={pestaña === 'niveles'} className={pestaña === 'niveles' ? 'on' : ''} onClick={() => setPestaña('niveles')}>Mis niveles</button>
        <button type="button" role="tab" aria-selected={pestaña === 'amigos'} className={pestaña === 'amigos' ? 'on' : ''} onClick={() => setPestaña('amigos')}>Amigos</button>
      </div>
      {pestaña === 'niveles'
        ? <MisNiveles perfil={datos.perfil} peso={datos.peso} fuerza={datos.fuerza} />
        : <Amigos perfil={datos.perfil} fuerza={datos.fuerza} />}
      <p className="suave credito-sl">{CREDITO_SL}</p>
    </section>
  );
}

// ---------- Mis niveles ----------

function MisNiveles({ perfil, peso, fuerza }: { perfil: Perfil | null; peso: number | null; fuerza: FuerzaEjercicio[] }) {
  const [anotando, setAnotando] = useState<Consulta | null>(null);
  const listo = !!perfil?.sexo && peso !== null;
  const sexo = perfil?.sexo ?? null;

  function consultar(f: FuerzaEjercicio) {
    if (!f.mejor || !perfil?.sexo || peso === null) return;
    const c = { f, kg: f.mejor.kg, repeticiones: f.mejor.serie.repeticiones, peso };
    consultarEnSL(camposConsultaSL({ slug: f.slug, sexo: perfil.sexo, edad: perfil.edad, pesoCorporal: peso, kg: c.kg, repeticiones: c.repeticiones }));
    setAnotando(c);
  }

  return (
    <>
      <DatosConsulta perfil={perfil} peso={peso} />
      {fuerza.length === 0 && (
        <p className="suave vacio-social">Todavía no hay series con peso en ejercicios que Strength Level califica (hip thrust, prensa en trineo, jalón, remo en polea, mancuernas…).</p>
      )}
      {fuerza.map((f) => {
        const ultimo = f.niveles[0];
        return (
          <article key={f.ejercicioId} className="tarjeta nivel-ej">
            <div className="fila-split">
              <strong className="nivel-nombre">{f.nombre}</strong>
              {ultimo ? <span className="etiqueta tipo-alto">{etiquetaNivel(ultimo.nivel, sexo)}</span> : <span className="suave">Sin consultar</span>}
            </div>
            {ultimo && (
              <>
                <EscalaNivel nivel={ultimo.nivel} />
                <span className="suave">{ultimo.percentil !== null ? `Más fuerte que el ${ultimo.percentil} % · ` : ''}{fmt(ultimo.fecha)} · {kgTxt(ultimo.kg)} × {ultimo.repeticiones}</span>
              </>
            )}
            {f.mejor ? (
              <p className="mejor-serie">
                Mejor serie: <strong>{kgTxt(f.mejor.kg)} × {f.mejor.serie.repeticiones}</strong>{f.mejor.fecha ? ` (${fmt(f.mejor.fecha)})` : ''}
                {' · '}1RM est. {kgTxt(f.mejor.unoRm)}{peso ? ` · ×${(f.mejor.unoRm / peso).toFixed(2).replace('.', ',')} tu peso` : ''}
                {f.mancuernas === 2 && <span className="suave"> · peso de una mancuerna, como lo pide Strength Level</span>}
              </p>
            ) : <p className="suave">Sin una serie completa para consultar.</p>}
            {f.sinBase > 0 && <p className="suave">{f.sinBase} {f.sinBase === 1 ? 'serie no cuenta' : 'series no cuentan'}: falta el peso base (barra o trineo). Ponlo en «⚖» del ejercicio.</p>}
            {f.nuevoRecord && ultimo && <p className="ok-texto">Nuevo récord desde tu último nivel: vale la pena volver a consultar.</p>}
            <div className="acciones">
              <button type="button" className="ghost" disabled={!listo || !f.mejor} onClick={() => consultar(f)}>Ver en Strength Level ↗</button>
              <button type="button" className="ghost" disabled={!listo || !f.mejor}
                onClick={() => f.mejor && peso !== null && setAnotando({ f, kg: f.mejor.kg, repeticiones: f.mejor.serie.repeticiones, peso })}>Anotar resultado</button>
            </div>
            {f.niveles.length > 1 && (
              <details className="detalle">
                <summary>Historial ({f.niveles.length})</summary>
                <ul className="lista pequeña">
                  {f.niveles.map((n) => (
                    <li key={n.id} className="fila-split">
                      <span>{fmt(n.fecha)} · {etiquetaNivel(n.nivel, sexo)}{n.percentil !== null ? ` · ${n.percentil} %` : ''} · {kgTxt(n.kg)} × {n.repeticiones}</span>
                      <button type="button" className="icono mini" aria-label={`Quitar el nivel del ${fmt(n.fecha)}`} onClick={() => void quitarNivel(db, n.id)}>✕</button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        );
      })}
      {anotando && <AnotarHoja consulta={anotando} sexo={sexo} onCerrar={() => setAnotando(null)} />}
    </>
  );
}

function EscalaNivel({ nivel }: { nivel: Nivel }) {
  const i = NIVELES.indexOf(nivel);
  return (
    <div className="escala-nivel" aria-hidden="true">
      {NIVELES.map((n, j) => <span key={n} className={j <= i ? 'on' : ''} />)}
    </div>
  );
}

/** Sexo, edad y peso: lo que pide la calculadora. */
function DatosConsulta({ perfil, peso }: { perfil: Perfil | null; peso: number | null }) {
  const falta = !perfil?.sexo;
  // Abierta mientras falte el sexo o se esté editando; se cierra con «Listo».
  const [editar, setEditar] = useState(falta);
  const [edad, setEdad] = useState(perfil?.edad ? String(perfil.edad) : '');
  const [error, setError] = useState<string | null>(null);

  async function guardar(cambios: Partial<Perfil>) {
    try { await guardarPerfil(db, cambios); setError(null); } catch (e) { setError((e as Error).message); }
  }

  if (!falta && !editar) {
    return (
      <p className="suave datos-consulta">
        {perfil!.sexo === 'mujer' ? 'Mujer' : 'Hombre'}{perfil!.edad ? ` · ${perfil!.edad} años` : ''} · {peso !== null ? `${peso.toLocaleString('es')} kg` : 'sin peso corporal'}
        <button type="button" className="ghost" onClick={() => setEditar(true)}>Editar</button>
      </p>
    );
  }
  return (
    <article className="tarjeta">
      <h2>Para consultar tu nivel</h2>
      <span className="rotulo-campo">Sexo (Strength Level compara con personas de tu mismo sexo y peso)</span>
      <div className="fila" role="radiogroup" aria-label="Sexo">
        {(['mujer', 'hombre'] as Sexo[]).map((s) => (
          <button key={s} type="button" role="radio" aria-checked={perfil?.sexo === s} className={'chip' + (perfil?.sexo === s ? ' on' : '')} onClick={() => void guardar({ sexo: s })}>
            {s === 'mujer' ? 'Mujer' : 'Hombre'}
          </button>
        ))}
      </div>
      <label className="formulario">Edad (opcional)
        <input className="campo" inputMode="numeric" value={edad} placeholder="años" onChange={(e) => setEdad(e.target.value.replace(/\D/g, ''))}
          onBlur={() => void guardar({ edad: edad ? Number(edad) : null })} />
      </label>
      {peso === null
        ? <p className="aviso">Falta tu peso corporal. <button type="button" className="ghost" onClick={() => navegar({ zona: 'dieta' })}>Anotarlo en Dieta ›</button></p>
        : <p className="suave">Peso corporal: {peso} kg (media de 7 días en Dieta).</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!falta && <button type="button" className="secundario" onClick={() => setEditar(false)}>Listo</button>}
    </article>
  );
}

function AnotarHoja({ consulta, sexo, onCerrar }: { consulta: Consulta; sexo: Sexo | null; onCerrar: () => void }) {
  const [nivel, setNivel] = useState<Nivel | null>(null);
  const [pct, setPct] = useState('');
  const [pegado, setPegado] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  function leer(texto: string) {
    const r = leerResultadoPegado(texto);
    if (r.nivel) setNivel(r.nivel);
    if (r.percentil !== null) setPct(String(r.percentil));
    setMsg(r.nivel || r.percentil !== null ? null : 'No encontré el nivel en ese texto. Elígelo abajo.');
  }
  async function pegar() {
    try { const t = await navigator.clipboard.readText(); setPegado(t); leer(t); }
    catch { setMsg('El navegador no dejó leer el portapapeles: pega el texto en el recuadro.'); }
  }
  async function guardar() {
    if (!nivel) { setMsg('Elige el nivel que te salió.'); return; }
    try {
      await anotarNivel(db, {
        ejercicioId: consulta.f.ejercicioId, slug: consulta.f.slug, fecha: fechaLocal(), kg: consulta.kg, repeticiones: consulta.repeticiones,
        pesoCorporal: consulta.peso, nivel, percentil: pct.trim() === '' ? null : Number(pct),
      });
      onCerrar();
    } catch (e) { setMsg((e as Error).message); }
  }

  return (
    <Hoja titulo="¿Qué te salió?" onCerrar={onCerrar}>
      <p className="suave">{consulta.f.nombre} · {kgTxt(consulta.kg)} × {consulta.repeticiones} · {consulta.peso} kg de peso corporal</p>
      <div className="fila">
        <button type="button" className="secundario" onClick={() => void pegar()}>Pegar resultado</button>
      </div>
      <textarea className="campo" rows={2} value={pegado} placeholder="…o pega aquí el texto copiado de Strength Level"
        onChange={(e) => { setPegado(e.target.value); if (e.target.value.trim()) leer(e.target.value); }} />
      <span className="rotulo-campo">Nivel</span>
      <div className="chips" role="radiogroup" aria-label="Nivel">
        {NIVELES.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={nivel === n} className={'chip' + (nivel === n ? ' on' : '')} onClick={() => setNivel(n)}>{etiquetaNivel(n, sexo)}</button>
        ))}
      </div>
      <label className="formulario">Más fuerte que el … % (opcional)
        <input className="campo" inputMode="numeric" value={pct} placeholder="%" onChange={(e) => setPct(e.target.value.replace(/\D/g, '').slice(0, 3))} />
      </label>
      {msg && <p className="error" role="alert">{msg}</p>}
      <button type="button" className="principal grande" onClick={() => void guardar()}>Guardar</button>
    </Hoja>
  );
}

// ---------- Amigos ----------

function Amigos({ perfil, fuerza }: { perfil: Perfil | null; fuerza: FuerzaEjercicio[] }) {
  const { email } = useEstadoSync();
  const [lista, setLista] = useState<Amistad[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [codigo, setCodigo] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [nombre, setNombre] = useState(perfil?.nombre ?? '');
  const [quitando, setQuitando] = useState<string | null>(null);
  const [viendo, setViendo] = useState<Amistad | null>(null);

  const cargar = useCallback(async () => {
    try { setLista(await amistades()); setError(null); } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { if (email) void cargar(); }, [email, cargar]);
  useEffect(() => { if (!perfil) void guardarPerfil(db, {}); }, [perfil]); // el código existe desde que se entra

  if (!email) {
    return (
      <article className="tarjeta">
        <p>Para comparar con tus amistades hace falta iniciar sesión (cada persona con su cuenta).</p>
        <button type="button" className="secundario" onClick={() => navegar({ zona: 'datos' })}>Ir a Mis datos ›</button>
      </article>
    );
  }

  async function unirse() {
    try { const n = await unirseConCodigo(codigo); setAviso(`Listo: ahora ves a ${n}.`); setCodigo(''); await cargar(); }
    catch (e) { setAviso((e as Error).message); }
  }

  // Comparación por ejercicio: tu último nivel y el de cada amistad, de mayor a menor.
  const ejercicios = new Map<string, string>();
  for (const f of fuerza) if (f.niveles.length) ejercicios.set(f.ejercicioId, f.nombre);
  for (const a of lista ?? []) for (const n of a.niveles) if (!ejercicios.has(n.ejercicioId)) ejercicios.set(n.ejercicioId, n.slug.replace(/-/g, ' '));
  const orden = (n: { nivel: Nivel; percentil: number | null }) => NIVELES.indexOf(n.nivel) * 1000 + (n.percentil ?? -1);

  return (
    <>
      <article className="tarjeta">
        <h2>Tu perfil</h2>
        <label className="formulario">Cómo te ven
          <input className="campo" value={nombre} maxLength={40} placeholder="Tu nombre" onChange={(e) => setNombre(e.target.value)}
            onBlur={() => void guardarPerfil(db, { nombre })} />
        </label>
        <label className="fila-split interruptor">Compartir también kilos, 1RM y peso corporal
          <input type="checkbox" checked={!!perfil?.compartirKilos} onChange={(e) => void guardarPerfil(db, { compartirKilos: e.target.checked })} />
        </label>
        <p className="suave">Tus amistades ven tu nivel y % por ejercicio. Molestias, dieta y notas nunca se comparten.</p>
        {perfil && (
          <div className="codigo-propio">
            <span className="suave">Tu código</span>
            <strong>{perfil.codigo}</strong>
            <button type="button" className="ghost" onClick={() => void navigator.clipboard?.writeText(perfil.codigo)}>Copiar</button>
          </div>
        )}
        <div className="anotar-comida">
          <label>Código de otra persona<input className="campo" value={codigo} placeholder="ABC234" onChange={(e) => setCodigo(e.target.value)} /></label>
          <span />
          <button type="button" className="principal" onClick={() => void unirse()}>Unirme</button>
        </div>
        {aviso && <p className="suave" role="status">{aviso}</p>}
      </article>

      {error && <p className="error" role="alert">{error} <button type="button" className="ghost" onClick={() => void cargar()}>Reintentar</button></p>}
      {lista && lista.length === 0 && <p className="suave">Aún no tienes amistades. Comparte tu código o usa el de otra persona.</p>}

      {[...ejercicios].map(([id, nombreEj]) => {
        const mio = fuerza.find((f) => f.ejercicioId === id)?.niveles[0];
        const filas = [
          ...(mio ? [{ id: 'yo', nombre: perfil?.nombre || 'Tú', sexo: perfil?.sexo ?? null, n: { ...mio, unoRm: mio.unoRm as number | null } }] : []),
          ...(lista ?? []).flatMap((a) => a.niveles.filter((n) => n.ejercicioId === id).map((n) => ({ id: a.id, nombre: a.nombre, sexo: a.sexo, n }))),
        ].sort((x, y) => orden(y.n) - orden(x.n));
        if (!filas.length) return null;
        return (
          <article key={id} className="tarjeta">
            <h2>{nombreEj}</h2>
            <ol className="ranking">
              {filas.map((f, i) => (
                <li key={f.id} className={f.id === 'yo' ? 'yo' : ''}>
                  <span className="pos">{i + 1}</span>
                  <span className="quien"><strong>{f.id === 'yo' ? `${f.nombre} (tú)` : f.nombre}</strong>
                    <span className="suave">{etiquetaNivel(f.n.nivel, f.sexo)} · {fmt(f.n.fecha)}{f.n.unoRm ? ` · 1RM ${kgTxt(f.n.unoRm)}` : ''}</span></span>
                  <strong>{f.n.percentil !== null ? `${f.n.percentil} %` : '—'}</strong>
                </li>
              ))}
            </ol>
          </article>
        );
      })}
      {ejercicios.size > 0 && <p className="suave">El % es frente a gente de su mismo sexo y peso, según Strength Level: así se compara entre personas distintas.</p>}

      {lista && lista.length > 0 && (
        <article className="tarjeta">
          <h2>Tus amistades ({lista.length})</h2>
          <ul className="lista">
            {lista.map((a) => (
              <li key={a.id} className="fila-split">
                <button type="button" className="ghost amistad-nombre" onClick={() => setViendo(a)}>{a.nombre} <span className="suave">· progreso ›</span></button>
                {quitando === a.id
                  ? <span className="acciones"><button type="button" className="ghost peligro-texto" onClick={() => void dejarAmistad(a.id).then(cargar).then(() => setQuitando(null))}>Quitar</button><button type="button" className="ghost suave-btn" onClick={() => setQuitando(null)}>No</button></span>
                  : <button type="button" className="ghost suave-btn" onClick={() => setQuitando(a.id)}>Quitar…</button>}
              </li>
            ))}
          </ul>
        </article>
      )}
      {viendo && <ProgresoHoja amistad={viendo} fuerza={fuerza} sexoPropio={perfil?.sexo ?? null} onCerrar={() => setViendo(null)} />}
    </>
  );
}

/** «Novato → Intermedio», «+8 %» o «igual»: cómo cambió desde el nivel anterior. */
function cambioDe(antes: Pick<PasoProgreso, 'nivel' | 'percentil'> | undefined, ahora: Pick<PasoProgreso, 'nivel' | 'percentil'>, sexo: Sexo | null): { texto: string; sube: boolean | null } | null {
  if (!antes) return null;
  const d = NIVELES.indexOf(ahora.nivel) - NIVELES.indexOf(antes.nivel);
  if (d !== 0) return { texto: `${etiquetaNivel(antes.nivel, sexo)} → ${etiquetaNivel(ahora.nivel, sexo)}`, sube: d > 0 };
  if (antes.percentil !== null && ahora.percentil !== null && antes.percentil !== ahora.percentil) {
    const dp = ahora.percentil - antes.percentil;
    return { texto: `${dp > 0 ? '+' : ''}${dp} %`, sube: dp > 0 };
  }
  return { texto: 'igual', sube: null };
}

/** Todos los niveles que anotó una amistad, por ejercicio, con los tuyos al lado cuando los hay. */
function ProgresoHoja({ amistad, fuerza, sexoPropio, onCerrar }: { amistad: Amistad; fuerza: FuerzaEjercicio[]; sexoPropio: Sexo | null; onCerrar: () => void }) {
  const [pasos, setPasos] = useState<PasoProgreso[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    progresoDeAmistad(amistad.id).then((p) => { if (vivo) setPasos(p); }, (e: Error) => { if (vivo) setError(e.message); });
    return () => { vivo = false; };
  }, [amistad.id]);

  const porEjercicio = new Map<string, PasoProgreso[]>();
  for (const p of pasos ?? []) porEjercicio.set(p.ejercicioId, [...(porEjercicio.get(p.ejercicioId) ?? []), p]);
  const nombreDe = (id: string, slug: string) => fuerza.find((f) => f.ejercicioId === id)?.nombre ?? slug.replace(/-/g, ' ');

  return (
    <Hoja titulo={`Progreso de ${amistad.nombre}`} onCerrar={onCerrar}>
      {error && <p className="error" role="alert">{error}</p>}
      {!pasos && !error && <p className="suave">Cargando…</p>}
      {pasos && pasos.length === 0 && <p className="suave">{amistad.nombre} todavía no anotó niveles.</p>}
      {[...porEjercicio].map(([id, lista]) => {
        const mios = (fuerza.find((f) => f.ejercicioId === id)?.niveles ?? []).slice().reverse();
        return (
          <section key={id} className="progreso-ej">
            <h3>{nombreDe(id, lista[0].slug)}</h3>
            <ol className="linea-progreso">
              {lista.map((p, i) => {
                const c = cambioDe(lista[i - 1], p, amistad.sexo);
                return (
                  <li key={`${p.fecha}-${i}`}>
                    <span className="suave">{fmt(p.fecha)}</span>
                    <strong>{etiquetaNivel(p.nivel, amistad.sexo)}{p.percentil !== null ? ` · ${p.percentil} %` : ''}</strong>
                    {p.unoRm !== null && <span className="suave">1RM {kgTxt(p.unoRm)}</span>}
                    {c && <span className={c.sube === true ? 'ok-texto' : c.sube === false ? 'alerta-texto' : 'suave'}>{c.sube === true ? '↑ ' : c.sube === false ? '↓ ' : ''}{c.texto}</span>}
                  </li>
                );
              })}
            </ol>
            {mios.length > 0 && (
              <p className="suave">
                Tú: {mios.map((n) => `${etiquetaNivel(n.nivel, sexoPropio)}${n.percentil !== null ? ` ${n.percentil} %` : ''} (${fmt(n.fecha)})`).join(' → ')}
              </p>
            )}
          </section>
        );
      })}
      {pasos && pasos.length > 0 && <p className="suave">Solo se ve lo que cada persona anota de Strength Level; los kilos, si eligió compartirlos.</p>}
    </Hoja>
  );
}

