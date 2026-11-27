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
import { Menu } from './Menu';
import { navegar, useRuta, type PestañaEntrenamiento } from './ruta';
import { Semana } from './Semana';

const PESTAÑAS: { id: PestañaEntrenamiento; texto: string }[] = [
  { id: 'semana', texto: 'Semana' },
  { id: 'libre', texto: 'Libre' },
  { id: 'historial', texto: 'Historial' },
];

function BarraZona({ titulo }: { titulo: string }) {
  return (
    <header className="barra-zona">
      <button type="button" className="atras" onClick={() => navegar({ zona: 'menu' })} aria-label="Volver al menú principal">‹ Menú</button>
      <span className="zona-nombre">{titulo}</span>
    </header>
  );
}

export function App() {
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ruta = useRuta();
  const descargo = useLiveQuery(async () => (await db.meta.get('descargoAceptado')) ?? null, [], undefined);

  useEffect(() => {
    asegurarSemilla(db).then(() => cerrarSesionesAbandonadas(db)).then(() => { setListo(true); arrancarSync(); }).catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <main className="contenedor"><p className="error" role="alert">No pude preparar los datos: {error}</p></main>;
  if (!listo || descargo === undefined) return <main className="contenedor"><p className="suave">Cargando…</p></main>;

  return (
    <>
      {ruta.zona === 'menu' && <main className="contenedor"><Menu /></main>}
      {ruta.zona === 'datos' && (
        <>
          <BarraZona titulo="Mis datos" />
          <main className="contenedor"><Datos /></main>
        </>
      )}
      {ruta.zona === 'entrenamiento' && (
        <>
          <BarraZona titulo="Entrenamiento" />
          <main className="contenedor">
            {ruta.pestaña === 'semana' && <Semana />}
            {ruta.pestaña === 'libre' && <Entrenar />}
            {ruta.pestaña === 'historial' && <Historial />}
          </main>
          <nav className="pestañas" aria-label="Secciones de entrenamiento">
            {PESTAÑAS.map((p) => (
              <button key={p.id} type="button" aria-current={ruta.pestaña === p.id ? 'page' : undefined}
                className={ruta.pestaña === p.id ? 'on' : ''} onClick={() => navegar({ zona: 'entrenamiento', pestaña: p.id }, true)}>
                {p.texto}
              </button>
            ))}
          </nav>
        </>
      )}
      {descargo === null && <Descargo onAceptar={() => undefined} />}
    </>
  );
}
