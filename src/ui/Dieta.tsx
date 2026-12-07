import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { añadirRegistro, guardarAjustes, guardarPeso, leerAjustes, quitarRegistro, semanaDieta, type DiaDieta } from '../db/dieta';
import { fechaLocal } from '../db/repo';
import { DIAS_CORTOS, fechasSemana, lunesDe } from '../db/semana';
import {
  ETIQUETA_TIPO, TIPOS_DIA, macrosDe, mediaAnotada, mediaPeso, type AjustesDieta, type TipoDia,
} from '../domain/dieta';

const num = (n: number) => Math.round(n).toLocaleString('es');
const leer = (t: string) => (t.trim() === '' ? null : Number(t.replace(',', '.')));

export function Dieta() {
  const hoy = fechaLocal();
  const datos = useLiveQuery(async () => {
    const { ajustes, guardados } = await leerAjustes(db);
    const semana = await semanaDieta(db, hoy, ajustes);
    const registrosHoy = (await db.registrosDieta.where('fecha').equals(hoy).toArray()).sort((a, b) => a.creada.localeCompare(b.creada));
    const pasada = fechasSemana(lunesDe(new Date(), -1));
    const porFecha = new Map<string, number>();
    for (const r of await db.registrosDieta.where('fecha').anyOf(pasada).toArray()) porFecha.set(r.fecha, (porFecha.get(r.fecha) ?? 0) + r.kcal);
    const pesos = await db.pesosCorporales.toArray();
    return { ajustes, guardados, semana, registrosHoy, semanaPasada: mediaAnotada(porFecha, pasada), pesos };
  }, [hoy]);

  if (!datos) return <p className="suave">Cargando…</p>;
  const dia = datos.semana.find((d) => d.fecha === hoy)!;
  const pesoHoy = datos.pesos.find((p) => p.fecha === hoy)?.kg ?? null;
  const media = mediaPeso(datos.pesos, hoy);

  return (
    <section className="dieta">
      <h1>Dieta</h1>
      {!datos.guardados && <p className="aviso">Cifras de partida: ponlas a tu medida en «Ajustes del zigzag».</p>}
      <Hoy dia={dia} ajustes={datos.ajustes} registros={datos.registrosHoy} />
      <Zigzag semana={datos.semana} media={datos.ajustes.mediaKcal} hoy={hoy} />
      <Ajustes ajustes={datos.ajustes} semana={datos.semana} />

      <article className="tarjeta">
        <h2>Semana pasada</h2>
        <div className="fila-split"><span>Media de lo anotado</span><strong>{datos.semanaPasada.media === null ? 'Sin registro' : `${num(datos.semanaPasada.media)} kcal`}</strong></div>
        <div className="fila-split"><span>Días anotados</span><strong>{datos.semanaPasada.dias} de 7</strong></div>
        <p className="suave">Los días sin registro no cuentan como 0.</p>
      </article>

      <PesoCorporalTarjeta hoy={hoy} pesoHoy={pesoHoy} media={media.kg} n={media.n} />
    </section>
  );
}

