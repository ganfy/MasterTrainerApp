import { APOYO_PROPS, PRESS_PROPS, TRICEPS_PROPS, pressSentado, remoApoyado, triceps } from '../dibujos/superior';
import type { Pose, Vec } from '../figura';
import type { EstructuraRX, TestRX } from '../testsRX';
import { BIEN, FACETAS, LUMBAR, MAL, deRX, type ErrorRX, type PorAgarre } from './tipos';

/** Espalda, hombros y abdomen. */
const TRAPECIO = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4886800';
const DISCO = 'https://www.fonar.com/pdf/spine_vol_24.No.8.pdf';
const FLEXION = 'https://www.physio-network.com/review/to-flex-or-not-to-flex-is-there-a-relationship-between-lumbar-spine-flexion-during-lifting-and-low-back-pain-a-systematic-review-with-meta-analysis/';
const NUCA = 'https://pubmed.ncbi.nlm.nih.gov/19855327/';

const ESPALDA = { primarios: ['dorsal ancho', 'romboides'], secundarios: ['bíceps', 'trapecio medio'] };
export type Base = Pick<TestRX, 'testId' | 'props' | 'fases' | 'musculos'>;
const comun = (b: Base) => ({ ...b, vista: 'lateral' as const, foco: { punto: 'cadera', d: [0, 0] as Vec, r: 19 }, marcas: [] });

// ---------- Errores que se repiten ----------

/** El tronco se echa atrás para mover el peso: la zona lumbar se arquea. */
const balanceo = (b: Base, bien: [Pose, Pose], mal: [Pose, Pose], mas: Partial<ErrorRX> = {}): ErrorRX => ({
  ...comun(b), id: 'balanceo', corto: 'Balanceo', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [10, 34], r: 58 }, estructuras: LUMBAR,
  estados: [
    { ...BIEN, poses: bien, que: 'El tronco casi no se mueve: tiran la espalda y los codos.' },
    {
      ...MAL, poses: mal, que: 'El tronco se lanza hacia atrás para arrancar el peso.',
      procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Al arquearte, los topes de atrás de las vértebras se juntan y cargan con parte del peso.' }],
    },
  ],
  corrige: 'Baja el peso, aprieta el abdomen y deja quieto el tronco. Si solo sale con impulso, es demasiado.',
  certeza: { nivel: 'parcial', texto: 'En columnas de laboratorio, arquearse unos pocos grados pasa a esos topes entre un 10% y un 40% de la carga. Un balanceo suelto no lesiona; cuenta cuando se repite con mucho peso.' },
  fuentes: [FACETAS], ...mas,
});

const HOMBRO: EstructuraRX[] = [
  { piezas: ['clavicula'], nombre: 'Clavícula', texto: 'Sube con el hombro: el trapecio de arriba tira de ella hacia el cuello.', color: 'hueso', d: [-7.6, 10.6] },
  { piezas: ['escapula'], nombre: 'Omóplato', texto: 'Tiene que bajar antes de que los codos se doblen.', color: 'hueso', d: [-10.6, -9] },
  { piezas: ['tendon-supraespinoso'], nombre: 'Tendón del manguito', texto: 'Pasa entre el húmero y el techo del hombro.', color: 'tendon', d: [10.4, 8.6] },
  { piezas: ['humero'], nombre: 'Húmero', texto: 'La cabeza gira apoyada en el omóplato.', color: 'hueso', d: [10.6, -8] },
];

/** De espaldas: los hombros suben hacia las orejas al tirar. */
export const encogidos = (b: Base, bien: [Pose, Pose], mal: [Pose, Pose], marco: ErrorRX['marco']): ErrorRX => ({
  ...comun(b), vista: 'frontal', espalda: true, id: 'encogidos', corto: 'Hombros encogidos', titulo: 'Hombro', region: 'hombro', tipo: 'cuida', zona: 'cuello',
  senal: ['cuello', 'hombro.0', 'codo.0'], marco, estructuras: HOMBRO,
  estados: [
    { ...BIEN, poses: bien, que: 'Primero bajan los omóplatos y después tiran los codos. El cuello queda largo.' },
    {
      ...MAL, poses: mal, que: 'Al tirar, los hombros suben hacia las orejas y el cuello desaparece.',
      procesos: [{ t: 'comprime', efecto: 'encoge', texto: 'El trapecio de arriba hace el trabajo de la espalda y aprieta el cuello.' }],
    },
  ],
  corrige: 'Antes de cada repetición, aleja los hombros de las orejas. Si se escapan a mitad de la serie, baja el peso.',
  certeza: { nivel: 'parcial', texto: 'Encogerse multiplica el trabajo del trapecio de arriba frente al resto. Que eso acabe en dolor de hombro o de cuello se sospecha, no está demostrado.' },
  fuentes: [TRAPECIO],
});

