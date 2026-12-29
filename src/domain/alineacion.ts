import type { Prop } from './ejecucion';
import { calcular, enColumna, mezclar, pie, type Esqueleto, type Pose, type Vec } from './figura';
import { validarTrazabilidad } from './trazabilidad';
import type { Trazabilidad } from './types';

/**
 * Guías de técnica: cómo se ve la alineación correcta de las articulaciones y los errores más comunes, sobre todo los
 * que cargan de más una zona. Cada vista (lateral, frontal, desde arriba, de los pies sobre la plataforma) tiene una
 * ejecución correcta y varios errores; todas se miden con las mismas «marcas» (ángulos, desvíos, niveles…), que salen
 * en verde ✓ cuando se cumplen y en rojo ✗ cuando no. Las cifras son referencias orientativas de entrenamiento,
 * pendientes de validación profesional, no umbrales clínicos.
 */

// ---------- Poses de las vistas que no son el muñeco ----------

/** Vista desde arriba de quien está tumbada en el banco, con la cabeza hacia arriba: solo cuenta cuánto se abren los codos. */
export interface PoseSuperior {
  /** Ángulo entre el brazo y el tronco, en grados: 0 = pegado al cuerpo, 90 = perpendicular al tronco. */
  abd: number;
}

export interface PiePlataforma {
  /** Centro del pie sobre la plataforma (cm): x hacia la derecha, y hacia arriba. */
  x: number;
  y: number;
  /** Giro de la punta hacia fuera, en grados (0 = la punta mira hacia arriba). */
  r: number;
}

/** Vista de los pies sobre la plataforma de la prensa, desde los pies, con las rodillas y las caderas tal como se proyectan. */
export interface PosePlataforma {
  /** El primero es el de la derecha de la imagen (x > 0). */
  pies: [PiePlataforma, PiePlataforma];
  rodillas: [Vec, Vec];
  caderas: [Vec, Vec];
}

export const LARGO_PIE = 22;
const MEDIO_PIE = LARGO_PIE / 2;

// ---------- Puntos con nombre ----------

export type Puntos = Record<string, Vec>;

export interface Medicion {
  puntos: Puntos;
  /** Curvatura del tronco (grados), para la marca de columna. */
  curva: number;
  esqueleto?: Esqueleto;
}

const medio = (a: Vec, b: Vec): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Los puntos del muñeco por nombre: `rodilla.0`, `tobillo.1`, `cadera`, `columna`… (0 = cercano o derecho, 1 = el otro). */
export function puntosDeEsqueleto(e: Esqueleto): Puntos {
  const p: Puntos = {
    cadera: medio(e.cadera[0], e.cadera[1]),
    hombro: e.base,
    cuello: e.cuello,
    cabeza: e.cabeza,
    columna: enColumna(e, 0.5),
  };
  for (const i of [0, 1] as const) {
    const f = pie(e, i);
    p[`cadera.${i}`] = e.cadera[i];
    p[`hombro.${i}`] = e.hombro[i];
    p[`rodilla.${i}`] = e.piernas[i].articulacion;
    p[`tobillo.${i}`] = e.piernas[i].extremo;
    p[`codo.${i}`] = e.brazos[i].articulacion;
    p[`mano.${i}`] = e.brazos[i].extremo;
    p[`talon.${i}`] = f.talon;
    p[`punta.${i}`] = f.punta;
    // De frente: la base de los dedos bajo el tobillo, para ver si el pie se tuerce.
    if (e.vista === 'frontal') p[`dedos.${i}`] = [e.piernas[i].extremo[0] + (i === 0 ? 1 : -1) * (e.abre?.[i] ?? 0) * ((e.empeine?.[i] ?? 8) < 0 ? -1 : 1), e.piernas[i].extremo[1] - (e.empeine?.[i] ?? 8)];
  }
  return p;
}

const LARGO_BRAZO = 28;
const MITAD_HOMBROS = 14;
const LARGO_TRONCO = 56;

