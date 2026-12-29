import { ejercicioRXDe } from '../domain/ejerciciosRX';
import { DemostracionRX } from './RayosX';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState, type ReactNode } from 'react';
import { db } from '../db/db';
import { clavesDeEjercicio, clavesDeMovilidad } from '../domain/claves';
import { conQueSeAgarra, ejecucionDe, type Agarre, type Ejecucion } from '../domain/ejecucion';
import { ejecucionDeMovilidad } from '../domain/ejecucionPrehab';
import { AYUDA_CATEGORIA, ETIQUETA_CATEGORIA, categoriaDe } from '../domain/prehab';
import { guiasDe } from '../domain/tecnica';
import type { Ejercicio, Movilidad, Zona } from '../domain/types';
import type { CondicionId } from '../domain/adaptaciones';
import { baseDe, ejecucionConEnfoque, escenaDe, grupoEnfoquesDe } from '../domain/enfoques';
import { vistaFrenteDe } from '../domain/vistaFrente';
import { AdaptableAviso, Adaptaciones } from './Adaptaciones';
import { DetalleEnfoque, SelectorEnfoque } from './Enfoques';
import { ConAdaptacion } from './ConAdaptacion';
import { PasosEjecucion } from './Instrucciones';
import { Pestanas, type Pestana } from './Pestanas';
import { MUNECA_SUPINA } from '../domain/errores/muneca';
import { erroresRXDe } from '../domain/erroresRX';
import { ErroresComparados } from './ErroresComparados';
import { VistaAgarre } from './VistaAgarre';
import { Colocacion } from './VistaAjuste';
import { GuiaAnimada } from './GuiaAnimada';
import { ajusteDe } from '../domain/ajuste';
import { usePreferencia } from './preferencias';
import { TecnicaGuia } from './Alineacion';
import { ClavesPanel } from './Claves';
import { PasosBiblioteca } from './Biblioteca';
import { bibliotecaDe } from '../domain/biblioteca';
import { Cuerpo } from './Cuerpo';
import { EsquemaAgarre, resaltadosDe } from './Figura';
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
  // «Plano del omóplato» o «Barra prona» no completan «con agarre…»: ahí se dice qué hacen las palmas.
  const bajo = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const manos = /^(neutr|supin|pron)/i.test(nombre) ? `Las manos, con agarre ${bajo(nombre)}` : `Las manos, ${bajo(agarre.texto.replace(/\.$/, ''))}`;
  const ajustes = e.ajustes?.map((a) => (HABLA_DE_AGARRE.test(a.texto) ? { ...a, texto: `${manos}: mira «Colócate».` } : a));
  return { ...e, ajustes, mano: agarre.con === 'suelo' ? undefined : agarre.orientacion, agarre: e.agarre ? { ...agarre, con: conQueSeAgarra(e.agarre, agarre) } : e.agarre };
}

