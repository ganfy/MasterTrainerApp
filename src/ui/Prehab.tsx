import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { db } from '../db/db';
import { fechaLocal } from '../db/repo';
import { rutinaDesdePrehab } from '../db/rutinas';
import { DIAS, asegurarSesionDelDia, diaDeSemana, marcarMovilidad, sesionDelDia } from '../db/semana';
import type { LecturaSemaforo } from '../db/semaforo';
import { CATEGORIAS_PREHAB, GRUPOS_PREHAB, MOMENTOS_PREHAB, type CategoriaPrehab, type GrupoPrehab } from '../domain/listas';
import { AYUDA_CATEGORIA, ETIQUETA_CATEGORIA, categoriaDe, filtrarCatalogo, vistaDeRutina } from '../domain/prehab';
import { estadoDeMovilidad, sugerirMovilidad, type EstadoMovilidad } from '../domain/semaforo';
import type { Movilidad, RutinaPrehab } from '../domain/types';
import { Chips } from './Chips';
import { MovilidadHoja } from './EjercicioHoja';
import { BotonGuia } from './Musculos';
import { navegar, type PestañaPrehab } from './ruta';
import { UsarHoja } from './Rutinas';
import { leerPatrones } from '../db/patrones';
import { leerAlivio } from '../db/alivio';
import { conLoQueTeAlivia } from '../domain/alivio';
import { MolestiasDeHoy } from './Seguimiento';
import { AvisoMovilidad, BannerAlertas, nombreDe, useSemaforo } from './Semaforo';

/** Lo que ya se hizo hoy, y cómo marcarlo: cuenta en la sesión del día, igual que la movilidad de la semana. */
export function useHoy() {
  const fecha = fechaLocal();
  const sesion = useLiveQuery(() => sesionDelDia(db, fecha), [fecha]);
  const hechas = useMemo(() => new Set(sesion?.movilidadIds ?? []), [sesion]);
  async function alternar(id: string) {
    const s = (await sesionDelDia(db, fecha)) ?? (await asegurarSesionDelDia(db, fecha));
    await marcarMovilidad(db, s.id, id, !(s.movilidadIds ?? []).includes(id));
  }
  return { hechas, alternar };
}

interface FilaProps {
  m: Movilidad;
  estado: EstadoMovilidad;
  lectura: LecturaSemaforo;
  hecha: boolean;
  onAlternar: () => void;
  onGuia: () => void;
  mostrarCategoria?: boolean;
  /** Texto extra bajo el nombre (por ejemplo, por qué se sugiere). */
  nota?: string;
  /** Cuánto se dice del semáforo bajo la entrada: una línea (por defecto) o solo el estado, si el contexto ya nombra la zona. */
  aviso?: 'linea' | 'insignia';
}

export function FilaMovilidad({ m, estado, lectura, hecha, onAlternar, onGuia, mostrarCategoria, nota, aviso = 'linea' }: FilaProps) {
  const bloqueada = estado.nivel === 'rojo';
  const categoria = categoriaDe(m);
  const detalle = [mostrarCategoria ? ETIQUETA_CATEGORIA[categoria] : null, m.duracion].filter(Boolean).join(' · ');
  return (
    <li className={'fila-prehab' + (hecha ? ' hecha' : '') + (bloqueada ? ' bloqueada' : '')}>
      <button type="button" className={'tick' + (hecha ? ' on' : '')} aria-pressed={hecha} disabled={bloqueada && !hecha}
        aria-label={`Marcar ${m.nombre} como hecha hoy`} onClick={onAlternar}>{hecha ? '✓' : ''}</button>
      <div className="item-texto">
        <strong>{m.nombre}</strong>
        <span className="suave">{detalle}</span>
        {nota && <span className="suave">{nota}</span>}
        <AvisoMovilidad movilidad={m} categoria={categoria} semaforos={lectura.semaforos} zonas={lectura.zonas} modo={aviso} />
      </div>
      <BotonGuia nombre={m.nombre} onClick={onGuia} />
    </li>
  );
}