/** Vista desde arriba: hombros a ±14 cm del eje y cadera 56 cm más abajo. */
export function puntosSuperior(pose: PoseSuperior): Puntos {
  const a = (pose.abd * Math.PI) / 180;
  const p: Puntos = { cabeza: [0, 18], hombro: [0, 0], cadera: [0, -LARGO_TRONCO] };
  for (const [i, lado] of [[0, 1], [1, -1]] as const) {
    const hombro: Vec = [lado * MITAD_HOMBROS, 0];
    const codo: Vec = [hombro[0] + lado * LARGO_BRAZO * Math.sin(a), -LARGO_BRAZO * Math.cos(a)];
    p[`hombro.${i}`] = hombro;
    p[`codo.${i}`] = codo;
    // Con el antebrazo vertical la muñeca queda justo sobre el codo y, desde arriba, se ve en el mismo punto.
    p[`mano.${i}`] = codo;
    // Un punto bajo el hombro, en la dirección del tronco: la referencia de la que se mide cuánto se abre el brazo.
    p[`abajo.${i}`] = [hombro[0], -LARGO_TRONCO];
  }
  return p;
}

/** Giro de la punta hacia fuera: el pie derecho (i = 0) la lleva a +x y el izquierdo a −x. */
function direccionPie(i: number, r: number): Vec {
  const a = (r * Math.PI) / 180;
  return [(i === 0 ? 1 : -1) * Math.sin(a), Math.cos(a)];
}

export function puntosPlataforma(pose: PosePlataforma): Puntos {
  const p: Puntos = {};
  for (const i of [0, 1] as const) {
    const f = pose.pies[i];
    const d = direccionPie(i, f.r);
    p[`pie.${i}`] = [f.x, f.y];
    p[`dedo.${i}`] = [f.x + d[0] * MEDIO_PIE, f.y + d[1] * MEDIO_PIE];
    p[`talon.${i}`] = [f.x - d[0] * MEDIO_PIE, f.y - d[1] * MEDIO_PIE];
    p[`arriba.${i}`] = [f.x - d[0] * MEDIO_PIE, f.y - d[1] * MEDIO_PIE + LARGO_PIE];
    p[`rodilla.${i}`] = pose.rodillas[i];
    p[`cadera.${i}`] = pose.caderas[i];
  }
  return p;
}

// ---------- Marcas ----------

/**
 * Las marcas solo se miden en un tramo del movimiento (de 0 = posición inicial a 1 = final); por defecto, en todo.
 * `d` desplaza la insignia numerada (en cm) para que no tape el dibujo.
 */
type Tramo = { k?: [number, number]; d?: Vec };

export type Marca = Tramo & (
  /** Ángulo en `vertice` entre las direcciones a `a` y a `b`, en grados (0–180). */
  | { t: 'angulo'; vertice: string; a: string; b: string; rango: [number, number]; texto: string }
  /** Cuánto se aparta `a` de `de` en horizontal (eje x) o en vertical (eje y), en cm. */
  | { t: 'desvio'; de: string; a: string; eje?: 'x' | 'y'; tol: number; texto: string }
  /** Ángulo del segmento `de`→`a` respecto de la vertical (0 = vertical hacia arriba, 90 = horizontal). */
  | { t: 'inclinacion'; de: string; a: string; rango: [number, number]; texto: string }
  /** Cuánto se aparta de la horizontal el segmento `de`→`a`, en grados (pelvis o hombros nivelados). */
  | { t: 'nivel'; de: string; a: string; tol: number; texto: string }
  /** Distancia entre dos puntos, en cm (por ejemplo, el eje de la máquina y la rodilla). */
  | { t: 'coincide'; a: string; b: string; tol: number; texto: string }
  /** Cuánto se curva la columna (en cualquier sentido), en grados. */
  | { t: 'columna'; max: number; texto: string }
  /** Cuánto se separan del paralelo los segmentos `de`→`a` y `con`→`hasta`, en grados (0 = paralelos). */
  | { t: 'paralelo'; de: string; a: string; con: string; hasta: string; tol: number; texto: string }
);

export interface Lectura {
  /** Dentro del rango de referencia. */
  ok: boolean;
  valor: number;
  unidad: '°' | 'cm';
  /** Si la marca se mide en este punto del movimiento. */
  activa: boolean;
}

const aGrados = (r: number) => (r * 180) / Math.PI;

function punto(med: Medicion, nombre: string): Vec {
  const v = med.puntos[nombre];
  if (!v) throw new Error(`Punto desconocido: ${nombre}`);
  return v;
}

export const enTramo = (m: Marca, k: number): boolean => !m.k || (k >= m.k[0] - 1e-9 && k <= m.k[1] + 1e-9);

