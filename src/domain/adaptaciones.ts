import { TRAZA } from './tecnica/base';
import type { Ejercicio, Trazabilidad } from './types';

/**
 * Adaptaciones por condición frecuente (valgo, pie plano, hiperlaxitud, condromalacia, discinesia escapular…): consejos
 * cortos de ejecución según el tipo de ejercicio y, para algunos ejercicios, consejos propios. Son pautas generales de
 * entrenamiento, no un tratamiento: si tienes un diagnóstico, manda la pauta de tu profesional. Redactado por un modelo
 * de lenguaje a partir de criterios generales de biomecánica; queda en borrador hasta su revisión profesional.
 */

export type CondicionId =
  | 'valgo' | 'pie-plano' | 'hiperlaxitud' | 'condromalacia' | 'discinesia-escapular' | 'lumbar' | 'tobillo-rigido' | 'hombro';

/** Familia de ejercicio a efectos de los consejos. */
export type Familia = 'rodilla' | 'bisagra' | 'impacto' | 'pierna' | 'pantorrilla' | 'empuje' | 'empuje-vertical' | 'traccion' | 'brazo' | 'core';

export interface Condicion extends Trazabilidad {
  id: CondicionId;
  nombre: string;
  /** Qué es, en una línea y sin diagnosticar. */
  breve: string;
  /** Consejos que valen para cualquier ejercicio en el que aplique. */
  general: string[];
  porFamilia: Partial<Record<Familia, string[]>>;
  porEjercicio?: Record<string, string[]>;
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
const para = (ids: string[], consejos: string[]) => Object.fromEntries(ids.map((id) => [id, consejos]));

export const CONDICIONES: Condicion[] = [
  c({
    id: 'valgo', nombre: 'Valgo de rodilla',
    breve: 'Las rodillas tienden a irse hacia dentro al doblarlas o al aterrizar.',
    general: ['La rodilla sigue la línea del 2.º–3.er dedo: compruébalo en la vista «Tu vista» o en un espejo.', 'Activa el glúteo medio antes de entrenar.'],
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
    prehab: ['mov-isometrico-cuadriceps', 'mov-isometrico-gluteo-medio', 'mov-cuadriceps-de-pie'],
  }),
  c({
    id: 'discinesia-escapular', nombre: 'Discinesia escapular',
    breve: 'El omóplato no se mueve con control: se despega, se adelanta o sube antes de tiempo.',
    general: ['Antes de cargar, coloca los omóplatos: ligeramente abajo y atrás, sin sacar pecho a la fuerza.', 'Hombros lejos de las orejas en todo el recorrido.'],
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
    prehab: ['mov-serrato-pared', 'mov-retraccion-escapular-banda', 'mov-rotacion-externa-banda', 'mov-deslizamientos-pared'],
  }),
  c({
    id: 'lumbar', nombre: 'Molestia lumbar o hiperlordosis',
    breve: 'Molestia en la zona lumbar o tendencia a arquear mucho la espalda baja.',
    general: ['Exhala y baja las costillas antes de cada repetición: el abdomen sujeta la pelvis.', 'Recorta el recorrido antes de que la pelvis se enrolle o la espalda se arquee.'],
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
    prehab: ['mov-respiracion-diafragmatica', 'mov-dead-bug-suave', 'mov-bird-dog', 'mov-gato-camello'],
  }),
  c({
    id: 'tobillo-rigido', nombre: 'Tobillo con poca flexión',
    breve: 'La rodilla no avanza sobre el pie sin que se despegue el talón.',
    general: ['Moviliza el tobillo antes (rodilla a la pared).'],
    porFamilia: {
      rodilla: ['Una cuña baja (1–2 cm) bajo los talones o la versión con talones elevados.', 'Si el talón se despega, ensancha un poco la base o abre algo las puntas.'],
      impacto: ['Aterriza con el pie entero; si el talón no apoya, reduce la altura.'],
    },
    porEjercicio: { ...para(PRENSAS, ['Sube un poco los pies en la plataforma si los talones se despegan abajo.']) },
    prehab: ['mov-tobillo-pared', 'mov-gemelos-pared'],
  }),
  c({
    id: 'hombro', nombre: 'Hombro sensible (pinzamiento)',
    breve: 'Molestia en la parte alta o delantera del hombro al elevar el brazo.',
    general: ['Evita los tramos que duelen por encima de la cabeza; trabaja por debajo de ellos.', 'Agarre neutro y brazos en el plano del omóplato (un poco por delante).'],
    porFamilia: {
      empuje: ['Codos a 30–60° del tronco y baja hasta donde el hombro no se adelanta.'],
      'empuje-vertical': ['Prueba el press inclinado o con agarre neutro antes que el press vertical completo.'],
      brazo: ['Elevaciones laterales con el pulgar ligeramente hacia arriba y sin pasar la altura del hombro.'],
      traccion: ['Jalón por delante, nunca tras la nuca.'],
    },
    prehab: ['mov-isometrico-hombro-pared', 'mov-rotacion-externa-banda', 'mov-toracica-rodillo'],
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
