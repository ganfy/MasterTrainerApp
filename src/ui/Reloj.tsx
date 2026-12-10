import { useEffect, useRef, useState } from 'react';
import {
  DESCANSOS, PREPARACION, formatoTiempo, restante, terminado, transcurrido, type ModoReloj,
} from '../domain/reloj';
import { Chips, Hoja } from './Chips';
import {
  iniciar, pausarOSeguir, pitar, ponerDescansoGeneral, ponerSonido, prepararSonido, quitarReloj, sumarSegundos,
  useAhora, useDescansoGeneral, usePantallaEncendida, useReloj, useSonido,
} from './relojStore';

const nombreDescanso = (s: number) => (s === 0 ? 'Sin' : formatoTiempo(s * 1000));

let abrirHoja: () => void = () => undefined;

/** El botón ⏱ de la cabecera. */
export function BotonReloj() {
  return (
    <button type="button" className="boton-reloj" aria-label="Cronómetro y temporizador" aria-haspopup="dialog" onClick={() => abrirHoja()}>⏱</button>
  );
}

/** Siempre montado: la barra del reloj en marcha, su hoja y el aviso al terminar. */
export function RelojGlobal() {
  const reloj = useReloj();
  const [abierta, setAbierta] = useState(false);
  const corriendo = !!reloj && reloj.desdeMs !== null;
  const ahora = useAhora(corriendo);
  const fin = !!reloj && terminado(reloj, ahora);
  const avisado = useRef('');
  usePantallaEncendida(corriendo && !fin);
  useEffect(() => { abrirHoja = () => setAbierta(true); return () => { abrirHoja = () => undefined; }; }, []);

  useEffect(() => {
    if (!reloj || !fin || reloj.desdeMs === null) return;
    const marca = `${reloj.desdeMs}:${reloj.duracionMs}`;
    if (avisado.current === marca) return;
    avisado.current = marca;
    // Si se vuelve a la app mucho después, ya no suena.
    if (transcurrido(reloj, Date.now()) - reloj.duracionMs < 10_000) pitar('fin');
  }, [reloj, fin]);

  const tiempo = !reloj ? '' : reloj.modo === 'temporizador' ? formatoTiempo(restante(reloj, ahora), true) : formatoTiempo(transcurrido(reloj, ahora));

  return (
    <>
      {reloj && (
        <div className={'barra-reloj' + (fin ? ' fin' : '')} role="timer" aria-label={reloj.etiqueta || (reloj.modo === 'temporizador' ? 'Temporizador' : 'Cronómetro')}>
          <button type="button" className="reloj-abrir" onClick={() => setAbierta(true)}>
            <strong>{tiempo}</strong>
            <span>{fin ? '¡Listo! ' : reloj.desdeMs === null ? 'En pausa · ' : ''}{reloj.etiqueta}</span>
          </button>
          {reloj.modo === 'temporizador' && <button type="button" onClick={() => sumarSegundos(15)}>+15</button>}
          {!fin && <button type="button" aria-label={reloj.desdeMs === null ? 'Seguir' : 'Pausar'} onClick={pausarOSeguir}>{reloj.desdeMs === null ? '▶' : '❚❚'}</button>}
          <button type="button" aria-label="Quitar el reloj" onClick={quitarReloj}>✕</button>
        </div>
      )}
      {abierta && <RelojHoja tiempo={tiempo} fin={fin} onCerrar={() => setAbierta(false)} />}
    </>
  );
}

