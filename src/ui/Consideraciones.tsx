import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { activarConsideracion, borrarConsideracion, guardarConsideracion, nuevaConsideracion } from '../db/consideraciones';
import { CONDICIONES, condicionDe, type CondicionId } from '../domain/adaptaciones';
import { AYUDA_TIPO_CONSIDERACION, ETIQUETA_TIPO_CONSIDERACION, ordenarPorUrgencia } from '../domain/consideraciones';
import { TIPOS_CONSIDERACION, type TipoConsideracion } from '../domain/listas';
import type { Consideracion, Ejercicio, Zona } from '../domain/types';
import { Chips, ChipsMultiples, Hoja } from './Chips';

const MARCA: Record<TipoConsideracion, string> = { condicion: '▲', restriccion: '■', rango: '▲', principio: '●' };

export function Consideraciones() {
  const datos = useLiveQuery(async () => ({
    lista: await db.consideraciones.toArray(),
    ejercicios: await db.ejercicios.toArray(),
    zonas: await db.zonas.toArray(),
  }), []);
  const [editando, setEditando] = useState<Consideracion | null>(null);
  const [borrar, setBorrar] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!datos) return <p className="suave">Cargando…</p>;
  const nombreEj = new Map(datos.ejercicios.map((e) => [e.id, e.nombre]));
  const nombreZona = new Map(datos.zonas.map((z) => [z.id, z.nombre]));

  async function alternar(c: Consideracion) {
    try { await activarConsideracion(db, c.id, !c.activa); setError(null); } catch (e) { setError((e as Error).message); }
  }

  return (
    <section>
      <h1>Consideraciones</h1>
      <p className="suave">Lo que tu entrenamiento debe tener en cuenta: condiciones, ejercicios que no haces por ahora, rangos y principios de progresión. Aparecen junto a los ejercicios a los que afectan. Son notas tuyas: no diagnostican y no cambian el semáforo.</p>
      <button type="button" className="principal" onClick={() => setEditando(nuevaConsideracion())}>＋ Nueva consideración</button>
      {error && <p className="error" role="alert">{error}</p>}

      {datos.lista.length === 0 && (
        <article className="tarjeta">
          <strong>Todavía no hay consideraciones</strong>
          <p className="suave">Añade una, o importa un archivo desde Entrenamiento → Rutinas.</p>
        </article>
      )}

      {TIPOS_CONSIDERACION.map((tipo) => {
        const delTipo = ordenarPorUrgencia(datos.lista.filter((c) => c.tipo === tipo));
        if (delTipo.length === 0) return null;
        return (
          <div key={tipo}>
            <h3 className="bloque-titulo">{ETIQUETA_TIPO_CONSIDERACION[tipo]}</h3>
            {delTipo.map((c) => {
              const cond = c.condicionId ? condicionDe(c.condicionId as CondicionId) : undefined;
              const afecta = [
                ...c.ejercicioIds.map((id) => nombreEj.get(id) ?? id),
                ...(c.ejercicioIds.length === 0 ? c.zonaIds.map((z) => nombreZona.get(z) ?? z) : []),
              ];
              return (
                <article key={c.id} className={'tarjeta' + (c.activa ? '' : ' inactiva')}>
                  <div className="fila-split">
                    <h2><span aria-hidden="true">{MARCA[c.tipo]}</span> {c.titulo}</h2>
                    <span className="insignia">{c.activa ? 'Activa' : 'Pausada'}</span>
                  </div>
                  {c.texto && <p className="texto-libre">{c.texto}</p>}
                  {afecta.length > 0 && <p className="suave">Afecta a: {afecta.join(', ')}</p>}
                  {cond && (
                    <details>
                      <summary>Sobre «{cond.nombre}»</summary>
                      <p className="suave">{cond.breve}</p>
                      <ul className="claves-si">{cond.general.map((t) => <li key={t}>{t}</li>)}</ul>
                      <p className="suave">Pautas generales en borrador; si tienes una pauta de tu profesional, manda la suya.</p>
                    </details>
                  )}
                  <div className="fila">
                    <button type="button" className="secundario" aria-pressed={c.activa} onClick={() => void alternar(c)}>{c.activa ? 'Pausar' : 'Reactivar'}</button>
                    <button type="button" className="secundario" onClick={() => setEditando(c)}>Editar</button>
                    {borrar === c.id
                      ? <button type="button" className="peligro" onClick={() => { void borrarConsideracion(db, c.id); setBorrar(null); }}>Confirmar</button>
                      : <button type="button" className="peligro-suave" onClick={() => setBorrar(c.id)}>Borrar</button>}
                  </div>
                </article>
              );
            })}
          </div>
        );
      })}

      {editando && <ConsideracionHoja inicial={editando} ejercicios={datos.ejercicios} zonas={datos.zonas} onCerrar={() => setEditando(null)} />}
    </section>
  );
}