// ---------- Jalón ----------

export const JALON: Base = {
  testId: 'ej-jalon', musculos: ESPALDA, fases: ['Brazos largos', 'Barra abajo'],
  props: [{ t: 'banco', x: [-20, 14], h: 48 }, { t: 'rodillo', seg: 'muslo', k: 0.72, lado: 12, r: 5 }, { t: 'cable', a: [16, 210] }, { t: 'agarre' }],
};
const jalon = (T: number, R: number, m: Vec, mas: Partial<Pose> = {}, brazo: object = {}): Pose =>
  ({ h: [0, 56], T, R, Rc: 0.68, pv: 0, c: 0, P1: { t: -3, s: -92 }, B1: { m, e: -1, ...brazo }, ...mas });
export const JALON_BIEN: [Pose, Pose] = [jalon(94, 7, [12, 167], {}, { es: 1.2, re: -1 }), jalon(105, -16, [6, 107], { c: -4 }, { es: -1.8, re: 2.6 })];

const atras = (codo: Vec, mano: Vec, es: number, re: number): Pose => ({
  h: [0, 56], T: 90, P1: { a: [12, 8], rodilla: [12, 52] }, P2: { a: [-12, 8], rodilla: [-12, 52] },
  B1: { m: mano, codo, es, re }, B2: { m: [-mano[0], mano[1]], codo: [-codo[0], codo[1]], es, re },
});

const trasNuca: ErrorRX = {
  ...comun(JALON), id: 'tras-nuca', corto: 'Tras la nuca', titulo: 'Hombro desde arriba', region: 'hombro-arriba', tipo: 'cuida', zona: 'parte de delante del hombro',
  senal: ['hombro', 'codo.0', 'mano.0'], marco: { punto: 'hombro', d: [2, 8], r: 52 },
  estructuras: [
    { piezas: ['capsula-delante'], nombre: 'Cápsula de delante', texto: 'La bolsa que envuelve la articulación: se tensa cuando el brazo gira hacia atrás.', color: 'ligamento', d: [-3.4, -9.8] },
    { piezas: ['tendon-subescapular'], nombre: 'Subescapular', texto: 'El músculo del manguito que pasa por delante.', color: 'tendon', d: [-10.6, -7.6] },
    { piezas: ['humero'], nombre: 'Húmero', texto: 'Gira hacia fuera para que la mano pase detrás de la cabeza.', color: 'hueso', d: [7.6, 7.6] },
  ],
  estados: [
    { ...BIEN, poses: JALON_BIEN, contexto: (k) => ({ rotacion: 5 + 14 * k }), que: 'La barra baja por delante de la cara, a la parte alta del pecho.' },
    {
      ...MAL, poses: [jalon(92, 7, [10, 167], {}, { codo: [9, 139], es: 1.2 }), jalon(84, 14, [-22, 128], { c: -34 }, { codo: [-17, 101], es: 0.4, re: 1.6 })], contexto: (k) => ({ rotacion: 5 + 62 * k }),
      que: 'La barra baja por detrás y la cabeza tiene que adelantarse.',
      procesos: [{ t: 'estira', efecto: 'delante', texto: 'El brazo gira hasta el final y tira de lo que hay por delante del hombro.' }],
    },
  ],
  corrige: 'Inclínate apenas hacia atrás y lleva la barra a la clavícula. Si por delante te molesta, prueba el agarre neutro.',
  certeza: { nivel: 'parcial', texto: 'En 24 hombres entrenados, el dorsal trabajó igual por delante que por detrás: no se gana nada. Que lesione es una precaución de especialistas; no hay estudios que lo hayan medido.' },
  fuentes: [NUCA],
};

// ---------- Remo ----------