export function leer(m: Marca, med: Medicion, k: number): Lectura {
  const activa = enTramo(m, k);
  let valor: number;
  let ok: boolean;
  let unidad: '°' | 'cm' = '°';
  switch (m.t) {
    case 'angulo': {
      const v = punto(med, m.vertice);
      const a = punto(med, m.a);
      const b = punto(med, m.b);
      const ux = a[0] - v[0], uy = a[1] - v[1];
      const wx = b[0] - v[0], wy = b[1] - v[1];
      const c = (ux * wx + uy * wy) / ((Math.hypot(ux, uy) * Math.hypot(wx, wy)) || 1);
      valor = aGrados(Math.acos(Math.min(1, Math.max(-1, c))));
      ok = valor >= m.rango[0] && valor <= m.rango[1];
      break;
    }
    case 'desvio': {
      const eje = m.eje === 'y' ? 1 : 0;
      valor = Math.abs(punto(med, m.a)[eje] - punto(med, m.de)[eje]);
      ok = valor <= m.tol;
      unidad = 'cm';
      break;
    }
    case 'inclinacion': {
      const d = punto(med, m.de);
      const a = punto(med, m.a);
      const dx = a[0] - d[0], dy = a[1] - d[1];
      valor = aGrados(Math.acos(Math.min(1, Math.max(-1, dy / (Math.hypot(dx, dy) || 1)))));
      ok = valor >= m.rango[0] && valor <= m.rango[1];
      break;
    }
    case 'nivel': {
      const d = punto(med, m.de);
      const a = punto(med, m.a);
      valor = aGrados(Math.atan2(Math.abs(a[1] - d[1]), Math.abs(a[0] - d[0])));
      ok = valor <= m.tol;
      break;
    }
    case 'coincide': {
      const a = punto(med, m.a);
      const b = punto(med, m.b);
      valor = Math.hypot(a[0] - b[0], a[1] - b[1]);
      ok = valor <= m.tol;
      unidad = 'cm';
      break;
    }
    case 'columna':
      valor = Math.abs(med.curva);
      ok = valor <= m.max;
      break;
    case 'paralelo': {
      const a1 = punto(med, m.de), a2 = punto(med, m.a);
      const b1 = punto(med, m.con), b2 = punto(med, m.hasta);
      const g1 = Math.atan2(a2[1] - a1[1], a2[0] - a1[0]);
      const g2 = Math.atan2(b2[1] - b1[1], b2[0] - b1[0]);
      let d = Math.abs(aGrados(g1 - g2)) % 360;
      if (d > 180) d = 360 - d;
      valor = d;
      ok = valor <= m.tol;
      break;
    }
  }
  return { ok, valor, unidad, activa };
}

/** El valor de referencia de una marca, para leerlo junto al valor medido: «45–75°», «≤ 5 cm». */
export function objetivoTexto(m: Marca): string {
  switch (m.t) {
    case 'angulo':
    case 'inclinacion':
      return m.rango[0] <= 0 ? `≤ ${m.rango[1]}°` : m.rango[1] >= 180 ? `≥ ${m.rango[0]}°` : `${m.rango[0]}–${m.rango[1]}°`;
    case 'desvio':
    case 'coincide':
      return `≤ ${m.tol} cm`;
    case 'nivel':
    case 'paralelo':
      return `≤ ${m.tol}°`;
    case 'columna':
      return `≤ ${m.max}°`;
  }
}

// ---------- Estados, vistas y guías ----------

/** `riesgo`: puede cargar de más una zona. `eficacia`: resta trabajo útil, sin que se asocie a una carga extra. */
export type Gravedad = 'riesgo' | 'eficacia';

export interface EstadoTecnica<P> {
  /** El primero de cada vista es siempre `correcto`. */
  id: string;
  titulo: string;
  /** Pose al inicio y al final del movimiento; entre las dos se interpola. */
  poses: [P, P];
  /** Qué se ve (en el correcto, qué hay que lograr). */
  que: string;
  /** Solo en los errores: por qué importa, en lenguaje de «puede aumentar la carga sobre…», nunca un diagnóstico. */
  riesgo?: string;
  /** Solo en los errores: cómo corregirlo. */
  correccion?: string;
  /** Solo en los errores: zonas que carga de más (ids del catálogo de zonas). */
  zonas?: string[];
  gravedad?: Gravedad;
  /** Solo en los errores: índices de las marcas que este error incumple (lo comprueban las pruebas). */
  viola?: number[];
}

