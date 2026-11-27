import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { entrar, salir, sincronizarAhora, useEstadoSync } from '../sync/cliente';

const TEXTO_FASE = {
  'sin-cuenta': 'Sin sesión: tus datos están solo en este dispositivo.',
  ok: 'Sincronizado con tu base de datos.',
  sincronizando: 'Sincronizando…',
  'sin-conexion': 'Sin conexión: los cambios se subirán cuando vuelva internet.',
  error: 'No se pudo sincronizar.',
} as const;

export function Cuenta() {
  const estado = useEstadoSync();
  const pendientes = useLiveQuery(() => db.cola.count(), [], 0);
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEntrando(true);
    setError(await entrar(correo, clave));
    setClave('');
    setEntrando(false);
  }

  return (
    <article className="tarjeta">
      <h2>Cuenta y sincronización</h2>
      {estado.email ? (
        <>
          <p>Sesión iniciada como <strong>{estado.email}</strong>.</p>
          <p className={estado.fase === 'error' ? 'error' : 'suave'} role="status">
            {TEXTO_FASE[estado.fase]}
            {estado.error ? ` ${estado.error}` : ''}
          </p>
          <p className="suave">
            {pendientes === 0 ? 'Nada pendiente por subir.' : `${pendientes} cambio${pendientes === 1 ? '' : 's'} pendiente${pendientes === 1 ? '' : 's'} por subir.`}
            {estado.ultima ? ` Última sincronización: ${new Date(estado.ultima).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}.` : ''}
          </p>
          <div className="fila">
            <button type="button" className="principal" disabled={estado.fase === 'sincronizando'} onClick={() => void sincronizarAhora()}>Sincronizar ahora</button>
            <button type="button" className="secundario" onClick={() => void salir()}>Cerrar sesión</button>
          </div>
        </>
      ) : (
        <form onSubmit={(e) => void enviar(e)} className="formulario">
          <p className="suave">Inicia sesión para guardar tus datos en tu base de datos y verlos en tus otros dispositivos. Sin sesión, todo sigue funcionando solo en este dispositivo.</p>
          <label>Correo
            <input className="campo" type="email" autoComplete="username" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </label>
          <label>Contraseña
            <input className="campo" type="password" autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} />
          </label>
          <button type="submit" className="principal" disabled={entrando}>{entrando ? 'Entrando…' : 'Iniciar sesión'}</button>
          {error && <p className="error" role="alert">{error}</p>}
          <p className="suave">La cuenta se crea en el panel de Supabase; la app no crea cuentas.</p>
        </form>
      )}
    </article>
  );
}
