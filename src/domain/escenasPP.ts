import {
  FUERA, mezcla, mezcla3, pieGirado, pieRodado, talonDespegado, type Cuadro, type PiernaEscena, type Superficie, type V3,
} from './primeraPersona';

/**
 * Escenas en primera persona: qué verías desde tus ojos en cada ejercicio y cómo cambia con la colocación elegida.
 * `k` va de 0 (posición inicial) a 1 (final), igual que las figuras laterales.
 */

export type EscenaId = 'prensa' | 'prensa-una' | 'dividida' | 'sentadilla' | 'hipthrust' | 'unipodal' | 'gemelos';

export interface ErrorPP {
  id: string;
  titulo: string;
  /** Qué ves desde tus ojos cuando pasa. */
  que: string;
  correccion: string;
}

export interface OpcionesCuadro { enfoque: string; error: string | null; ejercicioId: string }

export interface EscenaPP {
  id: EscenaId;
  titulo: string;
  fases: [string, string];
  /** Lo que deberías ver (✓). */
  queVer: string[];
  errores: ErrorPP[];
  /** Enfoques que sabe dibujar. */
  enfoques: string[];
  cuadro: (k: number, o: OpcionesCuadro) => Cuadro;
}

const VALGO = 7;
const V = (x: number, y: number, z: number): V3 => [x, y, z];
const sum = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const lado = (i: 0 | 1) => FUERA[i][0];

/** Suelo con baldosas de 30 cm. */
function suelo(x: [number, number], y: [number, number]): Superficie {
  const lineas: Superficie['lineas'] = [];
  for (let xi = Math.ceil(x[0] / 30) * 30; xi <= x[1]; xi += 30) lineas.push({ de: V(xi, y[0], 0), a: V(xi, y[1], 0), clase: 'textura' });
  for (let yi = Math.ceil(y[0] / 30) * 30; yi <= y[1]; yi += 30) lineas.push({ de: V(x[0], yi, 0), a: V(x[1], yi, 0), clase: 'textura' });
  return { clase: 'suelo', puntos: [V(x[0], y[0], 0), V(x[1], y[0], 0), V(x[1], y[1], 0), V(x[0], y[1], 0)], lineas };
}

// ---------- Prensa ----------

/** Centro del pie sobre la plataforma (z, a lo largo de la plataforma hacia la cabeza), separación y giro de las puntas. */
const PIES_PRENSA: Record<string, { x: number; z: number; giro: number }> = {
  medio: { x: 12, z: 8, giro: 12 },
  altos: { x: 12, z: 23, giro: 12 },
  bajos: { x: 12, z: -9, giro: 8 },
  ancho: { x: 23, z: 9, giro: 30 },
  estrecho: { x: 6.5, z: 8, giro: 4 },
};
const PLATAFORMA = { x: 36, abajo: -26, arriba: 40 } as const;

function plataforma(D: number): Superficie {
  const y = D + 0.4;
  const { x, abajo, arriba } = PLATAFORMA;
  const lineas: Superficie['lineas'] = [];
  for (let z = abajo + 3; z < arriba; z += 5) lineas.push({ de: V(-x + 2, y, z), a: V(x - 2, y, z), clase: 'textura' });
  lineas.push({ de: V(0, y, abajo + 1), a: V(0, y, arriba - 1) });
  for (const z of [-2, 17]) lineas.push({ de: V(-x + 1, y, z), a: V(x - 1, y, z) });
  return {
    clase: 'plataforma',
    puntos: [V(-x, y, abajo), V(x, y, abajo), V(x, y, arriba), V(-x, y, arriba)],
    lineas,
    rotulos: [{ en: V(x + 9, y, 29), texto: 'Alto' }, { en: V(x + 9, y, 7), texto: 'Medio' }, { en: V(x + 9, y, -14), texto: 'Bajo' }],
  };
}

/** La cadera queda por debajo del centro de la plataforma, como en una prensa a 45°. */
const CADERA_Z = -22;
/** Distancia cadera–tobillo abajo (rodilla a unos 85° con los pies al centro) y arriba (≈160°, sin bloquear). */
const L_ABAJO = 61;
const L_ARRIBA = 87;