type PestanaId = 'haz' | 'coloca' | 'evita' | 'mas';
const esLista = (v: unknown): v is CondicionId[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const esTexto = (v: unknown): v is string => typeof v === 'string';

const AVISO = <p className="suave pie-guia">Dibujos de anatomía general, no un diagnóstico. Si algo te duele, para.</p>;

/**
 * Guía del ejercicio, igual en todos: «Hazlo» (el dibujo y sus números), «Colócate» (máquina, ángulos y manos), «Evita» (cada
 * error al lado de la forma correcta) y «Más». Lo que se lee con calma va plegado; los avisos quedan a la vista.
 */
export function EjercicioHoja({ ejercicio, onCerrar }: { ejercicio: Ejercicio; onCerrar: () => void }) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], [] as Zona[]);
  const grupo = grupoEnfoquesDe(ejercicio.id);
  const base0 = grupo ? baseDe(grupo, ejercicio.id) : '';
  // La elección se recuerda por ejercicio: el jalón neutro y el prono no comparten agarre.
  const [enfoqueGuardado, setEnfoque] = usePreferencia<string>(`mt.enfoque.${grupo?.id ?? 'ninguno'}.${ejercicio.id}`, base0, esTexto);
  // Siempre se abre por el dibujo.
  const [pestana, setPestana] = useState<PestanaId>('haz');
  const [condiciones, setCondiciones] = usePreferencia<CondicionId[]>('mt.condiciones', [], esLista);
  const enfoque = grupo?.enfoques.find((e) => e.id === enfoqueGuardado) ?? grupo?.enfoques.find((e) => e.id === base0);
  const primarios = enfoque?.primarios ?? ejercicio.musculosPrimarios;
  const secundarios = enfoque?.secundarios ?? ejercicio.musculosSecundarios;
  const musculos = useMemo(() => resaltadosDe(primarios, secundarios), [primarios, secundarios]);

  const base = ejecucionDe(ejercicio);
  const conPostura = base && enfoque ? ejecucionConEnfoque(ejercicio.id, base, enfoque.id) : base;
  // El esquema del agarre sigue al agarre elegido.
  const ej = conPostura && enfoque?.agarre ? conAgarre(conPostura, enfoque.nombre, enfoque.agarre) : conPostura;
  const frente = vistaFrenteDe(ejercicio.id, enfoque?.id ?? '');
  const guias = guiasDe(ejercicio.id);
  const claves = clavesDeEjercicio(ejercicio.id);
  const biblio = bibliotecaDe(ejercicio.id);
  const rx = ejercicioRXDe(ejercicio.id, ejercicio.nombre);
  const propios = erroresRXDe(ejercicio.id, enfoque?.id, ejercicio.nombre);
  // Con la palma hacia arriba y tirando del peso, el lado del meñique siempre se compara.
  const supino = enfoque?.agarre?.orientacion === 'supino' && primarios.concat(secundarios).includes('bíceps');
  const comparados = supino && !propios.some((x) => x.muneca?.pasos) ? [MUNECA_SUPINA, ...propios] : propios;
  const escena = escenaDe(grupo);
  const ajuste = ajusteDe(ejercicio.id, ejercicio.nombre);
  const evitar = claves?.evitar ?? [];
  const lasClaves = claves?.claves ?? guias.flatMap((g) => g.claves);

  const agarre = escena && enfoque
    ? <VistaAgarre escena={escena} enfoque={enfoque.id} ejercicioId={ejercicio.id} musculos={musculos} nombre={ejercicio.nombre} agarre={ej?.agarre ?? enfoque.agarre} onErrores={comparados.length > 0 ? () => setPestana('evita') : undefined} />
    : ej?.agarre && ej.agarre.con !== 'asas' ? <EsquemaAgarre g={ej.agarre} ejercicioId={ejercicio.id} enfoque={enfoque?.id} breve /> : undefined;

  const pestanas: Pestana[] = [{
    id: 'haz', titulo: 'Hazlo',
    contenido: (
      <>
        {ej ? (
          <GuiaAnimada key={`${ejercicio.id}-${enfoque?.id ?? ''}`} ejecucion={ej} frente={frente} zonas={ejercicio.zonasCargadas} titulo={`Ejecución de ${ejercicio.nombre}`}
            musculos={musculos} mapa={<MusculosMini primarios={primarios} secundarios={secundarios} alto={64} decorativo />} />
        ) : <p className="suave">Todavía no hay dibujo para este ejercicio.</p>}
        {ej?.generica && <p className="suave">Dibujo genérico del patrón «{ejercicio.patron}».</p>}
        <AdaptableAviso ejercicio={ejercicio} grupo={grupo} condiciones={condiciones} onVer={() => setPestana('mas')} />
        {ej && <ConAdaptacion ejercicio={ejercicio} base={ej} condiciones={condiciones} />}
        {rx && <details className="detalle"><summary>Por dentro, con rayos X</summary><DemostracionRX t={rx} /></details>}
        <details className="detalle">
          <summary>Paso a paso</summary>
          <p>{ejercicio.instrucciones}</p>
          {grupo && enfoque && <DetalleEnfoque grupo={grupo} valor={enfoque.id} />}
          {lasClaves.length > 0 && <ul className="claves-si">{lasClaves.map((c) => <li key={c}>{c}</li>)}</ul>}
          {ej && <PasosEjecucion ejecucion={ej} ejercicioId={ejercicio.id} enfoque={enfoque?.id} conFiguraAgarre={false} />}
          {biblio && <PasosBiblioteca e={biblio} />}
        </details>
      </>
    ),
  }];
  if (ajuste || agarre) pestanas.push({ id: 'coloca', titulo: 'Colócate', contenido: <Colocacion key={ejercicio.id} a={ajuste} agarre={agarre} musculos={musculos} nombre={ejercicio.nombre} /> });
  if (comparados.length || evitar.length || guias.length) {
    const medir = guias.map((g) => <TecnicaGuia key={g.id} guia={g} zonas={zonas} compacta />);
    pestanas.push({
      id: 'evita', titulo: 'Evita',
      contenido: (
        <>
          {comparados.length > 0 ? <ErroresComparados key={comparados.map((x) => x.id).join()} lista={comparados} mano={ej?.mano} /> : medir}
          {evitar.length > 0 && <Plegable si={comparados.length + guias.length > 0} titulo="Más que evitar"><ul className="claves-no">{evitar.map((t) => <li key={t}>{t}</li>)}</ul></Plegable>}
          {comparados.length > 0 && guias.length > 0 && <Plegable si titulo="Medir la alineación">{medir}</Plegable>}
        </>
      ),
    });
  }
  pestanas.push({
    id: 'mas', titulo: 'Más',
    contenido: (
      <>
        <Adaptaciones ejercicio={ejercicio} ejecucion={ej} grupo={grupo} condiciones={condiciones} onCambiar={setCondiciones} onEnfoque={setEnfoque} />
        <h4>Músculos</h4>
        <MusculosMapa primarios={primarios} secundarios={secundarios} titulo={`Músculos que trabaja ${ejercicio.nombre}${enfoque ? ` (${enfoque.nombre.toLowerCase()})` : ''}`} />
        <Plegable si titulo="Zonas que carga y colores del dibujo">
          <ZonasDe ids={ejercicio.zonasCargadas} zonas={zonas} titulo={`Zonas que carga ${ejercicio.nombre}`} />
          <LeyendaFigura ajustes={!!ej?.ajustes?.length} />
        </Plegable>
        {claves && <Plegable si titulo="Articulación por articulación"><ClavesPanel claves={claves} titulo={false} /></Plegable>}
        <p className="suave">
          Contenido en {ejercicio.estado} · confianza {ejercicio.confianza}{ejercicio.generadoPorModelo ? ' · redactado con ayuda de un modelo, pendiente de revisión profesional' : ''}.
        </p>
      </>
    ),
  });

  return (
    <Hoja titulo={ejercicio.nombre} onCerrar={onCerrar}>
      {grupo && enfoque && <SelectorEnfoque grupo={grupo} valor={enfoque.id} onElegir={setEnfoque} condiciones={condiciones} />}
      <Pestanas nombre={`Guía de ${ejercicio.nombre}`} pestanas={pestanas} activa={pestana} onCambiar={(id) => setPestana(id as PestanaId)} />
      {AVISO}
    </Hoja>
  );
}

