import { TRAZA } from './tecnica/base';
import type { Guia, Prop } from './ejecucion';
import type { Ejercicio, Trazabilidad } from './types';

/**
 * Adaptaciones por condición frecuente (valgo, pie plano, hiperlaxitud, condromalacia, discinesia escapular…): consejos
 * cortos de ejecución según el tipo de ejercicio y, para algunos ejercicios, consejos propios. Son pautas generales de
 * entrenamiento, no un tratamiento: si tienes un diagnóstico, manda la pauta de tu profesional. Redactado por un modelo
 * de lenguaje a partir de criterios generales de biomecánica; queda en borrador hasta su revisión profesional.
 */

export type CondicionId =
  | 'valgo' | 'pie-plano' | 'hiperlaxitud' | 'condromalacia' | 'discinesia-escapular' | 'lumbar' | 'tobillo-rigido' | 'hombro'
  | 'pata-de-ganso' | 'ligamento-medial';

/** Nota de una condición sobre una colocación o variante: ✓ conviene, ▲ pide cuidado. */
export interface NotaCondicion { tipo: 'recomendado' | 'precaucion'; texto: string }

/**
 * Qué cambia una colocación o variante (pies altos, agarre neutro…) en términos que importan a una molestia. Cada
 * condición dice una sola vez, en `Condicion.porEfecto`, qué le parece cada efecto; las colocaciones solo los declaran.
 */
export type EfectoEnfoque =
  | 'menos-flexion-rodilla' | 'mas-flexion-rodilla' | 'menos-tobillo' | 'mas-tobillo' | 'base-ancha' | 'inclina-tronco'
  | 'rango-parcial' | 'agarre-neutro' | 'retraccion-escapular' | 'muneca-neutra';

/** Familia de ejercicio a efectos de los consejos. */
export type Familia = 'rodilla' | 'bisagra' | 'impacto' | 'pierna' | 'pantorrilla' | 'empuje' | 'empuje-vertical' | 'traccion' | 'brazo' | 'core';

/** Cambios sobre una vista del dibujo: se suman a lo que ya trae. */
export interface CambioVista { guias?: Guia[]; props?: Prop[]; claves?: string[] }

/**
 * Ajuste de la animación por condición: un cambio relativo sobre la `Ejecucion` base, nunca poses nuevas. Ver
 * `ejecucionConAdaptacion`.
 */
export interface AjusteAnimacion {
  /** Flexión de rodilla que se dibuja, [mínima, máxima] en grados (0 = estirada): se acorta el recorrido. */
  flexion?: [number, number];
  /**
   * Acorta el recorrido: la posición `extremo` (0 = primera, 1 = última) se acerca a la otra, de modo que se conserva la
   * fracción `k` (0–1) del movimiento.
   */
  recorrido?: { extremo: 0 | 1; k: number };
  /**
   * Posición profunda con la cadera más atrás —como fracción del largo del muslo, así escala con la persona— y el
   * tronco más inclinado (°): la rodilla avanza menos. Solo si la pose se da por la cadera.
   */
  caderaAtras?: number;
  inclina?: number;
  /** Cuña bajo los talones (cm). */
  cuna?: number;
  /** Cambios en la vista principal y en la de frente (solo si el ejercicio ya tiene vista de frente). */
  lateral?: CambioVista;
  frente?: CambioVista;
  /** Sustituyen a las de la base. */
  fases?: [string, string];
  claves?: string[];
}

