import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { cerrarSesionesAbandonadas } from '../db/repo';
import { asegurarSemilla } from '../seed/importar';
import { arrancarSync } from '../sync/cliente';
import { Datos } from './Datos';
import { Descargo } from './Descargo';
import { Entrenar } from './Entrenar';
import { Historial } from './Historial';
import { Semana } from './Semana';

type Pestaña = 'semana' | 'entrenar' | 'historial' | 'datos';
const PESTAÑAS: { id: Pestaña; texto: string }[] = [
  { id: 'semana', texto: 'Semana' },
  { id: 'entrenar', texto: 'Libre' },
  { id: 'historial', texto: 'Historial' },
  { id: 'datos', texto: 'Mis datos' },
];

export function App() {
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pestaña, setPestaña] = useState<Pestaña>('semana');
  const descargo = useLiveQuery(async () => (await db.meta.get('descargoAceptado')) ?? null, [], undefined);

  useEffect(() => {
    asegurarSemilla(db).then(() => cerrarSesionesAbandonadas(db)).then(() => { setListo(true); arrancarSync(); }).catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <main className="contenedor"><p className="error" role="alert">No pude preparar los datos: {error}</p></main>;
  if (!listo || descargo === undefined) return <main className="contenedor"><p className="suave">Cargando…</p></main>;

  return (
    <>
      <main className="contenedor">
        {pestaña === 'semana' && <Semana />}
        {pestaña === 'entrenar' && <Entrenar />}
        {pestaña === 'historial' && <Historial />}
        {pestaña === 'datos' && <Datos />}
      </main>
      <nav className="pestañas" aria-label="Secciones">
        {PESTAÑAS.map((p) => (
          <button key={p.id} type="button" aria-current={pestaña === p.id ? 'page' : undefined}
            className={pestaña === p.id ? 'on' : ''} onClick={() => setPestaña(p.id)}>
            {p.texto}
          </button>
        ))}
      </nav>
      {descargo === null && <Descargo onAceptar={() => undefined} />}
    </>
  );
}