/** Lo que se lee con calma va plegado; si es lo único que hay, se enseña. */
function Plegable({ si, titulo, children }: { si: boolean; titulo: string; children: ReactNode }) {
  return si ? <details className="detalle"><summary>{titulo}</summary>{children}</details> : <><h4>{titulo}</h4>{children}</>;
}

/** Guía de un estiramiento o una activación: las mismas pestañas que los ejercicios. */
export function MovilidadHoja({ movilidad, onCerrar }: { movilidad: Movilidad; onCerrar: () => void }) {
  const zonas = useLiveQuery(() => db.zonas.toArray(), [], [] as Zona[]);
  const { lectura } = useSemaforo();
  const categoria = categoriaDe(movilidad);
  const ej = ejecucionDeMovilidad(movilidad.id);
  const claves = clavesDeMovilidad(movilidad.id);
  const biblio = bibliotecaDe(movilidad.id);
  const rx = ejercicioRXDe(movilidad.id);
  const comparados = erroresRXDe(movilidad.id);
  const [pestana, setPestana] = useState<PestanaId>('haz');
  const soloDentro = comparados.length > 0 && comparados.every((x) => x.soloRX);
  const pestanas: Pestana[] = [{
    id: 'haz', titulo: 'Hazlo',
    contenido: (
      <>
        {ej ? <GuiaAnimada key={movilidad.id} ejecucion={ej} zonas={movilidad.zonasQueTrabaja} titulo={`Cómo se hace ${movilidad.nombre}`} />
          : <p className="suave">Todavía no hay dibujo para esta entrada.</p>}
        {ej?.generica && <p className="suave">Dibujo del movimiento general: los detalles pueden variar.</p>}
        {rx && <details className="detalle"><summary>Por dentro, con rayos X</summary><DemostracionRX t={rx} /></details>}
        <Plegable si={!!ej} titulo="Paso a paso">
          <p>{movilidad.instrucciones}</p>
          {claves && <ul className="claves-si">{claves.claves.map((c) => <li key={c}>{c}</li>)}</ul>}
          {biblio && <PasosBiblioteca e={biblio} />}
        </Plegable>
      </>
    ),
  }];
  if (comparados.length || claves?.evitar.length) {
    pestanas.push({
      id: 'evita', titulo: soloDentro ? 'Por dentro' : 'Evita',
      contenido: (
        <>
          {comparados.length > 0 && <ErroresComparados lista={comparados} />}
          {claves && claves.evitar.length > 0 && <Plegable si={comparados.length > 0} titulo="Más que evitar"><ul className="claves-no">{claves.evitar.map((t) => <li key={t}>{t}</li>)}</ul></Plegable>}
        </>
      ),
    });
  }
  pestanas.push({
    id: 'mas', titulo: 'Más',
    contenido: (
      <>
        <p className="suave">{AYUDA_CATEGORIA[categoria]}</p>
        {movilidad.zonasQueTrabaja.length > 0 && <><h4>Zonas que trabaja</h4><ZonasDe ids={movilidad.zonasQueTrabaja} zonas={zonas} titulo={`Zonas que trabaja ${movilidad.nombre}`} /></>}
        <LeyendaFigura />
        {claves && <Plegable si titulo="Articulación por articulación"><ClavesPanel claves={claves} titulo={false} /></Plegable>}
        <p className="suave">
          Estado del contenido: {movilidad.estado} · origen: {movilidad.origen} · fuente: {movilidad.fuente} · confianza: {movilidad.confianza}.
          {movilidad.generadoPorModelo ? ' Redactado con ayuda de un modelo de lenguaje; pendiente de contrastar con fuentes y revisión profesional.' : ''}
        </p>
      </>
    ),
  });
  return (
    <Hoja titulo={movilidad.nombre} onCerrar={onCerrar}>
      <p className="mov-dato"><span className="insignia categoria">{ETIQUETA_CATEGORIA[categoria]}</span> <strong>{movilidad.duracion}</strong></p>
      {lectura && <AvisoMovilidad movilidad={movilidad} categoria={categoria} semaforos={lectura.semaforos} zonas={lectura.zonas} />}
      <Pestanas nombre={`Guía de ${movilidad.nombre}`} pestanas={pestanas} activa={pestana} onCambiar={(id) => setPestana(id as PestanaId)} />
      {categoria === 'rehabilitación' && (
        <p className="aviso">Si la molestia aumenta, para y regístrala en «Análisis de molestias». Esto no es un tratamiento: si persiste, consulta a un profesional.</p>
      )}
      {AVISO}
    </Hoja>
  );
}