function cuadroPrensa(k: number, o: OpcionesCuadro, unaPierna: boolean): Cuadro {
  const p = PIES_PRENSA[o.enfoque] ?? PIES_PRENSA.medio;
  const x = unaPierna ? 9 : p.x;
  // El tobillo queda 5 cm por encima del talón a lo largo de la plataforma y 7 cm por delante de ella.
  const dz = p.z - 5 - CADERA_Z;
  const dx = x - 9;
  const fondo = (L: number) => 7 + Math.sqrt(Math.max(0, L * L - dx * dx - dz * dz));
  // Abajo el carro llega al mismo sitio con cualquier colocación (así se ve cuánto se dobla la rodilla en cada una);
  // arriba se detiene antes de bloquear.
  const abajo = 7 + Math.sqrt(L_ABAJO ** 2 - 25);
  const D = mezcla(abajo, Math.max(abajo + 10, fondo(L_ARRIBA)), k);
  const piernas: PiernaEscena[] = ([0, 1] as const).filter((i) => !unaPierna || i === 0).map((i) => {
    let pie = pieGirado(V(lado(i) * x, D, p.z - 10), V(0, 0, 1), V(0, -1, 0), p.giro, i);
    if (o.error === 'talones') pie = talonDespegado(pie, mezcla(28, 12, k));
    return { lado: i, cadera: V(lado(i) * 9, 0, CADERA_Z), pie, flexion: V(0, 0, 1), valgo: o.error === 'valgo' ? VALGO : 0 };
  });
  return {
    camara: { ojo: V(0, -40, 30), mira: V(0, 72, 2), focal: 112 },
    piernas,
    superficies: [plataforma(D)],
  };
}

const ERRORES_PRENSA: ErrorPP[] = [
  {
    id: 'valgo', titulo: 'Rodillas hacia dentro',
    que: 'Las rodillas se cierran hacia la línea media y dejan de apuntar a tus dedos, sobre todo al empezar a empujar.',
    correccion: 'Piensa en llevar las rodillas hacia el 2.º–3.er dedo y reparte la presión en todo el pie. Si no lo logras, baja la carga.',
  },
  {
    id: 'talones', titulo: 'Talones despegados',
    que: 'Abajo, los talones se separan de la plataforma y empujas con la punta del pie.',
    correccion: 'Sube un poco los pies o baja menos: empuja con el pie entero, notando el talón.',
  },
];

// ---------- Sentadilla dividida y búlgara ----------

/** Cadera (y, z) arriba y abajo e inclinación del tronco (°). El largo del paso se nota en dónde queda la cadera. */
const DIVIDIDA: Record<string, { arriba: [number, number]; abajo: [number, number]; incl: [number, number] }> = {
  cuadriceps: { arriba: [-6, 86], abajo: [-19, 52], incl: [5, 9] },
  equilibrado: { arriba: [-15, 84], abajo: [-28, 49], incl: [8, 20] },
  gluteo: { arriba: [-25, 80], abajo: [-40, 46], incl: [16, 38] },
};

/** Ojos a partir de la cadera y la inclinación del tronco (°, 0 = vertical): la cabeza va delante de la columna. */
function ojos(cadera: V3, incl: number): V3 {
  const r = (incl * Math.PI) / 180;
  return [cadera[0], cadera[1] + Math.sin(r) * 62 + Math.cos(r) * 9, cadera[2] + Math.cos(r) * 62 - Math.sin(r) * 9];
}

function cuadroDividida(k: number, o: OpcionesCuadro): Cuadro {
  const p = DIVIDIDA[o.enfoque] ?? DIVIDIDA.equilibrado;
  const y = mezcla(p.arriba[0], p.abajo[0], k);
  const z = mezcla(p.arriba[1], p.abajo[1], k);
  const incl = mezcla(p.incl[0], p.incl[1], k);
  let delante = pieGirado(V(10, 0, 0), V(0, 1, 0), V(0, 0, 1), 8, 0);
  if (o.error === 'talones') delante = talonDespegado(delante, mezcla(4, 20, k));
  const cad = (i: 0 | 1) => V(lado(i) * 9, y, z);
  return {
    camara: { ojo: ojos(V(0, y, z), incl), mira: V(0, 14, 2), focal: 112 },
    // La pierna de atrás queda detrás y debajo de la mirada: no se dibuja.
    piernas: [{ lado: 0, cadera: cad(0), pie: delante, flexion: V(0, 1, 0), valgo: o.error === 'valgo' ? VALGO : 0 }],
    superficies: [suelo([-70, 70], [-60, 80])],
  };
}