export interface Condicion extends Trazabilidad {
  id: CondicionId;
  nombre: string;
  /** Qué es, en una línea y sin diagnosticar. */
  breve: string;
  /** Consejos que valen para cualquier ejercicio en el que aplique. */
  general: string[];
  porFamilia: Partial<Record<Familia, string[]>>;
  /** Nota de esta condición para cada efecto de una colocación (se escribe aquí una vez, no en cada ejercicio). */
  porEfecto?: Partial<Record<EfectoEnfoque, NotaCondicion>>;
  porEjercicio?: Record<string, string[]>;
  /** Cambio visible en la animación, por familia. */
  animacion?: Partial<Record<Familia, AjusteAnimacion>>;
  /** Excepciones por ejercicio; `null` = esa familia no lleva cambio en este ejercicio. */
  animacionPorEjercicio?: Record<string, AjusteAnimacion | null>;
  /** Entradas de prehab que suelen ayudar antes de entrenar. */
  prehab: string[];
}

const PIERNA = new Set(['cuádriceps', 'isquiotibiales', 'glúteo mayor', 'glúteo medio', 'glúteo menor', 'aductores', 'abductores', 'tensor de la fascia lata', 'rotadores externos de cadera', 'flexores de cadera']);
const PANTORRILLA = new Set(['gemelos', 'sóleo', 'tibial anterior', 'estabilizadores del tobillo']);

export function familiaDe(e: Pick<Ejercicio, 'patron' | 'musculosPrimarios'>): Familia {
  switch (e.patron) {
    case 'dominante de rodilla': return 'rodilla';
    case 'bisagra de cadera': return 'bisagra';
    case 'impacto': return 'impacto';
    case 'empuje horizontal': return 'empuje';
    case 'empuje vertical': return 'empuje-vertical';
    case 'tracción horizontal': case 'tracción vertical': return 'traccion';
    case 'core': return 'core';
    default: {
      const p = e.musculosPrimarios;
      if (p.some((m) => PANTORRILLA.has(m))) return 'pantorrilla';
      if (p.some((m) => PIERNA.has(m))) return 'pierna';
      return 'brazo';
    }
  }
}

const c = (d: Omit<Condicion, keyof Trazabilidad>): Condicion => ({ ...TRAZA, ...d });

const PRENSAS = ['ej-prensa-piernas', 'ej-prensa-trineo', 'ej-prensa-unilateral'];
const SENTADILLAS = ['ej-sentadilla-goblet', 'ej-sentadilla-barra', 'ej-sentadilla-caja', 'ej-sentadilla-smith'];
const DIVIDIDAS = ['ej-sentadilla-bulgara', 'ej-sentadilla-dividida', 'ej-zancada-atras', 'ej-zancada-caminando'];
const EXTENSIONES = ['ej-extension-cuadriceps', 'ej-extension-cuadriceps-unilateral'];
const para = <T>(ids: string[], valor: T): Record<string, T> => Object.fromEntries(ids.map((id) => [id, valor]));

