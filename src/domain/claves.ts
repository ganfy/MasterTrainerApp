import { validarTrazabilidad } from './trazabilidad';
import type { Trazabilidad } from './types';

/**
 * Claves de ejecución por ejercicio y por entrada de prehab, tomadas de las recomendaciones del «Atlas biomecánico de
 * miembro inferior» (v1.0, paquete aportado por la usuaria). De ese paquete se usan solo los textos: sus ilustraciones
 * no se usan porque son imprecisas. El atlas no cita una fuente por cada indicación y su origen probable es un modelo de
 * lenguaje, así que todo entra como borrador, a la espera de revisión profesional. Son referencias de observación, no
 * umbrales clínicos: no hay un ángulo universal (por ejemplo, 90°) y el recorrido se adapta a cada persona.
 */

export type Articulacion = 'pies' | 'rodillas' | 'caderaColumna' | 'brazos' | 'recorrido';

export const ETIQUETA_ARTICULACION: Record<Articulacion, string> = {
  pies: 'Pies y tobillos',
  rodillas: 'Rodillas',
  caderaColumna: 'Cadera y columna',
  brazos: 'Codos, manos y hombros',
  recorrido: 'Recorrido',
};

export interface ClavesEjecucion extends Trazabilidad {
  id: string;
  /** Nombre del movimiento en el atlas. */
  nombre: string;
  ejercicioIds: string[];
  movilidadIds: string[];
  /** Qué hacer (se muestran con ✓). */
  claves: string[];
  /** Compensaciones frecuentes que conviene evitar (se muestran con ✗). */
  evitar: string[];
  articulaciones: Record<Articulacion, string>;
}

/** Procedencia y referencias que cita el propio atlas (criterio general, no fuente de cada frase). */
export const PROCEDENCIA = 'Atlas biomecánico de miembro inferior v1.0 (paquete aportado por la usuaria; textos, sin sus ilustraciones).';
export const REFERENCIAS_ATLAS = [
  'https://www.jospt.org/doi/10.2519/jospt.2019.0302',
  'https://www.massgeneral.org/assets/mgh/pdf/orthopaedics/sports-medicine/physical-therapy/rehabilitation-protocol-for-patellofemoral-pain.pdf',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC11792096/',
];

const TRAZA: Trazabilidad = {
  fuente: 'por completar',
  origen: 'investigación',
  estado: 'borrador',
  confianza: 'bajo',
  aplicaA: 'general',
  revisadoPor: null,
  fechaRevision: null,
  generadoPorModelo: true,
};

type Datos = Omit<ClavesEjecucion, keyof Trazabilidad>;
const c = (d: Datos): ClavesEjecucion => ({ ...TRAZA, ...d });

/** Referencia general de alineación, como la fila inferior de una lámina de técnica. */
export const ALINEACION_GENERAL: Array<{ titulo: string; texto: string }> = [
  { titulo: 'Pie (trípode)', texto: 'Presión repartida entre talón, base del dedo gordo y base del meñique. La orientación de las puntas es individual.' },
  { titulo: 'Rodilla y pie', texto: 'La rodilla sigue más o menos la dirección de los dedos (segundo o tercero). Evita que se cierre hacia dentro, sin forzar una apertura artificial.' },
  { titulo: 'Cadera y pelvis', texto: 'Controla la rotación y la inclinación de la pelvis. En las bisagras la cadera viaja atrás; en los empujes, no extiendas la zona lumbar.' },
  { titulo: 'Columna y tronco', texto: 'Busca una posición estable y controlada, no una postura rígida igual para todos: la inclinación depende del ejercicio y de tus proporciones.' },
  { titulo: 'Codos y hombros', texto: 'La trayectoria depende del gesto y del agarre. Muñeca y antebrazo cómodos; no hay un ángulo único para todos los ejercicios.' },
  { titulo: 'Máquinas', texto: 'Alinea el eje de giro con la articulación que se mueve y ajusta asiento, respaldo y rodillos antes de cargar.' },
];