const ERRORES_DIVIDIDA: ErrorPP[] = [
  {
    id: 'valgo', titulo: 'Rodilla hacia dentro',
    que: 'La rodilla de delante se cierra hacia el otro pie y tapa el dedo gordo en vez del 2.º–3.er dedo.',
    correccion: 'Separa los pies a lo ancho (como sobre dos rieles), apoya el trípode del pie y lleva la rodilla hacia el 2.º–3.er dedo.',
  },
  {
    id: 'talones', titulo: 'Talón delantero despegado',
    que: 'Al bajar, el talón de delante se levanta y el peso se va a la punta.',
    correccion: 'Alarga un poco el paso y deja que el peso caiga entre el talón y la mitad del pie.',
  },
];

// ---------- Sentadilla ----------

const PIES_SENTADILLA: Record<string, { x: number; giro: number; abajo: [number, number]; incl: number }> = {
  caderas: { x: 13, giro: 16, abajo: [-25, 51], incl: 26 },
  sumo: { x: 26, giro: 36, abajo: [-16, 50], incl: 14 },
  estrecha: { x: 7, giro: 6, abajo: [-24, 56], incl: 24 },
  talones: { x: 11, giro: 14, abajo: [-12, 50], incl: 12 },
};

function cuadroSentadilla(k: number, o: OpcionesCuadro): Cuadro {
  const p = PIES_SENTADILLA[o.enfoque] ?? PIES_SENTADILLA.caderas;
  const erguido = o.ejercicioId === 'ej-sentadilla-goblet' || o.ejercicioId === 'ej-sentadilla-smith' ? 0.7 : 1;
  const y = mezcla(-4, p.abajo[0], k);
  const z = mezcla(90, p.abajo[1], k);
  const incl = mezcla(5, p.incl * erguido, k);
  const piernas: PiernaEscena[] = ([0, 1] as const).map((i) => {
    let pie = pieGirado(V(lado(i) * p.x, 0, 0), V(0, 1, 0), V(0, 0, 1), p.giro, i);
    // Con talones elevados el pie va sobre una cuña (≈10°): no es un error, es la variante.
    if (o.enfoque === 'talones') pie = talonDespegado(pie, 10);
    else if (o.error === 'talones') pie = talonDespegado(pie, mezcla(2, 18, k));
    return { lado: i, cadera: V(lado(i) * 9, y, z), pie, flexion: V(0, 1, 0), valgo: o.error === 'valgo' ? VALGO : 0 };
  });
  return {
    camara: { ojo: ojos(V(0, y, z), incl), mira: V(0, 12, 4), focal: 108 },
    piernas,
    superficies: [suelo([-80, 80], [-60, 80])],
  };
}

const ERRORES_SENTADILLA: ErrorPP[] = [
  {
    id: 'valgo', titulo: 'Rodillas hacia dentro',
    que: 'Al bajar o al empezar a subir, las rodillas se juntan y apuntan por dentro de los pies.',
    correccion: 'Abre el suelo con los pies (como si lo separaras) sin levantar el dedo gordo, y lleva las rodillas hacia las puntas. Baja la carga si hace falta.',
  },
  {
    id: 'talones', titulo: 'Talones despegados',
    que: 'Abajo los talones se levantan: el peso se va a las puntas y la rodilla se adelanta de golpe.',
    correccion: 'Baja menos, ensancha un poco la base o pon una cuña baja bajo los talones; trabaja la movilidad de tobillo.',
  },
];

// ---------- Hip thrust ----------

const PIES_HT: Record<string, number> = { estandar: 32, cerca: 21, lejos: 44 };

function cuadroHipThrust(k: number, o: OpcionesCuadro): Cuadro {
  const yPie = PIES_HT[o.enfoque] ?? PIES_HT.estandar;
  const unaPierna = o.ejercicioId === 'ej-hip-thrust-unilateral';
  // A una pierna, la libre va recogida delante de ti y taparía la vista: no se dibuja.
  const piernas: PiernaEscena[] = ([0, 1] as const).filter((i) => !unaPierna || i === 0).map((i) => {
    const cadera = mezcla3(V(lado(i) * 9, -16, 16), V(lado(i) * 9, -8, 49), k);
    return {
      lado: i, cadera, pie: pieGirado(V(lado(i) * (unaPierna ? 9 : 12), yPie, 0), V(0, 1, 0), V(0, 0, 1), 10, i),
      flexion: V(0, 0.2, 1), valgo: o.error === 'valgo' ? VALGO : 0,
    };
  });
  const ojo = mezcla3(V(0, -64, 60), V(0, -64, 70), k);
  const mira = o.error === 'cabeza'
    ? mezcla3(V(0, -20, 140), V(0, -30, 170), k)
    : mezcla3(V(0, 26, 18), V(0, 30, 40), k);
  return {
    camara: { ojo, mira, focal: 100 }, piernas, superficies: [suelo([-90, 90], [-20, 110])],
    textos: o.error === 'cabeza' ? [{ en: mezcla3(V(0, -20, 140), V(0, -30, 170), k), texto: 'Techo' }] : undefined,
  };
}