export const REMO: Base = {
  testId: 'ej-remo-polea', musculos: ESPALDA, fases: ['Brazos largos', 'Codos atrás'],
  props: [{ t: 'banco', x: [-24, 14], h: 48 }, { t: 'placa', ang: -28 }, { t: 'cable', a: [118, 82] }, { t: 'agarre' }],
};
const remo = (T: number, R: number, m: Vec, mas: Partial<Pose> = {}, brazo: object = {}): Pose =>
  ({ h: [0, 56], T, R, Rc: 0.72, pv: 0, c: 0, P1: { a: [80, 36], d: 1, fp: -12 }, B1: { m, e: -1, ...brazo }, ...mas });
export const REMO_BIEN: [Pose, Pose] = [remo(85, 6, [60, 97], {}, { es: 0.6, re: -3 }), remo(95, -10, [17, 88], {}, { es: -1.4, re: 2.6 })];

export const espaldaRedonda: ErrorRX = {
  ...comun(REMO), id: 'espalda-redonda', corto: 'Espalda redonda', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [18, 28], r: 56 },
  estructuras: [
    { piezas: ['disco-2'], nombre: 'Discos', texto: 'Al redondearte se cierran por delante y se abren por detrás.', color: 'menisco', d: [13, 10] },
    { piezas: ['carilla-2'], nombre: 'Parte de atrás de las vértebras', texto: 'Los ligamentos que las unen son los que frenan la flexión.', color: 'ligamento', d: [-14.6, 10] },
    { piezas: ['pelvis'], nombre: 'Pelvis', texto: 'Si rueda hacia atrás, la zona lumbar se redondea.', color: 'hueso', d: [12.6, -12] },
  ],
  estados: [
    { ...BIEN, poses: REMO_BIEN, que: 'La zona lumbar no cambia: solo se mueven los omóplatos y los codos.' },
    {
      ...MAL, poses: [remo(60, 84, [68, 88], { Rc: 0.36, pv: 24, c: 4 }, { re: -3 }), remo(72, 80, [30, 82], { Rc: 0.36, pv: 22, c: 0 }, { re: 0 })],
      que: 'La pelvis rueda hacia atrás y la espalda se hace una curva mientras tiras.',
      procesos: [
        { t: 'comprime', efecto: 'disco', texto: 'Los discos cargan más, y sobre todo por delante.' },
        { t: 'estira', efecto: 'detras', texto: 'Los ligamentos y músculos de detrás aguantan estirados.' },
      ],
    },
  ],
  corrige: 'Siéntate alto, con el pecho al frente. Si al estirar los brazos la pelvis se va, dobla un poco más las rodillas.',
  certeza: { nivel: 'discutido', texto: 'En una persona medida por dentro, la presión del disco fue mayor al levantar con la espalda redonda. Pero al revisar los estudios en conjunto, redondearse no se asoció con más dolor lumbar. Aquí conviene evitarlo sobre todo porque la espalda alta deja de trabajar.' },
  fuentes: [DISCO, FLEXION],
};

// ---------- Face pull ----------

const CARA: Base = {
  testId: 'ej-face-pull', musculos: { primarios: ['deltoides posterior', 'trapecio medio'], secundarios: ['manguito rotador', 'romboides'] },
  fases: ['Brazos largos', 'Manos junto a las orejas'], props: [{ t: 'cable', a: [100, 168] }, { t: 'agarre' }],
};
const cara = (h: Vec, T: number, R: number, codo: Vec, m: Vec, mas: Partial<Pose> = {}, brazo: object = {}): Pose =>
  ({ h, T, R, Rc: 0.6, pv: 0, c: 0, P1: { a: [6, 8], d: 1 }, P2: { a: [-14, 8], d: 1 }, B1: { m, codo, ...brazo }, ...mas });
const CARA_BIEN: [Pose, Pose] = [cara([-4, 97], 91, 6, [23, 154], [47, 161], {}, { re: -2.4 }), cara([-6, 97], 94, -7, [-9, 153], [7, 171], {}, { re: 2.2, es: -1.2 })];
const DE_PIE_F = { h: [0, 98] as Vec, T: 90, P1: { a: [9, 8] as Vec, d: 1 as const }, P2: { a: [-9, 8] as Vec, d: -1 as const } };
const caraAtras = (codo: Vec, m: Vec, es: number, re: number): Pose => ({ ...DE_PIE_F, B1: { m, codo, es, re }, B2: { m: [-m[0], m[1]], codo: [-codo[0], codo[1]], es, re } });