interface VistaBase<P> {
  id: string;
  titulo: string;
  /** Cómo va el movimiento de la pose inicial a la final. */
  fases: [string, string];
  marcas: Marca[];
  estados: EstadoTecnica<P>[];
  /** Puntos fijos del escenario con nombre (el eje de una máquina, el centro de la plataforma…); los que empiezan por «_» no se dibujan. */
  fijos?: Record<string, Vec>;
  /** No se anima: la pose es una sola. */
  estatica?: boolean;
}

export type VistaTecnica =
  | (VistaBase<Pose> & { tipo: 'lateral' | 'frontal'; props?: Prop[] })
  | (VistaBase<PoseSuperior> & { tipo: 'superior'; /** Persona apoyada en el suelo (flexiones): sin banco ni barra. */ suelo?: boolean })
  | (VistaBase<PosePlataforma> & { tipo: 'plataforma'; plataforma?: { w: number; h: number } });

export interface GuiaTecnica extends Trazabilidad {
  id: string;
  nombre: string;
  /** Ejercicios a los que sirve la guía. */
  ejercicioIds: string[];
  /** Los puntos clave de la técnica correcta, en pocas palabras. */
  claves: string[];
  vistas: VistaTecnica[];
}

/** Los puntos de una vista en un estado y en un momento del movimiento. */
export function medicion(v: VistaTecnica, indiceEstado: number, k: number): Medicion {
  const fijos = v.fijos ?? {};
  switch (v.tipo) {
    case 'lateral':
    case 'frontal': {
      const [p0, p1] = v.estados[indiceEstado].poses;
      const e = calcular(mezclar(p0, p1, k), v.tipo);
      return { puntos: { ...puntosDeEsqueleto(e), ...fijos }, curva: e.curva, esqueleto: e };
    }
    case 'superior': {
      const [p0, p1] = v.estados[indiceEstado].poses;
      return { puntos: { ...puntosSuperior(mezclar(p0, p1, k)), ...fijos }, curva: 0 };
    }
    case 'plataforma': {
      const [p0, p1] = v.estados[indiceEstado].poses;
      return { puntos: { ...puntosPlataforma(mezclar(p0, p1, k)), ...fijos }, curva: 0 };
    }
  }
}

/** Las marcas de una vista leídas en un estado y un momento. */
export function leerVista(v: VistaTecnica, indiceEstado: number, k: number): Lectura[] {
  const med = medicion(v, indiceEstado, k);
  return v.marcas.map((m) => leer(m, med, k));
}

/** Momentos del movimiento en los que se comprueban las marcas al validar. */
export const MUESTRAS_K = [0, 0.25, 0.5, 0.75, 1] as const;

// ---------- Validación ----------

/**
 * Comprueba las guías: trazabilidad, ejercicios y zonas que existen, estados completos, puntos que existen y, sobre todo,
 * que la medición dice lo que el dibujo enseña: la ejecución correcta cumple todas sus marcas y cada error incumple
 * las que declara.
 */
