// Función de borde «registro»: crea una cuenta con el código de una amistad.
//
// La app es para un círculo privado: no hay registro abierto. Quien ya usa la app comparte su código de Social; con él,
// otra persona crea su cuenta y las dos quedan como amistades. La cuenta nace confirmada (no hace falta correo), por
// eso solo se crea con un código válido. Usa la clave de servicio, que vive en el servidor de Supabase y nunca en la app.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGENES = ['https://ganfy.github.io', 'http://localhost:5173', 'http://localhost:4173'];
/** Cuántas amistades puede tener un código antes de dejar de servir para crear cuentas (frena un código filtrado). */
const MAX_AMISTADES = 50;

function cabeceras(origen: string | null): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origen && ORIGENES.includes(origen) ? origen : ORIGENES[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req) => {
  const origen = req.headers.get('Origin');
  const responder = (estado: number, cuerpo: Record<string, unknown>) =>
    new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cabeceras(origen), 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabeceras(origen) });
  if (req.method !== 'POST') return responder(405, { error: 'Método no permitido.' });

  let datos: { email?: unknown; password?: unknown; codigo?: unknown };
  try { datos = await req.json(); } catch { return responder(400, { error: 'Petición no válida.' }); }
  const email = typeof datos.email === 'string' ? datos.email.trim().toLowerCase() : '';
  const password = typeof datos.password === 'string' ? datos.password : '';
  const codigo = typeof datos.codigo === 'string' ? datos.codigo.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return responder(400, { error: 'Ese correo no es válido.' });
  if (password.length < 8 || password.length > 72) return responder(400, { error: 'La contraseña debe tener entre 8 y 72 caracteres.' });
  if (!/^[A-Z0-9]{6}$/.test(codigo)) return responder(400, { error: 'El código tiene 6 letras o números.' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: perfil, error: ePerfil } = await admin.from('perfiles').select('user_id, nombre')
    .eq('codigo', codigo).is('deleted_at', null).order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (ePerfil) return responder(500, { error: 'No pude comprobar el código.' });
  if (!perfil) return responder(404, { error: 'No encontré ese código. Pídeselo de nuevo a tu amistad (Social → Amigos).' });

  const { count } = await admin.from('amistades').select('*', { count: 'exact', head: true }).eq('user_id', perfil.user_id);
  if ((count ?? 0) >= MAX_AMISTADES) return responder(429, { error: 'Ese código ya no admite más cuentas.' });

  const { data: creada, error: eCrear } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (eCrear || !creada.user) {
    const ya = /already|registered|exists/i.test(eCrear?.message ?? '');
    return responder(ya ? 409 : 400, { error: ya ? 'Ese correo ya tiene cuenta: inicia sesión.' : 'No pude crear la cuenta.' });
  }
  const nueva = creada.user.id;
  const { error: eAmistad } = await admin.from('amistades')
    .upsert([{ user_id: nueva, amigo_id: perfil.user_id }, { user_id: perfil.user_id, amigo_id: nueva }], { ignoreDuplicates: true });
  return responder(200, { ok: true, amistad: perfil.nombre || 'tu amistad', sinAmistad: !!eAmistad });
});