const ERRORES_HT: ErrorPP[] = [
  {
    id: 'valgo', titulo: 'Rodillas hacia dentro',
    que: 'Arriba, las rodillas se juntan y dejan de quedar sobre los pies.',
    correccion: 'Empuja las rodillas un poco hacia fuera, hacia las puntas, como contra una banda; reparte el peso entre talón y dedo gordo.',
  },
  {
    id: 'cabeza', titulo: 'Cabeza hacia atrás',
    que: 'Miras al techo en vez de a tus rodillas: casi seguro estás arqueando la zona lumbar en lugar de extender la cadera.',
    correccion: 'Mentón recogido y mirada al frente, hacia las rodillas; la cabeza acompaña al tronco. Termina el movimiento con el glúteo, con las costillas abajo.',
  },
];

// ---------- Subida al cajón, step-down y sentadilla a una pierna ----------

/** Pie de apoyo sobre el cajón; el tronco y la cadera, según el enfoque (rodilla delante o cadera atrás). */
const UNIPODAL: Record<string, keyof typeof DIVIDIDA> = { rodilla: 'cuadriceps', cadera: 'gluteo' };

function cuadroUnipodal(k: number, o: OpcionesCuadro): Cuadro {
  const base = cuadroDividida(k, { ...o, enfoque: UNIPODAL[o.enfoque] ?? 'cuadriceps' });
  const cajon: Superficie = {
    clase: 'plataforma', puntos: [V(-22, -24, 0), V(40, -24, 0), V(40, 40, 0), V(-22, 40, 0)],
    lineas: [{ de: V(-22, -24, 0), a: V(40, -24, 0) }],
  };
  return { ...base, superficies: [{ ...suelo([-90, 90], [-60, 90]), puntos: suelo([-90, 90], [-60, 90]).puntos.map((q) => V(q[0], q[1], -40)), lineas: [] }, cajon] };
}

// ---------- Elevación de talones ----------

const GEMELOS: Record<string, number> = { neutras: 4, dentro: -16, fuera: 24 };

function cuadroGemelos(k: number, o: OpcionesCuadro): Cuadro {
  const giro = GEMELOS[o.enfoque] ?? GEMELOS.neutras;
  const una = o.ejercicioId === 'ej-gemelos-unilateral';
  const piernas: PiernaEscena[] = ([0, 1] as const).filter((i) => !una || i === 0).map((i) => {
    // La base de los dedos sobre el borde del escalón; abajo el talón baja del borde, arriba sube.
    let pie = pieGirado(V(lado(i) * (una ? 9 : 11), -3, 0), V(0, 1, 0), V(0, 0, 1), giro, i);
    pie = talonDespegado(pie, mezcla(-14, 34, k));
    if (o.error === 'supinacion') pie = pieRodado(pie, i, 16 * k);
    const tob = sum(sum(pie.talon, [pie.dir[0] * 5, pie.dir[1] * 5, pie.dir[2] * 5]), [pie.arriba[0] * 7, pie.arriba[1] * 7, pie.arriba[2] * 7]);
    return { lado: i, cadera: V(lado(i) * 9, tob[1] - 3, tob[2] + 86), pie, flexion: V(0, 1, 0) };
  });
  const z = piernas[0].cadera[2];
  const escalon: Superficie = { clase: 'plataforma', puntos: [V(-50, 13, 0), V(50, 13, 0), V(50, 60, 0), V(-50, 60, 0)], lineas: [{ de: V(-50, 13, 0), a: V(50, 13, 0) }] };
  const piso = { ...suelo([-90, 90], [-60, 90]), lineas: [] };
  return {
    // Te asomas un poco para verte los pies: la cabeza va algo por delante.
    camara: { ojo: ojos(V(0, -3, z), 14), mira: V(0, 36, 0), focal: 150 },
    piernas,
    superficies: [{ ...piso, puntos: piso.puntos.map((q) => V(q[0], q[1], -20)) }, escalon],
  };
}

// ---------- Catálogo ----------

