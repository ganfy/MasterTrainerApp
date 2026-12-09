import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { entrar, salir, sincronizarAhora, useEstadoSync } from '../sync/cliente';
import { registrarConCodigo } from '../sync/social';
import { guardarPerfil } from '../db/social';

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
  const [creando, setCreando] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEntrando(true);
    setError(null);
    if (creando) {
      try {
        const amistad = await registrarConCodigo(correo, clave, codigo);
        const fallo = await entrar(correo, clave);
        if (fallo) setError(`La cuenta se creó, pero no pude iniciar sesión: ${fallo}`);
        else {
          if (nombre.trim()) await guardarPerfil(db, { nombre: nombre.trim() });
          setAviso(`Cuenta creada. Ya ves a ${amistad} en Social.`);
        }
      } catch (err) { setError((err as Error).message); }
    } else {
      setError(await entrar(correo, clave));
    }
    setClave('');
    setEntrando(false);
  }

  return (
    <article className="tarjeta">
      <h2>Cuenta y sincronización</h2>
      {estado.email ? (
        <>
          <p>Sesión iniciada como <strong>{estado.email}</strong>.</p>
          {aviso && <p className="ok-texto" role="status">{aviso}</p>}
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
          <div className="segmentos" role="tablist" aria-label="Entrar o crear cuenta">
            <button type="button" role="tab" aria-selected={!creando} className={!creando ? 'on' : ''} onClick={() => { setCreando(false); setError(null); }}>Iniciar sesión</button>
            <button type="button" role="tab" aria-selected={creando} className={creando ? 'on' : ''} onClick={() => { setCreando(true); setError(null); }}>Crear cuenta</button>
          </div>
          {creando
            ? <p className="suave">Necesitas el código de alguien que ya use la app (lo ve en Social → Amigos). Al crear la cuenta quedan como amistades.</p>
            : <p className="suave">Inicia sesión para guardar tus datos en tu base de datos y verlos en tus otros dispositivos. Sin sesión, todo sigue funcionando solo en este dispositivo.</p>}
          {creando && (
            <>
              <label>Código de tu amistad
                <input className="campo" required value={codigo} placeholder="ABC234" autoCapitalize="characters" onChange={(e) => setCodigo(e.target.value)} />
              </label>
              <label>Tu nombre (cómo te ven)
                <input className="campo" value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} />
              </label>
            </>
          )}
          <label>Correo
            <input className="campo" type="email" autoComplete="username" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </label>
          <label>Contraseña
            <input className="campo" type="password" autoComplete={creando ? 'new-password' : 'current-password'} required minLength={creando ? 8 : undefined}
              value={clave} onChange={(e) => setClave(e.target.value)} />
          </label>
          <button type="submit" className="principal" disabled={entrando}>
            {entrando ? (creando ? 'Creando…' : 'Entrando…') : creando ? 'Crear cuenta y entrar' : 'Iniciar sesión'}
          </button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
      )}
    </article>
  );
}
