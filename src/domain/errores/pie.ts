import { barco, bicho } from '../dibujos/core';
import { ALTO_ESCALON, enPuntas, puenteUna } from '../dibujos/pierna';
import type { Pose, Vec } from '../figura';
import type { EstructuraRX, TestRX } from '../testsRX';
import { BIEN, FACETAS, LUMBAR, MAL, deRX, type ErrorRX, type PorAgarre } from './tipos';

/** Pie, tobillo y puente: los tests del plan y sus ejercicios. */
const suave = (k: number) => k * k * (3 - 2 * k);

// ---------- Subir el talón, en el borde de un escalón ----------
const TALON: Pick<TestRX, 'testId' | 'vista' | 'foco' | 'props' | 'fases' | 'marcas' | 'musculos'> = {
  testId: 'te-talon-una-pierna', vista: 'lateral', foco: { punto: 'tobillo.0', d: [0, 0], r: 20 }, marcas: [],
  props: [{ t: 'cajon', x: [7, 40], h: ALTO_ESCALON }, { t: 'pared', x: 46, hacia: 1, alto: 190 }],
  fases: ['Talón bajo el borde', 'Arriba del todo'], musculos: { primarios: ['gemelos'], secundarios: ['sóleo'] },
};
export const PANTORRILLA: EstructuraRX[] = [
  { piezas: ['gemelo'], nombre: 'Gemelo', texto: 'Cruza también la rodilla: solo tira con toda su fuerza si la rodilla está estirada.', color: 'musculo', d: [-16, 12] },
  { piezas: ['aquiles'], nombre: 'Tendón de Aquiles', texto: 'Pasa la fuerza de la pantorrilla al talón.', color: 'tendon', d: [-16, 0] },
  { piezas: ['calcaneo'], nombre: 'Talón', texto: 'Lo alto que llega es lo que cuenta el test.', color: 'hueso', d: [-16, -12] },
];
const RODILLA_DOBLADA: ErrorRX = {
  ...TALON, id: 'rodilla-doblada', corto: 'Doblar la rodilla', titulo: 'Tobillo', region: 'tobillo', tipo: 'resta', zona: 'el gemelo trabaja menos y la cuenta engaña',
  senal: ['cadera', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [2, -14], r: 52 }, estructuras: PANTORRILLA,
  estados: [
    { ...BIEN, poses: [enPuntas(-10), enPuntas(38)], que: 'La rodilla sigue estirada y solo se mueve el tobillo.' },
    { ...MAL, poses: [enPuntas(-10, 6), enPuntas(24, 52, 84)], que: 'La rodilla se dobla y empuja para ayudar a subir.', procesos: [{ t: 'tira', efecto: 'gemelo', texto: 'Con la rodilla doblada el gemelo queda corto y pierde fuerza.' }] },
  ],
  corrige: 'Aprieta el muslo para que la rodilla no se mueva. Cuando empiece a doblarse, ahí termina la cuenta.',
  certeza: { nivel: 'firme', texto: 'No es lesivo. En 30 hombres sanos, el gemelo se activó un 35% menos con la rodilla doblada a 90° que estirada, empujando en una máquina.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11708772/'],
};
const MEDIA_ALTURA: ErrorRX = {
  ...TALON, id: 'media-altura', corto: 'Subir a medias', titulo: 'Tobillo', region: 'tobillo', tipo: 'resta', zona: 'esa repetición no cuenta',
  senal: ['rodilla.0', 'tobillo.0', 'punta.0'], marco: { punto: 'tobillo.0', d: [2, 6], r: 30 }, estructuras: PANTORRILLA,
  estados: [
    { ...BIEN, poses: [enPuntas(-10), enPuntas(38)], que: 'El talón llega siempre igual de alto.' },
    { ...MAL, poses: [enPuntas(-2), enPuntas(11)], que: 'El talón apenas pasa del borde: son rebotes, no repeticiones.', procesos: [{ t: 'tira', efecto: 'gemelo', texto: 'Falta el final, que es donde más se acorta la pantorrilla.' }] },
  ],
  corrige: 'Haz una de prueba y fíjate a qué altura llega el talón. Para cuando ya no llegues ahí.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo. Es una regla para que tus dos piernas, y las próximas veces, se puedan comparar.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC6761911'],
};

