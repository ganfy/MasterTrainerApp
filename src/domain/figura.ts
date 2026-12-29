/**
 * Muñeco articulado en 2D para ilustrar la ejecución de un ejercicio.
 * Coordenadas del mundo: x hacia la derecha, h = altura sobre el suelo (hacia arriba).
 * Ángulos en grados, convención matemática: 0° = derecha, 90° = arriba, -90° = abajo.
 */
export type Vec = [number, number];
export type Vista = 'lateral' | 'frontal';

/** Pierna: o bien se fija el tobillo (cinemática inversa, la rodilla se calcula) o se dan los ángulos. */
export interface Pierna {
  a?: Vec; // tobillo
  d?: 1 | -1; // hacia qué lado se dobla la rodilla (1 = giro antihorario desde la línea cadera→tobillo)
  t?: number; // cadera→rodilla
  s?: number; // rodilla→tobillo
  /** Escorzo del muslo (0–1): con el muslo apuntando hacia quien mira, se ve más corto. Solo con ángulos. */
  z?: number;
  /**
   * Rodilla fijada (con `a`): en vista frontal los huesos se ven acortados por la perspectiva, así que la rodilla se da
   * tal como se proyecta y no se calcula. Los largos dejan de cumplirse a propósito.
   */
  rodilla?: Vec;
  /** Altura del talón sobre el suelo (cm): el pie pivota sobre la punta. Solo con `a`. */
  ta?: number;
  /** Altura de lo que pisa la base de los dedos (un escalón): el pie pivota ahí y el talón puede quedar por debajo. Solo de lado, con `a`. */
  sobre?: number;
  /** Altura de la punta sobre el suelo (cm): el pie pivota sobre el talón (elevación de puntas). Solo con `a`. */
  pu?: number;
  /**
   * Flexión plantar del pie en el aire o arrodillada (grados): 0 = pie perpendicular a la pierna, positivo = punta
   * estirada, negativo = punta hacia la espinilla. Sin darla, 0 en el aire y la punta estirada con la espinilla en el suelo.
   */
  fp?: number;
  /** De frente, cuánto baja la punta del pie desde el tobillo (cm) si se mira desde arriba y se ve el empeine. Sin darlo, 8: solo el alto del pie. Negativo: la punta va hacia arriba. */
  empeine?: number;
  /** De frente, cuánto queda la punta del pie por fuera (+) o por dentro (−) del tobillo (cm): pie girado o tobillo que se tuerce. */
  abre?: number;
}

/** Brazo: mano fija (el codo se calcula) o ángulos hombro→codo y codo→muñeca. */
export interface Brazo {
  m?: Vec;
  e?: 1 | -1;
  u?: number;
  f?: number;
  /** Escorzo del brazo (0–1), como el del muslo. Solo con ángulos. */
  z?: number;
  /** Codo fijado (con `m`), tal como se proyecta; los largos dejan de cumplirse a propósito. */
  codo?: Vec;
  /** Hacia dónde apunta la mano (grados), si no sigue al antebrazo (muñeca flexionada o extendida). */
  mu?: number;
  /** Palma apoyada en una superficie: hacia dónde apuntan los dedos (0 = suelo, 90 = pared de delante). Solo de lado. */
  pa?: number;
  /**
   * Escápula, además de lo que sube sola al levantar el brazo (cm): `es` hacia la oreja (+) o hacia abajo (−);
   * `re` hacia la columna (+, retracción) o hacia fuera y delante (−, protracción).
   */
  es?: number;
  re?: number;
}

