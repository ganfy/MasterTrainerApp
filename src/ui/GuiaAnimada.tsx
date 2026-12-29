import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { primeraIdea, quePartes } from '../domain/breve';
import { vistasDeGuia } from '../domain/vistasGuia';
import type { Ejecucion } from '../domain/ejecucion';
import type { VistaFrente } from '../domain/vistaFrente';
import { Chips } from './Chips';
import { Controles } from './Controles';
import { GiroAntebrazo } from './GiroAntebrazo';
import { Figura, resaltadosDe, type Resaltados } from './Figura';
import { useVaiven } from './vaiven';

const suavizar = (k: number) => k * k * (3 - 2 * k);

/** Lo primero que se ve de un ejercicio: un solo dibujo grande, desde donde elijas mirarlo, y debajo lo que marcan sus números. */
export function GuiaAnimada({ ejecucion, frente, zonas, titulo, mapa, musculos }: {
  ejecucion: Ejecucion; frente?: VistaFrente; zonas: string[]; titulo: string; mapa?: ReactNode; musculos?: Resaltados;
}) {
  const vistas = useMemo(() => vistasDeGuia(ejecucion, frente), [ejecucion, frente]);
  const [id, setId] = useState(vistas[0].id);
  const v = vistas.find((x) => x.id === id) ?? vistas[0];
  const estatico = !!ejecucion.estatico;
  const { k, setK, reproduce, setReproduce } = useVaiven(!estatico, titulo);
  const kv = estatico ? 0 : k;
  const res = musculos ?? (ejecucion.musculos ? resaltadosDe(ejecucion.musculos.primarios, ejecucion.musculos.secundarios) : undefined);
  const numeros = v.numeros.map(quePartes);
  return (
    <section className="ejecucion ga" aria-label={titulo} style={{ '--esfuerzo': (estatico ? 1 : suavizar(k)).toFixed(3) } as CSSProperties}>
      {vistas.length > 1 && <Chips nombre="Desde dónde lo miras" opciones={vistas.map((x) => x.id)} valor={v.id} onElegir={setId} etiqueta={(n) => vistas.find((x) => x.id === n)!.corto} />}
      {v.antebrazo ? <GiroAntebrazo giro={v.antebrazo[0] + (v.antebrazo[1] - v.antebrazo[0]) * kv} titulo={`${titulo}. ${v.corto}`} /> : <Figura ejecucion={v.escena} k={kv} zonas={zonas} titulo={`${titulo}. ${v.corto}`} musculos={res} espalda={v.escena.espalda} mano={ejecucion.mano} conMarcas={numeros.length > 0} />}
      <div className="fase-fila">
        {mapa && <div className="fase-mapa">{mapa}</div>}
        <p className="fase" aria-live="off">{primeraIdea(v.fases[estatico || k < 0.5 ? 0 : 1])}</p>
      </div>
      {!estatico && <Controles k={k} reproduce={reproduce} onReproduce={setReproduce} onK={setK} />}
      {numeros.length > 0 ? (
        <ol className="ga-numeros">
          {numeros.map((n, i) => (
            <li key={i}><span className="num" aria-label={`Marca ${i + 1} del dibujo`}>{i + 1}</span><span>{n.que && <strong>{n.que}: </strong>}{n.como}</span></li>
          ))}
        </ol>
      ) : v.claves.length > 0 && <ul className="claves-si">{v.claves.slice(0, 3).map((c) => <li key={c}>{primeraIdea(c)}</li>)}</ul>}
    </section>
  );
}