export const CONDICIONES: Condicion[] = [
  c({
    id: 'valgo', nombre: 'Valgo de rodilla',
    breve: 'Las rodillas tienden a irse hacia dentro al doblarlas o al aterrizar.',
    general: ['La rodilla sigue la línea del 2.º–3.er dedo: compruébalo en la vista «Tu vista» o en un espejo.', 'Activa el glúteo medio antes de entrenar.'],
    porEfecto: {
      'base-ancha': { tipo: 'precaucion', texto: 'Pide llevar las rodillas hacia las puntas: si se cierran, estrecha la base.' },
    },
    porFamilia: {
      rodilla: [
        'Piensa en «abrir el suelo» con los pies, sin levantar el dedo gordo.',
        'Una banda ligera sobre las rodillas sirve de recordatorio: empuja suave contra ella.',
        'Baja la carga o el recorrido hasta que la rodilla no se cierre; esa es tu carga de hoy.',
      ],
      impacto: ['Aterriza suave, con las rodillas sobre los pies; empieza con saltos bajos a dos piernas.', 'Si la rodilla se mete al aterrizar, no progreses en altura ni a una pierna.'],
      bisagra: ['Al subir, mantén las rodillas sobre los pies y el peso repartido en el trípode.'],
      pierna: ['Mantén la rodilla alineada con el pie también en máquinas: ajusta el asiento y no gires la pierna.'],
    },
    porEjercicio: {
      ...para(DIVIDIDAS, ['Separa los pies a lo ancho, como sobre dos rieles: una base estrecha hace que la rodilla se cierre.', 'Empieza con apoyo de una mano y recorrido corto.']),
      ...para(PRENSAS, ['Evita los pies muy juntos o muy abiertos hasta que controles la rodilla: empieza al centro.']),
    },
    animacion: {
      rodilla: {
        frente: {
          guias: [{ t: 'vertical', por: 'tobillo.0', alto: 60 }, { t: 'vertical', por: 'tobillo.1', alto: 60 }],
          props: [{ t: 'banda', de: 'rodilla.0', a: 'rodilla.1' }],
          claves: ['La rodilla sigue la línea del 2.º–3.er dedo', 'Empuja suave contra la banda: no se cierra'],
        },
      },
    },
    prehab: ['mov-caminata-lateral-banda', 'mov-isometrico-gluteo-medio', 'mov-puente-banda-clamshell'],
  }),
  c({
    id: 'pie-plano', nombre: 'Pie plano o pronación',
    breve: 'El arco del pie baja al cargar y el tobillo rueda hacia dentro.',
    general: ['Reparte el peso en el trípode: talón, base del dedo gordo y base del meñique.', 'Calzado plano y estable (o tus plantillas, si te las indicaron).'],
    porFamilia: {
      rodilla: ['«Pie corto»: acorta el pie sin encoger los dedos, para subir un poco el arco, y mantenlo al bajar.', 'Puntas 10–20° hacia fuera suelen dar más estabilidad que al frente.'],
      bisagra: ['Mantén el trípode al empujar: si el arco se hunde, el tobillo y la rodilla se van hacia dentro.'],
      impacto: ['Aterriza con el pie entero y el arco activo; menos volumen de saltos al principio.'],
      pantorrilla: ['Sube sobre la base del dedo gordo, sin que el tobillo se vaya hacia fuera; en la bajada, controla que el arco no colapse.'],
    },
    animacion: {
      rodilla: {
        lateral: { guias: [{ t: 'linea', de: 'talon.0', a: 'punta.0', mas: 4 }], claves: ['Trípode: talón, base del dedo gordo y del meñique apoyados', 'Arco activo: acorta el pie sin encoger los dedos'] },
        frente: { guias: [{ t: 'vertical', por: 'tobillo.0', alto: 60 }, { t: 'vertical', por: 'tobillo.1', alto: 60 }], claves: ['Rodilla sobre el pie, sin que el tobillo ruede hacia dentro', 'Puntas 10–20° hacia fuera si te estabiliza'] },
      },
      bisagra: {
        lateral: { guias: [{ t: 'linea', de: 'talon.0', a: 'punta.0', mas: 4 }], claves: ['Trípode del pie al empujar: el arco no se hunde', 'Rodillas sobre los pies al subir'] },
      },
    },
    prehab: ['mov-pie-corto', 'mov-tibial-pared', 'mov-elevacion-talones'],
  }),
  c({
    id: 'hiperlaxitud', nombre: 'Hiperlaxitud articular',
    breve: 'Las articulaciones llegan más allá del rango habitual y cuesta estabilizarlas.',
    general: [
      'No bloquees: rodillas y codos con una ligera flexión al final.',
      'Detente donde aún tienes fuerza activa, no donde llega la articulación.',
      'Tempo lento (2–3 s al bajar) y pausas, en vez de rebotes.',
      'Empieza con máquinas y apoyos estables; progresa a peso libre.',
    ],
    porEfecto: {
      'base-ancha': { tipo: 'precaucion', texto: 'No abras más de lo que controlas con fuerza.' },
      'muneca-neutra': { tipo: 'recomendado', texto: 'Muñeca más estable, en posición neutra.' },
    },
    porFamilia: {
      rodilla: ['Arriba, rodilla «suelta»: estirarla del todo carga la parte de atrás de la articulación.'],
      empuje: ['Arriba del press, codos sin hiperextender; en flexiones, no hundas el pecho entre los hombros.'],
      'empuje-vertical': ['Bloquea suave arriba y no dejes que la zona lumbar se arquee para ganar recorrido.'],
      traccion: ['Colgado activo: hombros abajo, no cuelgues de la articulación al final del recorrido.'],
      brazo: ['Recorrido controlado: sin llevar el codo ni el hombro al tope en cada repetición.'],
      core: ['Plancha: empuja el suelo y no hundas la zona entre los omóplatos.'],
    },
    prehab: ['mov-isometrico-cuadriceps', 'mov-dead-bug-suave', 'mov-isometrico-hombro-pared'],
  }),
  c({
    id: 'condromalacia', nombre: 'Condromalacia o dolor patelofemoral',
    breve: 'Molestia delante o alrededor de la rótula, sobre todo al subir escaleras, sentadillas o tras estar sentada.',
    general: [
      'Trabaja en un rango sin dolor o con molestia leve (≈3/10) que se calma en 24 h.',
      'Progresa la carga poco a poco y anota cómo responde la rodilla al día siguiente.',
    ],
    porEfecto: {
      'menos-flexion-rodilla': { tipo: 'recomendado', texto: 'La rodilla se dobla y avanza menos: suele tolerarse mejor.' },
      'mas-flexion-rodilla': { tipo: 'precaucion', texto: 'Más carga en la rótula: recorrido corto o profundidad parcial.' },
      'rango-parcial': { tipo: 'recomendado', texto: 'Es el rango que suele tolerarse mejor.' },
    },
    porFamilia: {
      rodilla: [
        'Con el pie apoyado (sentadilla, prensa, zancada), la rótula se carga más cuanto más doblas: empieza con recorrido parcial (≈0–60°) y amplía si no molesta.',
        'Reduce el avance de la rodilla: paso más largo en zancadas, cadera más atrás en sentadilla.',
        'Un isométrico de cuádriceps (30–45 s) antes de entrenar suele calmar.',
      ],
      pierna: ['En la extensión de cuádriceps la rótula se carga más cerca de la pierna estirada: trabaja de 90° a unos 45°.'],
      impacto: ['Menos saltos y superficies blandas; si la molestia sube al día siguiente, vuelve a la fase anterior.'],
    },
    porEjercicio: {
      ...para(PRENSAS, ['Pies al centro o un poco altos y profundidad moderada: la rodilla se dobla y avanza menos.']),
      ...para(EXTENSIONES, ['Recorrido de 90° a unos 45° (sin estirar del todo) y carga moderada; el excéntrico lento ayuda.']),
      ...para(SENTADILLAS, ['Sentadilla a la caja a una altura sin dolor; baja la caja poco a poco.']),
      'ej-hip-thrust': ['Si la rodilla molesta, aleja un poco los pies: el cuádriceps trabaja menos.'],
      'ej-puente-gluteo': ['Si la rodilla molesta, aleja un poco los pies: el cuádriceps trabaja menos.'],
    },
    animacion: {
      rodilla: { flexion: [0, 60], caderaAtras: 0.13, inclina: 8, claves: ['Recorrido parcial: la rodilla se dobla hasta ≈60°', 'Cadera algo atrás: la rodilla avanza menos'] },
    },
    animacionPorEjercicio: {
      // En la prensa la espalda va fija al respaldo: solo se acorta el recorrido.
      ...para(PRENSAS, { flexion: [0, 60], claves: ['Recorrido parcial: la rodilla se dobla hasta ≈60°', 'Pies al centro o un poco altos'] }),
      ...para(EXTENSIONES, { flexion: [45, 90], claves: ['Trabaja de 90° a unos 45°, sin estirar del todo', 'Baja lento'] }),
    },
    prehab: ['mov-isometrico-cuadriceps', 'mov-isometrico-gluteo-medio', 'mov-cuadriceps-de-pie'],
  }),
  c({
    id: 'discinesia-escapular', nombre: 'Discinesia escapular',
    breve: 'El omóplato no se mueve con control: se despega, se adelanta o sube antes de tiempo.',
    general: ['Antes de cargar, coloca los omóplatos: ligeramente abajo y atrás, sin sacar pecho a la fuerza.', 'Hombros lejos de las orejas en todo el recorrido.'],
    porEfecto: {
      'agarre-neutro': { tipo: 'recomendado', texto: 'Más fácil controlar los omóplatos.' },
      'retraccion-escapular': { tipo: 'recomendado', texto: 'Trabaja la retracción y el control de los omóplatos.' },
    },
    porFamilia: {
      empuje: [
        'Codos a unos 30–60° del tronco, no a 90°.',
        'En flexiones, al final empuja el suelo para separar un poco los omóplatos (sin encorvarte).',
      ],
      'empuje-vertical': ['Si el omóplato se despega o el hombro molesta, usa un banco inclinado o un press más frontal.'],
      traccion: ['Empieza el tirón con los omóplatos (abajo y juntos) y después dobla los codos; pausa de 1 s atrás.', 'El agarre neutro suele ser más cómodo.'],
      brazo: ['Elevaciones laterales hasta la altura de los hombros y un poco por delante del cuerpo (≈30°, el plano del omóplato).'],
      core: ['En plancha, omóplatos ni hundidos ni despegados: empuja el suelo.'],
    },
    animacion: {
      traccion: {
        fases: ['Brazos estirados, con los omóplatos abajo y atrás', 'Tira con los codos, pausa 1 s atrás y vuelve despacio'],
        claves: ['Empieza el tirón con los omóplatos, después doblas los codos', 'Hombros lejos de las orejas en todo el recorrido'],
      },
    },
    prehab: ['mov-serrato-pared', 'mov-retraccion-escapular-banda', 'mov-rotacion-externa-banda', 'mov-deslizamientos-pared'],
  }),
  c({
    id: 'lumbar', nombre: 'Molestia lumbar o hiperlordosis',
    breve: 'Molestia en la zona lumbar o tendencia a arquear mucho la espalda baja.',
    general: ['Exhala y baja las costillas antes de cada repetición: el abdomen sujeta la pelvis.', 'Recorta el recorrido antes de que la pelvis se enrolle o la espalda se arquee.'],
    porEfecto: {
      'inclina-tronco': { tipo: 'precaucion', texto: 'Inclínate desde la cadera, con la espalda neutra y sin redondearla.' },
    },
    porFamilia: {
      rodilla: ['Baja hasta donde la pelvis no se enrolla ni se despega del respaldo.'],
      bisagra: ['La cadera viaja atrás con la columna neutra; si notas la lumbar, acorta el recorrido o usa un apoyo.', 'Arriba, termina con el glúteo: sin echar el tronco atrás.'],
      'empuje-vertical': ['Mejor sentada con respaldo y glúteos apretados: la espalda baja no se arquea para subir.'],
      core: ['Elige versiones que no arqueen la lumbar (dead bug, bird dog) antes de las exigentes.'],
    },
    porEjercicio: {
      'ej-hip-thrust': ['Mentón recogido y mirada a las rodillas; arriba, costillas abajo: la cadera se extiende, la lumbar no.'],
      ...para(PRENSAS, ['Con pies altos la pelvis se despega antes: baja menos.']),
    },
    animacion: {
      bisagra: {
        recorrido: { extremo: 1, k: 0.75 },
        lateral: {
          guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
          claves: ['Baja hasta donde la espalda sigue neutra: ahí termina tu recorrido', 'Arriba, termina con el glúteo, sin echar el tronco atrás'],
        },
      },
    },
    // En el hip thrust y los puentes la lumbar se cuida arriba, no con el recorrido: se queda en texto.
    animacionPorEjercicio: { ...para(['ej-hip-thrust', 'ej-hip-thrust-unilateral', 'ej-puente-gluteo', 'ej-puente-una-pierna'], null) },
    prehab: ['mov-respiracion-diafragmatica', 'mov-dead-bug-suave', 'mov-bird-dog', 'mov-gato-camello'],
  }),
  c({
    id: 'tobillo-rigido', nombre: 'Tobillo con poca flexión',
    breve: 'La rodilla no avanza sobre el pie sin que se despegue el talón.',
    general: ['Moviliza el tobillo antes (rodilla a la pared).'],
    porEfecto: {
      'menos-tobillo': { tipo: 'recomendado', texto: 'Pide menos flexión de tobillo: los talones se despegan menos.' },
      'mas-tobillo': { tipo: 'precaucion', texto: 'Pide más tobillo: si el talón se despega, usa cuña, sube los pies o alarga el paso.' },
    },
    porFamilia: {
      rodilla: ['Una cuña baja (1–2 cm) bajo los talones o la versión con talones elevados.', 'Si el talón se despega, ensancha un poco la base o abre algo las puntas.'],
      impacto: ['Aterriza con el pie entero; si el talón no apoya, reduce la altura.'],
    },
    porEjercicio: { ...para(PRENSAS, ['Sube un poco los pies en la plataforma si los talones se despegan abajo.']) },
    animacion: {
      rodilla: { cuna: 1.5, claves: ['Talones apoyados sobre la cuña (1–2 cm)', 'Los talones no se despegan'] },
    },
    // En la prensa los pies van sobre una plataforma inclinada: no hay cuña, se suben los pies (ver el texto).
    animacionPorEjercicio: { ...Object.fromEntries(PRENSAS.map((id) => [id, null])) },
    prehab: ['mov-tobillo-pared', 'mov-gemelos-pared'],
  }),
  c({
    id: 'hombro', nombre: 'Hombro sensible (pinzamiento)',
    breve: 'Molestia en la parte alta o delantera del hombro al elevar el brazo.',
    general: ['Evita los tramos que duelen por encima de la cabeza; trabaja por debajo de ellos.', 'Agarre neutro y brazos en el plano del omóplato (un poco por delante).'],
    porEfecto: {
      'agarre-neutro': { tipo: 'recomendado', texto: 'Más cómodo para el hombro: menos riesgo de pinzamiento.' },
    },
    porFamilia: {
      empuje: ['Codos a 30–60° del tronco y baja hasta donde el hombro no se adelanta.'],
      'empuje-vertical': ['Prueba el press inclinado o con agarre neutro antes que el press vertical completo.'],
      brazo: ['Elevaciones laterales con el pulgar ligeramente hacia arriba y sin pasar la altura del hombro.'],
      traccion: ['Jalón por delante, nunca tras la nuca.'],
    },
    animacion: {
      empuje: {
        recorrido: { extremo: 0, k: 0.8 },
        lateral: { claves: ['Baja hasta donde el hombro no se adelanta', 'Codos a 30–60° del tronco (visto desde arriba)'] },
      },
      'empuje-vertical': {
        recorrido: { extremo: 1, k: 0.85 },
        lateral: { claves: ['Sube hasta donde no molesta, sin llegar al tope por encima de la cabeza', 'Agarre neutro o press inclinado, si molesta'] },
      },
    },
    prehab: ['mov-isometrico-hombro-pared', 'mov-rotacion-externa-banda', 'mov-toracica-rodillo'],
  }),
  c({
    id: 'pata-de-ganso', nombre: 'Tendinopatía de la pata de ganso',
    breve: 'Molestia en la cara interna de la rodilla, justo debajo de la articulación, donde se insertan el sartorio, el grácil (aductores) y el semitendinoso (isquios).',
    general: [
      'Sube la carga de a poco: no aumentes peso y series a la vez, y deja unas 48 h entre las sesiones que cargan fuerte isquios o aductores.',
      'Trabaja lento y controlado: el tendón tolera mejor la carga lenta que la rápida.',
      'Una molestia que aparece al cargar pero vuelve a tu nivel de base en 24 h es razonable; si al día siguiente estás peor, baja carga o volumen la próxima vez.',
    ],
    porFamilia: {
      bisagra: ['El peso muerto rumano carga el semitendinoso: rodillas con una flexión suave y fija, pies sin girar hacia dentro y una carga que controles de principio a fin.'],
      rodilla: ['Búlgaras, prensa y zancadas: la rodilla sigue la línea del 2.º–3.er dedo sin cerrarse; recorta el recorrido si la cara interna molesta.'],
      pierna: ['En máquinas de pierna, rodilla alineada con el pie, sin balanceo y sin soltar el peso de golpe.'],
      impacto: ['El tendón responde peor a las cargas rápidas: empieza con saltos bajos y pocas repeticiones, y sube solo si el día siguiente queda en tu base.'],
    },
    porEjercicio: {
      'ej-curl-femoral': ['Los isquios tiran del tendón: recorrido controlado, bajada lenta y pies en posición neutra. No lo juntes el mismo día con otro ejercicio fuerte de isquios.'],
      'ej-curl-isquios-deslizante': ['Los isquios tiran del tendón: baja lento y sube la dificultad poco a poco.'],
      ...para(['ej-aduccion-maquina', 'ej-aduccion-polea'], ['El grácil es parte de la inserción: empieza ligero, sin pasar de lo que controlas, y sube solo si la cara interna de la rodilla no responde.']),
      'ej-arrastre-zancada-lateral': ['Trabaja el grácil, parte de la inserción: peso ligero, arrastre lento y para si la cara interna de la rodilla responde.'],
      'ej-elevacion-piernas': ['Los flexores de cadera incluyen al sartorio, que forma parte de la inserción: empieza ligero y sin rotar la pierna hacia fuera.'],
    },
    animacion: {
      rodilla: {
        flexion: [0, 80],
        frente: { guias: [{ t: 'vertical', por: 'tobillo.0', alto: 60 }, { t: 'vertical', por: 'tobillo.1', alto: 60 }], claves: ['La rodilla sigue la línea del 2.º–3.er dedo, sin cerrarse', 'Recorta el recorrido si la cara interna molesta'] },
        claves: ['Recorrido más corto: baja hasta donde la cara interna no molesta', 'Sube lento y sin rebotes'],
      },
      bisagra: {
        lateral: {
          guias: [{ t: 'angulo', vertice: 'rodilla.0', a: 'cadera', b: 'tobillo.0' }],
          claves: ['Rodillas con una flexión suave y fija', 'Baja lento y sin soltar el peso de golpe'],
        },
      },
    },
    animacionPorEjercicio: { ...para(['ej-hip-thrust', 'ej-hip-thrust-unilateral', 'ej-puente-gluteo', 'ej-puente-una-pierna'], null) },
    prehab: ['mov-isometrico-isquios', 'mov-aduccion-isometrica', 'mov-puente-gluteo-pausa'],
  }),
  c({
    id: 'ligamento-medial', nombre: 'Ligamento medial de la rodilla',
    breve: 'Molestia en el lado interno de la rodilla que sube cuando la rodilla se va hacia dentro o gira con el pie fijo.',
    general: [
      'Evita que la rodilla se cierre hacia dentro y los giros bruscos con el pie apoyado.',
      'Trabaja en rangos sin dolor y sube la carga de a poco.',
    ],
    porFamilia: {
      rodilla: ['Pies bien apoyados y rodilla sobre la línea del 2.º–3.er dedo; en búlgaras y zancadas, base ancha, como sobre dos rieles.'],
      impacto: ['Aterriza con las rodillas sobre los pies; evita saltos con giro y cambios de dirección hasta que los controles.'],
      pierna: ['En máquinas, ajusta el asiento para que la rodilla no se desvíe, y evita soltar el peso de golpe.'],
    },
    porEjercicio: {
      'ej-zancada-lateral': ['La zancada lateral carga la cara interna de la rodilla: acorta el paso y baja la carga hasta que la controles.'],
      'ej-salto-lateral': ['Cambia de dirección con la rodilla sobre el pie; empieza con saltos pequeños.'],
    },
    animacion: {
      rodilla: {
        frente: { guias: [{ t: 'vertical', por: 'tobillo.0', alto: 60 }, { t: 'vertical', por: 'tobillo.1', alto: 60 }], claves: ['Rodilla sobre la línea del 2.º–3.er dedo: no se cierra ni gira', 'Pies bien apoyados, sin girar con el pie fijo'] },
      },
    },
    animacionPorEjercicio: {
      // Búlgaras y zancadas: base ancha, como sobre dos rieles; se marca con la línea entre los tobillos.
      ...para(DIVIDIDAS, {
        frente: {
          guias: [{ t: 'vertical', por: 'tobillo.0', alto: 60 }, { t: 'vertical', por: 'tobillo.1', alto: 60 }, { t: 'linea', de: 'tobillo.0', a: 'tobillo.1', mas: 6 }],
          claves: ['Base ancha, como sobre dos rieles', 'Rodilla de delante sobre la línea del 2.º–3.er dedo'],
        },
      }),
    },
    prehab: ['mov-caminata-lateral-banda', 'mov-isometrico-gluteo-medio', 'mov-puente-banda-clamshell'],
  }),
];