export interface Pose {
  /** Posición de la cadera… */
  h?: Vec;
  /** …o del hombro (cuando el hombro está apoyado y manda)… */
  s?: Vec;
  /**
   * …o del tobillo de apoyo (de rodillas o de pie, cuando el cuerpo gira sobre los pies o las rodillas): la cadera se
   * calcula subiendo desde él con los ángulos de la pierna (`P1.s`) y del muslo (`P1.t`). Así, al animar, el apoyo no se
   * mueve y los huesos conservan su largo (con `h` la cadera iría en línea recta y la rodilla se desplazaría).
   */
  apoyo?: Vec;
  /** Ángulo del tronco: cadera→hombro. */
  T: number;
  /** Largo con que se ve el tronco (cm), si se aleja de quien mira: por ejemplo, un cuerpo tumbado visto desde los pies. */
  tronco?: number;
  /** Inclinación extra de la cabeza. */
  c?: number;
  /**
   * Curvatura del tronco en vista lateral, en grados: 0 = columna neutra, positivo = espalda redondeada (flexión),
   * negativo = espalda arqueada (extensión). La cadera y el hombro quedan donde dicen `T` y `h`/`s`.
   */
  R?: number;
  /** Dónde se concentra esa curva, de 0 (junto a la cadera) a 1 (junto al hombro); 0,5 la reparte por igual. */
  Rc?: number;
  /**
   * Inclinación de la pelvis en vista lateral, en grados: positivo = retroversión (pelvis metida: la parte de arriba de
   * la pelvis va hacia atrás y el pubis hacia delante, la zona lumbar se aplana), negativo = anteversión. Gira la pelvis
   * sobre la articulación de la cadera y se reparte por la zona lumbar; no mueve el esqueleto (cadera, hombro, piernas).
   */
  pv?: number;
  /** Pierna cercana (vista lateral) o derecha de la figura (frontal). */
  P1: Pierna;
  P2?: Pierna;
  B1: Brazo;
  B2?: Brazo;
}

export const LARGO = { muslo: 46, pierna: 44, tronco: 56, brazo: 28, antebrazo: 26, cuello: 8, cabeza: 10, tobillo: 8 } as const;
/** Medio ancho entre articulaciones de cadera y de hombro (cm): proporciones de un adulto. */
const ANCHO_CADERA = 9;
const ANCHO_HOMBROS = 17;

/**
 * El pie en cm, con el tobillo como origen y la planta 8 cm más abajo: detrás queda el talón y delante la base de los
 * dedos (donde el pie se dobla al ponerse de puntillas) y la punta. Mide 25 cm, como el de un adulto de esta talla.
 */
export const PIE = { talon: 6, bola: 12, punta: 19, alto: 8 } as const;
/** Largo de la mano abierta y distancia de la muñeca al centro de lo que agarra el puño (cm). */
export const MANO = { largo: 17.3, puno: 6 } as const;

/**
 * Ritmo escapulohumeral: al subir el brazo, unos dos tercios del giro los pone el hombro y un tercio la escápula, que
 * gira hacia arriba (unos 50° de media al subir del todo; McClure y otros, 2001) y lleva consigo la articulación. Los primeros 30° son casi solo del hombro.
 */
const RITMO = { desde: 30, hasta: 180, giro: 50, sube: 4.5, junta: 1.6 } as const;

const rad = (g: number) => (g * Math.PI) / 180;
const dir = (g: number): Vec => [Math.cos(rad(g)), Math.sin(rad(g))];
const suma = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const esc = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];

/** Dos huesos: dado el origen y un objetivo, devuelve la articulación del medio y el extremo alcanzado. */
export function dosHuesos(origen: Vec, objetivo: Vec, l1: number, l2: number, signo: 1 | -1): { medio: Vec; fin: Vec } {
  const vx = objetivo[0] - origen[0];
  const vy = objetivo[1] - origen[1];
  const dist = Math.hypot(vx, vy) || 1e-6;
  const d = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const base = (Math.atan2(vy, vx) * 180) / Math.PI;
  const alfa = (Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180) / Math.PI;
  const medio = suma(origen, esc(dir(base + signo * alfa), l1));
  const fin = suma(origen, esc(dir(base), d));
  return { medio, fin };
}

export interface MiembroCalculado { articulacion: Vec; extremo: Vec }

/** Posición de una escápula respecto de su reposo: giro hacia arriba (grados) y desplazamiento de la articulación (cm). */
export interface Escapula { giro: number; sube: number; junta: number }

export type ModoMano = 'libre' | 'apoyo';

