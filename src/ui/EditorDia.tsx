import { useState } from 'react';
import { db } from '../db/db';
import { DIAS, diaEnPlural, guardarPlanDia, lineaConEjercicio, nuevoItem } from '../db/semana';
import { rutinaInicial } from '../seed/importar';
import { ETIQUETA_CATEGORIA, categoriaDe } from '../domain/prehab';
import type { Ejercicio, ItemPlan, Movilidad, PlanDia } from '../domain/types';
import { Hoja } from './Chips';
import { ReemplazarHoja } from './Reemplazar';

interface Opcion { id: string; nombre: string; sub: string }

function Selector({ titulo, opciones, onElegir, onCerrar }: { titulo: string; opciones: Opcion[]; onElegir: (o: Opcion) => void; onCerrar: () => void }) {
  const [q, setQ] = useState('');
  const lista = opciones
    .filter((o) => o.nombre.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return (
    <Hoja titulo={titulo} onCerrar={onCerrar}>
      <input className="campo" type="search" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
      <ul className="lista">
        {lista.map((o) => (
          <li key={o.id}>
            <button type="button" className="fila-btn" onClick={() => onElegir(o)}>
              <strong>{o.nombre}</strong><span className="suave">{o.sub}</span>
            </button>
          </li>
        ))}
        {lista.length === 0 && <li className="suave">No hay resultados.</li>}
      </ul>
    </Hoja>
  );
}

/** Edita la rutina de un día de la semana (vale para ese día de todas las semanas). */
export function EditorDia({ dia, ejercicios, movilidades, onCerrar }: {
  dia: PlanDia; ejercicios: Ejercicio[]; movilidades: Movilidad[]; onCerrar: () => void;
}) {
  const [titulo, setTitulo] = useState(dia.titulo);
  const [items, setItems] = useState<ItemPlan[]>(() => dia.items.map((i) => ({ ...i })));
  const [selector, setSelector] = useState<{ tipo: ItemPlan['tipo']; cambiar?: string } | null>(null);
  const [quitar, setQuitar] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cambiar = (id: string, parche: Partial<ItemPlan>) => setItems(items.map((i) => (i.id === id ? { ...i, ...parche } : i)));
  const mover = (idx: number, d: -1 | 1) => {
    const j = idx + d;
    if (j < 0 || j >= items.length) return;
    const copia = [...items];
    [copia[idx], copia[j]] = [copia[j], copia[idx]];
    setItems(copia);
  };

  async function guardar() {
    try {
      await guardarPlanDia(db, { ...dia, titulo: titulo.trim(), items: items.map((i) => ({ ...i, nombre: i.nombre.trim() || 'Sin nombre' })) });
      onCerrar();
    } catch (e) { setError((e as Error).message); }
  }

  function restaurar() {
    const base = rutinaInicial.find((d) => d.dia === dia.dia);
    if (!base) return;
    setTitulo(base.titulo);
    setItems(base.items.map((i) => ({ ...i })));
  }

  // Cambiar un ejercicio ya puesto: se ofrecen primero los más parecidos. Si el ejercicio ya no está en el catálogo, la lista normal.
  const lineaCambiando = selector?.cambiar && selector.tipo === 'ejercicio' ? items.find((i) => i.id === selector.cambiar) : undefined;
  const baseCambiando = lineaCambiando ? ejercicios.find((e) => e.id === lineaCambiando.refId) : undefined;
  const cambiando = lineaCambiando && baseCambiando ? { linea: lineaCambiando, base: baseCambiando } : null;

  const opciones: Opcion[] = selector?.tipo === 'movilidad'
    ? movilidades.map((m) => ({ id: m.id, nombre: m.nombre, sub: `${ETIQUETA_CATEGORIA[categoriaDe(m)]} · ${m.duracion}` }))
    : ejercicios.map((e) => ({ id: e.id, nombre: e.nombre, sub: e.patron }));

  function elegir(o: Opcion) {
    if (!selector) return;
    if (selector.cambiar) {
      cambiar(selector.cambiar, { refId: o.id, nombre: o.nombre });
    } else {
      const ultimo = items[items.length - 1];
      setItems([...items, nuevoItem(selector.tipo, o.id, o.nombre, ultimo?.bloque ?? (selector.tipo === 'movilidad' ? 'Movilidad' : 'Ejercicios'))]);
    }
    setSelector(null);
  }

  return (
    <Hoja titulo={`Rutina del ${DIAS[dia.dia].toLowerCase()}`} onCerrar={onCerrar}>
      <p className="suave">Los cambios valen para todos los {diaEnPlural(dia.dia)}. Lo ya registrado no se modifica.</p>
      <label className="formulario">Nombre del día
        <input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      </label>

      {items.map((it, idx) => (
        <article key={it.id} className="tarjeta editor-item">
          <div className="fila-split">
            <strong>{it.tipo === 'movilidad' ? 'Movilidad' : 'Ejercicio'}</strong>
            <button type="button" className="ghost" onClick={() => setSelector({ tipo: it.tipo, cambiar: it.id })}>Cambiar del catálogo</button>
          </div>
          <label className="formulario">Nombre
            <input className="campo" value={it.nombre} onChange={(e) => cambiar(it.id, { nombre: e.target.value })} />
          </label>
          <div className="editor-rejilla">
            <label className="formulario">Bloque
              <input className="campo" value={it.bloque} onChange={(e) => cambiar(it.id, { bloque: e.target.value })} />
            </label>
            {it.tipo === 'ejercicio' && (
              <label className="formulario">Series
                <input className="campo" inputMode="numeric" value={String(it.series)}
                  onChange={(e) => cambiar(it.id, { series: Math.min(12, Number(e.target.value.replace(/\D/g, '')) || 0) })} />
              </label>
            )}
            <label className="formulario">{it.tipo === 'movilidad' ? 'Duración o repeticiones' : 'Repeticiones'}
              <input className="campo" value={it.repeticiones} placeholder="12-16" onChange={(e) => cambiar(it.id, { repeticiones: e.target.value })} />
            </label>
          </div>
          {it.tipo === 'ejercicio' && (
            <label className="formulario">Carga de referencia
              <input className="campo" value={it.carga} placeholder="40 kg por lado" onChange={(e) => cambiar(it.id, { carga: e.target.value })} />
            </label>
          )}
          <div className="fila">
            <button type="button" disabled={idx === 0} aria-label={`Subir ${it.nombre}`} onClick={() => mover(idx, -1)}>↑</button>
            <button type="button" disabled={idx === items.length - 1} aria-label={`Bajar ${it.nombre}`} onClick={() => mover(idx, 1)}>↓</button>
            {quitar === it.id
              ? <button type="button" className="peligro" onClick={() => { setItems(items.filter((x) => x.id !== it.id)); setQuitar(null); }}>Confirmar</button>
              : <button type="button" className="peligro-suave" onClick={() => setQuitar(it.id)}>Quitar</button>}
          </div>
        </article>
      ))}

      <div className="fila">
        <button type="button" className="secundario" onClick={() => setSelector({ tipo: 'ejercicio' })}>＋ Ejercicio</button>
        <button type="button" className="secundario" onClick={() => setSelector({ tipo: 'movilidad' })}>＋ Movilidad</button>
      </div>
      <button type="button" className="peligro-suave" onClick={restaurar}>Volver a la rutina inicial de este día</button>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" onClick={() => void guardar()}>Guardar rutina</button>

      {selector && !cambiando && (
        <Selector titulo={selector.tipo === 'movilidad' ? 'Elegir movilidad' : 'Elegir ejercicio'} opciones={opciones} onElegir={elegir} onCerrar={() => setSelector(null)} />
      )}
      {cambiando && (
        <ReemplazarHoja base={cambiando.base} actual={cambiando.base}
          excluirIds={items.filter((i) => i.tipo === 'ejercicio' && i.id !== cambiando.linea.id).map((i) => i.refId)}
          onElegir={(nuevo) => { cambiar(cambiando.linea.id, lineaConEjercicio(cambiando.linea, cambiando.base, nuevo)); setSelector(null); }}
          onCerrar={() => setSelector(null)} />
      )}
    </Hoja>
  );
}