export function validarGuias(guias: GuiaTecnica[], ejercicioIds: Iterable<string>, zonaIds: Iterable<string>): string[] {
  const errores: string[] = [];
  const ejercicios = new Set(ejercicioIds);
  const zonas = new Set(zonaIds);
  const ids = new Set<string>();
  for (const g of guias) {
    const donde = `guía ${g.id}`;
    if (ids.has(g.id)) errores.push(`${donde}: id repetido`);
    ids.add(g.id);
    for (const e of validarTrazabilidad(g as unknown as Record<string, unknown>)) errores.push(`${donde}: ${e}`);
    if (!g.nombre.trim()) errores.push(`${donde}: falta el nombre`);
    if (g.ejercicioIds.length === 0) errores.push(`${donde}: no sirve a ningún ejercicio`);
    for (const id of g.ejercicioIds) if (!ejercicios.has(id)) errores.push(`${donde}: el ejercicio ${id} no existe`);
    if (g.claves.length < 2 || g.claves.some((c) => !c.trim())) errores.push(`${donde}: faltan puntos clave`);
    if (g.vistas.length === 0) errores.push(`${donde}: no tiene vistas`);
    const vistaIds = new Set<string>();
    for (const v of g.vistas) {
      const dv = `${donde}, vista ${v.id}`;
      if (vistaIds.has(v.id)) errores.push(`${dv}: id repetido`);
      vistaIds.add(v.id);
      if (v.estados.length < 2) errores.push(`${dv}: necesita la ejecución correcta y al menos un error`);
      if (v.estados[0]?.id !== 'correcto') errores.push(`${dv}: el primer estado debe ser «correcto»`);
      if (v.marcas.length === 0 || v.marcas.length > 4) errores.push(`${dv}: debe tener de 1 a 4 marcas`);
      const estadoIds = new Set<string>();
      v.estados.forEach((s, i) => {
        const de = `${dv}, estado ${s.id}`;
        if (estadoIds.has(s.id)) errores.push(`${de}: id repetido`);
        estadoIds.add(s.id);
        if (!s.titulo.trim() || !s.que.trim()) errores.push(`${de}: falta título o descripción`);
        const esError = i > 0;
        if (esError) {
          if (!s.riesgo?.trim() || !s.correccion?.trim()) errores.push(`${de}: un error necesita riesgo y corrección`);
          if (!s.gravedad) errores.push(`${de}: falta la gravedad`);
          if (!s.zonas?.length && s.gravedad === 'riesgo') errores.push(`${de}: un error de riesgo debe nombrar las zonas`);
          for (const z of s.zonas ?? []) if (!zonas.has(z)) errores.push(`${de}: la zona ${z} no existe`);
          if (!s.viola?.length) errores.push(`${de}: debe declarar qué marcas incumple`);
          for (const j of s.viola ?? []) if (!Number.isInteger(j) || j < 0 || j >= v.marcas.length) errores.push(`${de}: marca ${j} fuera de rango`);
          if (/\b(tienes|padeces|sufres|diagn[oó]stic)\w*/i.test(`${s.riesgo} ${s.que}`) && !/no (es|son) un diagn/i.test(s.riesgo ?? '')) {
            errores.push(`${de}: el texto de riesgo parece un diagnóstico`);
          }
        } else if (s.riesgo || s.correccion || s.viola) {
          errores.push(`${de}: la ejecución correcta no lleva riesgo, corrección ni marcas incumplidas`);
        }
        // Las poses se calculan, los puntos de las marcas existen y todo es finito.
        const muestras: Lectura[][] = [];
        for (const k of MUESTRAS_K) {
          let lecturas: Lectura[];
          try {
            lecturas = leerVista(v, i, k);
          } catch (err) {
            errores.push(`${de}, k=${k}: ${(err as Error).message}`);
            continue;
          }
          muestras.push(lecturas);
          lecturas.forEach((l, j) => {
            if (!Number.isFinite(l.valor)) errores.push(`${de}, k=${k}: la marca ${j + 1} no da un número`);
          });
          if (!esError) {
            lecturas.forEach((l, j) => {
              if (l.activa && !l.ok) errores.push(`${de}, k=${k}: la ejecución correcta incumple la marca ${j + 1} (${v.marcas[j].texto}): ${l.valor.toFixed(1)}${l.unidad}`);
            });
          }
        }
        // Si alguna marca no se pudo leer ya está avisado arriba: comparar lo que falte solo añadiría ruido.
        if (esError && muestras.length === MUESTRAS_K.length) {
          // Un error incumple las marcas que declara y solo esas: cada ✗ que se ve queda explicado en su texto.
          const incumplidas = new Set<number>();
          for (const lecturas of muestras) lecturas.forEach((l, j) => { if (l.activa && !l.ok) incumplidas.add(j); });
          for (const j of s.viola ?? []) {
            if (!incumplidas.has(j)) errores.push(`${de}: no incumple la marca ${j + 1} (${v.marcas[j]?.texto}) en ningún momento del movimiento`);
          }
          for (const j of incumplidas) {
            if (!(s.viola ?? []).includes(j)) errores.push(`${de}: incumple la marca ${j + 1} (${v.marcas[j].texto}) sin declararlo en «viola»`);
          }
        }
      });
      // Nada por debajo del suelo en los muñecos.
      if (v.tipo === 'lateral' || v.tipo === 'frontal') {
        v.estados.forEach((s) => {
          for (const k of MUESTRAS_K) {
            const e = calcular(mezclar(s.poses[0], s.poses[1], k), v.tipo);
            for (const [x, h] of [...e.piernas.flatMap((q) => [q.articulacion, q.extremo]), ...e.brazos.flatMap((q) => [q.articulacion, q.extremo]), e.cabeza]) {
              if (!Number.isFinite(x) || !Number.isFinite(h)) errores.push(`${dv}, estado ${s.id}, k=${k}: un punto no es finito`);
              else if (h < -4) errores.push(`${dv}, estado ${s.id}, k=${k}: un punto queda bajo el suelo`);
            }
          }
        });
      }
    }
  }
  return errores;
}