export interface Esqueleto {
  vista: Vista;
  cadera: Vec[]; // una por pierna (lateral: la misma)
  hombro: Vec[];
  /** Centro de los hombros con las escápulas en reposo: donde acaba la columna. */
  base: Vec;
  escapula: Escapula[];
  /** Hacia dónde apunta cada mano (grados) y si se apoya en el suelo. */
  manos: Array<{ dir: number; modo: ModoMano }>;
  cuello: Vec;
  cabeza: Vec;
  piernas: MiembroCalculado[]; // rodilla y tobillo
  brazos: MiembroCalculado[]; // codo y mano
  /** Fondo de lo que se dibuja detrás (miembro lejano en vista lateral). */
  lejano: boolean[];
  /** Curvatura del tronco (grados): 0 = neutra, + redondeada, − arqueada. Solo en vista lateral. */
  curva: number;
  /** Columna como curva cuadrática: cadera, punto de control y hombro. Con curva 0 el punto de control es el medio. */
  columna: [Vec, Vec, Vec];
  /** Inclinación de la pelvis (grados; + retroversión). Solo en vista lateral. */
  pelvis?: number;
  /** Altura del talón (cm) de cada pierna, cuando el pie pivota sobre la punta. */
  taloneAltura: number[];
  /** Altura de lo que pisa la base de los dedos, si no es el suelo. */
  sobre?: Array<number | undefined>;
  /** Altura de la punta (cm) de cada pierna, cuando el pie pivota sobre el talón. */
  puntaAltura?: number[];
  /** Flexión plantar pedida para cada pie (grados), cuando no está plano en el suelo. */
  flexionPlantar?: Array<number | undefined>;
  /** De frente: cuánto baja la punta del pie, si se ve el empeine. */
  empeine?: Array<number | undefined>;
  /** De frente: cuánto queda la punta por fuera o por dentro del tobillo. */
  abre?: number[];
  /** Superficies donde el cuerpo se apoya y se aplasta (bancos, suelo): tramo en x y altura. */
  apoyos?: Array<{ x: readonly [number, number]; h: number }>;
}

/** Cuánto está levantado el brazo (0 = pegado al tronco, 180 = por encima de la cabeza), también si apunta a quien mira. */
export function elevacionBrazo(hombro: Vec, codo: Vec, ejeTronco: Vec): number {
  const abajo = -((codo[0] - hombro[0]) * ejeTronco[0] + (codo[1] - hombro[1]) * ejeTronco[1]) / LARGO.brazo;
  return (Math.acos(Math.min(1, Math.max(-1, abajo))) * 180) / Math.PI;
}

function escapulaDe(elevacion: number, b: Brazo): Escapula {
  const f = Math.min(1, Math.max(0, (elevacion - RITMO.desde) / (RITMO.hasta - RITMO.desde)));
  return { giro: RITMO.giro * f, sube: RITMO.sube * f + (b.es ?? 0), junta: RITMO.junta * f + (b.re ?? 0) };
}

/** La mano sigue al antebrazo, salvo que se pida otra cosa o que la muñeca esté junto al suelo con el brazo encima. */
function manoDe(m: MiembroCalculado, b: Brazo, vista: Vista): { dir: number; modo: ModoMano } {
  const dirBrazo = (Math.atan2(m.extremo[1] - m.articulacion[1], m.extremo[0] - m.articulacion[0]) * 180) / Math.PI;
  if (b.pa !== undefined) return { dir: b.pa, modo: 'apoyo' };
  if (b.mu !== undefined) return { dir: b.mu, modo: 'libre' };
  if (vista === 'lateral' && m.extremo[1] <= 6.5 && dirBrazo < -35 && dirBrazo > -145) return { dir: 0, modo: 'apoyo' };
  return { dir: dirBrazo, modo: 'libre' };
}

function calcPierna(cadera: Vec, p: Pierna): MiembroCalculado {
  if (p.a && p.rodilla) return { articulacion: p.rodilla, extremo: p.a };
  if (p.a) {
    const { medio, fin } = dosHuesos(cadera, p.a, LARGO.muslo, LARGO.pierna, p.d ?? 1);
    return { articulacion: medio, extremo: fin };
  }
  const rodilla = suma(cadera, esc(dir(p.t ?? -90), LARGO.muslo * (p.z ?? 1)));
  return { articulacion: rodilla, extremo: suma(rodilla, esc(dir(p.s ?? -90), LARGO.pierna)) };
}

function calcBrazo(hombro: Vec, b: Brazo): MiembroCalculado {
  if (b.m && b.codo) return { articulacion: b.codo, extremo: b.m };
  if (b.m) {
    const { medio, fin } = dosHuesos(hombro, b.m, LARGO.brazo, LARGO.antebrazo, b.e ?? -1);
    return { articulacion: medio, extremo: fin };
  }
  const z = b.z ?? 1;
  const codo = suma(hombro, esc(dir(b.u ?? -90), LARGO.brazo * z));
  return { articulacion: codo, extremo: suma(codo, esc(dir(b.f ?? -90), LARGO.antebrazo * z)) };
}