export const condicionDe = (id: CondicionId) => CONDICIONES.find((x) => x.id === id);

/** Consejos de una condición para un ejercicio: los propios del ejercicio, los de su familia y los generales. Vacío si no aplica. */
export function consejosPara(cond: Condicion, e: Pick<Ejercicio, 'id' | 'patron' | 'musculosPrimarios'>): string[] {
  const propios = cond.porEjercicio?.[e.id] ?? [];
  const familia = cond.porFamilia[familiaDe(e)] ?? [];
  if (propios.length === 0 && familia.length === 0) return [];
  return [...propios, ...familia, ...cond.general];
}

/** Condiciones con algún consejo para este ejercicio. */
export const condicionesPara = (e: Pick<Ejercicio, 'id' | 'patron' | 'musculosPrimarios'>) =>
  CONDICIONES.filter((cond) => consejosPara(cond, e).length > 0);

/** Ajuste de animación de una condición para un ejercicio: el propio del ejercicio (o `null`) o el de su familia. */
export function ajusteAnimacionDe(cond: Condicion, e: Pick<Ejercicio, 'id' | 'patron' | 'musculosPrimarios'>): AjusteAnimacion | null {
  const propio = cond.animacionPorEjercicio?.[e.id];
  if (propio !== undefined) return propio;
  return cond.animacion?.[familiaDe(e)] ?? null;
}

/**
 * Nota de una condición para una colocación: la propia de la colocación (si no se repite en otras) o la del catálogo
 * según sus efectos. Si hay varias, manda la precaución.
 */
export function notaDe(
  e: { efectos?: EfectoEnfoque[]; condiciones?: Partial<Record<CondicionId, NotaCondicion>> }, id: CondicionId,
): NotaCondicion | undefined {
  const propia = e.condiciones?.[id];
  if (propia) return propia;
  const porEfecto = condicionDe(id)?.porEfecto;
  const notas = (e.efectos ?? []).flatMap((ef) => (porEfecto?.[ef] ? [porEfecto[ef]!] : []));
  return notas.find((n) => n.tipo === 'precaucion') ?? notas[0];
}

/** Condiciones que tienen alguna nota para una colocación. */
export const condicionesDeEnfoque = (e: Parameters<typeof notaDe>[0]): CondicionId[] => CONDICIONES.filter((c) => notaDe(e, c.id)).map((c) => c.id);