function RelojHoja({ tiempo, fin, onCerrar }: { tiempo: string; fin: boolean; onCerrar: () => void }) {
  const reloj = useReloj();
  const general = useDescansoGeneral();
  const sonido = useSonido();
  const [modo, setModo] = useState<ModoReloj>(reloj?.modo ?? 'temporizador');
  const [min, setMin] = useState('');
  const [seg, setSeg] = useState('');
  const delModo = reloj && reloj.modo === modo ? reloj : null;
  const propios = (Number(min) || 0) * 60 + (Number(seg) || 0);

  return (
    <Hoja titulo="Reloj" onCerrar={onCerrar}>
      <Chips nombre="Tipo de reloj" opciones={['temporizador', 'cronometro'] as const} valor={modo} onElegir={setModo}
        etiqueta={(m) => (m === 'temporizador' ? 'Temporizador' : 'Cronómetro')} />
      <p className={'reloj-grande' + (delModo && fin ? ' fin' : '')} aria-live="off">{delModo ? tiempo : '0:00'}</p>
      {delModo?.etiqueta && <p className="suave centrado">{delModo.etiqueta}</p>}

      {delModo && (
        <div className="fila">
          {!fin && <button type="button" className="principal" onClick={pausarOSeguir}>{delModo.desdeMs === null ? 'Seguir' : 'Pausar'}</button>}
          {modo === 'temporizador' && <button type="button" onClick={() => sumarSegundos(-15)} disabled={fin}>−15 s</button>}
          {modo === 'temporizador' && <button type="button" onClick={() => sumarSegundos(15)}>+15 s</button>}
          <button type="button" onClick={quitarReloj}>Quitar</button>
        </div>
      )}

      {modo === 'temporizador' ? (
        <>
          <h3>Empezar</h3>
          <div className="chips">
            {DESCANSOS.map((s) => <button key={s} type="button" className="chip" onClick={() => iniciar('temporizador', s)}>{formatoTiempo(s * 1000)}</button>)}
          </div>
          <div className="reloj-propio">
            <input className="campo num" inputMode="numeric" placeholder="min" aria-label="Minutos" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} />
            <input className="campo num" inputMode="numeric" placeholder="seg" aria-label="Segundos" value={seg} onChange={(e) => setSeg(e.target.value.replace(/\D/g, ''))} />
            <button type="button" className="secundario" disabled={propios <= 0} onClick={() => iniciar('temporizador', propios)}>Empezar</button>
          </div>
        </>
      ) : (
        !delModo && <button type="button" className="principal grande" onClick={() => iniciar('cronometro')}>Empezar</button>
      )}

      <h3>Descanso al marcar una serie</h3>
      <Chips nombre="Descanso al marcar una serie" opciones={[0, ...DESCANSOS]} valor={general} onElegir={ponerDescansoGeneral} etiqueta={nombreDescanso} />
      <p className="suave">Vale para las líneas sin descanso propio (se pone en «Editar la rutina»).</p>
      <label className="casilla"><input type="checkbox" checked={sonido} onChange={(e) => ponerSonido(e.target.checked)} /> Sonar al terminar</label>
      <p className="suave">El aviso necesita la app a la vista: con la pantalla bloqueada o en otra app puede no sonar.</p>
    </Hoja>
  );
}

/**
 * Cuenta un aguante (isométrico o test) hacia arriba, o una duración hacia atrás, tras unos segundos para colocarte.
 * No se cierra al tocar fuera: en plena plancha, un toque suelto no debe perder la cuenta.
 */
export function MedirHoja({ titulo, objetivo, cuentaAtras = false, accion = 'Parar y anotar', onListo, onCerrar }: {
  titulo: string; /** Segundos a los que avisa. */ objetivo: number | null; cuentaAtras?: boolean; accion?: string;
  onListo: (segundos: number) => void; onCerrar: () => void;
}) {
  const [inicio, setInicio] = useState<number | null>(null);
  const ahora = useAhora(inicio !== null);
  const avisos = useRef(new Set<string>());
  usePantallaEncendida(inicio !== null);
  const ms = inicio === null ? 0 : ahora - inicio;
  const preparando = inicio !== null && ms < PREPARACION * 1000;
  const contado = inicio === null ? 0 : Math.max(0, ms - PREPARACION * 1000);
  const llego = objetivo !== null && contado >= objetivo * 1000;

  useEffect(() => {
    if (inicio === null) return;
    const una = (clave: string, tipo: 'corto' | 'fin') => { if (!avisos.current.has(clave)) { avisos.current.add(clave); pitar(tipo); } };
    const falta = Math.ceil((PREPARACION * 1000 - ms) / 1000);
    if (preparando && falta <= 3) una(`p${falta}`, 'corto');
    if (!preparando) una('ya', 'corto');
    if (llego) una('objetivo', 'fin');
  }, [inicio, ms, preparando, llego]);

  const empezar = () => { prepararSonido(); avisos.current.clear(); setInicio(Date.now()); };
  const terminar = () => onListo(Math.max(1, Math.floor(contado / 1000)));
  const cifra = preparando ? String(Math.ceil((PREPARACION * 1000 - ms) / 1000))
    : cuentaAtras && objetivo !== null ? formatoTiempo(Math.max(0, objetivo * 1000 - contado), true) : formatoTiempo(contado);

  return (
    <div className="velo medir" onClick={(e) => e.stopPropagation()}>
      <div className="hoja" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="hoja-cab">
          <h2>{titulo}</h2>
          <button type="button" className="icono" aria-label="Cancelar" onClick={onCerrar}>✕</button>
        </div>
        <p className={'reloj-grande' + (llego ? ' fin' : '')}>{inicio === null ? (cuentaAtras && objetivo !== null ? formatoTiempo(objetivo * 1000) : '0:00') : cifra}</p>
        <p className="suave centrado" aria-live="polite">
          {preparando ? 'Colócate…' : llego ? (cuentaAtras ? '¡Listo!' : 'Objetivo cumplido: sigue si puedes') : objetivo !== null ? `Objetivo: ${objetivo} s` : 'Aguanta lo que puedas con buena forma'}
        </p>
        {inicio === null
          ? <button type="button" className="principal grande gigante" onClick={empezar}>Empezar ({PREPARACION} s para colocarte)</button>
          : preparando
            ? <button type="button" className="secundario grande gigante" onClick={() => setInicio(null)}>Cancelar</button>
            : <button type="button" className="principal grande gigante" onClick={terminar}>{accion}</button>}
      </div>
    </div>
  );
}
