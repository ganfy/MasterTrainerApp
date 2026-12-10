import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { fechaLocal } from '../db/repo';
import { DIAS, diaDeSemana, planDelDia, resumenDia, sesionDelDia } from '../db/semana';
import { zonasEnAlerta } from '../domain/semaforo';
import { Icono, type IdIcono } from './Iconos';
import { BotonReloj } from './Reloj';
import { navegar, type Ruta } from './ruta';
import { useSemaforo } from './Semaforo';

interface Zona {
  id: IdIcono;
  titulo: string;
  texto: string;
  /** Sin ruta: la zona todavía no existe (no se muestra en el menú). */
  ruta?: Ruta;
  /** Las de uso diario van grandes; el resto, en «Más». */
  principal?: boolean;
}

export const ZONAS: Zona[] = [
  { id: 'entrenamiento', titulo: 'Entrenamiento', texto: 'Semana, rutinas e historial', ruta: { zona: 'entrenamiento', pestaña: 'semana' }, principal: true },
  { id: 'prehab', titulo: 'Prehab', texto: 'Calentar, movilidad y activación', ruta: { zona: 'prehab', pestaña: 'rutinas' }, principal: true },
  { id: 'molestias', titulo: 'Molestias', texto: 'Semáforo y seguimiento', ruta: { zona: 'molestias' }, principal: true },
  { id: 'dieta', titulo: 'Dieta', texto: 'Zigzag de calorías y peso corporal', ruta: { zona: 'dieta' }, principal: true },
  { id: 'social', titulo: 'Social', texto: 'Niveles de fuerza y amistades', ruta: { zona: 'social' }, principal: true },
  { id: 'patrones', titulo: 'Patrones', texto: 'Qué coincide con tus molestias', ruta: { zona: 'patrones' } },
  { id: 'consideraciones', titulo: 'Consideraciones', texto: 'Condiciones y límites', ruta: { zona: 'consideraciones' } },
  { id: 'hipotesis', titulo: 'Hipótesis', texto: 'Ideas que la app propone y tú confirmas o descartas.' },
  { id: 'tests', titulo: 'Tests', texto: 'Pruebas por lado', ruta: { zona: 'tests', testId: null } },
  { id: 'datos', titulo: 'Mis datos', texto: 'Cuenta, exportar e importar', ruta: { zona: 'datos' } },
];

/** Lo de hoy en una tarjeta: qué toca y cuánto llevas. Un toque y estás registrando. */
function Hoy() {
  const hoy = useLiveQuery(async () => {
    const fecha = fechaLocal();
    const plan = await planDelDia(db, fecha);
    const sesion = await sesionDelDia(db, fecha);
    const series = sesion ? await db.series.where('sesionId').equals(sesion.id).toArray() : [];
    const ejercicios = new Map((await db.ejercicios.toArray()).map((e) => [e.id, e]));
    const r = resumenDia(fecha, plan, ejercicios, sesion, series);
    return { dia: DIAS[diaDeSemana(fecha)], titulo: plan?.titulo ?? '', hechas: r.hechas, planificadas: r.planificadas, cerrado: !!sesion?.fin };
  }, []);
  if (!hoy) return <div className="hoy-tarjeta" aria-hidden="true" />;
  const descanso = hoy.planificadas === 0;
  const estado = hoy.cerrado ? 'Día cerrado' : descanso ? (hoy.hechas ? `${hoy.hechas} series` : 'Sin rutina') : `${Math.min(hoy.hechas, hoy.planificadas)}/${hoy.planificadas}`;
  return (
    <button type="button" className="hoy-tarjeta" onClick={() => navegar({ zona: 'entrenamiento', pestaña: 'semana' })}>
      <span className="hoy-texto">
        <span className="suave cap">Hoy · {hoy.dia.toLowerCase()}</span>
        <strong className="hoy-titulo">{hoy.titulo || 'Sin rutina'}</strong>
        <span className="suave">{estado}</span>
      </span>
      <span className="hoy-ir">{hoy.hechas > 0 || descanso ? 'Abrir' : 'Empezar'} ›</span>
    </button>
  );
}

export function Menu() {
  const { lectura } = useSemaforo();
  const alertas = lectura ? zonasEnAlerta(lectura.semaforos) : [];
  const hayRojo = alertas.some((a) => a.estado === 'rojo');
  const principales = ZONAS.filter((z) => z.ruta && z.principal);
  const mas = ZONAS.filter((z) => z.ruta && !z.principal);

  return (
    <section className="menu">
      <div className="fila-split">
        <h1 className="menu-titulo">Master Trainer</h1>
        <BotonReloj />
      </div>
      <Hoy />

      <ul className="zonas">
        {principales.map((z) => (
          <li key={z.id}>
            <button type="button" className="zona activa" onClick={() => navegar(z.ruta!)}>
              <span className="zona-icono"><Icono id={z.id} /></span>
              <span className="zona-texto">
                <strong>{z.titulo}</strong>
                <span className="suave">{z.texto}</span>
                {z.id === 'molestias' && alertas.length > 0 && (
                  <span className={'zona-alerta ' + (hayRojo ? 'rojo' : 'amarillo')}>
                    {hayRojo ? '■' : '▲'} {alertas.length} {alertas.length === 1 ? 'zona' : 'zonas'} en {hayRojo ? 'rojo o amarillo' : 'amarillo'}
                  </span>
                )}
              </span>
              <span className="zona-flecha" aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>

      <h2 className="menu-mas">Más</h2>
      <ul className="zonas-mas">
        {mas.map((z) => (
          <li key={z.id}>
            <button type="button" className="zona-chica" onClick={() => navegar(z.ruta!)}>
              <span className="zona-icono"><Icono id={z.id} /></span>
              <strong>{z.titulo}</strong>
              <span className="suave">{z.texto}</span>
            </button>
          </li>
        ))}
      </ul>

      <p className="suave nota-menu">Un apoyo para entrenar: no diagnostica ni trata. Si algo te duele de verdad, consulta a un profesional.</p>
    </section>
  );
}