export const CLAVES: ClavesEjecucion[] = [
  c({
    id: 'cl-prensa', nombre: 'Prensa en trineo', ejercicioIds: ['ej-prensa-trineo', 'ej-prensa-piernas'], movilidadIds: [],
    claves: [
      'Apoya pelvis y espalda en el respaldo: al bajar, la pelvis no se enrolla.',
      'Pies a una anchura cómoda; las rodillas siguen la dirección de los dedos.',
      'Extiende sin bloquear de golpe y baja solo hasta donde mantienes el contacto lumbar y pélvico.',
    ],
    evitar: ['Despegar el sacro o la zona lumbar del respaldo', 'Rebotar en el fondo', 'Bloquear bruscamente las rodillas'],
    articulaciones: {
      pies: 'Planta entera apoyada; ancho y giro de las puntas cómodos, sin que se despegue el talón ni el borde del pie.',
      rodillas: 'Siguen el segundo o tercer dedo al bajar y al subir.',
      caderaColumna: 'Sacro y espalda apoyados; la profundidad se limita antes de que la pelvis se enrolle.',
      brazos: 'Manos en las asas, codos flexionados y hombros abajo: el agarre no tira del trineo.',
      recorrido: 'No hay un ángulo obligatorio de 90°: el rango es individual y arriba no se bloquea.',
    },
  }),
  c({
    id: 'cl-prensa-unilateral', nombre: 'Prensa a una pierna', ejercicioIds: ['ej-prensa-unilateral'], movilidadIds: [],
    claves: [
      'Las dos caderas siguen apoyadas y la pelvis no gira.',
      'La rodilla de trabajo sigue el segundo o tercer dedo, sin irse hacia dentro.',
      'Acorta el recorrido si la pelvis se despega o la rodilla pierde el control.',
    ],
    evitar: ['Girar la pelvis para completar la repetición', 'Llevar la rodilla hacia dentro', 'Usar una carga que obligue a compensar'],
    articulaciones: {
      pies: 'Pie de trabajo centrado en la plataforma, con talón y antepié apoyados.',
      rodillas: 'La de trabajo sigue la línea del pie; la pierna libre no ayuda a empujar.',
      caderaColumna: 'Las dos mitades de la pelvis apoyadas, sin girar ni elevar un lado.',
      brazos: 'Manos en las asas para estabilizar el tronco; hombros relajados.',
      recorrido: 'Menos rango si la pelvis se despega o rota; sin bloqueo final.',
    },
  }),
  c({
    id: 'cl-sentadilla', nombre: 'Sentadilla (Smith y con barra)', ejercicioIds: ['ej-sentadilla-smith', 'ej-sentadilla-barra', 'ej-sentadilla-caja', 'ej-sentadilla-talones-elevados'], movilidadIds: ['mov-sentadilla-aire', 'mov-sentadilla-profunda-pausa'],
    claves: [
      'Apoya el pie en tres puntos: talón, base del dedo gordo y base del meñique.',
      'Deja que las rodillas avancen según tu cuerpo; siguen más o menos la línea de los dedos.',
      'Baja hasta donde controlas la pelvis, el tronco y el apoyo del pie.',
    ],
    evitar: ['Levantar los talones', 'Llevar las rodillas hacia dentro', 'Forzar una profundidad que redondee la zona lumbar'],
    articulaciones: {
      pies: 'Base cómoda entre el ancho de cadera y el de hombros; puntas según tu anatomía y apoyo completo.',
      rodillas: 'Pueden pasar por delante de los pies; siguen la orientación de los dedos sin cerrarse hacia dentro.',
      caderaColumna: 'Abdomen firme; el tronco se inclina lo necesario para mantener el equilibrio y el control lumbopélvico.',
      brazos: 'Barra sobre la parte alta de la espalda; muñecas rectas y codos cómodos, bajo la barra o algo detrás.',
      recorrido: 'Profundidad hasta donde se mantienen el apoyo del pie y el control de la pelvis; no se impone 90°.',
    },
  }),
  c({
    id: 'cl-goblet', nombre: 'Sentadilla goblet', ejercicioIds: ['ej-sentadilla-goblet'], movilidadIds: [],
    claves: [
      'Sostén la mancuerna cerca del esternón, con los codos hacia abajo.',
      'Mantén el peso repartido en el trípode del pie.',
      'Las rodillas acompañan la orientación del pie; no fuerces una apertura fija.',
    ],
    evitar: ['Alejar la carga del cuerpo', 'Perder el apoyo del talón', 'Dejar que las rodillas se cierren hacia dentro'],
    articulaciones: {
      pies: 'Apoyo en trípode; separación y apertura naturales.',
      rodillas: 'Siguen el segundo o tercer dedo; no hace falta empujarlas hacia fuera.',
      caderaColumna: 'La cadera baja entre los pies; columna estable y costillas controladas.',
      brazos: 'Mancuerna cerca del esternón; los codos apuntan abajo y no se abren.',
      recorrido: 'La profundidad depende del control de tobillo y cadera y de la estabilidad del tronco.',
    },
  }),
  c({
    id: 'cl-peso-muerto-rumano', nombre: 'Peso muerto rumano', ejercicioIds: ['ej-peso-muerto-rumano'], movilidadIds: [],
    claves: [
      'Lleva la cadera atrás con las rodillas suavemente flexionadas.',
      'Carga cerca de muslos y piernas, con los brazos largos.',
      'Detén la bajada cuando ya no puedas mantener la columna y la pelvis estables.',
    ],
    evitar: ['Convertirlo en una sentadilla', 'Alejar las pesas de las piernas', 'Redondear la zona lumbar para ganar recorrido'],
    articulaciones: {
      pies: 'Al ancho de la cadera, con el peso repartido y presión estable en el medio del pie.',
      rodillas: 'Flexión suave que se mantiene casi igual durante todo el movimiento.',
      caderaColumna: 'Cadera atrás, columna y pelvis estables; paras al perder la posición.',
      brazos: 'Brazos largos, sin doblar los codos; pesas cerca de muslos y piernas.',
      recorrido: 'Termina según la flexibilidad de los isquiotibiales y el control lumbopélvico, no al tocar el suelo.',
    },
  }),
  c({
    id: 'cl-peso-muerto-unilateral', nombre: 'Peso muerto a una pierna', ejercicioIds: ['ej-peso-muerto-unilateral'], movilidadIds: [],
    claves: [
      'Mantén una ligera flexión en la rodilla de apoyo.',
      'La pierna libre se alarga atrás mientras el tronco se inclina como una sola pieza.',
      'Las dos crestas de la pelvis miran al suelo; usa un apoyo si hace falta.',
    ],
    evitar: ['Abrir la pelvis hacia el lado de la pierna libre', 'Girar el tronco', 'Perder el trípode del pie de apoyo'],
    articulaciones: {
      pies: 'Trípode del pie de apoyo; la pierna libre va atrás sin abrir la punta.',
      rodillas: 'La de apoyo, desbloqueada y estable, orientada con el pie.',
      caderaColumna: 'Bisagra desde la cadera; la pelvis queda cuadrada al suelo, sin rotar.',
      brazos: 'Brazos largos, carga cerca de la pierna y hombros nivelados.',
      recorrido: 'Acorta o apóyate con una mano si no mantienes el equilibrio y la pelvis.',
    },
  }),
  c({
    id: 'cl-hip-thrust', nombre: 'Hip thrust', ejercicioIds: ['ej-hip-thrust'], movilidadIds: [],
    claves: [
      'Apoya la parte baja de las escápulas en el banco: el banco no presiona el cuello.',
      'Arriba, termina con la cadera extendida y las costillas abajo, sin arquear la espalda.',
      'Las rodillas siguen la dirección de los pies; ajusta la distancia de los pies a tu palanca.',
    ],
    evitar: ['Arquear la zona lumbar arriba', 'Empujar con las puntas sin talones estables', 'Banco demasiado alto o apoyo en el cuello'],
    articulaciones: {
      pies: 'Separados a una anchura cómoda y enteros; a una distancia que deje la espinilla casi vertical arriba, si te resulta natural.',
      rodillas: 'Siguen la línea de los pies, sin cerrarse ni abrirse de más.',
      caderaColumna: 'Sube la pelvis hasta extender la cadera, con las costillas abajo y sin arquear la zona lumbar.',
      brazos: 'Escápulas sobre el banco y cuello libre; las manos estabilizan la carga sin subir los hombros.',
      recorrido: 'No fuerces la altura máxima: para cuando la cadera se extiende sin compensar con la zona lumbar.',
    },
  }),
  c({
    id: 'cl-hip-thrust-unilateral', nombre: 'Hip thrust a una pierna', ejercicioIds: ['ej-hip-thrust-unilateral'], movilidadIds: [],
    claves: [
      'Mantén la pelvis horizontal todo el recorrido.',
      'La rodilla de apoyo sigue la línea del pie y la cadera no gira.',
      'Acorta el rango o vuelve a la versión con dos piernas si aparecen compensaciones.',
    ],
    evitar: ['Que la pelvis caiga o gire', 'Impulsarse con la zona lumbar', 'Separar la rodilla del eje del pie'],
    articulaciones: {
      pies: 'Pie de apoyo firme; la pierna libre relajada y fuera del recorrido de la carga.',
      rodillas: 'La de apoyo, alineada con el pie, sin irse hacia dentro.',
      caderaColumna: 'Pelvis nivelada y al frente; extensión sin girar ni arquear la zona lumbar.',
      brazos: 'Escápulas apoyadas; las manos pueden sujetar el banco o la carga.',
      recorrido: 'Menos amplitud que con dos piernas si la pelvis pierde el nivel.',
    },
  }),
  c({
    id: 'cl-puente', nombre: 'Puente de glúteos', ejercicioIds: ['ej-puente-gluteo', 'ej-puente-una-pierna'], movilidadIds: ['mov-puente-gluteo-pausa'],
    claves: [
      'Espalda alta y pies en el suelo, con los pies a una distancia cómoda.',
      'Sube la pelvis hasta alinear hombros, cadera y rodillas sin arquear la espalda.',
      'Rodillas estables, sin juntarlas ni abrirlas de más.',
    ],
    evitar: ['Empujar desde la zona lumbar', 'Llevar la cadera más allá de la línea', 'Perder el apoyo uniforme de los pies'],
    articulaciones: {
      pies: 'Planos y a una distancia cómoda; los talones no se despegan.',
      rodillas: 'Siguen a los pies y se mantienen estables.',
      caderaColumna: 'Sube la cadera sin separar las costillas ni arquear la zona lumbar.',
      brazos: 'Brazos a los lados y hombros relajados.',
      recorrido: 'Termina al extender la cadera con control, no al subir lo máximo.',
    },
  }),
  c({
    id: 'cl-bulgara', nombre: 'Sentadilla búlgara', ejercicioIds: ['ej-sentadilla-bulgara'], movilidadIds: [],
    claves: [
      'Empeine o punta del pie de atrás sobre un apoyo estable y bajo.',
      'El tronco puede inclinarse un poco según el énfasis y tu movilidad.',
      'La rodilla de delante acompaña al pie; la pelvis mira al frente.',
    ],
    evitar: ['Una base demasiado estrecha a lo ancho', 'Que la rodilla de delante se cierre hacia dentro', 'Empujar de más con la pierna de atrás'],
    articulaciones: {
      pies: 'Pie de delante entero y base con anchura lateral suficiente.',
      rodillas: 'La de delante sigue al pie; la de atrás baja con control, sin necesidad de tocar el suelo.',
      caderaColumna: 'Pelvis al frente; la inclinación del tronco se ajusta al énfasis y al equilibrio.',
      brazos: 'Mancuernas a los lados con los brazos largos y hombros nivelados.',
      recorrido: 'Ajusta el largo del paso y la altura del apoyo; rango sin dolor ni pérdida de equilibrio.',
    },
  }),
  c({
    id: 'cl-zancada', nombre: 'Zancada hacia atrás', ejercicioIds: ['ej-zancada-atras', 'ej-sentadilla-dividida', 'ej-zancada-caminando'], movilidadIds: ['mov-zancada-caminando'],
    claves: [
      'Paso atrás suficiente para mantener el equilibrio y doblar las dos rodillas.',
      'Baja en vertical dentro de un rango que controles.',
      'Pelvis estable y rodilla de delante alineada con el pie.',
    ],
    evitar: ['Pisar en una sola línea, como en una cuerda floja', 'Impulsarse o dejarse caer sobre la pierna de atrás', 'Que la rodilla de delante se cierre hacia dentro'],
    articulaciones: {
      pies: 'Paso atrás con separación lateral natural; los dos pies forman una base estable.',
      rodillas: 'La de delante acompaña a los dedos; la de atrás baja hacia el suelo.',
      caderaColumna: 'Tronco estable, pelvis al frente y descenso vertical.',
      brazos: 'Brazos a los lados si usas mancuernas, sin encoger los hombros.',
      recorrido: 'El largo del paso es individual; no hace falta llegar a un ángulo exacto.',
    },
  }),
  c({
    id: 'cl-zancada-lateral', nombre: 'Zancada lateral', ejercicioIds: ['ej-zancada-lateral'], movilidadIds: [],
    claves: [
      'Paso lateral amplio pero controlable, con el pie que recibe entero en el suelo.',
      'Lleva la cadera atrás y dobla la rodilla del lado que carga.',
      'La otra pierna puede quedar más estirada; la rodilla sigue a los dedos.',
    ],
    evitar: ['Despegar el talón del lado que carga', 'Que la rodilla se cierre hacia dentro', 'Forzar la amplitud sin movilidad suficiente'],
    articulaciones: {
      pies: 'El pie de apoyo queda plantado, con la punta en su dirección natural.',
      rodillas: 'La del lado que carga sigue a los dedos; la otra, más estirada.',
      caderaColumna: 'Cadera atrás; el tronco puede inclinarse para equilibrar, sin girar de más.',
      brazos: 'Brazos al frente o carga cerca del cuerpo como contrapeso.',
      recorrido: 'Amplitud progresiva según la movilidad de aductores y tobillo.',
    },
  }),
  c({
    id: 'cl-subida-cajon', nombre: 'Subida al cajón', ejercicioIds: ['ej-subida-cajon'], movilidadIds: [],
    claves: [
      'Apoya toda la planta del pie que sube; el cajón debe permitirte controlar.',
      'Sube empujando sobre todo con la pierna de arriba, sin rebotar con la de abajo.',
      'Evita que la pelvis caiga o que la rodilla se vaya hacia dentro.',
    ],
    evitar: ['Impulsarse de más con el pie del suelo', 'Un cajón demasiado alto', 'Pelvis que cae o rodilla hacia dentro'],
    articulaciones: {
      pies: 'Pie de trabajo entero sobre el cajón, con una altura que te deje mantener el talón.',
      rodillas: 'La de apoyo sigue la dirección del pie al subir y al bajar.',
      caderaColumna: 'Pelvis nivelada, sin balancear el tronco.',
      brazos: 'Brazos libres o mancuernas a los lados; tronco estable.',
      recorrido: 'Empieza con poca altura y progresa sin perder el control de la bajada.',
    },
  }),
  c({
    id: 'cl-step-down', nombre: 'Descenso de escalón', ejercicioIds: ['ej-step-down', 'ej-sentadilla-una-pierna-caja'], movilidadIds: [],
    claves: [
      'Baja despacio con la pierna de apoyo; la otra busca el suelo.',
      'Pie de apoyo estable y pelvis nivelada.',
      'Empieza con poca altura y súbela solo si el control y la tolerancia se mantienen.',
    ],
    evitar: ['Dejarse caer rápido', 'Que la rodilla se vaya hacia dentro', 'Inclinar o dejar caer la pelvis para compensar'],
    articulaciones: {
      pies: 'Pie de apoyo entero sobre el cajón; el libre toca el suelo con suavidad.',
      rodillas: 'Controla la bajada sin que se cierre hacia dentro, y sin forzarla hacia fuera.',
      caderaColumna: 'Pelvis nivelada; tronco estable, con una inclinación pequeña si ayuda al equilibrio.',
      brazos: 'Brazos libres para equilibrarte o una mano en un apoyo.',
      recorrido: 'Altura baja al principio; progresa solo si bajas lento y con control.',
    },
  }),
  c({
    id: 'cl-extension-cuadriceps', nombre: 'Extensión de cuádriceps', ejercicioIds: ['ej-extension-cuadriceps', 'ej-extension-cuadriceps-unilateral'], movilidadIds: [],
    claves: [
      'Alinea el eje de giro de la máquina con la rodilla (cara externa).',
      'Rodillo en la parte baja de la tibia, por encima del tobillo.',
      'Extiende y flexiona con control, dentro del rango que toleras.',
    ],
    evitar: ['Eje de la máquina desalineado', 'Rodillo sobre el empeine o demasiado alto', 'Despegar la pelvis del asiento'],
    articulaciones: {
      pies: 'Tobillo apoyado contra el rodillo, pie neutro.',
      rodillas: 'El eje queda a la altura de la rodilla; el movimiento ocurre en la rodilla.',
      caderaColumna: 'Pelvis y espalda apoyadas; ajusta el asiento para no deslizarte.',
      brazos: 'Manos en las asas y hombros relajados.',
      recorrido: 'Cómodo y controlado, sin golpear los topes ni forzar el final.',
    },
  }),
  c({
    id: 'cl-curl-femoral', nombre: 'Curl femoral tumbada', ejercicioIds: ['ej-curl-femoral', 'ej-curl-femoral-unilateral'], movilidadIds: [],
    claves: [
      'Alinea la rodilla con el eje de giro de la máquina.',
      'Rodillo cerca del tendón de Aquiles, no sobre el talón.',
      'Pelvis apoyada, sin arquear la espalda al flexionar.',
    ],
    evitar: ['Levantar la pelvis', 'Rebotar al final del recorrido', 'Rodillo sobre la pantorrilla'],
    articulaciones: {
      pies: 'Rodillo cerca del tendón de Aquiles, sin presionar el talón.',
      rodillas: 'Alineadas con el eje de la máquina, sin girar las piernas.',
      caderaColumna: 'Pelvis en contacto con el banco y abdomen activo para no arquear.',
      brazos: 'Manos en las asas para estabilizar el tronco.',
      recorrido: 'Flexión controlada, sin rebote ni elevar la pelvis.',
    },
  }),
  c({
    id: 'cl-abduccion-maquina', nombre: 'Abducción de cadera en máquina', ejercicioIds: ['ej-abduccion-maquina', 'ej-abduccion-polea'], movilidadIds: [],
    claves: [
      'Ajusta respaldo y apoyos para que la pelvis se mantenga estable.',
      'Abre las piernas desde la cadera, sin balancear el tronco.',
      'Rango controlado, sin rebotes ni rotar la pelvis.',
    ],
    evitar: ['Inclinarte para mover más carga', 'Rebotar contra los topes', 'Rotar la pelvis hacia atrás'],
    articulaciones: {
      pies: 'Apoyados en el reposapiés si lo hay, en posición relajada.',
      rodillas: 'Las almohadillas apoyan en la parte baja del muslo, no sobre la rodilla.',
      caderaColumna: 'Pelvis neutra y apoyada; no te inclines para ganar recorrido.',
      brazos: 'Manos en las asas; hombros y cuello relajados.',
      recorrido: 'Abre hasta antes de que la pelvis rote o rebotes.',
    },
  }),
  c({
    id: 'cl-aduccion-maquina', nombre: 'Aducción de cadera en máquina', ejercicioIds: ['ej-aduccion-maquina', 'ej-aduccion-polea'], movilidadIds: ['mov-aduccion-isometrica'],
    claves: [
      'Ajusta la apertura inicial a un rango cómodo para la ingle.',
      'Acerca los muslos sin impulso y mantén la pelvis apoyada.',
      'Vuelve despacio, sin dejar que las placas golpeen.',
    ],
    evitar: ['Forzar una apertura excesiva', 'Rebotar al cerrar', 'Despegar la pelvis del respaldo'],
    articulaciones: {
      pies: 'Estables; no se usan para dar impulso.',
      rodillas: 'Las almohadillas van en la cara interna de los muslos, sin presionar la rodilla.',
      caderaColumna: 'Pelvis apoyada; la apertura inicial no se fuerza.',
      brazos: 'Manos en las asas y tronco estable.',
      recorrido: 'Cierra con control y vuelve sin golpear; amplitud cómoda para la ingle.',
    },
  }),
  c({
    id: 'cl-patada-gluteo', nombre: 'Extensión de cadera en polea', ejercicioIds: ['ej-patada-gluteo'], movilidadIds: [],
    claves: [
      'Sujétate al soporte y mantén el tronco estable.',
      'Lleva el muslo atrás desde la cadera, sin arquear la zona lumbar.',
      'Rodilla algo doblada o estirada de forma cómoda; pelvis cuadrada.',
    ],
    evitar: ['Balancear el tronco', 'Girar la pelvis', 'Convertir el gesto en un arqueo lumbar'],
    articulaciones: {
      pies: 'Pie de apoyo en trípode; la punta de la pierna que se mueve, natural.',
      rodillas: 'La de apoyo suave; la que se mueve, algo doblada o estirada cómoda.',
      caderaColumna: 'Pelvis cuadrada: el movimiento sale de la cadera, no de la zona lumbar.',
      brazos: 'Manos en el soporte, codos relajados y hombros nivelados.',
      recorrido: 'Extensión corta o moderada, sin rotar la pelvis.',
    },
  }),
  c({
    id: 'cl-talones-pie', nombre: 'Elevación de talones de pie', ejercicioIds: ['ej-gemelos-pie', 'ej-gemelos-unilateral'], movilidadIds: ['mov-elevacion-talones', 'mov-elevacion-talones-excentrica'],
    claves: [
      'Apoyo en el antepié, con la presión repartida entre la base del dedo gordo y la del meñique.',
      'Sube el talón sin que el tobillo se vaya hacia fuera o hacia dentro.',
      'Baja con control hasta tu rango, sin rebotes.',
    ],
    evitar: ['Rodar el pie hacia el borde externo', 'Rebotar abajo', 'Doblar las rodillas para impulsarte'],
    articulaciones: {
      pies: 'Apoyo en la base del dedo gordo y del meñique; dedos relajados.',
      rodillas: 'Estiradas sin bloquear; no se doblan para dar impulso.',
      caderaColumna: 'Tronco vertical y pelvis estable.',
      brazos: 'Las manos se sujetan a un apoyo sin colgar el peso del cuerpo.',
      recorrido: 'Sube y baja el talón con control dentro del rango del tobillo.',
    },
  }),
  c({
    id: 'cl-talones-sentada', nombre: 'Elevación de talones sentada', ejercicioIds: ['ej-gemelos-sentada'], movilidadIds: [],
    claves: [
      'Rodillas dobladas y almohadilla sobre los muslos, no sobre la rótula.',
      'Sube los talones desde el tobillo sin despegar el antepié.',
      'Controla la bajada sin que los tobillos se hundan hacia los lados.',
    ],
    evitar: ['Mover la rodilla en vez del tobillo', 'Despegar el antepié', 'Rebotar rápido'],
    articulaciones: {
      pies: 'Antepié sobre la plataforma y talones libres, con la presión repartida.',
      rodillas: 'Se mantienen dobladas; la almohadilla va en la parte baja del muslo.',
      caderaColumna: 'Pelvis y espalda apoyadas, sin balanceo.',
      brazos: 'Manos en las asas o en el asiento.',
      recorrido: 'Se mueve el tobillo, sin rebote y sin perder el contacto del antepié.',
    },
  }),
  c({
    id: 'cl-caminata-banda', nombre: 'Caminata lateral con banda', ejercicioIds: ['ej-caminata-banda'], movilidadIds: ['mov-caminata-lateral-banda'],
    claves: [
      'Banda donde puedas controlarla (rodillas o tobillos).',
      'Semiflexión suave de cadera y rodillas, tronco estable.',
      'Pasos cortos, sin arrastrar los pies ni dejar que las rodillas se cierren.',
    ],
    evitar: ['Balancear el tronco', 'Juntar los pies y perder la tensión', 'Girar los pies hacia fuera para compensar'],
    articulaciones: {
      pies: 'Paralelos o con su apertura natural; pasos cortos con el pie entero.',
      rodillas: 'Semiflexión suave, siguiendo a los pies sin irse hacia dentro.',
      caderaColumna: 'Cadera un poco atrás, pelvis estable y tronco sin balanceo.',
      brazos: 'Brazos libres o manos en la cadera; hombros relajados.',
      recorrido: 'Mantén la tensión de la banda sin juntar del todo los pies.',
    },
  }),
  c({
    id: 'cl-almeja', nombre: 'Almeja (clamshell)', ejercicioIds: ['ej-clamshell'], movilidadIds: ['mov-puente-banda-clamshell'],
    claves: [
      'De lado, con hombros, caderas y talones apilados.',
      'Pies juntos: abre la rodilla de arriba sin girar la pelvis.',
      'Amplitud pequeña si la pelvis empieza a rodar hacia atrás.',
    ],
    evitar: ['Separar los pies', 'Rodar la pelvis hacia atrás', 'Abrir más allá de lo que controla la cadera'],
    articulaciones: {
      pies: 'Talones juntos durante toda la apertura.',
      rodillas: 'Dobladas cómodas; se abre la de arriba sin mover la de abajo.',
      caderaColumna: 'Caderas apiladas y pelvis quieta.',
      brazos: 'Cabeza apoyada, hombros apilados y cuello relajado.',
      recorrido: 'Apertura pequeña o moderada, hasta antes de que rote la pelvis.',
    },
  }),
  c({
    id: 'cl-abduccion-tumbada', nombre: 'Abducción de cadera de lado', ejercicioIds: ['ej-abduccion-tumbada'], movilidadIds: ['mov-isometrico-gluteo-medio'],
    claves: [
      'Oreja, hombro, cadera y tobillo en línea; la pierna de arriba, un poco por detrás del tronco.',
      'Sube la pierna desde la cadera sin girar la punta hacia el techo.',
      'Para antes de que la pelvis suba o rote.',
    ],
    evitar: ['Rotar la cadera hacia atrás', 'Subir la pierna inclinando el tronco', 'Girar el pie hacia arriba'],
    articulaciones: {
      pies: 'Pie de arriba neutro o apuntando un poco al suelo.',
      rodillas: 'Estirada sin bloquear; pierna de arriba algo por detrás del tronco.',
      caderaColumna: 'Pelvis apilada, sin subir ni rotar al elevar la pierna.',
      brazos: 'Cabeza apoyada en el brazo y hombros relajados.',
      recorrido: 'Sube solo mientras la pelvis se mantiene estable, sin buscar altura.',
    },
  }),
  c({
    id: 'cl-extension-terminal', nombre: 'Extensión de rodilla contra banda', ejercicioIds: [], movilidadIds: ['mov-isometrico-cuadriceps'],
    claves: [
      'Banda anclada detrás de la rodilla y postura estable.',
      'Extiende (o empuja) activando el cuádriceps, sin mover la cadera.',
      'Sin bloqueo brusco ni hiperextensión: rango cómodo.',
    ],
    evitar: ['Hiperextender la rodilla', 'Mover la cadera para completar', 'Dejar que la rodilla se vaya hacia dentro'],
    articulaciones: {
      pies: 'Pie de trabajo entero apoyado.',
      rodillas: 'Empuja contra la banda sin hiperextender ni bloquear de golpe.',
      caderaColumna: 'Pelvis y tronco quietos.',
      brazos: 'Manos en un apoyo estable si hace falta; hombros relajados.',
      recorrido: 'Corto y controlado; con molestia, detente.',
    },
  }),
  c({
    id: 'cl-equilibrio', nombre: 'Equilibrio unipodal', ejercicioIds: ['ej-equilibrio-unipodal'], movilidadIds: [],
    claves: [
      'Trípode del pie de apoyo y rodilla desbloqueada.',
      'Pelvis nivelada y tronco estable; fija la mirada en un punto.',
      'Añade alcances o superficies inestables solo con el control básico sólido.',
    ],
    evitar: ['Bloquear la rodilla', 'Agarrar el suelo con los dedos de más', 'Dejar caer la pelvis'],
    articulaciones: {
      pies: 'Trípode del pie de apoyo, dedos relajados y arco controlado.',
      rodillas: 'La de apoyo desbloqueada y orientada con el pie.',
      caderaColumna: 'Pelvis nivelada, tronco quieto y mirada estable.',
      brazos: 'Brazos libres para equilibrarte; crúzalos solo cuando lo controles.',
      recorrido: 'Tiempo o alcances progresivos, con un apoyo cerca por seguridad.',
    },
  }),
  c({
    id: 'cl-tibial', nombre: 'Elevación de puntas', ejercicioIds: ['ej-tibial'], movilidadIds: ['mov-tibial-pared'],
    claves: [
      'Espalda en una pared, o un apoyo para mantener el equilibrio.',
      'Con los talones en el suelo, sube el antepié hacia las espinillas.',
      'Baja despacio, sin que los pies giren hacia fuera.',
    ],
    evitar: ['Despegar los talones', 'Balancear el cuerpo', 'Hacerlo con rebotes'],
    articulaciones: {
      pies: 'Talones en el suelo; sube el antepié.',
      rodillas: 'Suaves, sin doblarlas para dar impulso.',
      caderaColumna: 'Tronco apoyado o erguido y pelvis estable.',
      brazos: 'Manos en la pared o en un apoyo si lo usas.',
      recorrido: 'Sube las puntas y baja lento dentro del rango del tobillo.',
    },
  }),
  c({
    id: 'cl-tobillo-pared', nombre: 'Rodilla a la pared', ejercicioIds: [], movilidadIds: ['mov-tobillo-pared'],
    claves: [
      'Pie mirando al frente, a una distancia que te deje tocar la pared con la rodilla.',
      'Lleva la rodilla hacia el segundo o tercer dedo sin levantar el talón.',
      'Aléjate de la pared solo mientras el talón y el arco se mantienen.',
    ],
    evitar: ['Levantar el talón', 'Hundir el arco del pie', 'Girar el pie para ganar distancia'],
    articulaciones: {
      pies: 'Pie al frente; talón y trípode apoyados.',
      rodillas: 'Avanza hacia el segundo o tercer dedo sin irse hacia dentro.',
      caderaColumna: 'La pelvis avanza un poco; tronco estable.',
      brazos: 'Manos en la pared sin cargar los hombros.',
      recorrido: 'Más distancia a la pared solo si el talón y el arco siguen estables.',
    },
  }),
];

