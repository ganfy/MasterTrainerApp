import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  GRUPOS_EJERCICIO, crearEjercicioPropio, editarEjercicioPropio, gruposDe, musculosDeGrupo, propuesta,
  type DatosEjercicioPropio, type GrupoEjercicio,
} from '../db/ejerciciosPropios';
import { PATRONES, TIPOS_CARGA, type Medida, type Patron, type TipoCarga } from '../domain/listas';
import type { Ejercicio, Zona } from '../domain/types';
import { Chips, ChipsMultiples, Hoja } from './Chips';

const ETIQUETA_GRUPO: Record<GrupoEjercicio, string> = {
  core: 'Core / abdomen', glúteos: 'Glúteos', cuádriceps: 'Cuádriceps', isquiotibiales: 'Isquios', aductores: 'Aductores',
  'pantorrillas y tobillo': 'Pantorrillas', pecho: 'Pecho', espalda: 'Espalda', hombros: 'Hombros', bíceps: 'Bíceps',
  tríceps: 'Tríceps', antebrazos: 'Antebrazos',
};
export const etiquetaGrupo = (g: GrupoEjercicio) => ETIQUETA_GRUPO[g];

const ETIQUETA_CARGA: Record<TipoCarga, string> = {
  'peso corporal': 'Sin peso', 'externa libre': 'Mancuernas o barra', 'máquina o polea': 'Máquina o polea', banda: 'Banda',
};

/** «Ingle (aductores)» → «Ingle»: en un botón basta con la parte principal. */
export const zonaCorta = (z: Pick<Zona, 'nombre'>) => z.nombre.replace(/\s*\(.*\)\s*$/, '');

/**
 * Crear (o editar) un ejercicio propio en una sola pantalla. Se piden cuatro cosas —nombre, qué trabaja, qué zonas
 * carga y cómo se mide—; el resto se propone a partir del grupo y queda en «Más detalles».
 */