const codosCaidos: ErrorRX = {
  ...comun(CARA), id: 'codos-caidos', corto: 'Codos caídos', titulo: 'Codos', tipo: 'resta', zona: 'se convierte en un remo',
  senal: ['hombro', 'codo.0', 'mano.0'], marco: { punto: 'hombro', d: [14, 2], r: 46 }, estructuras: [],
  estados: [
    { ...BIEN, poses: CARA_BIEN, que: 'Codos a la altura del hombro y, al final, las manos más altas que los codos.' },
    { ...MAL, poses: [cara([-4, 97], 91, 6, [22, 141], [47, 154], {}, { re: -2.4 }), cara([-6, 97], 94, -7, [-12, 126], [10, 140], {}, { re: 2, es: -1 })], que: 'Los codos bajan hacia las costillas y las manos llegan al pecho.' },
  ],
  corrige: 'Apunta con las manos a las orejas y abre los codos hacia los lados. Con menos peso sale solo.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo. Con los codos abajo trabajan más el dorsal y el bíceps, y menos el hombro de atrás, que es para lo que lo haces.' },
  fuentes: [TRAPECIO],
};

// ---------- Press, remo con apoyo, aperturas y tríceps ----------

const REVISION = 'https://paulogentil.com/pdf/Shoulder%20Injuries%20Attributed%20to%20Resistance%20Training%20-%20A%20Brief%20Review.pdf';
const DELANTE: EstructuraRX[] = [
  { piezas: ['capsula-delante'], nombre: 'Cápsula de delante', texto: 'La bolsa que envuelve la articulación: frena al húmero cuando se va hacia delante.', color: 'ligamento', d: [-3.4, -11.6] },
  { piezas: ['humero'], nombre: 'Húmero', texto: 'Si el codo queda por detrás, su cabeza empuja hacia el pecho.', color: 'hueso', d: [8.6, 8.6] },
  { piezas: ['escapula'], nombre: 'Omóplato', texto: 'Junto a la columna le da apoyo al húmero.', color: 'hueso', d: [-9.6, 8.6] },
];
const PRESS: Base = { testId: 'ej-press-pecho-maquina', musculos: { primarios: ['pectoral mayor', 'tríceps'], secundarios: ['deltoides anterior'] }, fases: ['Brazos largos', 'Asas al pecho'], props: PRESS_PROPS };
const codosAtras: ErrorRX = {
  ...comun(PRESS), id: 'codos-atras', corto: 'Codos muy atrás', laxitud: true, titulo: 'Hombro desde arriba', region: 'hombro-arriba', tipo: 'cuida', zona: 'parte de delante del hombro',
  senal: ['hombro', 'codo.0', 'mano.0'], marco: { punto: 'hombro', d: [14, -14], r: 42 }, estructuras: DELANTE,
  estados: [
    { ...BIEN, poses: [pressSentado([50, 107], [27, 102], -0.4), pressSentado([22, 105], [-1, 97], 2)], contexto: (k) => ({ brazoAtras: -58 + 60 * k }), que: 'El codo para en la línea del cuerpo.' },
    {
      ...MAL, poses: [pressSentado([50, 107], [27, 102], -0.4), pressSentado([3, 105], [-21, 96], -1.4)], contexto: (k) => ({ brazoAtras: -58 + 93 * k }), que: 'Las asas llegan al costado y los codos pasan muy por detrás.',
      procesos: [{ t: 'estira', efecto: 'delante', texto: 'La cabeza del húmero empuja hacia delante y tensa la cápsula de ese lado.' }],
    },
  ],
  corrige: 'Pon el tope de la máquina, o para tú, cuando el codo llegue a la línea del cuerpo. Mantén los omóplatos juntos.',
  certeza: { nivel: 'parcial', texto: 'Una revisión sobre lesiones de hombro en el gimnasio señala esa posición por lo que tensa delante. Se apoya sobre todo en encuestas y casos: no prueba que cause la lesión. Lo de juntar los omóplatos viene de un modelo con 10 personas y barra.' },
  fuentes: [REVISION, 'https://pubmed.ncbi.nlm.nih.gov/38974522/'],
};

const APOYADO: Base = { testId: 'ej-remo-pecho-apoyado', musculos: ESPALDA, fases: ['Brazos largos', 'Codos atrás'], props: APOYO_PROPS };
const APOYADO_BIEN: [Pose, Pose] = [remoApoyado([57, 98], 0.6, -3), remoApoyado([22, 90], -1.4, 2.6)];

