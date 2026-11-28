import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { clavesDeEjercicio, clavesDeMovilidad } from '../domain/claves';
import { ejecucionDe } from '../domain/ejecucion';
import { ejecucionDeMovilidad } from '../domain/ejecucionPrehab';
import { AYUDA_CATEGORIA, ETIQUETA_CATEGORIA, categoriaDe } from '../domain/prehab';
import { guiasDe } from '../domain/tecnica';
import type { Ejercicio, Movilidad, Zona } from '../domain/types';
import { TecnicaGuia } from './Alineacion';
import { ClavesPanel } from './Claves';
import { AnimacionBiblioteca, PasosBiblioteca } from './Biblioteca';
import { bibliotecaDe } from '../domain/biblioteca';
import { Cuerpo } from './Cuerpo';
import { EjecucionAnimada, resaltadosDe } from './Figura';
import { Hoja } from './Chips';
import { MusculosMapa, MusculosMini } from './Musculos';
import { AvisoMovilidad, useSemaforo } from './Semaforo';

function ZonasDe({ ids, zonas, titulo }: { ids: string[]; zonas: Zona[]; titulo: string }) {
  const valores = Object.fromEntries(ids.map((z) => [z, 1]));
  return (
    <>
      <Cuerpo zonas={zonas} valores={valores} titulo={titulo} />
      <ul className="leyenda-zonas" aria-label="Zonas">
        {ids.map((id) => <li key={id}>{zonas.find((z) => z.id === id)?.nombre ?? id}</li>)}
      </ul>
    </>
  );
}

/** Zonas que carga y cómo se ejecuta un ejercicio, con dibujo animado cuando lo hay. */
export function EjercicioHoja({ ejercicio, onCerrar }: { ejercicio: Ejercicio; onCerrar: () => void }) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], [] as Zona[]);
  const ej = ejecucionDe(ejercicio);
  const guias = guiasDe(ejercicio.id);
  const claves = clavesDeEjercicio(ejercicio.id);
  const biblio = bibliotecaDe(ejercicio.id);
  return (
    <Hoja titulo={ejercicio.nombre} onCerrar={onCerrar}>
      <h3>Ejecución</h3>
      {biblio && <AnimacionBiblioteca e={biblio} nombre={ejercicio.nombre} />}
      {ej ? (
        <>
          {biblio && <h4 className="subtitulo-fig">Alineación y músculos</h4>}
          <EjecucionAnimada
            key={ejercicio.id} ejecucion={ej} zonas={ejercicio.zonasCargadas} titulo={`Ejecución de ${ejercicio.nombre}`}
            musculos={resaltadosDe(ejercicio.musculosPrimarios, ejercicio.musculosSecundarios)}
            mapa={<MusculosMini primarios={ejercicio.musculosPrimarios} secundarios={ejercicio.musculosSecundarios} alto={92} decorativo />}
          />
          {ej.generica && (
            <p className="suave">Dibujo del patrón «{ejercicio.patron}»: sirve de guía general, no muestra los detalles propios de este ejercicio.</p>
          )}
          <p className="suave">
            En rojo, los músculos que trabajan (más intenso en la fase de esfuerzo; los secundarios, más suaves y con borde punteado).
            Los anillos rosados marcan las zonas que carga y las líneas verdes, las referencias de alineación.
            {ej.ajustes?.length ? ' Las marcas numeradas (ámbar) indican dónde colocar rodillos, almohadillas y manos.' : ''}
            {' '}Es un dibujo esquemático y orientativo: los ángulos que muestra no son un objetivo fijo.
          </p>
        </>
      ) : (
        <p className="suave">Todavía no hay dibujo para este ejercicio. Abajo ves las zonas que carga y cómo se hace.</p>
      )}
      <p>{ejercicio.instrucciones}</p>
      {claves && <ClavesPanel claves={claves} />}
      {biblio && <PasosBiblioteca e={biblio} />}

      {guias.map((g) => <TecnicaGuia key={g.id} guia={g} zonas={zonas} />)}

      <h3>Músculos que trabaja</h3>
      <MusculosMapa primarios={ejercicio.musculosPrimarios} secundarios={ejercicio.musculosSecundarios} titulo={`Músculos que trabaja ${ejercicio.nombre}`} />
      <p className="suave">
        Color pleno: músculos principales. Color suave y borde punteado: secundarios. Ilustración basada en un atlas muscular de referencia,
        no en un escaneo ni en una fuente clínica: tiene imprecisiones y algunas regiones son aproximadas. Sirve para orientarte, no es anatomía exacta.
      </p>

      <h3>Zonas que carga</h3>
      <ZonasDe ids={ejercicio.zonasCargadas} zonas={zonas} titulo={`Zonas que carga ${ejercicio.nombre}`} />
      <p className="suave">
        Estado del contenido: {ejercicio.estado} · origen: {ejercicio.origen} · fuente: {ejercicio.fuente} · confianza: {ejercicio.confianza}.
        {ejercicio.generadoPorModelo ? ' Redactado con ayuda de un modelo de lenguaje; pendiente de contrastar con fuentes y revisión profesional.' : ''}
      </p>
    </Hoja>
  );
}

