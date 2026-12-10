import { useEffect, useState } from 'react';
import { ocultarArranque } from './arranque';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { cerrarSesionesAbandonadas } from '../db/repo';
import { asegurarSemilla } from '../seed/importar';
import { arrancarSync } from '../sync/cliente';
import { Consideraciones } from './Consideraciones';
import { Datos } from './Datos';
import { Descargo } from './Descargo';
import { Dieta } from './Dieta';
import { Social } from './Social';
import { Historial } from './Historial';
import { Menu } from './Menu';
import { Molestias } from './Molestias';
import { Patrones } from './Patrones';
import { Prehab } from './Prehab';
import { BotonReloj, RelojGlobal } from './Reloj';
import { Rutinas } from './Rutinas';
import { navegar, useRuta, type PestañaEntrenamiento, type PestañaPrehab } from './ruta';
import { Semana } from './Semana';
import { Tests } from './Tests';

const PESTAÑAS: { id: PestañaEntrenamiento; texto: string }[] = [
  { id: 'semana', texto: 'Semana' },
  { id: 'rutinas', texto: 'Rutinas' },
  { id: 'historial', texto: 'Historial' },
];

const PESTAÑAS_DE_PREHAB: { id: PestañaPrehab; texto: string }[] = [
  { id: 'rutinas', texto: 'Rutinas' },
  { id: 'catalogo', texto: 'Catálogo' },
];

function BarraZona({ titulo }: { titulo: string }) {
  return (
    <header className="barra-zona">
      <button type="button" className="atras" onClick={() => navegar({ zona: 'menu' })} aria-label="Volver al menú principal">‹ Menú</button>
      <span className="zona-nombre">{titulo}</span>
      <BotonReloj />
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

  useEffect(() => { if (error || (listo && descargo !== undefined)) ocultarArranque(); }, [error, listo, descargo]);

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
      {ruta.zona === 'prehab' && (
        <>
          <BarraZona titulo="Prehab" />
          <main className="contenedor"><Prehab pestaña={ruta.pestaña} /></main>
          <nav className="pestañas" aria-label="Secciones de prehab">
            {PESTAÑAS_DE_PREHAB.map((p) => (
              <button key={p.id} type="button" aria-current={ruta.pestaña === p.id ? 'page' : undefined}
                className={ruta.pestaña === p.id ? 'on' : ''} onClick={() => navegar({ zona: 'prehab', pestaña: p.id }, true)}>
                {p.texto}
              </button>
            ))}
          </nav>
        </>
      )}
      {ruta.zona === 'dieta' && (
        <>
          <BarraZona titulo="Dieta" />
          <main className="contenedor"><Dieta /></main>
        </>
      )}
      {ruta.zona === 'social' && (
        <>
          <BarraZona titulo="Social" />
          <main className="contenedor"><Social /></main>
        </>
      )}
      {ruta.zona === 'molestias' && (
        <>
          <BarraZona titulo="Molestias" />
          <main className="contenedor"><Molestias /></main>
        </>
      )}
      {ruta.zona === 'patrones' && (
        <>
          <BarraZona titulo="Patrones" />
          <main className="contenedor"><Patrones /></main>
        </>
      )}
      {ruta.zona === 'consideraciones' && (
        <>
          <BarraZona titulo="Consideraciones" />
          <main className="contenedor"><Consideraciones /></main>
        </>
      )}
      {ruta.zona === 'tests' && (
        <>
          <BarraZona titulo="Tests" />
          <main className="contenedor"><Tests testId={ruta.testId} /></main>
        </>
      )}
      {ruta.zona === 'entrenamiento' && (
        <>
          <BarraZona titulo="Entrenamiento" />
          <main className="contenedor">
            {ruta.pestaña === 'semana' && <Semana />}
            {ruta.pestaña === 'rutinas' && <Rutinas />}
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
      <RelojGlobal />
      {descargo === null && <Descargo onAceptar={() => undefined} />}
    </>
  );
}