const APERTURA: Base = { testId: 'ej-aperturas-posteriores', musculos: { primarios: ['deltoides posterior'], secundarios: ['romboides', 'trapecio medio'] }, fases: ['Brazos al frente', 'Brazos abiertos'], props: [{ t: 'banco', x: [-20, 20], h: 45 }, { t: 'asa', r: 3.4 }] };
const abierta = (codo: Vec, m: Vec, es: number, re: number): Pose => ({
  h: [0, 52], T: 90, P1: { a: [16, 8], rodilla: [17, 50] }, P2: { a: [-16, 8], rodilla: [-17, 50] }, B1: { codo, m, es, re }, B2: { codo: [-codo[0], codo[1]], m: [-m[0], m[1]], es, re },
});
const APERTURA_BIEN: [Pose, Pose] = [abierta([20, 108], [15, 109], 0, -2.8), abierta([43, 107], [67, 108], -1, 1.6)];
const pasarteAtras: ErrorRX = {
  ...comun(APERTURA), id: 'pasarte-atras', corto: 'Pasarte hacia atrás', laxitud: true, titulo: 'Hombro desde arriba', region: 'hombro-arriba', soloRX: true, tipo: 'cuida', zona: 'parte de delante del hombro',
  senal: ['hombro.0', 'codo.0', 'mano.0'], marco: { punto: 'hombro.0', d: [0, 0], r: 40 }, estructuras: DELANTE,
  estados: [
    { ...BIEN, poses: APERTURA_BIEN, contexto: (k) => ({ brazoAtras: -72 + 72 * k }), que: 'Los brazos abren hasta la línea de los hombros y paran ahí.' },
    {
      ...MAL, poses: APERTURA_BIEN, contexto: (k) => ({ brazoAtras: -72 + 106 * k }), que: 'Los brazos siguen con impulso por detrás de esa línea.',
      procesos: [{ t: 'estira', efecto: 'delante', texto: 'El músculo ya hizo su trabajo: lo que sigue tensándose es la cápsula de delante.' }],
    },
  ],
  corrige: 'Baja el peso hasta poder frenar un segundo con los brazos en la línea de los hombros.',
  certeza: { nivel: 'parcial', texto: 'Que esa posición tensa delante viene de la anatomía y de revisiones de lesiones. Nadie ha medido cuánto molesta en este ejercicio.' },
  fuentes: [REVISION],
};

const POLEA_TRICEPS: Base = { testId: 'ej-triceps-polea', musculos: { primarios: ['tríceps'], secundarios: [] }, fases: ['Antebrazos arriba', 'Codos estirados'], props: TRICEPS_PROPS };
const TRICEPS_BIEN: [Pose, Pose] = [triceps(-95, 42), triceps(-93, -84)];
const codosSueltos: ErrorRX = {
  ...comun(POLEA_TRICEPS), id: 'codos-sueltos', corto: 'Codos que suben', titulo: 'Codo', tipo: 'resta', zona: 'el hombro ayuda al tríceps',
  senal: ['hombro', 'codo.0', 'mano.0'], marco: { punto: 'hombro', d: [12, -16], r: 44 }, estructuras: [],
  estados: [
    { ...BIEN, poses: TRICEPS_BIEN, que: 'El brazo queda quieto junto a las costillas.' },
    { ...MAL, poses: [triceps(-38, 78), triceps(-84, -76)], que: 'Los codos suben al volver y bajan con impulso, como si remaras.' },
  ],
  corrige: 'Pega los codos a las costillas y sube solo hasta un poco más de 90°. Con menos peso se quedan quietos.',
  certeza: { nivel: 'parcial', texto: 'No es una postura lesiva. En 25 personas que empezaban, con impulso o sin él el tríceps creció igual en 8 semanas; con impulso movieron cerca del doble de carga para lo mismo.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11970409/'],
};
const encima: ErrorRX = {
  ...comun(POLEA_TRICEPS), id: 'peso-encima', corto: 'Echarte encima', titulo: 'Tronco', tipo: 'resta', zona: 'tu peso ayuda al tríceps',
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [14, 30], r: 60 }, estructuras: [],
  estados: [
    { ...BIEN, poses: TRICEPS_BIEN, que: 'El tronco se queda apenas inclinado durante toda la serie.' },
    { ...MAL, poses: [triceps(-95, 42), triceps(-108, -78, { h: [-14, 95], T: 54, R: 30, pv: 6, c: 4 })], que: 'El cuerpo cae sobre la polea para bajar el peso.' },
  ],
  corrige: 'Abdomen firme y pies quietos. Si necesitas caer encima, el peso es demasiado.',
  certeza: { nivel: 'parcial', texto: 'No es lesivo por sí solo. En 25 personas que empezaban, inclinarse y usar impulso no hizo crecer más ni menos el tríceps: solo pidió más carga.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11970409/'],
};