export function MovilidadHoja({ movilidad, onCerrar }: { movilidad: Movilidad; onCerrar: () => void }) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], [] as Zona[]);
  const { lectura } = useSemaforo();
  const categoria = categoriaDe(movilidad);
  const ej = ejecucionDeMovilidad(movilidad.id);
  const claves = clavesDeMovilidad(movilidad.id);
  const biblio = bibliotecaDe(movilidad.id);
  return (
    <Hoja titulo={movilidad.nombre} onCerrar={onCerrar}>
      <p><span className="insignia categoria">{ETIQUETA_CATEGORIA[categoria]}</span> <strong>{movilidad.duracion}</strong></p>
      <p className="suave">{AYUDA_CATEGORIA[categoria]}</p>
      {lectura && <AvisoMovilidad movilidad={movilidad} categoria={categoria} semaforos={lectura.semaforos} zonas={lectura.zonas} />}
      {(ej || biblio) && <h3>Cómo se hace</h3>}
      {biblio && <AnimacionBiblioteca e={biblio} nombre={movilidad.nombre} />}
      {ej ? (
        <>
          {biblio && <h4 className="subtitulo-fig">Alineación y músculos</h4>}
          <EjecucionAnimada key={movilidad.id} ejecucion={ej} zonas={movilidad.zonasQueTrabaja} titulo={`Cómo se hace ${movilidad.nombre}`} />
          <p className="suave">
            {ej.generica ? 'Dibujo del movimiento general: los detalles pueden variar. ' : ''}
            En rojo, los músculos que más trabajan; los anillos rosados marcan las zonas y las líneas verdes, las referencias de alineación.
            Es un esquema orientativo.
          </p>
        </>
      ) : (
        !biblio && <p className="suave">Todavía no hay dibujo para esta entrada.</p>
      )}
      <p>{movilidad.instrucciones}</p>
      {claves && <ClavesPanel claves={claves} />}
      {biblio && <PasosBiblioteca e={biblio} />}
      {categoria === 'rehabilitación' && (
        <p className="aviso">
          Si la molestia aumenta mientras la haces, para y regístralo en «Análisis de molestias». Esto no es un tratamiento ni un diagnóstico:
          si la molestia persiste, consulta a un profesional.
        </p>
      )}
      {movilidad.zonasQueTrabaja.length > 0 && (
        <>
          <h3>Zonas que trabaja</h3>
          <ZonasDe ids={movilidad.zonasQueTrabaja} zonas={zonas} titulo={`Zonas que trabaja ${movilidad.nombre}`} />
        </>
      )}
      <p className="suave">
        Estado del contenido: {movilidad.estado} · origen: {movilidad.origen} · fuente: {movilidad.fuente} · confianza: {movilidad.confianza}.
        {movilidad.generadoPorModelo ? ' Redactado con ayuda de un modelo de lenguaje; pendiente de contrastar con fuentes y revisión profesional.' : ''}
      </p>
    </Hoja>
  );
}
