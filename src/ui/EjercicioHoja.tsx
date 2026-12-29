import { ejercicioRXDe } from '../domain/ejerciciosRX';
import { DemostracionRX } from './RayosX';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../db/db';
import { clavesDeEjercicio, clavesDeMovilidad } from '../domain/claves';
import { conQueSeAgarra, dibujoRehecho, ejecucionDe, type Agarre, type Ejecucion } from '../domain/ejecucion';
import { ejecucionDeMovilidad } from '../domain/ejecucionPrehab';
import { AYUDA_CATEGORIA, ETIQUETA_CATEGORIA, categoriaDe } from '../domain/prehab';
import { guiasDe } from '../domain/tecnica';
import type { Ejercicio, Movilidad, Zona } from '../domain/types';
import type { CondicionId } from '../domain/adaptaciones';
import { baseDe, ejecucionConEnfoque, escenaDe, grupoEnfoquesDe } from '../domain/enfoques';
import { vistaFrenteDe } from '../domain/vistaFrente';
import { AdaptableAviso, Adaptaciones } from './Adaptaciones';
import { SelectorEnfoque } from './Enfoques';
import { ConAdaptacion } from './ConAdaptacion';
import { PasosEjecucion } from './Instrucciones';
import { Pestanas, type Pestana } from './Pestanas';
import { erroresRXDe } from '../domain/erroresRX';
import { ErroresComparados } from './ErroresComparados';
import { VistaAgarre } from './VistaAgarre';
import { VistaFrente } from './VistaFrente';
import { VistaAjuste } from './VistaAjuste';
import { ajusteDe } from '../domain/ajuste';
import { usePreferencia } from './preferencias';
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

/** Leyenda visual de la figura: qué significa cada color y cada marca. */
export function LeyendaFigura({ ajustes = false }: { ajustes?: boolean }) {
  return (
    <ul className="leyenda-fig" aria-label="Leyenda del dibujo">
      <li><i className="lf lf-principal" aria-hidden="true" />Trabaja más</li>
      <li><i className="lf lf-secundario" aria-hidden="true" />Ayuda</li>
      <li><i className="lf lf-zona" aria-hidden="true" />Zona que carga</li>
      <li><i className="lf lf-guia" aria-hidden="true" />Alineación</li>
      {ajustes && <li><i className="lf lf-ajuste" aria-hidden="true">1</i>Colocación</li>}
    </ul>
  );
}

/** Las indicaciones que hablan de cómo agarrar pasan a decir el agarre elegido, y el esquema lo dibuja. */
const HABLA_DE_AGARRE = /agarre|prono|supino|neutro|palmas?\b|nudillos/i;
function conAgarre(e: Ejecucion, nombre: string, agarre: Agarre): Ejecucion {
  const ajustes = e.ajustes?.map((a) => (HABLA_DE_AGARRE.test(a.texto) ? { ...a, texto: `Las manos, con agarre ${nombre.charAt(0).toLowerCase()}${nombre.slice(1)}: mira el paso «Agarra».` } : a));
  return { ...e, ajustes, agarre: e.agarre ? { ...agarre, con: conQueSeAgarra(e.agarre, agarre) } : e.agarre };
}

/** Ejercicios cuyo dibujo lateral cambia con la colocación. */
const CAMBIA_POSTURA = new Set(['ej-sentadilla-bulgara', 'ej-hip-thrust', 'ej-peso-muerto-rumano']);