// ---------- Hombros ----------

const ELEVACION = deRX('ej-elevaciones-laterales', {
  corto: 'Encoger y pasarte de alto', tipo: 'cuida', zona: 'cuello y hombro', senal: ['cuello', 'hombro.0', 'mano.0'], marco: { punto: 'hombro.0', d: [16, 4], r: 46 },
  corrige: 'Para a la altura del hombro, con el pulgar un poco hacia arriba y los hombros lejos de las orejas.',
}, ['encoge']);
const ROTACION = deRX('ej-rotacion-externa-banda', {
  corto: 'Codo separado', tipo: 'resta', zona: 'el manguito trabaja menos', senal: ['hombro.0', 'codo.0', 'mano.0'], marco: { punto: 'codo.0', d: [4, 8], r: 36 },
  corrige: 'Baja la carga hasta que el codo se quede en el costado. Una toalla bajo el brazo te avisa si se separa.',
});
const COLGADA = deRX('colgada con retraccion escapular', {
  corto: 'Colgar sin control', laxitud: true, tipo: 'cuida', zona: 'parte baja del hombro', senal: ['cuello', 'hombro.0', 'codo.0'], marco: { punto: 'hombro.0', d: [-8, 6], r: 40 },
  corrige: 'Deja más peso en los pies y baja los omóplatos antes de soltar nada. Empieza con pocos segundos.',
});

// ---------- Abdomen ----------

const ABDOMEN = { primarios: ['abdominales'], secundarios: ['flexores de cadera'] };
const POLEA: Base = { testId: 'ej-crunch-polea', musculos: ABDOMEN, fases: ['Tronco largo', 'Costillas hacia la pelvis'], props: [{ t: 'cable', a: [34, 205] }, { t: 'asa', r: 3.4 }] };
const arrodillada = (h: Vec, T: number, R: number, pv: number, c: number, m: Vec, t = -90): Pose => ({ h, T, R, pv, c, P1: { t, s: 180 }, B1: { m } });
const conLaCadera: ErrorRX = {
  ...comun(POLEA), id: 'con-la-cadera', corto: 'Bajar con la cadera', titulo: 'Tronco', tipo: 'resta', zona: 'el abdomen casi no se acorta',
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [16, 26], r: 58 }, estructuras: [],
  estados: [
    { ...BIEN, poses: [arrodillada([0, 54], 82, -4, 0, 4, [12, 124]), arrodillada([0, 54], 42, 55, 16, -18, [55, 94])], que: 'La espalda se enrolla y la cadera se queda donde está.' },
    { ...MAL, poses: [arrodillada([0, 54], 82, -4, 0, 4, [12, 124]), arrodillada([-20, 47], 22, 2, -8, -4, [44, 78], -64)], que: 'La espalda va recta y la cadera se sienta hacia atrás.' },
  ],
  corrige: 'Deja la cadera quieta sobre las rodillas y lleva las costillas al ombligo. Con menos peso se nota más.',
  certeza: { nivel: 'firme', texto: 'No es lesivo. El abdomen dobla la columna, no la cadera: si la espalda no se curva, el peso lo bajan los flexores de la cadera.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4791937'],
};

