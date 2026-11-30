import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { fechaLocal } from '../db/repo';
import { DIAS, diaDeSemana } from '../db/semana';
import { Icono, type IdIcono } from './Iconos';
import { navegar, type Ruta } from './ruta';

interface Zona {
  id: IdIcono;
  titulo: string;
  texto: string;
  /** Sin ruta: la zona todavía no existe. */
  ruta?: Ruta;
}

export const ZONAS: Zona[] = [
  { id: 'entrenamiento', titulo: 'Entrenamiento', texto: 'Tu semana de rutina, rutinas guardadas, sesión libre e historial.', ruta: { zona: 'entrenamiento', pestaña: 'semana' } },
  { id: 'prehab', titulo: 'Prehab', texto: 'Calentamiento, movilidad, activación y rehabilitación suave, con rutinas por grupo muscular.', ruta: { zona: 'prehab', pestaña: 'rutinas' } },
  { id: 'molestias', titulo: 'Análisis de molestias', texto: 'Semáforo de seguridad y seguimiento de lo que registras.', ruta: { zona: 'molestias' } },
  { id: 'patrones', titulo: 'Patrones', texto: 'Qué ejercicios y cargas coinciden con tus molestias, y qué prehab hacer antes.', ruta: { zona: 'patrones' } },
  { id: 'consideraciones', titulo: 'Consideraciones', texto: 'Condiciones, rangos y ejercicios que no haces por ahora: se ven junto a cada ejercicio.', ruta: { zona: 'consideraciones' } },
  { id: 'hipotesis', titulo: 'Hipótesis', texto: 'Ideas que la app propone y tú confirmas o descartas.' },
  { id: 'tests', titulo: 'Tests', texto: 'Pruebas por lado para ver cómo estás respecto a ti misma y qué te falta.', ruta: { zona: 'tests', testId: null } },
  { id: 'datos', titulo: 'Mis datos', texto: 'Exportar, importar, cuenta y sincronización.', ruta: { zona: 'datos' } },
];

export function Menu() {
  const hoy = useLiveQuery(async () => {
    const dia = diaDeSemana(fechaLocal());
    const plan = await db.planDias.where('dia').equals(dia).first();
    return { dia: DIAS[dia], titulo: plan?.titulo ?? null };
  }, []);

  return (
    <section className="menu">
      <header className="menu-cab">
        <h1>Master Trainer</h1>
        <p className="suave">Entrenamiento, prehab y fisio con reglas claras: cada recomendación se puede explicar.</p>
      </header>

      <ul className="zonas">
        {ZONAS.map((z) => {
          const activa = !!z.ruta;
          const contenido = (
            <>
              <span className="zona-icono"><Icono id={z.id} /></span>
              <span className="zona-texto">
                <span className="zona-titulo">
                  <strong>{z.titulo}</strong>
                  {!activa && <span className="obra">En construcción</span>}
                </span>
                <span className="suave">{z.texto}</span>
                {z.id === 'entrenamiento' && hoy?.titulo && <span className="zona-hoy">Hoy, {hoy.dia.toLowerCase()}: {hoy.titulo}</span>}
              </span>
              {activa && <span className="zona-flecha" aria-hidden="true">›</span>}
            </>
          );
          return (
            <li key={z.id}>
              {activa
                ? <button type="button" className="zona activa" onClick={() => navegar(z.ruta!)}>{contenido}</button>
                : <div className="zona en-obra">{contenido}</div>}
            </li>
          );
        })}
      </ul>

      <p className="suave nota-menu">Master Trainer es un apoyo para llevar el entrenamiento: no diagnostica ni trata. Si algo te duele de verdad, consulta a un profesional.</p>
    </section>
  );
}
