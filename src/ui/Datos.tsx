import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { borrarTodo, exportarTodo, fechaLocal, importarTodo } from '../db/repo';
import { asegurarSemilla } from '../seed/importar';
import { TEXTO_DESCARGO } from './Descargo';

export function Datos() {
  const cuentas = useLiveQuery(async () => ({
    sesiones: await db.sesiones.count(),
    series: await db.series.count(),
    molestias: await db.molestias.count(),
  }), []);
  const entrada = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<unknown>(null);
  const [nombreArchivo, setNombreArchivo] = useState('');
  const [confirmaBorrar, setConfirmaBorrar] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  async function exportar() {
    const datos = await exportarTodo(db);
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `master-trainer-${fechaLocal()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMensaje({ tipo: 'ok', texto: 'Exportación lista. Guarda el archivo: es tu copia de seguridad.' });
  }

  async function leer(f: File | undefined) {
    if (!f) return;
    try {
      setArchivo(JSON.parse(await f.text()));
      setNombreArchivo(f.name);
      setMensaje(null);
    } catch {
      setArchivo(null);
      setMensaje({ tipo: 'error', texto: 'No pude leer ese archivo como JSON.' });
    }
  }

  async function importar() {
    try {
      await importarTodo(db, archivo);
      await asegurarSemilla(db);
      setArchivo(null); setNombreArchivo('');
      if (entrada.current) entrada.current.value = '';
      setMensaje({ tipo: 'ok', texto: 'Datos importados. Reemplazaron a los que había.' });
    } catch (e) {
      setMensaje({ tipo: 'error', texto: (e as Error).message });
    }
  }

  async function borrar() {
    await borrarTodo(db);
    await asegurarSemilla(db);
    setConfirmaBorrar(false);
    setMensaje({ tipo: 'ok', texto: 'Se borraron todos tus datos de este dispositivo.' });
  }

  return (
    <section>
      <h1>Mis datos</h1>
      <p>Todo se guarda solo en este dispositivo, en este navegador. No se envía a ningún servidor. Esto incluye cualquier dato de salud que registres.</p>
      {cuentas && <p className="suave">{cuentas.sesiones} sesiones · {cuentas.series} series · {cuentas.molestias} registros de molestia</p>}

      <article className="tarjeta">
        <h2>Exportar</h2>
        <p className="suave">Descarga todo en un archivo abierto (JSON). Úsalo como respaldo o para pasar tus datos a otro dispositivo.</p>
        <button type="button" className="principal" onClick={() => void exportar()}>Descargar mis datos</button>
      </article>

      <article className="tarjeta">
        <h2>Importar</h2>
        <p className="suave">Reemplaza los datos actuales por los de un archivo exportado antes.</p>
        <input ref={entrada} type="file" accept="application/json,.json" aria-label="Archivo de exportación" onChange={(e) => void leer(e.target.files?.[0])} />
        {archivo !== null && (
          <button type="button" className="peligro" onClick={() => void importar()}>
            Reemplazar mis datos con «{nombreArchivo}»
          </button>
        )}
      </article>

      <article className="tarjeta">
        <h2>Borrar todo</h2>
        <p className="suave">Elimina de forma definitiva sesiones, series y molestias de este dispositivo. Exporta antes si quieres conservar una copia.</p>
        {!confirmaBorrar ? (
          <button type="button" className="peligro-suave" onClick={() => setConfirmaBorrar(true)}>Borrar todos mis datos</button>
        ) : (
          <button type="button" className="peligro" onClick={() => void borrar()}>Confirmar: borrar todo, sin vuelta atrás</button>
        )}
      </article>

      {mensaje && <p className={mensaje.tipo === 'ok' ? 'ok-texto' : 'error'} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>{mensaje.texto}</p>}

      <article className="tarjeta">
        <h2>Acerca de</h2>
        <p>{TEXTO_DESCARGO}</p>
        <p className="suave">Versión 0.1 · el contenido de ejercicios y tests está en estado «borrador» hasta que lo revise un profesional.</p>
      </article>
    </section>
  );
}