function Hoy({ dia, ajustes, registros }: { dia: DiaDieta; ajustes: Omit<AjustesDieta, 'id'>; registros: { id: string; kcal: number; proteina: number | null }[] }) {
  const [kcal, setKcal] = useState('');
  const [prot, setProt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const base = macrosDe(ajustes.mediaKcal, ajustes);
  const difC = dia.macros.carbohidratos - base.carbohidratos;
  const llevado = dia.consumo;

  async function añadir() {
    const k = leer(kcal), p = leer(prot);
    if (k === null || !Number.isFinite(k)) { setError('Indica las kcal.'); return; }
    if (p !== null && !Number.isFinite(p)) { setError('La proteína no es un número.'); return; }
    try { await añadirRegistro(db, dia.fecha, k, p); setKcal(''); setProt(''); setError(null); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <article className="tarjeta hoy-dieta">
      <div className="fila-split">
        <span className="suave">Hoy · {dia.nombre.toLowerCase()}{dia.rutina ? ` · ${dia.rutina}` : ''}</span>
        <span className={`etiqueta tipo-${dia.tipo}`}>Día {ETIQUETA_TIPO[dia.tipo].toLowerCase()}</span>
      </div>
      <strong className="kcal-grande">{num(dia.kcal)} kcal</strong>
      <div className="macros">
        <div><span className="suave">Proteína</span><strong>{dia.macros.proteina} g</strong></div>
        <div><span className="suave">Carbohidratos</span><strong className={difC > 0 ? 'sube' : difC < 0 ? 'baja' : ''}>{dia.macros.carbohidratos} g</strong>
          <span className="suave">{difC === 0 ? 'como la media' : `${difC > 0 ? '+' : ''}${difC} vs media`}</span></div>
        <div><span className="suave">Grasa</span><strong>{dia.macros.grasa} g</strong></div>
      </div>

      {llevado.entradas > 0 ? (
        <div className="llevado">
          <div className="barra-progreso" aria-hidden="true"><span style={{ width: `${Math.min(100, (llevado.kcal / dia.kcal) * 100)}%` }} /></div>
          <span>Llevas <strong>{num(llevado.kcal)}</strong> de {num(dia.kcal)} kcal{llevado.proteina !== null ? ` · ${llevado.proteina} de ${dia.macros.proteina} g de proteína` : ''}</span>
          <ul className="lista pequeña">
            {registros.map((r) => (
              <li key={r.id} className="fila-split">
                <span>{num(r.kcal)} kcal{r.proteina !== null ? ` · ${r.proteina} g prot.` : ''}</span>
                <button type="button" className="icono mini" aria-label={`Quitar ${r.kcal} kcal`} onClick={() => void quitarRegistro(db, r.id)}>✕</button>
              </li>
            ))}
          </ul>
        </div>
      ) : <p className="suave">Sin registro hoy. Suma por comidas o todo al final del día.</p>}

      <div className="anotar-comida">
        <label>kcal<input className="campo" inputMode="numeric" value={kcal} placeholder="600" onChange={(e) => setKcal(e.target.value)} /></label>
        <label>proteína (g)<input className="campo" inputMode="decimal" value={prot} placeholder="opcional" onChange={(e) => setProt(e.target.value)} /></label>
        <button type="button" className="principal" onClick={() => void añadir()}>Añadir</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </article>
  );
}

/** Barras que suben o bajan respecto a la media: el zigzag de la semana. */
function Zigzag({ semana, media, hoy }: { semana: DiaDieta[]; media: number; hoy: string }) {
  const maxDif = Math.max(100, ...semana.map((d) => Math.abs(d.kcal - media)));
  const alto = 70; // px por mitad
  return (
    <article className="tarjeta">
      <div className="fila-split"><h2>Zigzag de la semana</h2><span className="suave">media {num(media)} kcal</span></div>
      <div className="zigzag" role="img" aria-label={semana.map((d) => `${d.nombre}: ${d.kcal} kcal, día ${ETIQUETA_TIPO[d.tipo].toLowerCase()}`).join('; ')}>
        {semana.map((d) => {
          const dif = d.kcal - media;
          const h = Math.max(3, (Math.abs(dif) / maxDif) * alto);
          return (
            <div key={d.fecha} className={'zz-col' + (d.fecha === hoy ? ' hoy' : '')}>
              <div className="zz-arriba">{dif >= 0 && <><span className="zz-num">{num(d.kcal)}</span><span className={`zz-barra tipo-${d.tipo}`} style={{ height: dif === 0 ? 3 : h }} /></>}</div>
              <div className="zz-abajo">{dif < 0 && <><span className={`zz-barra tipo-${d.tipo}`} style={{ height: h }} /><span className="zz-num">{num(d.kcal)}</span></>}</div>
              <strong className="zz-dia">{DIAS_CORTOS[d.dia]}</strong>
              <span className="zz-rutina" title={d.rutina || undefined}>{d.rutina ? d.rutina.split(/[\s+,/]+/)[0] : 'Libre'}</span>
              {d.consumo.entradas > 0 && <span className="zz-comido" title="Anotado">✓ {num(d.consumo.kcal)}</span>}
            </div>
          );
        })}
      </div>
      <p className="suave">Suma {num(semana.reduce((s, d) => s + d.kcal, 0))} kcal ≈ 7 × {num(media)}. Rosa: alto · gris: normal · azul: bajo.</p>
    </article>
  );
}

function Ajustes({ ajustes, semana }: { ajustes: Omit<AjustesDieta, 'id'>; semana: DiaDieta[] }) {
  const [t, setT] = useState(() => texto(ajustes));
  const [tipos, setTipos] = useState(ajustes.tipos);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  useEffect(() => { setT(texto(ajustes)); setTipos(ajustes.tipos); }, [ajustes]);

  async function guardar() {
    const datos = {
      mediaKcal: Number(t.media), extraAlto: Number(t.alto), menosBajo: Number(t.bajo), proteina: Number(t.proteina), grasa: Number(t.grasa), tipos,
    };
    try { await guardarAjustes(db, datos); setMsg({ ok: true, texto: 'Guardado.' }); }
    catch (e) { setMsg({ ok: false, texto: (e as Error).message }); }
  }
  const campo = (k: keyof ReturnType<typeof texto>, rotulo: string) => (
    <label>{rotulo}<input className="campo" inputMode="numeric" value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} /></label>
  );

  return (
    <details className="tarjeta detalle ajustes-dieta">
      <summary>Ajustes del zigzag</summary>
      <div className="formulario">
        <div className="dos-columnas">
          {campo('media', 'Media semanal (kcal/día)')}
          {campo('proteina', 'Proteína (g/día)')}
          {campo('alto', 'Día alto: + kcal')}
          {campo('grasa', 'Grasa (g/día)')}
          {campo('bajo', 'Día bajo: − kcal')}
        </div>
        <p className="suave">Los días normales se reparten lo que falta para que la semana mantenga la media. Los carbohidratos completan las kcal.</p>
        <span className="rotulo-campo">Tipo de cada día</span>
        <div className="tipos-dia">
          {semana.map((d) => {
            const valor = tipos[String(d.dia)] ?? '';
            return (
              <label key={d.dia} className="tipo-dia">
                <span><strong>{d.nombre}</strong> <span className="suave">{d.rutina || 'sin rutina'}</span></span>
                <select className="campo" value={valor} onChange={(e) => {
                  const v = e.target.value as TipoDia | '';
                  const { [String(d.dia)]: _fuera, ...resto } = tipos;
                  setTipos(v ? { ...resto, [String(d.dia)]: v } : resto);
                }}>
                  <option value="">Según la rutina ({ETIQUETA_TIPO[d.tipoRutina].toLowerCase()})</option>
                  {TIPOS_DIA.map((x) => <option key={x} value={x}>{ETIQUETA_TIPO[x]}</option>)}
                </select>
              </label>
            );
          })}
        </div>
        <p className="suave">Según la rutina: «Pierna» o «Glúteo» en el nombre → alto; sin ejercicios o «Descanso» → bajo.</p>
        {msg && <p className={msg.ok ? 'ok-texto' : 'error'} role={msg.ok ? 'status' : 'alert'}>{msg.texto}</p>}
        <button type="button" className="principal grande" onClick={() => void guardar()}>Guardar ajustes</button>
      </div>
    </details>
  );
}

function texto(a: Omit<AjustesDieta, 'id'>) {
  return { media: String(a.mediaKcal), alto: String(a.extraAlto), bajo: String(a.menosBajo), proteina: String(a.proteina), grasa: String(a.grasa) };
}

function PesoCorporalTarjeta({ hoy, pesoHoy, media, n }: { hoy: string; pesoHoy: number | null; media: number | null; n: number }) {
  const [kg, setKg] = useState(pesoHoy === null ? '' : String(pesoHoy));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setKg(pesoHoy === null ? '' : String(pesoHoy)); }, [pesoHoy]);
  async function guardar() {
    const v = leer(kg);
    if (v === null) { setError('Escribe tu peso.'); return; }
    try { await guardarPeso(db, hoy, v); setError(null); } catch (e) { setError((e as Error).message); }
  }
  return (
    <article className="tarjeta">
      <h2>Peso corporal</h2>
      <div className="anotar-comida">
        <label>Hoy, en ayunas (kg)<input className="campo" inputMode="decimal" value={kg} placeholder="kg" onChange={(e) => setKg(e.target.value)} /></label>
        <div className="dato-media"><span className="suave">Media 7 días</span><strong>{media === null ? 'Sin registro' : `${media} kg`}</strong>{media !== null && <span className="suave">{n} {n === 1 ? 'día' : 'días'}</span>}</div>
        <button type="button" className="secundario" onClick={() => void guardar()}>{pesoHoy === null ? 'Guardar' : 'Cambiar'}</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="suave">La media servirá para comparar la fuerza en relación con tu peso.</p>
    </article>
  );
}