const BANDERA: Base = { testId: 'dragon flag con rodillas dobladas', musculos: ABDOMEN, fases: ['Arriba', 'Baja lento'], props: [{ t: 'banco', x: [-76, 24], h: 45 }, { t: 'agarre', oculto: true }] };
const bandera = (g: number, flex: number, curva: number, pv: number, s: Vec, cad: number): Pose => ({
  s, T: 180 + g, c: -g, pv, R: curva, Rc: 0.42, P1: { t: g + cad, s: g + cad - flex, fp: 32 }, B1: { m: [-76, 49], e: -1, es: -3 },
});
export const lumbarColgada: ErrorRX = {
  ...comun(BANDERA), id: 'lumbar-arqueada', corto: 'Lumbar arqueada', titulo: 'Zona lumbar', region: 'cadera', tipo: 'cuida', zona: 'zona lumbar',
  senal: ['hombro', 'cadera', 'rodilla.0'], marco: { punto: 'cadera', d: [-8, -4], r: 72 }, estructuras: [
    { piezas: ['carilla-1'], nombre: 'Carillas de las vértebras', texto: 'Los topes de atrás: quedan debajo y se juntan si la espalda se arquea.', color: 'cartilago', d: [-9, -13] },
    { piezas: ['disco-2'], nombre: 'Discos', texto: 'Reparten la carga cuando la espalda va larga.', color: 'menisco', d: [-13, 12] },
    { piezas: ['pelvis'], nombre: 'Pelvis', texto: 'El abdomen tiene que sujetarla metida.', color: 'hueso', d: [12.6, 11] },
  ],
  estados: [
    { ...BIEN, poses: [bandera(66, 122, 44, 20, [-36, 56], 16), bandera(14, 92, 11, 7, [-40, 53.5], -1)], que: 'Bajas en bloque, con la pelvis metida, y paras antes de perder la línea.' },
    {
      ...MAL, poses: [bandera(66, 122, 44, 20, [-36, 56], 16), bandera(-9, 92, -62, -30, [-40, 53.5], 24)], que: 'El abdomen se suelta y la cadera se hunde: la espalda queda colgando.',
      procesos: [{ t: 'comprime', efecto: 'lumbar', texto: 'Los topes de atrás de las vértebras sostienen lo que el abdomen soltó.' }],
    },
  ],
  corrige: 'Baja solo hasta donde la pelvis sigue metida y apoya los pies antes de que se vaya. Doblar más las rodillas lo hace más fácil.',
  certeza: { nivel: 'parcial', texto: 'Que arquearse cargue más esos topes se ha medido en columnas de laboratorio, no haciendo este ejercicio.' },
  fuentes: [FACETAS],
};

const DECLINADO: Base = {
  testId: 'crunch en banco declinado', musculos: ABDOMEN, fases: ['Espalda apoyada', 'Tronco enrollado'],
  props: [
    { t: 'linea', de: [-88, 27], a: [30, 67], ancho: 7 }, { t: 'rodillo', seg: 'muslo', k: 0.93, lado: -9, r: 5 }, { t: 'rodillo', seg: 'pierna', k: 0.9, lado: 6.5, r: 4.5 },
    { t: 'disco', en: 'mano', r: 11, canto: true }, { t: 'agarre', oculto: true },
  ],
};
const declinado = (T: number, R: number, pv: number, c: number): Pose => {
  const g = (T * Math.PI) / 180, largo = 41 - R * 0.06, frente = 12 - R * 0.01;
  return { h: [0, 66], T, R, Rc: 0.62, pv, c: -c, P1: { t: 24, s: -62, fp: -4 }, B1: { m: [largo * Math.cos(g) + frente * Math.sin(g), 66 + largo * Math.sin(g) - frente * Math.cos(g)], e: -1, mu: T - 24, re: -1 } };
};
const enBloque: ErrorRX = {
  ...comun(DECLINADO), id: 'en-bloque', corto: 'Subir en bloque', titulo: 'Tronco', tipo: 'resta', zona: 'sube la cadera, no el abdomen',
  senal: ['cadera', 'columna', 'hombro'], marco: { punto: 'cadera', d: [-26, 6], r: 60 }, estructuras: [],
  estados: [
    { ...BIEN, poses: [declinado(198, 4, 4, 0), declinado(178, 52, 14, 14)], que: 'Se despegan los omóplatos y la zona lumbar sigue en el banco.' },
    { ...MAL, poses: [declinado(198, 0, 0, 0), declinado(142, -6, -8, 0)], que: 'El tronco sube recto, como una tabla, hasta sentarse.' },
  ],
  corrige: 'Acerca las costillas a la pelvis y para ahí. Sube menos y más lento.',
  certeza: { nivel: 'firme', texto: 'No es lesivo. Cuando el tronco sube recto, lo levantan los flexores de la cadera y el abdomen solo sujeta.' },
  fuentes: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4791937'],
};