function ConsideracionHoja({ inicial, ejercicios, zonas, onCerrar }: {
  inicial: Consideracion; ejercicios: Ejercicio[]; zonas: Zona[]; onCerrar: () => void;
}) {
  const [c, setC] = useState<Consideracion>(inicial);
  const [eligiendo, setEligiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cambiar = (parche: Partial<Consideracion>) => setC({ ...c, ...parche });

  async function guardar() {
    try { await guardarConsideracion(db, c); onCerrar(); } catch (e) { setError((e as Error).message); }
  }

  return (
    <Hoja titulo={inicial.titulo ? 'Editar consideración' : 'Nueva consideración'} onCerrar={onCerrar}>
      <Chips nombre="Tipo" opciones={TIPOS_CONSIDERACION} valor={c.tipo} etiqueta={(t) => ETIQUETA_TIPO_CONSIDERACION[t]} onElegir={(tipo) => cambiar({ tipo })} />
      <p className="suave">{AYUDA_TIPO_CONSIDERACION[c.tipo]}</p>
      <label className="formulario">Título
        <input className="campo" value={c.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} />
      </label>
      <label className="formulario">Detalle
        <textarea className="campo" rows={4} value={c.texto} onChange={(e) => cambiar({ texto: e.target.value })} />
      </label>
      {c.tipo === 'condicion' && (
        <label className="formulario">Condición del catálogo (opcional)
          <select className="campo" value={c.condicionId ?? ''} onChange={(e) => cambiar({ condicionId: e.target.value || null })}>
            <option value="">Ninguna</option>
            {CONDICIONES.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </select>
        </label>
      )}
      <div>
        <strong>Ejercicios a los que afecta</strong>
        <p className="suave">{c.ejercicioIds.length ? c.ejercicioIds.map((id) => ejercicios.find((e) => e.id === id)?.nombre ?? id).join(', ') : 'Ninguno'}</p>
        <button type="button" className="secundario" onClick={() => setEligiendo(true)}>Elegir ejercicios</button>
      </div>
      {c.ejercicioIds.length === 0 && (
        <div>
          <strong>Zonas (si no nombras ejercicios)</strong>
          <ChipsMultiples nombre="Zonas" opciones={zonas.map((z) => z.id)} valores={c.zonaIds} etiqueta={(id) => zonas.find((z) => z.id === id)?.nombre ?? id} onCambiar={(zonaIds) => cambiar({ zonaIds })} />
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" onClick={() => void guardar()}>Guardar</button>
      {eligiendo && <SelectorEjercicios ejercicios={ejercicios} elegidos={c.ejercicioIds} onCambiar={(ejercicioIds) => cambiar({ ejercicioIds })} onCerrar={() => setEligiendo(false)} />}
    </Hoja>
  );
}

function SelectorEjercicios({ ejercicios, elegidos, onCambiar, onCerrar }: {
  ejercicios: Ejercicio[]; elegidos: string[]; onCambiar: (ids: string[]) => void; onCerrar: () => void;
}) {
  const [q, setQ] = useState('');
  const lista = ejercicios
    .filter((e) => e.nombre.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return (
    <Hoja titulo="Elegir ejercicios" onCerrar={onCerrar}>
      <input className="campo" type="search" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
      <ul className="lista">
        {lista.map((e) => {
          const on = elegidos.includes(e.id);
          return (
            <li key={e.id}>
              <button type="button" role="checkbox" aria-checked={on} className={'fila-btn' + (on ? ' marcada' : '')}
                onClick={() => onCambiar(on ? elegidos.filter((x) => x !== e.id) : [...elegidos, e.id])}>
                <strong>{on ? '✓ ' : ''}{e.nombre}</strong><span className="suave">{e.patron}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="principal grande" onClick={onCerrar}>Listo ({elegidos.length})</button>
    </Hoja>
  );
}