const POR_EJERCICIO = new Map<string, ClavesEjecucion>();
const POR_MOVILIDAD = new Map<string, ClavesEjecucion>();
for (const k of CLAVES) {
  for (const id of k.ejercicioIds) POR_EJERCICIO.set(id, k);
  for (const id of k.movilidadIds) POR_MOVILIDAD.set(id, k);
}

export const clavesDeEjercicio = (id: string): ClavesEjecucion | undefined => POR_EJERCICIO.get(id);
export const clavesDeMovilidad = (id: string): ClavesEjecucion | undefined => POR_MOVILIDAD.get(id);

/** Comprueba trazabilidad, ids repetidos y que cada id apunte a algo del catálogo. */
export function validarClaves(ejercicioIds: Iterable<string>, movilidadIds: Iterable<string>): string[] {
  const errores: string[] = [];
  const ej = new Set(ejercicioIds);
  const mov = new Set(movilidadIds);
  const vistos = new Set<string>();
  const usadosEj = new Set<string>();
  const usadosMov = new Set<string>();
  for (const k of CLAVES) {
    if (vistos.has(k.id)) errores.push(`${k.id}: id repetido`);
    vistos.add(k.id);
    for (const e of validarTrazabilidad(k as unknown as Record<string, unknown>)) errores.push(`${k.id}: ${e}`);
    if (k.claves.length < 2 || k.evitar.length < 2) errores.push(`${k.id}: faltan claves o errores`);
    for (const id of k.ejercicioIds) {
      if (!ej.has(id)) errores.push(`${k.id}: ejercicio desconocido ${id}`);
      if (usadosEj.has(id)) errores.push(`${k.id}: ${id} ya tiene claves`);
      usadosEj.add(id);
    }
    for (const id of k.movilidadIds) {
      if (!mov.has(id)) errores.push(`${k.id}: prehab desconocido ${id}`);
      if (usadosMov.has(id)) errores.push(`${k.id}: ${id} ya tiene claves`);
      usadosMov.add(id);
    }
  }
  return errores;
}