// ---------- Puente a una pierna ----------
const PUENTE: Pick<TestRX, 'testId' | 'vista' | 'foco' | 'props' | 'fases' | 'marcas'> = {
  testId: 'te-puente-una-pierna', vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [],
  props: [{ t: 'colchoneta', x: [-92, 52] }], fases: ['Cadera abajo', 'Cadera arriba'],
};
const GLUTEO = { primarios: ['glúteo mayor'], secundarios: ['isquiotibiales'] };
const PUENTE_BIEN: [Pose, Pose] = [puenteUna(181, 4, 0, 32, 34), puenteUna(207, 4, 14, 32, 27)];
export const LUMBAR_ARQUEADA: ErrorRX = {
  ...PUENTE, id: 'lumbar-arqueada', corto: 'Lumbar arqueada', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar', musculos: GLUTEO,
  senal: ['hombro', 'columna', 'cadera'], marco: { punto: 'cadera', d: [-12, 8], r: 52 },
  estructuras: LUMBAR.map((e) => ({ ...e, d: (e.piezas[0] === 'carilla-0' ? [-10, -13.6] : e.piezas[0] === 'disco-1' ? [-13, 12] : [10, 13.6]) as Vec })),
  estados: [
    { ...BIEN, poses: PUENTE_BIEN, que: 'El pubis sube hacia las costillas y termina el glúteo.' },
    { ...MAL, poses: [puenteUna(181, 0, 0, 32, 34), puenteUna(210, -52, -26, 32, 20)], que: 'Las costillas se abren y la espalda se arquea para llegar más alto.', procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras se juntan y cargan.' }] },
  ],
  corrige: 'Mete la pelvis antes de subir y para en la línea hombro, cadera y rodilla.',
  certeza: { nivel: 'parcial', texto: 'Que arquearse cargue más esos topes se ha medido en columnas de laboratorio, no haciendo el puente.' },
  fuentes: [FACETAS],
};
export const PIE_LEJOS: ErrorRX = {
  ...PUENTE, id: 'pie-lejos', corto: 'Pie muy lejos', titulo: 'Pierna', tipo: 'resta', zona: 'trabaja más el isquio, y puede darte calambre',
  musculos: { primarios: ['glúteo mayor'], secundarios: ['isquiotibiales'] },
  senal: ['cadera', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [0, -10], r: 50 }, estructuras: [],
  estados: [
    { ...BIEN, poses: [puenteUna(181, 4, 0, 22, 40), puenteUna(207, 4, 14, 22, 32)], que: 'Talón cerca del glúteo, con la planta entera apoyada.' },
    { ...MAL, poses: [puenteUna(181, 4, 0, 62, 12), puenteUna(203, 4, 8, 62, 10)], que: 'El pie queda lejos y la rodilla casi se abre.' },
  ],
  corrige: 'Acerca el pie hasta que casi toques el talón con los dedos de la mano. Usa la misma distancia en los dos lados y cada vez.',
  certeza: { nivel: 'firme', texto: 'No es lesivo. En 26 personas, con la rodilla más doblada el isquio bajó del 75% al 23% de su máximo y el glúteo casi no cambió.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC5534144'],
};

// ---------- Boca arriba: que la zona lumbar no se despegue ----------
const SUELO = (testId: string, bien: [Pose, Pose], mal: Pose, que: string, corrige: string): ErrorRX => ({
  testId, id: 'lumbar-despega', corto: 'Lumbar despegada', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  vista: 'lateral', foco: { punto: 'cadera', d: [0, 0], r: 19 }, marcas: [], props: [{ t: 'colchoneta', x: [-94, 96] }], fases: ['Empiezas', 'Te estiras'],
  musculos: { primarios: ['abdominales'], secundarios: ['flexores de cadera'] },
  senal: ['hombro', 'columna', 'cadera'], marco: { punto: 'cadera', d: [-18, 8], r: 46 },
  estructuras: LUMBAR.map((e) => ({ ...e, d: (e.piezas[0] === 'carilla-0' ? [-10, -13.6] : e.piezas[0] === 'disco-1' ? [-13, 12] : [12, 13.6]) as Vec })),
  estados: [
    { ...BIEN, poses: bien, que: 'El abdomen sujeta la pelvis y la zona lumbar no se separa del suelo.' },
    { ...MAL, poses: [bien[0], mal], que, procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras se juntan: sostienen lo que el abdomen soltó.' }] },
  ],
  corrige,
  certeza: { nivel: 'parcial', texto: 'Que arquearse cargue más esos topes se ha medido en columnas de laboratorio. Aquí la carga es poca: se evita sobre todo porque el abdomen deja de trabajar.' },
  fuentes: [FACETAS],
});
const BICHO = SUELO('ej-dead-bug', [bicho({ t: 90, s: 0 }, 90), bicho({ t: 12, s: 12, fp: 10 }, 166)], { ...bicho({ t: 6, s: 6, fp: 10 }, 172, -52), pv: -26 },
  'La pierna baja más de lo que el abdomen aguanta y la espalda hace un puente.', 'Baja menos la pierna, o déjala doblada, y suelta el aire mientras la estiras.');
const BARCO = SUELO('ej-hollow-hold', [barco(179, 10, 116, 10, 24), barco(171, 34, 17, 17, 158)], { ...barco(178, -50, 8, 8, 170), pv: -26 },
  'Las piernas bajan demasiado, la pelvis se vuelca y la espalda se arquea.', 'Sube las piernas o dobla las rodillas hasta que la zona lumbar vuelva a tocar. Para la serie cuando se despegue.');

// ---------- Pie corto ----------
const POSE_PIE: Pose = { h: [0, 54], T: 90, P1: { a: [44, 8], d: 1 }, B1: { u: -90, f: -40 } };
const DEDOS_GARRA: ErrorRX = {
  testId: 'mov-pie-corto', id: 'dedos-garra', corto: 'Dedos en garra', titulo: 'Arco del pie', region: 'arco', soloRX: true, tipo: 'resta', zona: 'trabajan los dedos, no el arco',
  vista: 'lateral', foco: { punto: 'tobillo.0', d: [0, 0], r: 14 }, marcas: [], props: [{ t: 'banco', x: [-24, 16], h: 46 }], fases: ['Pie relajado', 'Pie corto'], musculos: { primarios: [], secundarios: [] },
  senal: ['rodilla.0', 'tobillo.0', 'punta.0'], marco: { punto: 'tobillo.0', d: [0, 0], r: 20 },
  estructuras: [
    { piezas: ['corto'], nombre: 'Músculo corto del pie', texto: 'Va del talón a la base del dedo gordo, por dentro del arco. Es el que buscas.', color: 'musculo', d: [-1, -10.4] },
    { piezas: ['tendon-largo'], nombre: 'Tendón largo de los dedos', texto: 'Viene de la pierna: si tira él, los dedos se encogen.', color: 'tendon', d: [-9.6, 6] },
    { piezas: ['navicular'], nombre: 'Lo alto del arco', texto: 'Sube unos milímetros; aquí está exagerado.', color: 'hueso', d: [6, 9.6] },
  ],
  estados: [
    { ...BIEN, poses: [POSE_PIE, POSE_PIE], contexto: (k) => ({ arco: suave(k) }), que: 'El arco sube y el pie se acorta, con los dedos largos en el suelo.' },
    {
      ...MAL, poses: [POSE_PIE, POSE_PIE], contexto: (k) => ({ garra: suave(k), arco: 0.12 * suave(k) }), que: 'Los dedos se encogen y agarran el suelo; el arco casi no cambia.',
      procesos: [
        { t: 'tira', efecto: 'corto', texto: 'El músculo corto, el que buscas, casi no trabaja: tiran los largos, que vienen de la pierna.' },
      ],
    },
  ],
  corrige: 'Estira los dedos, apóyalos sin fuerza y piensa en acercar la base del dedo gordo al talón. Empieza con la mano ayudando a subir el arco.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo. En 11 personas, este ejercicio activó el músculo del arco cerca de la mitad de su máximo.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4210417'],
};

const ESCALON = deRX('ej-step-down', {
  corto: 'Rodilla hacia dentro', tipo: 'cuida', zona: 'rótula y cara interna de la rodilla', senal: ['cadera.0', 'rodilla.0', 'tobillo.0'], marco: { punto: 'rodilla.0', d: [-4, 6], r: 48 },
  corrige: 'Cuando la rodilla se meta o la pelvis caiga, ahí termina la cuenta. Con una mano en la pared es más fácil de controlar.',
});

export const ERRORES_PIE: Record<string, PorAgarre> = {
  'te-talon-una-pierna': () => [RODILLA_DOBLADA, MEDIA_ALTURA],
  'ej-gemelos-unilateral': () => [RODILLA_DOBLADA, MEDIA_ALTURA],
  'te-puente-una-pierna': () => [LUMBAR_ARQUEADA, PIE_LEJOS],
  'ej-puente-una-pierna': () => [LUMBAR_ARQUEADA, PIE_LEJOS],
  'te-step-down-lateral': () => ESCALON,
  'ej-dead-bug': () => [BICHO],
  'ej-hollow-hold': () => [BARCO],
  'mov-pie-corto': () => [DEDOS_GARRA],
};
