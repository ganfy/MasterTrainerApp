import { createClient } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { db } from '../db/db';
import { PREFIJO_LOCAL, alHaberCambios, borrarTodo } from '../db/repo';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config';
import { crearRemoto } from './remoto';
import { reiniciarCursores, sincronizar } from './sync';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
const remoto = crearRemoto(supabase);

export type Fase = 'sin-cuenta' | 'ok' | 'sincronizando' | 'sin-conexion' | 'error';

export interface EstadoSync {
  email: string | null;
  fase: Fase;
  ultima: string | null;
  error: string | null;
}

let estado: EstadoSync = { email: null, fase: 'sin-cuenta', ultima: null, error: null };
const suscriptores = new Set<() => void>();
function poner(parcial: Partial<EstadoSync>) {
  estado = { ...estado, ...parcial };
  suscriptores.forEach((cb) => cb());
}
export const useEstadoSync = (): EstadoSync =>
  useSyncExternalStore((cb) => { suscriptores.add(cb); return () => suscriptores.delete(cb); }, () => estado);

const CLAVE_CUENTA = `${PREFIJO_LOCAL}cuenta`;

function traducir(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
  if (/failed to fetch|network/i.test(msg)) return 'No hay conexión con el servidor.';
  return msg;
}

export async function sincronizarAhora(): Promise<void> {
  if (!estado.email) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { poner({ fase: 'sin-conexion' }); return; }
  poner({ fase: 'sincronizando', error: null });
  try {
    await sincronizar(db, remoto);
    poner({ fase: 'ok', ultima: new Date().toISOString(), error: null });
  } catch (e) {
    poner({ fase: 'error', error: traducir((e as Error).message) });
  }
}

/** Entra con correo y contraseña. Las cuentas se crean en el panel de Supabase, no desde la app. */
export async function entrar(email: string, password: string): Promise<string | null> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error || !data.user) return traducir(error?.message ?? 'No pude iniciar sesión.');
  const previa = (await db.meta.get(CLAVE_CUENTA))?.valor as string | undefined;
  if (previa && previa !== data.user.id) {
    await supabase.auth.signOut();
    return 'Este dispositivo tiene datos de otra cuenta. Borra los datos locales (Mis datos → Borrar todo) antes de entrar con esta.';
  }
  await db.meta.put({ clave: CLAVE_CUENTA, valor: data.user.id });
  poner({ email: data.user.email ?? email, fase: 'ok' });
  void sincronizarAhora();
  return null;
}

/** Cierra la sesión. Los datos locales se conservan. */
export async function salir(): Promise<void> {
  await supabase.auth.signOut();
  poner({ email: null, fase: 'sin-cuenta', error: null });
}

/** Borra TODO: la nube (si hay sesión) y este dispositivo. */
export async function borrarTodoConNube(): Promise<void> {
  if (estado.email) await remoto.borrarDatosDeLaUsuaria();
  await borrarTodo(db);
  await reiniciarCursores(db);
}

/** Antes de importar un respaldo: la nube se vacía para que lo importado la reemplace. */
export async function vaciarNube(): Promise<void> {
  if (estado.email) await remoto.borrarDatosDeLaUsuaria();
}

let arrancado = false;

/** Recupera la sesión guardada y deja la sincronización automática funcionando. */
export function arrancarSync(): void {
  if (arrancado) return;
  arrancado = true;
  void supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) {
      poner({ email: data.session.user.email ?? null, fase: 'ok' });
      void sincronizarAhora();
    }
  });
  supabase.auth.onAuthStateChange((evento, sesion) => {
    if (evento === 'SIGNED_OUT') poner({ email: null, fase: 'sin-cuenta' });
    else if (sesion?.user && !estado.email) poner({ email: sesion.user.email ?? null, fase: 'ok' });
  });
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  alHaberCambios(() => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => void sincronizarAhora(), 2000);
  });
  window.addEventListener('online', () => void sincronizarAhora());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void sincronizarAhora();
  });
}
