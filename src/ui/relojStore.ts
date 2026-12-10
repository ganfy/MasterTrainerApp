import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  DESCANSO_INICIAL, DESCANSO_MAXIMO, ajustar, crearReloj, pausar, reanudar, type ModoReloj, type Reloj,
} from '../domain/reloj';

/**
 * El reloj es uno para toda la app (sigue al cambiar de pantalla) y es de este dispositivo: no se sincroniza.
 * Se guarda para que recargar no lo pierda.
 */
const CLAVE = 'mt.reloj';
const CLAVE_DESCANSO = 'mt.reloj.descanso';
const CLAVE_SONIDO = 'mt.reloj.sonido';

function leer<T>(clave: string, valida: (v: unknown) => v is T, inicial: T): T {
  try {
    const crudo = localStorage.getItem(clave);
    const v: unknown = crudo === null ? null : JSON.parse(crudo);
    return valida(v) ? v : inicial;
  } catch {
    return inicial;
  }
}
function escribir(clave: string, v: unknown) {
  try { localStorage.setItem(clave, JSON.stringify(v)); } catch { /* sin almacenamiento: solo en memoria */ }
}

const esReloj = (v: unknown): v is Reloj | null => {
  const r = v as Reloj | null;
  return !!r && (r.modo === 'cronometro' || r.modo === 'temporizador') && typeof r.duracionMs === 'number'
    && typeof r.acumuladoMs === 'number' && (r.desdeMs === null || typeof r.desdeMs === 'number');
};
const esSegundos = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= DESCANSO_MAXIMO;
const esBooleano = (v: unknown): v is boolean => typeof v === 'boolean';

let reloj: Reloj | null = leer<Reloj | null>(CLAVE, esReloj, null);
let descanso = leer(CLAVE_DESCANSO, esSegundos, DESCANSO_INICIAL);
let sonido = leer(CLAVE_SONIDO, esBooleano, true);
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

function poner(r: Reloj | null) {
  reloj = r;
  escribir(CLAVE, r);
  avisar();
}

export const useReloj = () => useSyncExternalStore(suscribir, () => reloj);
export const useDescansoGeneral = () => useSyncExternalStore(suscribir, () => descanso);
export const useSonido = () => useSyncExternalStore(suscribir, () => sonido);
export const descansoGeneral = () => descanso;
export function ponerDescansoGeneral(s: number) { descanso = s; escribir(CLAVE_DESCANSO, s); avisar(); }
export function ponerSonido(s: boolean) { sonido = s; escribir(CLAVE_SONIDO, s); avisar(); }

export function iniciar(modo: ModoReloj, segundos = 0, etiqueta = '') {
  prepararSonido();
  poner(crearReloj(modo, Date.now(), segundos, etiqueta));
}
/** Descanso tras una serie. Con 0 no hay descanso. */
export function iniciarDescanso(segundos: number, nombre: string) {
  if (segundos > 0) iniciar('temporizador', segundos, `Descanso · ${nombre}`);
}
export function pausarOSeguir() {
  if (!reloj) return;
  prepararSonido();
  poner(reloj.desdeMs === null ? reanudar(reloj, Date.now()) : pausar(reloj, Date.now()));
}
export function sumarSegundos(s: number) { if (reloj) { prepararSonido(); poner(ajustar(reloj, s, Date.now())); } }
export const quitarReloj = () => poner(null);

// ---------- Sonido, vibración y pantalla encendida ----------

let audio: AudioContext | null = null;

/** El navegador solo deja sonar si el audio se abre desde un toque: se llama en cada botón que arranca el reloj. */
export function prepararSonido() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch { /* sin audio: quedan la vibración y la pantalla */ }
}

/** Pitidos (y vibración donde el teléfono la permite): «corto» para la preparación, «fin» al llegar. */
export function pitar(tipo: 'corto' | 'fin') {
  try { navigator.vibrate?.(tipo === 'fin' ? [250, 100, 250, 100, 400] : 80); } catch { /* sin vibración */ }
  if (!sonido || !audio) return;
  try {
    const tonos = tipo === 'fin' ? [0, 0.25, 0.5] : [0];
    for (const t of tonos) {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.frequency.value = tipo === 'fin' ? 1050 : 660;
      const ini = audio.currentTime + t;
      g.gain.setValueAtTime(0.0001, ini);
      g.gain.exponentialRampToValueAtTime(0.35, ini + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ini + 0.18);
      o.connect(g).connect(audio.destination);
      o.start(ini);
      o.stop(ini + 0.2);
    }
  } catch { /* sin audio */ }
}

/** La hora, refrescada mientras `activo`. */
export function useAhora(activo: boolean): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!activo) return;
    setAhora(Date.now());
    const id = window.setInterval(() => setAhora(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [activo]);
  return activo ? Math.max(ahora, Date.now()) : Date.now();
}

/** Evita que la pantalla se apague mientras corre el reloj (si el navegador lo permite). */
export function usePantallaEncendida(activo: boolean) {
  useEffect(() => {
    if (!activo || !('wakeLock' in navigator)) return;
    let bloqueo: WakeLockSentinel | null = null;
    let fuera = false;
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const b = await navigator.wakeLock.request('screen');
        if (fuera) void b.release(); else bloqueo = b;
      } catch { /* batería baja u otro motivo: la pantalla se apaga como siempre */ }
    };
    void pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      fuera = true;
      document.removeEventListener('visibilitychange', pedir);
      void bloqueo?.release().catch(() => undefined);
    };
  }, [activo]);
}