export function calcular(pose: Pose, vista: Vista): Esqueleto {
  const eje = dir(pose.T), tronco = pose.tronco ?? LARGO.tronco;
  let cadera: Vec;
  let hombro: Vec;
  if (pose.s) {
    hombro = pose.s;
    cadera = suma(hombro, esc(eje, -tronco));
  } else if (pose.apoyo) {
    const rodilla = suma(pose.apoyo, esc(dir(pose.P1.s ?? -90), -LARGO.pierna));
    cadera = suma(rodilla, esc(dir(pose.P1.t ?? -90), -LARGO.muslo));
    hombro = suma(cadera, esc(eje, tronco));
  } else {
    cadera = pose.h ?? [0, 98];
    hombro = suma(cadera, esc(eje, tronco));
  }
  const frontal = vista === 'frontal';
  const lado = (c: Vec, ang: number, w: number, sig: 1 | -1): Vec => (frontal ? suma(c, esc(dir(ang), w * sig)) : c);
  const caderas: Vec[] = [lado(cadera, pose.T - 90, ANCHO_CADERA, 1), lado(cadera, pose.T - 90, ANCHO_CADERA, -1)];
  const reposo: Vec[] = [lado(hombro, pose.T - 90, ANCHO_HOMBROS, 1), lado(hombro, pose.T - 90, ANCHO_HOMBROS, -1)];
  const cuello = suma(hombro, esc(dir(pose.T + (pose.c ?? 0)), LARGO.cuello));
  const cabeza = suma(cuello, esc(dir(pose.T + (pose.c ?? 0)), LARGO.cabeza));
  const p2 = pose.P2 ?? pose.P1;
  const b2 = pose.B2 ?? pose.B1;
  const curva = frontal ? 0 : pose.R ?? 0;
  // El brazo se coloca con el hombro en reposo, eso dice cuánto gira la escápula y con ella se mueve el hombro.
  const escapula = [pose.B1, b2].map((b, i) => escapulaDe(elevacionBrazo(reposo[i], calcBrazo(reposo[i], b).articulacion, eje), b));
  const hombros = reposo.map((h, i): Vec => {
    const { sube, junta } = escapula[i];
    // De frente «juntar» acerca el hombro al eje; de lado lo lleva hacia atrás, y solo si se pide.
    const otro = esc(dir(pose.T - 90), frontal ? (i === 0 ? -junta : junta) : -((i === 0 ? pose.B1 : b2).re ?? 0));
    return suma(suma(h, esc(eje, sube)), otro);
  });
  const brazos = [calcBrazo(hombros[0], pose.B1), calcBrazo(hombros[1], b2)];
  return {
    vista,
    cadera: caderas,
    hombro: hombros,
    base: hombro,
    escapula,
    manos: [manoDe(brazos[0], pose.B1, vista), manoDe(brazos[1], b2, vista)],
    cuello,
    cabeza,
    piernas: [calcPierna(caderas[0], pose.P1), calcPierna(caderas[1], p2)],
    brazos,
    lejano: frontal ? [false, false] : [false, true],
    curva,
    columna: columnaDe(cadera, hombro, curva, frontal ? 0.5 : pose.Rc ?? 0.5),
    pelvis: frontal ? 0 : pose.pv ?? 0,
    taloneAltura: [pose.P1.ta ?? 0, p2.ta ?? 0],
    sobre: [pose.P1.sobre, p2.sobre],
    puntaAltura: [pose.P1.pu ?? 0, p2.pu ?? 0],
    flexionPlantar: [pose.P1.fp, p2.fp],
    empeine: [pose.P1.empeine, p2.empeine],
    abre: [pose.P1.abre ?? 0, p2.abre ?? 0],
  };
}

/**
 * La columna como arco: el punto de control de la curva cuadrática se aleja de la cuerda cadera→hombro hacia atrás
 * (flexión) o hacia delante (extensión) lo justo para que la flecha del arco sea la de un arco de `curva` grados.
 */