export function CrearEjercicioHoja({ editar, nombreInicial = '', ejecucionDe, onListo, onCerrar }: {
  /** Ejercicio propio que se edita; sin él, se crea uno nuevo. */
  editar?: Ejercicio;
  nombreInicial?: string;
  /** Ejercicio que se está cambiando: el nuevo se ofrece como otra forma de hacerlo (y parte de sus datos). */
  ejecucionDe?: Ejercicio;
  onListo: (e: Ejercicio) => void;
  onCerrar: () => void;
}) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], [] as Zona[]);
  // Al crear desde «Cambiar», el nuevo parte de lo que trabaja el ejercicio que se cambia.
  const molde = editar ?? ejecucionDe;
  // De qué ejercicio es otra ejecución: el que se cambia, o el que ya tenía el propio que se edita.
  const familia = useLiveQuery(async () => {
    const id = editar ? editar.ejecucionDe : ejecucionDe ? (ejecucionDe.ejecucionDe || ejecucionDe.id) : null;
    return id ? (await db.ejercicios.get(id)) ?? null : null;
  }, [editar?.ejecucionDe, ejecucionDe?.id], null);
  const [esEjecucion, setEsEjecucion] = useState(editar ? !!editar.ejecucionDe : !!ejecucionDe);
  const [nombre, setNombre] = useState(editar?.nombre ?? nombreInicial);
  const [grupos, setGrupos] = useState<GrupoEjercicio[]>(molde ? gruposDe(molde.musculosPrimarios) : []);
  const [musculos, setMusculos] = useState<string[]>(molde?.musculosPrimarios ?? []);
  const [zonasElegidas, setZonas] = useState<string[]>(molde?.zonasCargadas ?? []);
  const [patron, setPatron] = useState<Patron>(molde?.patron ?? 'aislamiento');
  const [medida, setMedida] = useState<Medida>(molde?.medida ?? 'repeticiones');
  const [unilateral, setUnilateral] = useState(molde?.unilateral ?? false);
  const [tipoCarga, setTipoCarga] = useState<TipoCarga>(editar?.tipoCarga ?? 'peso corporal');
  const [instrucciones, setInstrucciones] = useState(editar?.instrucciones ?? '');
  // Mientras no toque las zonas a mano, siguen al grupo elegido.
  const [zonasAMano, setZonasAMano] = useState(!!molde);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  function cambiarGrupos(gs: GrupoEjercicio[]) {
    const ordenados = GRUPOS_EJERCICIO.filter((g) => gs.includes(g));
    setGrupos(ordenados);
    const p = propuesta(ordenados);
    // Se conservan los músculos que ya había elegidos de los grupos que siguen; los grupos nuevos traen su propuesta.
    const siguen = musculos.filter((m) => ordenados.some((g) => musculosDeGrupo(g).includes(m)));
    const nuevos = ordenados.filter((g) => !siguen.some((m) => musculosDeGrupo(g).includes(m))).flatMap((g) => propuesta([g]).musculos);
    setMusculos([...siguen, ...nuevos]);
    setPatron(p.patron);
    if (!zonasAMano) setZonas(p.zonas);
  }

  async function guardar() {
    setError(null);
    setGuardando(true);
    const d: DatosEjercicioPropio = {
      nombre, musculosPrimarios: musculos, zonasCargadas: zonasElegidas, patron, tipoCarga, unilateral, medida, instrucciones,
      ejecucionDe: esEjecucion && familia ? familia.id : null,
    };
    try {
      const e = editar ? await editarEjercicioPropio(db, editar.id, d) : await crearEjercicioPropio(db, d);
      onListo(e);
    } catch (err) {
      setError((err as Error).message);
      setGuardando(false);
    }
  }

  const musculosPosibles = grupos.flatMap(musculosDeGrupo);
  const ordenZonas = [...zonas].sort((a, b) => Number(!!a.padreId) - Number(!!b.padreId));
  return (
    <Hoja titulo={editar ? 'Editar ejercicio' : 'Nuevo ejercicio'} onCerrar={onCerrar}>
      <label className="formulario">Nombre
        <input className="campo" value={nombre} autoFocus={!nombre} placeholder="Rueda abdominal arrodillada" maxLength={80}
          onChange={(e) => setNombre(e.target.value)} />
      </label>

      {familia && familia.id !== editar?.id && (
        <>
          <h3>¿Es otra forma de hacer «{familia.nombre}»?</h3>
          <Chips nombre="Otra ejecución" opciones={['sí', 'no'] as const} valor={esEjecucion ? 'sí' : 'no'} onElegir={(v) => setEsEjecucion(v === 'sí')}
            etiqueta={(v) => (v === 'sí' ? 'Sí, con otro equipo' : 'No, es otro ejercicio')} />
          <p className="suave ayuda">Si lo es, aparece entre sus «Otras ejecuciones» al cambiar. Lleva su propio historial.</p>
        </>
      )}

      <h3>¿Qué trabaja?</h3>
      <ChipsMultiples nombre="Grupo muscular" opciones={GRUPOS_EJERCICIO} valores={grupos} onCambiar={cambiarGrupos} etiqueta={etiquetaGrupo} />

      <h3>¿Qué zonas carga?</h3>
      <p className="suave ayuda">Así el semáforo sabe qué cuidar si te molesta.{!zonasAMano && grupos.length > 0 ? ' Propuestas por el grupo: cámbialas si hace falta.' : ''}</p>
      <ChipsMultiples nombre="Zonas que carga" opciones={ordenZonas.map((z) => z.id)} valores={zonasElegidas}
        onCambiar={(v) => { setZonas(v); setZonasAMano(true); }}
        etiqueta={(id) => { const z = zonas.find((x) => x.id === id); return z ? zonaCorta(z) : id; }} />

      <div className="form-pares">
        <div>
          <h3>Se mide en</h3>
          <Chips nombre="Se mide en" opciones={['repeticiones', 'segundos'] as const} valor={medida} onElegir={setMedida}
            etiqueta={(m) => (m === 'repeticiones' ? 'Reps' : 'Segundos')} />
        </div>
        <div>
          <h3>Un lado a la vez</h3>
          <Chips nombre="Un lado a la vez" opciones={['no', 'sí'] as const} valor={unilateral ? 'sí' : 'no'} onElegir={(v) => setUnilateral(v === 'sí')}
            etiqueta={(v) => (v === 'sí' ? 'Sí' : 'No')} />
        </div>
      </div>

      <h3>Con qué</h3>
      <Chips nombre="Con qué" opciones={TIPOS_CARGA} valor={tipoCarga} onElegir={setTipoCarga} etiqueta={(t) => ETIQUETA_CARGA[t]} />

      <details className="detalle">
        <summary>Más detalles (opcional)</summary>
        {musculosPosibles.length > 1 && (
          <>
            <h3>Músculos principales</h3>
            <ChipsMultiples nombre="Músculos principales" opciones={musculosPosibles} valores={musculos} onCambiar={setMusculos} />
          </>
        )}
        <h3>Patrón de movimiento</h3>
        <Chips nombre="Patrón de movimiento" opciones={PATRONES} valor={patron} onElegir={setPatron} />
        <label className="formulario">Cómo lo haces
          <textarea className="campo" rows={3} value={instrucciones} placeholder="De rodillas, rueda hacia delante sin arquear la zona lumbar…"
            onChange={(e) => setInstrucciones(e.target.value)} />
        </label>
      </details>

      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="principal grande" disabled={guardando} onClick={() => void guardar()}>
        {editar ? 'Guardar cambios' : 'Crear y usar'}
      </button>
      <p className="suave">Es tuyo: se guarda en tu cuenta, no en el catálogo general.</p>
    </Hoja>
  );
}