const PESTANAS = ['como', 'ajuste', 'vista', 'claves', 'errores', 'adapta', 'musculos'] as const;
type PestanaId = (typeof PESTANAS)[number];
const esPestana = (v: unknown): v is PestanaId => typeof v === 'string' && (PESTANAS as readonly string[]).includes(v);
const esLista = (v: unknown): v is CondicionId[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const esTexto = (v: unknown): v is string => typeof v === 'string';

/** Guía del ejercicio en pestañas: cómo se hace, cómo se ajusta, tu vista, claves, errores, adaptaciones y músculos. */
export function EjercicioHoja({ ejercicio, onCerrar }: { ejercicio: Ejercicio; onCerrar: () => void }) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], [] as Zona[]);
  const grupo = grupoEnfoquesDe(ejercicio.id);
  const base0 = grupo ? baseDe(grupo, ejercicio.id) : '';
  // La elección se recuerda por ejercicio: el jalón neutro y el prono no comparten agarre.
  const [enfoqueGuardado, setEnfoque] = usePreferencia<string>(`mt.enfoque.${grupo?.id ?? 'ninguno'}.${ejercicio.id}`, base0, esTexto);
  const [pestana, setPestana] = usePreferencia<PestanaId>('mt.pestana-ejercicio', 'como', esPestana);
  const [condiciones, setCondiciones] = usePreferencia<CondicionId[]>('mt.condiciones', [], esLista);
  const enfoque = grupo?.enfoques.find((e) => e.id === enfoqueGuardado) ?? grupo?.enfoques.find((e) => e.id === base0);
  const primarios = enfoque?.primarios ?? ejercicio.musculosPrimarios;
  const secundarios = enfoque?.secundarios ?? ejercicio.musculosSecundarios;
  const musculos = useMemo(() => resaltadosDe(primarios, secundarios), [primarios, secundarios]);

  const base = ejecucionDe(ejercicio);
  const conPostura = base && enfoque ? ejecucionConEnfoque(ejercicio.id, base, enfoque.id) : base;
  // El esquema del agarre sigue al agarre elegido.
  const ej = conPostura && enfoque?.agarre ? conAgarre(conPostura, enfoque.nombre, enfoque.agarre) : conPostura;
  const guias = guiasDe(ejercicio.id);
  const claves = clavesDeEjercicio(ejercicio.id);
  const biblio = bibliotecaDe(ejercicio.id);
  const conGif = biblio && !dibujoRehecho(ejercicio.id);
  const rx = ejercicioRXDe(ejercicio.id, ejercicio.nombre);
  const comparados = erroresRXDe(ejercicio.id, enfoque?.id, ejercicio.nombre);
  // Con la palma hacia arriba y tirando del peso, el lado del meñique se explica aparte.
  const supino = enfoque?.agarre?.orientacion === 'supino' && primarios.concat(secundarios).includes('bíceps');
  const hayErrores = comparados.length > 0 || supino;
  const escena = escenaDe(grupo);
  const clavesTecnica = guias.flatMap((g) => g.claves);

  const pestanas: Pestana[] = [
    {
      id: 'como', titulo: 'Cómo',
      contenido: (
        <>
          {conGif && <AnimacionBiblioteca e={biblio} nombre={ejercicio.nombre} />}
          {ej ? (
            <>
              <EjecucionAnimada
                key={`${ejercicio.id}-${enfoque?.id ?? ''}`} ejecucion={ej} zonas={ejercicio.zonasCargadas} titulo={`Ejecución de ${ejercicio.nombre}`}
                musculos={musculos}
                mapa={<MusculosMini primarios={primarios} secundarios={secundarios} alto={92} decorativo />}
                conColocacion={false}
              />
              <LeyendaFigura ajustes={!!ej.ajustes?.length} />
              {ej.generica && <p className="suave">Dibujo genérico del patrón «{ejercicio.patron}».</p>}
              {grupo && !CAMBIA_POSTURA.has(ejercicio.id) && (
                <p className="suave">{escena ? 'Postura estándar; tu agarre, en «Agarre».' : 'Colocación estándar'}{' '}· músculos según tu elección.</p>
              )}
            </>
          ) : (
            <p className="suave">Todavía no hay dibujo para este ejercicio.</p>
          )}
          {rx && (
            <details className="detalle">
              <summary>Por dentro, con rayos X</summary>
              <DemostracionRX t={rx} />
            </details>
          )}
          {ej && <PasosEjecucion ejecucion={ej} ejercicioId={ejercicio.id} enfoque={enfoque?.id} conFiguraAgarre={escena !== undefined || (ej.agarre !== undefined && ej.agarre.con !== 'asas')} />}
          {ej && <ConAdaptacion ejercicio={ejercicio} base={ej} condiciones={condiciones} />}
          {biblio && <PasosBiblioteca e={biblio} />}
        </>
      ),
    },
  ];
  const ajuste = ajusteDe(ejercicio.id, ejercicio.nombre);
  if (ajuste) pestanas.push({ id: 'ajuste', titulo: ajuste.titulo, contenido: <VistaAjuste key={ejercicio.id} a={ajuste} musculos={musculos} nombre={ejercicio.nombre} /> });
  const frente = vistaFrenteDe(ejercicio.id, enfoque?.id ?? '');
  if (frente) {
    const deFrente = comparados.filter((x) => x.vista === 'frontal' && !x.espalda);
    pestanas.push({ id: 'vista', titulo: 'De frente', contenido: <VistaFrente key={ejercicio.id} vista={frente} errores={deFrente} musculos={musculos} nombre={ejercicio.nombre} /> });
  } else if (escena && enfoque) {
    pestanas.push({
      id: 'vista', titulo: 'Agarre',
      contenido: <VistaAgarre escena={escena} enfoque={enfoque.id} ejercicioId={ejercicio.id} musculos={musculos} nombre={ejercicio.nombre} agarre={ej?.agarre ?? enfoque.agarre}
        onErrores={hayErrores ? () => setPestana('errores') : undefined} />,
    });
  }
  if (claves || clavesTecnica.length) {
    pestanas.push({
      id: 'claves', titulo: 'Claves',
      contenido: claves ? <ClavesPanel claves={claves} titulo={false} /> : <ul className="claves-si">{clavesTecnica.map((c) => <li key={c}>{c}</li>)}</ul>,
    });
  }
  if (guias.length || hayErrores) {
    pestanas.push({
      id: 'errores', titulo: 'Errores',
      contenido: <>{hayErrores && <ErroresComparados key={`${supino}${comparados.map((x) => x.id).join()}`} lista={comparados} supino={supino} />}
        {hayErrores && guias.length > 0
          ? <details className="detalle"><summary>Medir la alineación, con más errores</summary>{guias.map((g) => <TecnicaGuia key={g.id} guia={g} zonas={zonas} compacta />)}</details>
          : guias.map((g) => <TecnicaGuia key={g.id} guia={g} zonas={zonas} compacta />)}</>,
    });
  }
  pestanas.push(
    {
      id: 'adapta', titulo: 'Adapta',
      contenido: <Adaptaciones ejercicio={ejercicio} ejecucion={ej} grupo={grupo} condiciones={condiciones} onCambiar={setCondiciones} onEnfoque={setEnfoque} />,
    },
    {
      id: 'musculos', titulo: 'Músculos',
      contenido: (
        <>
          <MusculosMapa primarios={primarios} secundarios={secundarios} titulo={`Músculos que trabaja ${ejercicio.nombre}${enfoque ? ` (${enfoque.nombre.toLowerCase()})` : ''}`} />
          <p className="suave">Pleno: principales · suave: secundarios{enfoque ? ` · según «${enfoque.nombre}»` : ''}. Ilustración orientativa.</p>
          <h4>Zonas que carga</h4>
          <ZonasDe ids={ejercicio.zonasCargadas} zonas={zonas} titulo={`Zonas que carga ${ejercicio.nombre}`} />
          <p className="suave">
            Contenido en {ejercicio.estado} · confianza {ejercicio.confianza}{ejercicio.generadoPorModelo ? ' · redactado con ayuda de un modelo, pendiente de revisión profesional' : ''}.
          </p>
        </>
      ),
    },
  );

  return (
    <Hoja titulo={ejercicio.nombre} onCerrar={onCerrar}>
      <div className="hoja-resumen">
        <MusculosMini primarios={primarios} secundarios={secundarios} alto={64} decorativo />
        <p>{ejercicio.instrucciones}</p>
      </div>
      <AdaptableAviso ejercicio={ejercicio} grupo={grupo} condiciones={condiciones} onVer={() => setPestana('adapta')} />
      {grupo && enfoque && <SelectorEnfoque grupo={grupo} valor={enfoque.id} onElegir={setEnfoque} condiciones={condiciones} />}
      <Pestanas nombre={`Guía de ${ejercicio.nombre}`} pestanas={pestanas} activa={pestana} onCambiar={(id) => setPestana(id as PestanaId)} />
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
  const conGif = biblio && !dibujoRehecho(movilidad.id);
  const rx = ejercicioRXDe(movilidad.id);
  const comparados = erroresRXDe(movilidad.id);
  return (
    <Hoja titulo={movilidad.nombre} onCerrar={onCerrar}>
      <p><span className="insignia categoria">{ETIQUETA_CATEGORIA[categoria]}</span> <strong>{movilidad.duracion}</strong></p>
      <p className="suave">{AYUDA_CATEGORIA[categoria]}</p>
      {lectura && <AvisoMovilidad movilidad={movilidad} categoria={categoria} semaforos={lectura.semaforos} zonas={lectura.zonas} />}
      {(ej || biblio) && <h3>Cómo se hace</h3>}
      {conGif && <AnimacionBiblioteca e={biblio} nombre={movilidad.nombre} />}
      {ej ? (
        <>
          {conGif && <h4 className="subtitulo-fig">Alineación y músculos</h4>}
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
      {comparados.length > 0 && (
        <details className="detalle" open={comparados.some((x) => x.soloRX)}>
          <summary>{comparados.some((x) => x.soloRX) ? 'Míralo por dentro, con rayos X' : 'Qué evitar, con rayos X'}</summary>
          <ErroresComparados lista={comparados} />
        </details>
      )}
      {rx && (
        <details className="detalle">
          <summary>Por dentro, con rayos X</summary>
          <DemostracionRX t={rx} />
        </details>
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