function columnaDe(cadera: Vec, hombro: Vec, curva: number, donde: number): [Vec, Vec, Vec] {
  const cx = hombro[0] - cadera[0];
  const cy = hombro[1] - cadera[1];
  const l = Math.hypot(cx, cy) || 1;
  const flecha = (l / 2) * Math.tan((Math.abs(curva) * Math.PI) / 720);
  // «Hacia atrás» es la izquierda de la dirección cadera→hombro cuando se mira hacia la derecha.
  const lado = Math.sign(curva);
  const nx = -cy / l;
  const ny = cx / l;
  const medio: Vec = [cadera[0] + cx * donde, cadera[1] + cy * donde];
  return [cadera, [medio[0] + nx * 2 * flecha * lado, medio[1] + ny * 2 * flecha * lado], hombro];
}

/** Hasta qué altura del tronco (cm sobre la cadera) gira entera la pelvis y desde cuál ya no gira nada (zona lumbar). */
export const PELVIS_ALTO = 6;
export const LUMBAR_ALTO = 24;

/**
 * Lleva un punto del tronco (ya colocado en el mundo) a la pelvis inclinada: lo gira alrededor de la cadera según su
 * altura `y` en el tronco (cm sobre la cadera en la pose de referencia). La pelvis y lo que cuelga de ella (glúteos)
 * giran entero; la zona lumbar, cada vez menos, y del tórax para arriba nada. Positivo = antihorario mirando a la
 * derecha, que lleva la parte alta de la pelvis hacia atrás (retroversión) en cualquier orientación del cuerpo.
 */
export function conPelvis(e: Pick<Esqueleto, 'pelvis' | 'cadera'>, p: Vec, y: number): Vec {
  const g = e.pelvis ?? 0;
  if (!g) return p;
  const t = Math.min(1, Math.max(0, (LUMBAR_ALTO - y) / (LUMBAR_ALTO - PELVIS_ALTO)));
  const a = rad(g * t * t * (3 - 2 * t));
  if (!a) return p;
  const c = e.cadera[0];
  const dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
}

/** Punto de la columna (0 = cadera, 1 = hombro): sigue la curvatura, a diferencia de `enTronco`. */
export function enColumna(e: Esqueleto, k: number): Vec {
  const [a, c, b] = e.columna;
  const u = 1 - k;
  return [u * u * a[0] + 2 * u * k * c[0] + k * k * b[0], u * u * a[1] + 2 * u * k * c[1] + k * k * b[1]];
}

/** Talón, base de los dedos y punta de cada pie, en el mundo. En vista frontal solo importa dónde apoya cada uno. */
export function pie(e: Esqueleto, i: number): { talon: Vec; punta: Vec; bola: Vec } {
  const tob = e.piernas[i].extremo;
  const rod = e.piernas[i].articulacion;
  if (e.vista === 'frontal') {
    const lado = i === 0 ? 1 : -1;
    return { talon: [tob[0], tob[1] - 0], bola: [tob[0] + 7 * lado, tob[1] - 7], punta: [tob[0] + 11 * lado, tob[1] - 7] };
  }
  /** El pie rígido con la planta girada `g` grados (0 = plana, negativo = punta hacia abajo). */
  const rigido = (g: number) => {
    const f = dir(g);
    const abajo = dir(g - 90);
    const en = (x: number): Vec => suma(suma(tob, esc(f, x)), esc(abajo, PIE.alto));
    return { talon: en(-PIE.talon), bola: en(PIE.bola), punta: en(PIE.punta) };
  };
  const ta = e.taloneAltura[i] ?? 0;
  const sobre = e.sobre?.[i];
  if (ta > 0 || sobre !== undefined) {
    // De puntillas: el pie se dobla por la base de los dedos, que siguen planos en el suelo. La altura del tobillo dice cuánto.
    const l = Math.hypot(PIE.bola, PIE.alto);
    const base = Math.atan2(PIE.alto, PIE.bola);
    const libre = Math.asin(Math.min(1, (tob[1] - (sobre ?? 0)) / l)) - base;
    const giro = sobre === undefined ? Math.max(0, libre) : Math.max(-0.4, libre);
    const r = rigido((-Math.min(giro, rad(58)) * 180) / Math.PI);
    return { ...r, punta: [r.bola[0] + PIE.punta - PIE.bola, r.bola[1]] };
  }
  const pu = e.puntaAltura?.[i] ?? 0;
  // El pie pivota sobre el talón: el talón sigue en el suelo y la punta sube.
  if (pu > 0) return rigido((Math.asin(Math.min(0.9, pu / (PIE.talon + PIE.punta))) * 180) / Math.PI);
  const pierna = (Math.atan2(tob[1] - rod[1], tob[0] - rod[0]) * 180) / Math.PI;
  const fp = e.flexionPlantar?.[i];
  // La espinilla casi horizontal junto al suelo es estar de rodillas: el empeine descansa y la punta mira hacia atrás.
  const tumbada = Math.abs(Math.cos(rad(pierna))) > 0.75;
  if (fp === undefined && tob[1] <= 9 && !tumbada) return rigido(0);
  return rigido(pierna + 90 - (fp ?? (tob[1] <= 9 && Math.cos(rad(pierna)) < 0 ? 78 : 0)));
}