// ---------- Rutinas ----------

const ORDEN_MOMENTO = new Map<string, number>(MOMENTOS_PREHAB.map((c, i) => [c, i]));

function Progreso({ hechas, total }: { hechas: number; total: number }) {
  const pct = total ? Math.round((Math.min(hechas, total) / total) * 100) : 0;
  return (
    <div className="progreso" aria-label={`Hechas hoy: ${hechas} de ${total}`}>
      <span className="suave">{hechas} de {total} hechas hoy</span>
      <div className="barra" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(hechas, total)}><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

function TarjetaRutina({ rutina, lectura, catalogo, hechas, onAlternar, onGuia }: {
  rutina: RutinaPrehab; lectura: LecturaSemaforo; catalogo: ReadonlyMap<string, Movilidad>; hechas: ReadonlySet<string>;
  onAlternar: (id: string) => void; onGuia: (m: Movilidad) => void;
}) {
  const vista = useMemo(
    () => vistaDeRutina(rutina, catalogo, (m) => estadoDeMovilidad(m, lectura.semaforos)),
    [rutina, catalogo, lectura.semaforos],
  );
  const [poniendo, setPoniendo] = useState(false);
  const plan = useLiveQuery(() => db.planDias.toArray(), [], []);
  const comoRutina = useMemo(() => rutinaDesdePrehab(rutina, catalogo), [rutina, catalogo]);
  const posibles = vista.total - vista.bloqueadas;
  const hechasAqui = vista.bloques.reduce((n, b) => n + b.items.filter((i) => i.estado.nivel !== 'rojo' && hechas.has(i.movilidad.id)).length, 0);
  return (
    <article className="tarjeta rutina" aria-label={rutina.nombre}>
      <header className="tarjeta-cab">
        <div className="fila-split">
          <strong>{rutina.nombre}</strong>
          <span className="suave">≈ {rutina.duracionMin} min</span>
        </div>
        <span className="suave">{rutina.cuando}</span>
      </header>
      <p>{rutina.objetivo}</p>
      {posibles > 0 && <Progreso hechas={hechasAqui} total={posibles} />}
      {vista.bloqueadas > 0 && (
        <div className="aviso-rojo" role="note">
          {vista.bloqueadas === 1 ? 'Una entrada de esta rutina no se recomienda' : `${vista.bloqueadas} entradas de esta rutina no se recomiendan`} ahora porque
          trabajan una zona en rojo. Consulta a un profesional antes de movilizar o cargar esa zona.
        </div>
      )}
      {vista.conPrecaucion > 0 && (
        <div className="aviso-ejercicio amarillo" role="note">
          {vista.conPrecaucion === 1 ? 'Una entrada trabaja' : `${vista.conPrecaucion} entradas trabajan`} una zona en amarillo: hazlas suaves, sin forzar,
          y para y regístralo si la molestia aumenta.
        </div>
      )}
      {vista.faltantes.length > 0 && <p className="error">Esta rutina incluye entradas que ya no están en el catálogo ({vista.faltantes.length}).</p>}
      {vista.bloques.map((b) => (
        <section key={b.categoria} aria-label={ETIQUETA_CATEGORIA[b.categoria]}>
          <h4 className="bloque-prehab">{ETIQUETA_CATEGORIA[b.categoria]}</h4>
          <p className="suave ayuda-bloque">{AYUDA_CATEGORIA[b.categoria]}</p>
          <ul className="lista-prehab">
            {b.items.map((i) => (
              <FilaMovilidad key={i.movilidad.id} m={i.movilidad} estado={i.estado} lectura={lectura}
                hecha={hechas.has(i.movilidad.id)} onAlternar={() => onAlternar(i.movilidad.id)} onGuia={() => onGuia(i.movilidad)} />
            ))}
          </ul>
        </section>
      ))}
      <div className="fila">
        <button type="button" className="secundario" onClick={() => setPoniendo(true)}>Poner en mis días…</button>
      </div>
      {poniendo && <UsarHoja rutina={comoRutina} plan={plan} ejercicios={new Map()} consideraciones={[]} onCerrar={() => setPoniendo(false)} />}
    </article>
  );
}

/** Movilidad y activación para las zonas en amarillo, con el motivo de cada una: tres como máximo. */
function Sugeridas({ lectura, hechas, onAlternar, onGuia }: {
  lectura: LecturaSemaforo; hechas: ReadonlySet<string>; onAlternar: (id: string) => void; onGuia: (m: Movilidad) => void;
}) {
  const propias = useMemo(
    () => [...lectura.semaforos.values()].filter((r) => r.estado === 'amarillo' && !r.heredado).map((r) => r.zonaId),
    [lectura.semaforos],
  );
  const alivio = useLiveQuery(() => leerAlivio(db).catch(() => null), []);
  const sugeridas = useMemo(() => {
    if (!propias.length) return [];
    const base = sugerirMovilidad({
      objetivos: propias, movilidades: lectura.movilidades, aristas: lectura.aristas, zonas: lectura.zonas,
      semaforos: lectura.semaforos, reglas: lectura.reglas, categorias: ['movilidad', 'activación'],
    });
    return alivio
      ? conLoQueTeAlivia({ sugerencias: base, objetivos: propias, resumen: alivio, movilidades: lectura.movilidades, zonas: lectura.zonas, semaforos: lectura.semaforos, max: 3 })
      : base;
  }, [propias, lectura, alivio]);
  if (!sugeridas.length) return null;
  return (
    <section className="tarjeta sugerido" aria-label="Sugerido para ti">
      <header className="tarjeta-cab">
        <strong>Sugerido para ti</strong>
        <span className="suave">
          Por tus zonas en amarillo: {propias.map((z) => nombreDe(lectura.zonas, z).toLowerCase()).join(', ')}. Máximo 3 por sesión.
        </span>
      </header>
      <ul className="lista-prehab">
        {sugeridas.map((s) => (
          <FilaMovilidad key={s.movilidad.id} m={s.movilidad} estado={estadoDeMovilidad(s.movilidad, lectura.semaforos)} lectura={lectura}
            hecha={hechas.has(s.movilidad.id)} onAlternar={() => onAlternar(s.movilidad.id)} onGuia={() => onGuia(s.movilidad)}
            mostrarCategoria nota={s.razones.join('; ')} aviso="insignia" />
        ))}
      </ul>
      <p className="suave">Son sugerencias de movilidad y activación suaves, no un tratamiento. Si la molestia aumenta, para y regístralo.</p>
    </section>
  );
}

/** Prehab propuesto por los patrones entre ejercicios y molestias (ver la zona «Patrones»). */
function PorPatrones({ lectura, hechas, onAlternar, onGuia }: {
  lectura: LecturaSemaforo; hechas: ReadonlySet<string>; onAlternar: (id: string) => void; onGuia: (m: Movilidad) => void;
}) {
  const datos = useLiveQuery(() => leerPatrones(db).catch(() => null), []);
  if (!datos?.prehab.length) return null;
  const hoy = DIAS[diaDeSemana(fechaLocal())];
  const planHoy = datos.plan.find((d) => d.dia === diaDeSemana(fechaLocal()));
  return (
    <section className="tarjeta sugerido" aria-label="Por tus patrones">
      <header className="tarjeta-cab">
        <div className="fila-split">
          <strong>Por tus patrones</strong>
          <button type="button" className="enlace" onClick={() => navegar({ zona: 'patrones' })}>Ver patrones ›</button>
        </div>
        <span className="suave">Antes de los ejercicios que coinciden con tus molestias. Máximo {datos.resumen.parametros.prehab.maximo} por patrón.</span>
      </header>
      <ul className="lista-prehab">
        {datos.prehab.map((x) => {
          const tocaHoy = planHoy ? x.dias.includes(planHoy.dia) : false;
          return (
            <FilaMovilidad key={x.movilidad.id} m={x.movilidad} estado={estadoDeMovilidad(x.movilidad, lectura.semaforos)} lectura={lectura}
              hecha={hechas.has(x.movilidad.id)} onAlternar={() => onAlternar(x.movilidad.id)} onGuia={() => onGuia(x.movilidad)}
              mostrarCategoria aviso="insignia"
              nota={`${tocaHoy ? `Hoy (${hoy.toLowerCase()}) toca` : 'Antes de'} ${x.antesDe.join(', ')}. ${x.razones[0] ?? ''}`} />
          );
        })}
      </ul>
    </section>
  );
}

function Rutinas({ lectura, rutinas, hechas, onAlternar, onGuia }: {
  lectura: LecturaSemaforo; rutinas: RutinaPrehab[]; hechas: ReadonlySet<string>; onAlternar: (id: string) => void; onGuia: (m: Movilidad) => void;
}) {
  const [grupo, setGrupo] = useState<GrupoPrehab>('cuerpo completo');
  const catalogo = useMemo(() => new Map(lectura.movilidades.map((m) => [m.id, m])), [lectura.movilidades]);
  const delGrupo = rutinas
    .filter((r) => r.grupo === grupo)
    .sort((a, b) => (ORDEN_MOMENTO.get(a.cuando) ?? 0) - (ORDEN_MOMENTO.get(b.cuando) ?? 0) || a.nombre.localeCompare(b.nombre, 'es'));

  return (
    <>
      <p className="suave">
        Elige un grupo muscular. Cada rutina va en orden: calentamiento, movilidad, activación y, al final, rehabilitación suave.
        Son pautas generales, no un tratamiento.
      </p>
      <BannerAlertas semaforos={lectura.semaforos} zonas={lectura.zonas} />
      <MolestiasDeHoy />
      <Sugeridas lectura={lectura} hechas={hechas} onAlternar={onAlternar} onGuia={onGuia} />
      <PorPatrones lectura={lectura} hechas={hechas} onAlternar={onAlternar} onGuia={onGuia} />

      <h2 className="subtitulo">Rutinas por grupo</h2>
      <Chips nombre="Grupo muscular" opciones={GRUPOS_PREHAB} valor={grupo} onElegir={setGrupo}
        etiqueta={(g) => g.charAt(0).toUpperCase() + g.slice(1)} />

      {delGrupo.length === 0
        ? <p className="suave">Todavía no hay rutinas para este grupo.</p>
        : delGrupo.map((r) => <TarjetaRutina key={r.id} rutina={r} lectura={lectura} catalogo={catalogo} hechas={hechas} onAlternar={onAlternar} onGuia={onGuia} />)}
      <p className="suave">Marcar una entrada la cuenta como hecha hoy en todas las rutinas donde aparezca.</p>
    </>
  );
}

// ---------- Catálogo ----------

type FiltroCategoria = 'todas' | CategoriaPrehab;
const OPCIONES_CATEGORIA: readonly FiltroCategoria[] = ['todas', ...CATEGORIAS_PREHAB];

function Catalogo({ lectura, hechas, onAlternar, onGuia }: {
  lectura: LecturaSemaforo; hechas: ReadonlySet<string>; onAlternar: (id: string) => void; onGuia: (m: Movilidad) => void;
}) {
  const [categoria, setCategoria] = useState<FiltroCategoria>('todas');
  const [zonaId, setZonaId] = useState('');
  const [texto, setTexto] = useState('');
  const lista = useMemo(
    () => filtrarCatalogo(lectura.movilidades, { categoria: categoria === 'todas' ? null : categoria, zonaId: zonaId || null, texto }),
    [lectura.movilidades, categoria, zonaId, texto],
  );
  const zonasOrdenadas = useMemo(() => [...lectura.zonas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), [lectura.zonas]);
  const hayFiltros = categoria !== 'todas' || zonaId !== '' || texto.trim() !== '';
  const grupos = CATEGORIAS_PREHAB
    .map((c) => ({ categoria: c, items: lista.filter((m) => categoriaDe(m) === c) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <p className="suave">Todo el catálogo de calentamiento, movilidad, activación y rehabilitación. Filtra por tipo, zona o texto.</p>
      <input className="campo" type="search" placeholder="Buscar por nombre o indicación" aria-label="Buscar en el catálogo" value={texto}
        onChange={(e) => setTexto(e.target.value)} />
      <Chips nombre="Tipo" opciones={OPCIONES_CATEGORIA} valor={categoria} onElegir={setCategoria}
        etiqueta={(c) => (c === 'todas' ? 'Todos' : ETIQUETA_CATEGORIA[c])} />
      {categoria !== 'todas' && <p className="suave">{AYUDA_CATEGORIA[categoria]}</p>}
      <label className="formulario">Zona que trabaja
        <select className="campo" value={zonaId} onChange={(e) => setZonaId(e.target.value)}>
          <option value="">Todas las zonas</option>
          {zonasOrdenadas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
        </select>
      </label>

      <p className="suave" role="status">{lista.length} {lista.length === 1 ? 'entrada' : 'entradas'}</p>
      {lista.length === 0 && (
        <div className="vacio">
          <p>No hay entradas con esos filtros.</p>
          {hayFiltros && <button type="button" className="secundario" onClick={() => { setCategoria('todas'); setZonaId(''); setTexto(''); }}>Quitar filtros</button>}
        </div>
      )}
      {grupos.map((g) => (
        <section key={g.categoria} aria-label={ETIQUETA_CATEGORIA[g.categoria]}>
          {categoria === 'todas' && <h3 className="bloque-prehab">{ETIQUETA_CATEGORIA[g.categoria]} <span className="suave">({g.items.length})</span></h3>}
          <ul className="lista-prehab tarjeta">
            {g.items.map((m) => (
              <FilaMovilidad key={m.id} m={m} estado={estadoDeMovilidad(m, lectura.semaforos)} lectura={lectura}
                hecha={hechas.has(m.id)} onAlternar={() => onAlternar(m.id)} onGuia={() => onGuia(m)} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

// ---------- Zona ----------

export function Prehab({ pestaña }: { pestaña: PestañaPrehab }) {
  const { lectura, error } = useSemaforo();
  const rutinas = useLiveQuery(() => db.rutinasPrehab.toArray(), []);
  const { hechas, alternar } = useHoy();
  const [guia, setGuia] = useState<Movilidad | null>(null);

  if (error) {
    return (
      <section>
        <h1>Prehab</h1>
        <p className="error" role="alert">No pude evaluar el semáforo: {error}</p>
        <p className="suave">Hasta que se arregle, ante cualquier molestia que aumente, consulta a un profesional.</p>
      </section>
    );
  }
  if (!lectura || !rutinas) return <p className="suave">Cargando…</p>;

  const hoy = lectura.movilidades.filter((m) => hechas.has(m.id)).length;
  return (
    <section className="prehab">
      <h1>Prehab</h1>
      {hoy > 0 && <p className="suave" role="status">Hoy llevas {hoy} {hoy === 1 ? 'entrada hecha' : 'entradas hechas'}.</p>}
      {pestaña === 'rutinas'
        ? <Rutinas lectura={lectura} rutinas={rutinas} hechas={hechas} onAlternar={(id) => void alternar(id)} onGuia={setGuia} />
        : <Catalogo lectura={lectura} hechas={hechas} onAlternar={(id) => void alternar(id)} onGuia={setGuia} />}
      {guia && <MovilidadHoja movilidad={guia} onCerrar={() => setGuia(null)} />}
    </section>
  );
}