export const ESCENAS: Record<EscenaId, EscenaPP> = {
  prensa: {
    id: 'prensa', titulo: 'Desde el asiento: tus pies en la plataforma',
    fases: ['Abajo: rodillas hacia el pecho, pelvis apoyada', 'Arriba: piernas casi estiradas, sin bloquear'],
    queVer: ['Cada rodilla apunta a su 2.º–3.er dedo (línea verde)', 'Pies enteros apoyados, talones incluidos', 'Las dos rodillas bajan a la vez y por igual'],
    errores: ERRORES_PRENSA, enfoques: Object.keys(PIES_PRENSA),
    cuadro: (k, o) => cuadroPrensa(k, o, false),
  },
  'prensa-una': {
    id: 'prensa-una', titulo: 'Desde el asiento: un pie en la plataforma',
    fases: ['Abajo: rodilla hacia el pecho, pelvis apoyada', 'Arriba: pierna casi estirada, sin bloquear'],
    queVer: ['La rodilla apunta al 2.º–3.er dedo (línea verde)', 'Pie entero apoyado, en línea con tu cadera', 'La pelvis no gira hacia el lado libre'],
    errores: ERRORES_PRENSA, enfoques: ['medio', 'altos', 'bajos'],
    cuadro: (k, o) => cuadroPrensa(k, o, true),
  },
  dividida: {
    id: 'dividida', titulo: 'Si bajas la mirada: tu pie de delante',
    fases: ['Arriba: peso sobre la pierna de delante', 'Abajo: bajas en vertical'],
    queVer: ['La rodilla va hacia el 2.º–3.er dedo, no hacia dentro', 'El talón de delante sigue apoyado', 'Con paso corto, la rodilla tapa los dedos; con paso largo, los ves por delante'],
    errores: ERRORES_DIVIDIDA, enfoques: Object.keys(DIVIDIDA),
    cuadro: cuadroDividida,
  },
  sentadilla: {
    id: 'sentadilla', titulo: 'Si bajas la mirada: tus pies',
    fases: ['De pie, peso en el medio del pie', 'Abajo: cadera atrás y abajo'],
    queVer: ['Rodillas hacia las puntas, las dos por igual', 'Talones apoyados durante todo el recorrido', 'Mira solo para comprobar: al entrenar, la vista va al frente o 2 m por delante'],
    errores: ERRORES_SENTADILLA, enfoques: Object.keys(PIES_SENTADILLA),
    cuadro: cuadroSentadilla,
  },
  unipodal: {
    id: 'unipodal', titulo: 'Si bajas la mirada: tu pie de apoyo',
    fases: ['Arriba: de pie sobre una pierna', 'Abajo: bajas controlando la rodilla'],
    queVer: ['La rodilla va hacia el 2.º–3.er dedo, no hacia dentro', 'Todo el pie apoyado en el cajón', 'La pelvis no cae hacia el lado libre'],
    errores: ERRORES_DIVIDIDA.map((e) => (e.id === 'talones' ? { ...e, titulo: 'Talón despegado', correccion: 'Apoya el pie entero en el cajón y lleva la cadera algo más atrás.' } : e)),
    enfoques: Object.keys(UNIPODAL),
    cuadro: cuadroUnipodal,
  },
  gemelos: {
    id: 'gemelos', titulo: 'Si bajas la mirada: tus pies en el escalón',
    fases: ['Abajo: talones por debajo del escalón', 'Arriba: sube sobre la base de los dedos'],
    queVer: ['Sube sobre la base del dedo gordo, sin que el tobillo se vaya hacia fuera', 'Las rodillas siguen a los pies', 'Recorrido completo: baja el talón y pausa arriba'],
    errores: [{
      id: 'supinacion', titulo: 'Tobillo hacia fuera',
      que: 'Al subir, el peso se va al borde externo del pie y el tobillo se tuerce hacia fuera.',
      correccion: 'Empuja con la base del dedo gordo y mantén el tobillo alineado con el 2.º dedo; baja la carga si hace falta.',
    }],
    enfoques: Object.keys(GEMELOS),
    cuadro: cuadroGemelos,
  },
  hipthrust: {
    id: 'hipthrust', titulo: 'Desde el banco: lo que ves al subir',
    fases: ['Abajo: cadera cerca del suelo', 'Arriba: cadera extendida, tronco y muslos en línea'],
    queVer: ['Arriba ves tus rodillas y el frente, no el techo', 'Rodillas sobre los pies, al ancho de las caderas', 'La cabeza acompaña al tronco (mentón recogido)'],
    errores: ERRORES_HT, enfoques: Object.keys(PIES_HT),
    cuadro: cuadroHipThrust,
  },
};