/** Del pie en reposo (cm, tobillo en el origen, punta hacia +x) al mundo, doblando los dedos por su base. */
export function marcoPie(e: Esqueleto, i: number): (p: Vec) => Vec {
  const { talon, bola, punta } = pie(e, i);
  const uni = (a: Vec, b: Vec): Vec => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const f = uni(talon, bola);
  const g = uni(bola, punta);
  const en = (o: Vec, u: Vec, x: number, h: number): Vec => [o[0] + u[0] * x - u[1] * h, o[1] + u[1] * x + u[0] * h];
  return ([x, y]) => {
    const h = y + PIE.alto;
    const a = en(talon, f, x + PIE.talon, h);
    if (x <= PIE.bola - 2) return a;
    const b = en(bola, g, x - PIE.bola, h);
    const t = Math.min(1, (x - PIE.bola + 2) / 4);
    const w = t * t * (3 - 2 * t);
    return [a[0] * (1 - w) + b[0] * w, a[1] * (1 - w) + b[1] * w];
  };
}

/** Centro de lo que se agarra: con el puño cerrado queda en la palma, unos centímetros más allá de la muñeca. */
export function centroMano(e: Esqueleto, i: number): Vec {
  return suma(e.brazos[i].extremo, esc(dir(e.manos[i].dir), MANO.puno));
}

// ---------- Interpolación ----------

const suave = (k: number) => k * k * (3 - 2 * k);

function mezclarValor<T>(a: T, b: T, k: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * k) as T;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mezclarValor(x, b[i], k)) as T;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const r: Record<string, unknown> = {};
    for (const key of Object.keys(a as object)) {
      const va = (a as Record<string, unknown>)[key];
      const vb = (b as Record<string, unknown>)[key];
      r[key] = vb === undefined ? va : mezclarValor(va, vb, k);
    }
    return r as T;
  }
  return a;
}

/** Pose intermedia entre dos poses (k de 0 a 1, con suavizado en los extremos). Vale para cualquier pose de números. */
export function mezclar<T>(p0: T, p1: T, k: number): T {
  return mezclarValor(p0, p1, suave(Math.min(1, Math.max(0, k))));
}

function combinar<T>(ps: T[], ws: number[]): T {
  const a = ps[0];
  if (typeof a === 'number') return (ps as number[]).reduce((s, p, i) => s + (typeof p === 'number' ? p : (a as number)) * ws[i], 0) as T;
  if (Array.isArray(a)) return a.map((_, j) => combinar(ps.map((p) => (p as unknown[])[j]), ws)) as T;
  if (a && typeof a === 'object') {
    const r: Record<string, unknown> = {};
    for (const key of Object.keys(a)) {
      const vs = ps.map((p) => (p as Record<string, unknown> | undefined)?.[key]);
      r[key] = vs.some((v) => v === undefined) ? vs[0] : combinar(vs, ws);
    }
    return r as T;
  }
  return a;
}

/**
 * Pose en el instante `k` de un movimiento de dos poses, o de tres si hay una intermedia (`media`), por la que pasa sin
 * detenerse justo a la mitad.
 */
export function poseEn(m: { poses: [Pose, Pose]; media?: Pose }, k: number): Pose {
  if (!m.media) return mezclar(m.poses[0], m.poses[1], k);
  const t = suave(Math.min(1, Math.max(0, k)));
  return combinar([m.poses[0], m.media, m.poses[1]], [2 * (t - 0.5) * (t - 1), 4 * t * (1 - t), 2 * t * (t - 0.5)]);
}

// ---------- Puntos de interés ----------