export const ERRORES_SUPERIOR: Record<string, PorAgarre> = {
  'ej-jalon': () => [
    encogidos({ ...JALON, props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'barra', en: 'mano', ancho: 52, lisa: true, detras: true }, { t: 'cable', a: [0, 214], de: 'barra', detras: true }] }, [atras([29, 142], [36, 167], 1, -0.6), atras([33, 87], [37, 108], -2, 2.8)], [atras([29, 143], [36, 167], 2.4, -0.6), atras([36, 98], [38, 120], 6, 0)], { punto: 'cuello', d: [10, -8], r: 46 }),
    balanceo(JALON, JALON_BIEN, [jalon(92, 4, [12, 167], {}, { es: 1.2 }), jalon(131, -44, [-2, 100], { pv: -12, c: 10 }, { es: -1, re: 1.6 })]),
    trasNuca,
  ],
  'ej-remo-polea': () => [
    espaldaRedonda,
    balanceo(REMO, REMO_BIEN, [remo(66, 8, [64, 94], {}, { re: -3 }), remo(120, -38, [2, 92], { pv: -14, c: 8 }, { re: 1.6 })], { marco: { punto: 'cadera', d: [10, 30], r: 58 } }),
    encogidos({ ...REMO, props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'agarre', oculto: true }] }, [atras([17, 99], [8, 96], 0.6, -2.8), atras([25, 86], [13, 85], -1.4, 3)], [atras([17, 100], [8, 97], 2, -2.8), atras([28, 97], [13, 92], 6, 0.6)], { punto: 'cuello', d: [6, -12], r: 44 }),
  ],
  'ej-face-pull': () => [
    codosCaidos,
    balanceo(CARA, CARA_BIEN, [cara([-4, 97], 90, 4, [23, 154], [47, 161], {}, { re: -2.4 }), cara([8, 96], 111, -34, [-14, 150], [2, 168], { pv: -16, c: 6 }, { re: 1.6 })], {
      corto: 'Echarte atrás', marco: { punto: 'cadera', d: [8, 30], r: 60 },
      corrige: 'Costillas abajo y un pie adelante. Si tienes que echarte atrás, el peso manda más que tú: bájalo.',
    }),
    encogidos({ ...CARA, props: [{ t: 'cable', a: [0, 168], i: 0, detras: true }, { t: 'cable', a: [0, 168], i: 1, detras: true }, { t: 'agarre', oculto: true }] }, [caraAtras([21, 154], [9, 161], 0, -2.4), caraAtras([42, 153], [34, 176], -1.4, 2.6)], [caraAtras([21, 155], [9, 161], 1.6, -2.4), caraAtras([42, 163], [34, 184], 6, 0.6)], { punto: 'cuello', d: [14, 0], r: 46 }),
  ],
  'ej-press-pecho-maquina': () => [codosAtras],
  'ej-remo-pecho-apoyado': () => [
    balanceo(APOYADO, APOYADO_BIEN, [remoApoyado([57, 98], 0.6, -3), remoApoyado([6, 98], -1, 1.6, { T: 112, R: -36, pv: -14, c: 8 })], {
      corto: 'Despegar el pecho', marco: { punto: 'cadera', d: [14, 32], r: 58 },
      corrige: 'Baja el peso hasta que el pecho no pierda el contacto. El apoyo está para que la zona lumbar descanse.',
    }),
    encogidos({ ...APOYADO, props: [{ t: 'banco', x: [-16, 16], h: 48 }, { t: 'agarre', oculto: true }] }, [atras([18, 100], [11, 97], 0.6, -2.8), atras([26, 88], [15, 88], -1.4, 3)], [atras([18, 101], [11, 98], 2, -2.8), atras([29, 99], [15, 94], 6, 0.6)], { punto: 'cuello', d: [6, -12], r: 44 }),
  ],
  'ej-aperturas-posteriores': () => [
    pasarteAtras,
    encogidos(APERTURA, APERTURA_BIEN, [abierta([20, 109], [15, 110], 1.6, -2.8), abierta([43, 118], [66, 122], 6, 0.6)], { punto: 'cuello', d: [16, -4], r: 46 }),
  ],
  'ej-triceps-polea': () => [codosSueltos, encima],
  'ej-elevaciones-laterales': () => ELEVACION,
  'ej-rotacion-externa-banda': () => ROTACION,
  'colgada con retraccion escapular': () => COLGADA,
  'ej-crunch-polea': () => [conLaCadera],
  'dragon flag con rodillas dobladas': () => [lumbarColgada],
  'crunch en banco declinado': () => [enBloque],
};