export type NombrePunto = 'cadera' | 'hombro' | 'rodilla' | 'tobillo' | 'codo' | 'mano' | 'cuello' | 'cabeza';

/** Puntos del esqueleto por nombre (los pares devuelven los dos lados). */
export function puntos(e: Esqueleto, nombre: NombrePunto): Vec[] {
  switch (nombre) {
    case 'cadera': return e.vista === 'frontal' ? e.cadera : [e.cadera[0]];
    case 'hombro': return e.vista === 'frontal' ? e.hombro : [e.hombro[0]];
    case 'rodilla': return e.piernas.map((p) => p.articulacion);
    case 'tobillo': return e.piernas.map((p) => p.extremo);
    case 'codo': return e.brazos.map((b) => b.articulacion);
    case 'mano': return e.brazos.map((b) => b.extremo);
    case 'cuello': return [e.cuello];
    case 'cabeza': return [e.cabeza];
  }
}

// ---------- Segmentos del cuerpo (para colocar rodillos, almohadillas y marcas) ----------

export type Segmento = 'muslo' | 'pierna' | 'tronco' | 'brazo' | 'antebrazo';

/** Radio del muñeco en cada extremo de un segmento (base, punta), en las mismas unidades del dibujo. */
export const RADIOS: Record<Segmento, [number, number]> = {
  muslo: [6.6, 4.8], pierna: [4.8, 2.8], tronco: [8.5, 7.5], brazo: [3.8, 3], antebrazo: [3, 2.1],
};

/** Base y punta de un segmento. `i`: 0 = miembro cercano (o derecho de la figura en vista frontal), 1 = el otro. */
export function extremosDe(e: Esqueleto, seg: Segmento, i: 0 | 1 = 0): [Vec, Vec] {
  const frontal = e.vista === 'frontal';
  switch (seg) {
    case 'muslo': return [e.cadera[i], e.piernas[i].articulacion];
    case 'pierna': return [e.piernas[i].articulacion, e.piernas[i].extremo];
    case 'brazo': return [frontal ? e.hombro[i] : e.hombro[0], e.brazos[i].articulacion];
    case 'antebrazo': return [e.brazos[i].articulacion, e.brazos[i].extremo];
    case 'tronco': {
      const c = e.cadera;
      return [[(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], e.base];
    }
  }
}

/**
 * Punto a lo largo de un segmento (`k`: 0 = base, 1 = punta), desplazado `lado` hacia el lado izquierdo de la
 * dirección base→punta. En vista frontal, `lado` positivo va hacia afuera en los dos lados del cuerpo.
 */
export function sobreSegmento(e: Esqueleto, seg: Segmento, k: number, lado = 0, i: 0 | 1 = 0): Vec {
  const [a, b] = extremosDe(e, seg, i);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const s = e.vista === 'frontal' && i === 1 ? -1 : 1;
  return [a[0] + dx * k - (dy / l) * lado * s, a[1] + dy * k + (dx / l) * lado * s];
}

/** Dónde apunta una marca: un punto de un segmento del muñeco o un punto fijo del escenario. */
export type Ancla = { seg: Segmento; k: number; lado?: number; i?: 0 | 1 } | { xy: Vec };

export function puntoDeAncla(e: Esqueleto, a: Ancla): Vec {
  return 'xy' in a ? a.xy : sobreSegmento(e, a.seg, a.k, a.lado ?? 0, a.i ?? 0);
}

/** Punto a lo largo del tronco (0 = cadera, 1 = hombro). */
export function enTronco(e: Esqueleto, k: number): Vec {
  const c: Vec = [(e.cadera[0][0] + e.cadera[1][0]) / 2, (e.cadera[0][1] + e.cadera[1][1]) / 2];
  const h = e.base;
  return [c[0] + (h[0] - c[0]) * k, c[1] + (h[1] - c[1]) * k];
}

/** Todos los puntos de una pose (para calcular el encuadre). */
export function todosLosPuntos(e: Esqueleto): Vec[] {
  return [
    ...e.cadera, ...e.hombro, e.cuello, e.cabeza,
    ...e.piernas.flatMap((p) => [p.articulacion, p.extremo]),
    ...e.brazos.flatMap((b, i) => [b.articulacion, b.extremo, suma(b.extremo, esc(dir(e.manos[i].dir), 1.5 * MANO.puno))]),
  ];
}
