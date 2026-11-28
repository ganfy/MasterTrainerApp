import type { CondicionId } from './adaptaciones';
import type { Agarre, Ejecucion, Prop } from './ejecucion';
import type { Pose } from './figura';
import { TRAZA } from './tecnica/base';
import type { Trazabilidad } from './types';
import type { VistaId } from './vistas3d';

/**
 * Enfoques: colocaciones o variantes de un mismo ejercicio que cambian qué músculos trabajan más (pies altos o bajos en
 * la prensa, paso corto o largo en la búlgara…). Cada enfoque trae sus músculos principales y secundarios, cómo
 * colocarse, qué cambia en la biomecánica y para qué condiciones conviene o pide cuidado.
 *
 * Los cambios de activación entre colocaciones son moderados: se desplaza el énfasis, no se aísla un músculo. Es
 * contenido redactado por un modelo de lenguaje a partir de criterios generales de biomecánica, en borrador.
 */

export interface NotaCondicion { tipo: 'recomendado' | 'precaucion'; texto: string }

export interface Enfoque {
  id: string;
  nombre: string;
  /** Etiqueta corta para el selector. */
  corto: string;
  como: string[];
  /** Qué cambia, en una línea. */
  efecto: string;
  primarios: string[];
  secundarios: string[];
  condiciones?: Partial<Record<CondicionId, NotaCondicion>>;
  /** Tren superior: cómo van las manos (se dibuja en el esquema del agarre). */
  agarre?: Agarre;
}

export interface GrupoEnfoques extends Trazabilidad {
  id: string;
  titulo: string;
  ejercicioIds: string[];
  /** Vista en primera persona y ejercicios que la muestran (todos si no se dice). */
  escena?: VistaId;
  escenaSolo?: string[];
  enfoques: Enfoque[];
  /** Enfoque por defecto. */
  base: string;
  /** Enfoque por defecto de un ejercicio concreto (el jalón neutro empieza en agarre neutro). */
  basePor?: Record<string, string>;
  nota: string;
}

const g = (d: Omit<GrupoEnfoques, keyof Trazabilidad>): GrupoEnfoques => ({ ...TRAZA, ...d });

const NOTA_GENERAL = 'La colocación desplaza el énfasis, no aísla un músculo: la profundidad, la carga y la técnica pesan más que unos centímetros.';

export const GRUPOS_ENFOQUE: GrupoEnfoques[] = [
  g({
    id: 'enf-prensa', titulo: 'Colocación de los pies', ejercicioIds: ['ej-prensa-piernas', 'ej-prensa-trineo'], escena: 'prensa', base: 'medio',
    nota: NOTA_GENERAL,
    enfoques: [
      {
        id: 'medio', nombre: 'Pies al centro', corto: 'Centro',
        como: ['Pies al ancho de las caderas, en el centro de la plataforma.', 'Puntas 10–15° hacia fuera.'],
        efecto: 'Reparte el trabajo entre cuádriceps y glúteo: la opción por defecto.',
        primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores'],
        condiciones: { condromalacia: { tipo: 'recomendado', texto: 'Buena opción con profundidad moderada.' } },
      },
      {
        id: 'altos', nombre: 'Pies altos', corto: 'Altos',
        como: ['Pies en la parte alta, sin que los dedos sobresalgan del borde.', 'Talones bien apoyados.'],
        efecto: 'Más flexión de cadera y menos de rodilla: más glúteo e isquiotibiales, menos cuádriceps. La pelvis se despega antes, así que bajas menos.',
        primarios: ['glúteo mayor'], secundarios: ['isquiotibiales', 'cuádriceps', 'aductores'],
        condiciones: {
          condromalacia: { tipo: 'recomendado', texto: 'La rodilla se dobla y avanza menos: suele tolerarse mejor.' },
          'tobillo-rigido': { tipo: 'recomendado', texto: 'Pide menos flexión de tobillo: los talones se despegan menos.' },
          lumbar: { tipo: 'precaucion', texto: 'La pelvis se enrolla antes: recorta el descenso.' },
        },
      },
      {
        id: 'bajos', nombre: 'Pies bajos', corto: 'Bajos',
        como: ['Pies en la parte baja, con los talones apoyados enteros.', 'Si el talón se despega, súbelos un poco.'],
        efecto: 'La rodilla se dobla y avanza más: más cuádriceps, menos glúteo. Exige buena flexión de tobillo.',
        primarios: ['cuádriceps'], secundarios: ['glúteo mayor'],
        condiciones: {
          condromalacia: { tipo: 'precaucion', texto: 'Más presión detrás de la rótula: rango corto o pies al centro.' },
          'tobillo-rigido': { tipo: 'precaucion', texto: 'Los talones tienden a despegarse: sube los pies.' },
        },
      },
      {
        id: 'ancho', nombre: 'Pies anchos, puntas fuera', corto: 'Anchos',
        como: ['Pies más anchos que los hombros.', 'Puntas 25–35° hacia fuera; las rodillas, en su dirección.'],
        efecto: 'La cadera se abre (abducción y rotación externa): más aductores y glúteo.',
        primarios: ['aductores', 'glúteo mayor'], secundarios: ['cuádriceps'],
        condiciones: {
          valgo: { tipo: 'precaucion', texto: 'Exige llevar las rodillas hacia las puntas: si se cierran, vuelve al centro.' },
          hiperlaxitud: { tipo: 'precaucion', texto: 'No abras más de lo que controlas con fuerza.' },
        },
      },
      {
        id: 'estrecho', nombre: 'Pies juntos', corto: 'Juntos',
        como: ['Pies a un puño de distancia, al centro.', 'Puntas casi al frente.'],
        efecto: 'Algo más de cuádriceps (diferencia pequeña); el recorrido útil se acorta antes de que la pelvis se despegue.',
        primarios: ['cuádriceps'], secundarios: ['glúteo mayor'],
        condiciones: { valgo: { tipo: 'precaucion', texto: 'Con base estrecha la rodilla tiende a cerrarse: vigílala.' } },
      },
    ],
  }),
  g({
    id: 'enf-prensa-una', titulo: 'Colocación del pie', ejercicioIds: ['ej-prensa-unilateral'], escena: 'prensa-una', base: 'medio',
    nota: NOTA_GENERAL,
    enfoques: [
      {
        id: 'medio', nombre: 'Pie al centro', corto: 'Centro',
        como: ['Pie en el centro, en línea con tu cadera.', 'Punta 10–15° hacia fuera.'],
        efecto: 'Cuádriceps y glúteo por igual.', primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores', 'glúteo medio'],
      },
      {
        id: 'altos', nombre: 'Pie alto', corto: 'Alto',
        como: ['Pie en la parte alta de la plataforma, talón apoyado.'],
        efecto: 'Más glúteo, menos cuádriceps; la pelvis tiende a girar antes, así que baja menos.',
        primarios: ['glúteo mayor'], secundarios: ['cuádriceps', 'isquiotibiales', 'glúteo medio'],
        condiciones: { condromalacia: { tipo: 'recomendado', texto: 'La rodilla avanza menos: suele tolerarse mejor.' } },
      },
      {
        id: 'bajos', nombre: 'Pie bajo', corto: 'Bajo',
        como: ['Pie en la parte baja, con el talón apoyado entero.'],
        efecto: 'Más cuádriceps; exige tobillo.',
        primarios: ['cuádriceps'], secundarios: ['glúteo mayor', 'glúteo medio'],
        condiciones: { condromalacia: { tipo: 'precaucion', texto: 'Más carga en la rótula: rango corto.' } },
      },
    ],
  }),
  g({
    id: 'enf-dividida', titulo: 'Largo del paso e inclinación', ejercicioIds: ['ej-sentadilla-bulgara', 'ej-sentadilla-dividida', 'ej-zancada-atras', 'ej-zancada-caminando'],
    escena: 'dividida', base: 'equilibrado', nota: NOTA_GENERAL,
    enfoques: [
      {
        id: 'cuadriceps', nombre: 'Paso corto, tronco erguido', corto: 'Paso corto',
        como: ['Separa poco los pies (en la búlgara, el de delante a unos 60–70 cm del banco).', 'Tronco casi vertical; la rodilla puede pasar la punta del pie si no molesta.'],
        efecto: 'Más flexión de rodilla: más cuádriceps.',
        primarios: ['cuádriceps'], secundarios: ['glúteo mayor', 'aductores'],
        condiciones: {
          condromalacia: { tipo: 'precaucion', texto: 'Más carga en la rótula: alarga el paso o baja menos.' },
          'tobillo-rigido': { tipo: 'precaucion', texto: 'Pide más tobillo: si el talón se despega, alarga el paso.' },
        },
      },
      {
        id: 'equilibrado', nombre: 'Paso medio', corto: 'Paso medio',
        como: ['Paso medio (en la búlgara, unos 80 cm del banco).', 'Tronco un poco inclinado (10–20°).'],
        efecto: 'Reparte cuádriceps y glúteo.', primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores', 'glúteo medio'],
      },
      {
        id: 'gluteo', nombre: 'Paso largo, tronco inclinado', corto: 'Paso largo',
        como: ['Paso largo (en la búlgara, unos 90–100 cm del banco).', 'Inclina el tronco desde la cadera (30–45°) con la espalda neutra; la espinilla queda casi vertical.'],
        efecto: 'Más flexión de cadera: más glúteo mayor y aductor mayor; la rodilla avanza menos.',
        primarios: ['glúteo mayor'], secundarios: ['cuádriceps', 'aductores', 'isquiotibiales'],
        condiciones: {
          condromalacia: { tipo: 'recomendado', texto: 'La rodilla avanza menos: suele molestar menos en la rótula.' },
          lumbar: { tipo: 'precaucion', texto: 'Inclínate desde la cadera, sin redondear la espalda.' },
        },
      },
    ],
  }),
  g({
    id: 'enf-sentadilla', titulo: 'Anchura de los pies', ejercicioIds: ['ej-sentadilla-goblet', 'ej-sentadilla-barra', 'ej-sentadilla-caja', 'ej-sentadilla-smith'],
    escena: 'sentadilla', base: 'caderas', nota: NOTA_GENERAL,
    enfoques: [
      {
        id: 'caderas', nombre: 'Ancho de caderas u hombros', corto: 'Normal',
        como: ['Pies al ancho de las caderas o de los hombros.', 'Puntas 10–30° hacia fuera: lo que te deje bajar cómoda.'],
        efecto: 'Cuádriceps y glúteo por igual; la profundidad depende de tu cadera y tu tobillo.',
        primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores'],
      },
      {
        id: 'sumo', nombre: 'Sumo (base ancha)', corto: 'Sumo',
        como: ['Pies bastante más anchos que los hombros.', 'Puntas 30–45° hacia fuera; rodillas hacia las puntas.'],
        efecto: 'Más aductores y glúteo; tronco más erguido y la rodilla avanza menos.',
        primarios: ['aductores', 'glúteo mayor'], secundarios: ['cuádriceps'],
        condiciones: {
          condromalacia: { tipo: 'recomendado', texto: 'La rodilla avanza menos: suele tolerarse mejor.' },
          valgo: { tipo: 'precaucion', texto: 'Pide rodillas hacia las puntas: si se cierran, estrecha la base.' },
          hiperlaxitud: { tipo: 'precaucion', texto: 'No abras más de lo que controlas.' },
        },
      },
      {
        id: 'estrecha', nombre: 'Pies juntos', corto: 'Juntos',
        como: ['Pies a un palmo, puntas casi al frente.', 'Talones apoyados: si se despegan, una cuña baja.'],
        efecto: 'Más flexión de rodilla y de tobillo: más cuádriceps.',
        primarios: ['cuádriceps'], secundarios: ['glúteo mayor'],
        condiciones: {
          'tobillo-rigido': { tipo: 'precaucion', texto: 'Exige mucho tobillo: usa cuña o ensancha.' },
          condromalacia: { tipo: 'precaucion', texto: 'Más carga en la rótula: profundidad parcial.' },
        },
      },
      {
        id: 'talones', nombre: 'Talones elevados (cuña)', corto: 'Talones arriba',
        como: ['Talones sobre una cuña o un disco de 1–3 cm, pies al ancho de caderas.', 'Tronco más erguido; las rodillas avanzan sobre los pies.'],
        efecto: 'Menos exigencia de tobillo y tronco más vertical: más cuádriceps, algo menos de glúteo.',
        primarios: ['cuádriceps'], secundarios: ['glúteo mayor', 'aductores'],
        condiciones: {
          'tobillo-rigido': { tipo: 'recomendado', texto: 'Compensa la falta de flexión de tobillo.' },
          condromalacia: { tipo: 'precaucion', texto: 'La rodilla avanza más: profundidad parcial.' },
        },
      },
    ],
  }),
  g({
    id: 'enf-hip-thrust', titulo: 'Distancia de los pies', ejercicioIds: ['ej-hip-thrust', 'ej-puente-gluteo'], escena: 'hipthrust', escenaSolo: ['ej-hip-thrust'],
    base: 'estandar', nota: NOTA_GENERAL,
    enfoques: [
      {
        id: 'estandar', nombre: 'Espinillas verticales', corto: 'Estándar',
        como: ['Pies a la distancia que, arriba, deja la espinilla vertical (rodilla a unos 90°).', 'Pies al ancho de las caderas, puntas un poco fuera.'],
        efecto: 'El glúteo mayor hace la mayor parte del trabajo.',
        primarios: ['glúteo mayor'], secundarios: ['isquiotibiales', 'aductores', 'cuádriceps'],
      },
      {
        id: 'cerca', nombre: 'Pies cerca', corto: 'Cerca',
        como: ['Pies más cerca del cuerpo: arriba la rodilla queda más cerrada que 90°.'],
        efecto: 'Más cuádriceps, menos isquiotibiales.',
        primarios: ['glúteo mayor', 'cuádriceps'], secundarios: ['aductores'],
        condiciones: { condromalacia: { tipo: 'precaucion', texto: 'Más flexión de rodilla con carga.' } },
      },
      {
        id: 'lejos', nombre: 'Pies lejos', corto: 'Lejos',
        como: ['Pies más lejos: arriba la rodilla queda más abierta que 90°.'],
        efecto: 'Más isquiotibiales, menos cuádriceps. Si da calambre en el isquio, acerca los pies.',
        primarios: ['glúteo mayor', 'isquiotibiales'], secundarios: ['aductores'],
        condiciones: { condromalacia: { tipo: 'recomendado', texto: 'Menos trabajo del cuádriceps: suele molestar menos en la rótula.' } },
      },
    ],
  }),
  // ---------- Tren inferior (más) ----------
  g({
    id: 'enf-hip-thrust-una', titulo: 'Distancia del pie', ejercicioIds: ['ej-hip-thrust-unilateral', 'ej-puente-una-pierna'], escena: 'hipthrust', escenaSolo: ['ej-hip-thrust-unilateral'],
    base: 'estandar', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'estandar', nombre: 'Espinilla vertical', corto: 'Estándar', como: ['Pie de apoyo bajo la rodilla cuando subes; la otra pierna recogida.'], efecto: 'Glúteo mayor y, para que la pelvis no caiga, glúteo medio.', primarios: ['glúteo mayor'], secundarios: ['glúteo medio', 'isquiotibiales'] },
      { id: 'cerca', nombre: 'Pie cerca', corto: 'Cerca', como: ['Pie más cerca del cuerpo.'], efecto: 'Más cuádriceps.', primarios: ['glúteo mayor', 'cuádriceps'], secundarios: ['glúteo medio'], condiciones: { condromalacia: { tipo: 'precaucion', texto: 'Más flexión de rodilla con carga.' } } },
      { id: 'lejos', nombre: 'Pie lejos', corto: 'Lejos', como: ['Pie más lejos: la rodilla queda más abierta.'], efecto: 'Más isquiotibiales.', primarios: ['glúteo mayor', 'isquiotibiales'], secundarios: ['glúteo medio'], condiciones: { condromalacia: { tipo: 'recomendado', texto: 'Menos cuádriceps: suele molestar menos.' } } },
    ],
  }),
  g({
    id: 'enf-unipodal', titulo: 'Rodilla delante o cadera atrás', ejercicioIds: ['ej-subida-cajon', 'ej-step-down', 'ej-sentadilla-una-pierna-caja'], escena: 'unipodal',
    base: 'rodilla', nota: NOTA_GENERAL,
    enfoques: [
      {
        id: 'rodilla', nombre: 'Tronco erguido, rodilla delante', corto: 'Rodilla',
        como: ['Tronco casi vertical; la rodilla avanza sobre el pie.', 'En la subida, cajón bajo (rodilla a ~90° o menos).'],
        efecto: 'Más cuádriceps.', primarios: ['cuádriceps'], secundarios: ['glúteo mayor', 'glúteo medio'],
        condiciones: { condromalacia: { tipo: 'precaucion', texto: 'Más carga en la rótula: cajón bajo y recorrido corto.' } },
      },
      {
        id: 'cadera', nombre: 'Tronco inclinado, cadera atrás', corto: 'Cadera',
        como: ['Inclina el tronco desde la cadera y lleva la cadera atrás.', 'En la subida, cajón más alto y empuja con el talón.'],
        efecto: 'Más glúteo mayor; la rodilla avanza menos.', primarios: ['glúteo mayor'], secundarios: ['cuádriceps', 'glúteo medio', 'isquiotibiales'],
        condiciones: { condromalacia: { tipo: 'recomendado', texto: 'La rodilla avanza menos.' }, lumbar: { tipo: 'precaucion', texto: 'Inclínate desde la cadera con la espalda neutra.' } },
      },
    ],
  }),
  g({
    id: 'enf-bisagra', titulo: 'Flexión de rodillas', ejercicioIds: ['ej-peso-muerto-rumano', 'ej-peso-muerto-unilateral'],
    base: 'estandar', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'estandar', nombre: 'Rodillas suaves (15–20°)', corto: 'Estándar', como: ['Rodillas un poco flexionadas y fijas; la cadera va atrás.'], efecto: 'Isquiotibiales y glúteo por igual.', primarios: ['isquiotibiales', 'glúteo mayor'], secundarios: ['erectores espinales', 'aductores'] },
      {
        id: 'rigidas', nombre: 'Piernas casi rectas', corto: 'Rectas', como: ['Rodillas casi estiradas, sin bloquear.', 'Baja solo hasta donde la espalda sigue neutra.'],
        efecto: 'Más estiramiento y trabajo de los isquiotibiales.', primarios: ['isquiotibiales'], secundarios: ['glúteo mayor', 'erectores espinales'],
        condiciones: { lumbar: { tipo: 'precaucion', texto: 'Con poca movilidad de isquios la espalda se redondea antes: recorta.' }, hiperlaxitud: { tipo: 'precaucion', texto: 'No llegues a bloquear o hiperextender las rodillas.' } },
      },
      {
        id: 'flexionadas', nombre: 'Rodillas más dobladas', corto: 'Más rodilla', como: ['Rodillas a unos 30°; el tronco baja menos.'],
        efecto: 'Más glúteo mayor y aductor mayor, menos estiramiento de isquios.', primarios: ['glúteo mayor'], secundarios: ['isquiotibiales', 'aductores', 'erectores espinales'],
        condiciones: { lumbar: { tipo: 'recomendado', texto: 'Suele ser más fácil mantener la espalda neutra.' } },
      },
    ],
  }),
  g({
    id: 'enf-trap', titulo: 'Posición de la cadera', ejercicioIds: ['ej-peso-muerto-trap'], base: 'mixto', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'mixto', nombre: 'Cadera media', corto: 'Media', como: ['Cadera entre rodillas y hombros, tronco a ~45°.'], efecto: 'Glúteo, cuádriceps e isquios.', primarios: ['glúteo mayor', 'cuádriceps'], secundarios: ['isquiotibiales', 'erectores espinales'] },
      { id: 'sentadilla', nombre: 'Cadera baja (más sentadilla)', corto: 'Cadera baja', como: ['Asas altas o cadera baja; rodillas más dobladas, tronco erguido.'], efecto: 'Más cuádriceps.', primarios: ['cuádriceps', 'glúteo mayor'], secundarios: ['aductores', 'erectores espinales'], condiciones: { lumbar: { tipo: 'recomendado', texto: 'Tronco más vertical, menos palanca sobre la zona lumbar.' } } },
      { id: 'bisagra', nombre: 'Cadera alta (más bisagra)', corto: 'Cadera alta', como: ['Rodillas poco dobladas, la cadera atrás.'], efecto: 'Más isquiotibiales y glúteo.', primarios: ['glúteo mayor', 'isquiotibiales'], secundarios: ['erectores espinales'], condiciones: { lumbar: { tipo: 'precaucion', texto: 'Más palanca sobre la espalda: carga moderada.' } } },
    ],
  }),
  g({
    id: 'enf-hiperextension', titulo: 'Espalda y pies', ejercicioIds: ['ej-hiperextension'], base: 'neutra', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'neutra', nombre: 'Espalda neutra', corto: 'Neutra', como: ['Columna neutra; la bisagra sale de la cadera.', 'Sube hasta alinear tronco y piernas, sin arquear.'], efecto: 'Erectores, glúteo e isquiotibiales.', primarios: ['erectores espinales', 'glúteo mayor'], secundarios: ['isquiotibiales'] },
      {
        id: 'gluteo', nombre: 'Énfasis en glúteo', corto: 'Glúteo', como: ['Pies un poco hacia fuera y espalda alta algo redondeada.', 'Aprieta el glúteo y sube sin extender la zona lumbar.'],
        efecto: 'La pelvis se mueve con la cadera: más glúteo mayor, menos erectores.', primarios: ['glúteo mayor'], secundarios: ['isquiotibiales', 'erectores espinales'],
        condiciones: { lumbar: { tipo: 'recomendado', texto: 'Menos extensión lumbar.' } },
      },
    ],
  }),
  g({
    id: 'enf-extension', titulo: 'Respaldo y recorrido', ejercicioIds: ['ej-extension-cuadriceps', 'ej-extension-cuadriceps-unilateral'], base: 'vertical',
    nota: 'Girar las puntas hacia dentro o hacia fuera cambia poco qué parte del cuádriceps trabaja (la evidencia es débil); el respaldo y el recorrido importan más.',
    enfoques: [
      { id: 'vertical', nombre: 'Respaldo estándar', corto: 'Estándar', como: ['Eje de la máquina a la altura de la rodilla, rodillo sobre el tobillo.'], efecto: 'Todo el cuádriceps.', primarios: ['cuádriceps'], secundarios: [] },
      { id: 'reclinado', nombre: 'Respaldo reclinado', corto: 'Reclinado', como: ['Respaldo hacia atrás (cadera más extendida).'], efecto: 'El recto femoral trabaja más estirado: más estímulo para esa parte del cuádriceps.', primarios: ['cuádriceps'], secundarios: ['flexores de cadera'] },
      {
        id: 'parcial', nombre: 'Recorrido 90° → 45°', corto: 'Parcial', como: ['Extiende solo desde 90° hasta unos 45° de flexión.'], efecto: 'Evita la parte final, donde la rótula se carga más en esta máquina.', primarios: ['cuádriceps'], secundarios: [],
        condiciones: { condromalacia: { tipo: 'recomendado', texto: 'Es el rango que suele tolerarse mejor.' }, hiperlaxitud: { tipo: 'recomendado', texto: 'Evitas llegar a la hiperextensión.' } },
      },
    ],
  }),
  g({
    id: 'enf-curl-femoral', titulo: 'Tobillo y puntas', ejercicioIds: ['ej-curl-femoral', 'ej-curl-femoral-unilateral'], base: 'neutro', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'neutro', nombre: 'Tobillo flexionado', corto: 'Pie flexionado', como: ['Puntas hacia ti (tobillo en flexión).'], efecto: 'Isquiotibiales con ayuda de los gemelos.', primarios: ['isquiotibiales'], secundarios: ['gemelos'] },
      { id: 'estirado', nombre: 'Punta estirada', corto: 'Punta estirada', como: ['Puntas estiradas (tobillo en extensión).'], efecto: 'El gemelo queda corto y ayuda menos: más trabajo para los isquiotibiales, con menos peso.', primarios: ['isquiotibiales'], secundarios: [] },
      { id: 'dentro', nombre: 'Puntas hacia dentro', corto: 'Puntas dentro', como: ['Gira un poco las puntas hacia dentro.'], efecto: 'Algo más de isquiotibiales internos (semitendinoso y semimembranoso); diferencia pequeña.', primarios: ['isquiotibiales'], secundarios: ['gemelos'] },
      { id: 'fuera', nombre: 'Puntas hacia fuera', corto: 'Puntas fuera', como: ['Gira un poco las puntas hacia fuera.'], efecto: 'Algo más de bíceps femoral (externo); diferencia pequeña.', primarios: ['isquiotibiales'], secundarios: ['gemelos'] },
    ],
  }),
  g({
    id: 'enf-gemelos', titulo: 'Orientación de las puntas', ejercicioIds: ['ej-gemelos-pie', 'ej-gemelos-unilateral'], escena: 'gemelos', base: 'neutras',
    nota: 'Con la rodilla estirada trabajan sobre todo los gemelos; con la rodilla doblada (sentada), el sóleo. Girar las puntas cambia poco y solo qué cabeza del gemelo trabaja más.',
    enfoques: [
      { id: 'neutras', nombre: 'Puntas al frente', corto: 'Al frente', como: ['Pies paralelos, al ancho de caderas, base de los dedos en el borde.'], efecto: 'Las dos cabezas del gemelo por igual.', primarios: ['gemelos'], secundarios: ['sóleo'] },
      { id: 'dentro', nombre: 'Puntas hacia dentro', corto: 'Dentro', como: ['Puntas un poco hacia dentro, talones hacia fuera.'], efecto: 'Algo más de la cabeza externa del gemelo.', primarios: ['gemelos'], secundarios: ['sóleo'], condiciones: { 'pie-plano': { tipo: 'precaucion', texto: 'Vigila que el tobillo no caiga hacia dentro.' } } },
      { id: 'fuera', nombre: 'Puntas hacia fuera', corto: 'Fuera', como: ['Puntas un poco hacia fuera.'], efecto: 'Algo más de la cabeza interna del gemelo.', primarios: ['gemelos'], secundarios: ['sóleo'] },
    ],
  }),
  g({
    id: 'enf-abduccion', titulo: 'Inclinación del tronco', ejercicioIds: ['ej-abduccion-maquina'], base: 'erguido', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'erguido', nombre: 'Espalda apoyada', corto: 'Erguido', como: ['Espalda en el respaldo.'], efecto: 'Glúteo medio y menor, con el tensor de la fascia lata.', primarios: ['glúteo medio', 'glúteo menor'], secundarios: ['tensor de la fascia lata'] },
      { id: 'inclinado', nombre: 'Tronco inclinado hacia delante', corto: 'Inclinado', como: ['Separa la espalda e inclina el tronco hacia delante (cadera flexionada).'], efecto: 'Con la cadera flexionada trabaja más la parte alta del glúteo mayor.', primarios: ['glúteo medio', 'glúteo mayor'], secundarios: ['glúteo menor'] },
    ],
  }),
  g({
    id: 'enf-pared', titulo: 'Profundidad', ejercicioIds: ['ej-isometrico-pared'], base: 'profunda', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'profunda', nombre: 'Muslos casi paralelos', corto: '≈90°', como: ['Rodillas a unos 90°, sobre los tobillos.'], efecto: 'Cuádriceps a fondo.', primarios: ['cuádriceps'], secundarios: ['glúteo mayor'], condiciones: { condromalacia: { tipo: 'precaucion', texto: 'Más presión en la rótula.' } } },
      { id: 'parcial', nombre: 'Más alta', corto: '≈45–60°', como: ['Rodillas a 45–60°: espalda más arriba en la pared.'], efecto: 'Menos carga; útil para calmar la rodilla.', primarios: ['cuádriceps'], secundarios: [], condiciones: { condromalacia: { tipo: 'recomendado', texto: 'El isométrico a poca flexión suele calmar.' } } },
    ],
  }),

  // ---------- Tren superior: agarres ----------
  g({
    id: 'enf-jalon', titulo: 'Tipo de agarre', ejercicioIds: ['ej-jalon', 'ej-jalon-neutro', 'ej-dominada-asistida'], escena: 'jalon',
    base: 'prono-ancho', basePor: { 'ej-jalon-neutro': 'neutro' },
    nota: 'El agarre cambia poco cuánto trabaja el dorsal; cambia sobre todo cuánto ayudan los brazos y la comodidad del hombro.',
    enfoques: [
      {
        id: 'prono-ancho', nombre: 'Prono ancho', corto: 'Prono ancho', como: ['Palmas hacia delante, manos a 1,5 veces el ancho de los hombros.', 'Codos hacia abajo y a los lados.'],
        efecto: 'Dorsal y redondo mayor; el bíceps ayuda menos.', primarios: ['dorsal ancho', 'redondo mayor'], secundarios: ['bíceps', 'romboides', 'trapecio inferior'],
        agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Nudillos hacia ti; manos más abiertas que los hombros.' },
        condiciones: { hombro: { tipo: 'precaucion', texto: 'Muy ancho puede molestar: acércalas.' }, 'discinesia-escapular': { tipo: 'precaucion', texto: 'Empieza bajando los omóplatos.' } },
      },
      {
        id: 'prono-hombros', nombre: 'Prono al ancho de hombros', corto: 'Prono medio', como: ['Palmas hacia delante, manos algo más anchas que los hombros.'],
        efecto: 'Dorsal con algo más de bíceps; recorrido más largo.', primarios: ['dorsal ancho'], secundarios: ['bíceps', 'romboides', 'redondo mayor'],
        agarre: { orientacion: 'prono', ancho: 'hombros', con: 'barra', texto: 'Nudillos hacia ti; manos algo más anchas que los hombros.' },
      },
      {
        id: 'supino', nombre: 'Supino estrecho', corto: 'Supino', como: ['Palmas hacia ti, manos al ancho de los hombros o algo menos.', 'Codos hacia delante y abajo.'],
        efecto: 'Dorsal con mucho más bíceps; el codo baja por delante.', primarios: ['dorsal ancho', 'bíceps'], secundarios: ['braquial', 'romboides'],
        agarre: { orientacion: 'supino', ancho: 'estrecho', con: 'barra', texto: 'Palmas hacia ti, al ancho de los hombros.' },
        condiciones: { hombro: { tipo: 'recomendado', texto: 'Suele ser cómodo para el hombro.' } },
      },
      {
        id: 'neutro', nombre: 'Neutro estrecho', corto: 'Neutro', como: ['Palmas enfrentadas (triángulo o asas paralelas).'],
        efecto: 'Dorsal con braquial y bíceps; la postura más cómoda para muchos hombros.', primarios: ['dorsal ancho'], secundarios: ['braquial', 'bíceps', 'romboides'],
        agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'triangulo', texto: 'Palmas enfrentadas, manos juntas.' },
        condiciones: { hombro: { tipo: 'recomendado', texto: 'El agarre más cómodo si el hombro molesta.' }, 'discinesia-escapular': { tipo: 'recomendado', texto: 'Más fácil controlar los omóplatos.' } },
      },
    ],
  }),
  g({
    id: 'enf-remo', titulo: 'Tipo de agarre', ejercicioIds: ['ej-remo-polea', 'ej-remo-pecho-apoyado', 'ej-remo-invertido'], escena: 'remo', escenaSolo: ['ej-remo-polea', 'ej-remo-pecho-apoyado'],
    base: 'neutro', nota: 'Lo que más cambia el músculo es el camino del codo: pegado al cuerpo (dorsal) o abierto a la altura del pecho (espalda alta y deltoides posterior).',
    enfoques: [
      {
        id: 'neutro', nombre: 'Neutro, codos pegados', corto: 'Neutro', como: ['Palmas enfrentadas (triángulo).', 'Lleva los codos atrás, rozando el cuerpo, hacia la cadera.'],
        efecto: 'Más dorsal.', primarios: ['dorsal ancho', 'romboides'], secundarios: ['bíceps', 'trapecio medio'],
        agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'triangulo', texto: 'Palmas enfrentadas, manos juntas.' },
        condiciones: { hombro: { tipo: 'recomendado', texto: 'Postura cómoda para el hombro.' } },
      },
      {
        id: 'supino', nombre: 'Supino, codos pegados', corto: 'Supino', como: ['Palmas hacia arriba, al ancho de los hombros.', 'Codos pegados, tira hacia el abdomen.'],
        efecto: 'Dorsal con más bíceps.', primarios: ['dorsal ancho', 'bíceps'], secundarios: ['romboides', 'trapecio medio'],
        agarre: { orientacion: 'supino', ancho: 'hombros', con: 'barra', texto: 'Palmas hacia arriba, al ancho de los hombros.' },
      },
      {
        id: 'prono-ancho', nombre: 'Prono ancho, codos abiertos', corto: 'Prono ancho', como: ['Palmas hacia abajo, manos anchas.', 'Codos abiertos a la altura del pecho; tira hacia el esternón.'],
        efecto: 'Más trapecio medio, romboides y deltoides posterior; menos dorsal.', primarios: ['trapecio medio', 'romboides', 'deltoides posterior'], secundarios: ['dorsal ancho', 'bíceps'],
        agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Nudillos hacia arriba, manos más anchas que los hombros.' },
        condiciones: { 'discinesia-escapular': { tipo: 'recomendado', texto: 'Trabaja la retracción de los omóplatos.' }, hombro: { tipo: 'precaucion', texto: 'Sin pasar los codos por detrás del cuerpo.' } },
      },
    ],
  }),
  g({
    id: 'enf-remo-uno', titulo: 'Camino del codo', ejercicioIds: ['ej-remo-mancuerna', 'ej-remo-polea-unilateral'], escena: 'remo-uno', base: 'cadera',
    nota: 'El camino del codo cambia más el músculo que el agarre.',
    enfoques: [
      {
        id: 'cadera', nombre: 'Codo hacia la cadera', corto: 'A la cadera', como: ['Palma hacia el cuerpo.', 'El codo pasa rozando el costado hacia la cadera.'],
        efecto: 'Más dorsal.', primarios: ['dorsal ancho'], secundarios: ['romboides', 'bíceps', 'redondo mayor'],
        agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'mancuernas', texto: 'Palma hacia el cuerpo.' },
      },
      {
        id: 'abierto', nombre: 'Codo abierto', corto: 'Abierto', como: ['Palma hacia atrás (hacia los pies).', 'El codo sale hacia fuera, a unos 70–80° del tronco.'],
        efecto: 'Más deltoides posterior, trapecio medio y romboides.', primarios: ['deltoides posterior', 'trapecio medio'], secundarios: ['romboides', 'dorsal ancho'],
        agarre: { orientacion: 'prono', ancho: 'estrecho', con: 'mancuernas', texto: 'Nudillos hacia fuera, palma hacia los pies.' },
        condiciones: { 'discinesia-escapular': { tipo: 'recomendado', texto: 'Trabaja la espalda alta.' } },
      },
    ],
  }),
  g({
    id: 'enf-press-pecho', titulo: 'Agarre y codos', ejercicioIds: ['ej-press-banca-mancuernas', 'ej-press-pecho-maquina', 'ej-press-pecho-unilateral'], escena: 'press', base: 'prono',
    nota: 'Con el codo a 30–60° del tronco el hombro trabaja cómodo; a 90° (en T) aumenta la carga en la parte delantera del hombro.',
    enfoques: [
      {
        id: 'prono', nombre: 'Prono, codos a 45–60°', corto: 'Prono', como: ['Palmas hacia los pies.', 'Codos en flecha, a unos 45–60° del tronco.'],
        efecto: 'Más pectoral.', primarios: ['pectoral mayor', 'tríceps'], secundarios: ['deltoides anterior'],
        agarre: { orientacion: 'prono', ancho: 'hombros', con: 'mancuernas', texto: 'Nudillos hacia el techo, palmas hacia los pies.' },
      },
      {
        id: 'neutro', nombre: 'Neutro, codos a ~30°', corto: 'Neutro', como: ['Palmas enfrentadas.', 'Codos más pegados, a unos 30° del tronco.'],
        efecto: 'Más tríceps y deltoides anterior; el hombro suele ir más cómodo.', primarios: ['tríceps', 'pectoral mayor'], secundarios: ['deltoides anterior'],
        agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas enfrentadas, mancuernas paralelas.' },
        condiciones: { hombro: { tipo: 'recomendado', texto: 'Menos estrés en la parte delantera del hombro.' }, 'discinesia-escapular': { tipo: 'recomendado', texto: 'Más fácil mantener los omóplatos colocados.' } },
      },
    ],
  }),
  g({
    id: 'enf-press-inclinado', titulo: 'Agarre y codos', ejercicioIds: ['ej-press-inclinado-mancuernas'], escena: 'press', base: 'prono', nota: 'Banco a 15–30°: más inclinado pasa el trabajo al hombro.',
    enfoques: [
      { id: 'prono', nombre: 'Prono, codos a 45–60°', corto: 'Prono', como: ['Palmas hacia los pies.', 'Codos en flecha.'], efecto: 'Parte alta del pectoral y deltoides anterior.', primarios: ['pectoral mayor', 'deltoides anterior'], secundarios: ['tríceps'], agarre: { orientacion: 'prono', ancho: 'hombros', con: 'mancuernas', texto: 'Mancuernas en línea.' } },
      { id: 'neutro', nombre: 'Neutro, codos a ~30°', corto: 'Neutro', como: ['Palmas enfrentadas.'], efecto: 'Más tríceps y deltoides anterior.', primarios: ['deltoides anterior', 'tríceps'], secundarios: ['pectoral mayor'], agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas enfrentadas.' }, condiciones: { hombro: { tipo: 'recomendado', texto: 'Más cómodo para el hombro.' } } },
    ],
  }),
  g({
    id: 'enf-flexiones', titulo: 'Posición de las manos', ejercicioIds: ['ej-flexiones', 'ej-flexiones-inclinadas', 'ej-flexiones-rodillas'], escena: 'flexiones', base: 'hombros', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'hombros', nombre: 'Algo más anchas que los hombros', corto: 'Normal', como: ['Manos bajo los hombros o un poco más abiertas, dedos al frente.', 'Codos a ~45° del tronco.'], efecto: 'Pectoral y tríceps.', primarios: ['pectoral mayor', 'tríceps'], secundarios: ['deltoides anterior'], agarre: { orientacion: 'prono', ancho: 'hombros', con: 'barra', texto: 'Palmas apoyadas, dedos al frente.' } },
      { id: 'anchas', nombre: 'Manos anchas', corto: 'Anchas', como: ['Manos a 1,5 veces el ancho de los hombros, dedos algo hacia fuera.'], efecto: 'Más pectoral, menos tríceps; recorrido más corto.', primarios: ['pectoral mayor'], secundarios: ['deltoides anterior', 'tríceps'], agarre: { orientacion: 'prono', ancho: 'ancho', con: 'barra', texto: 'Palmas apoyadas, dedos algo hacia fuera.' }, condiciones: { hombro: { tipo: 'precaucion', texto: 'Los codos tienden a abrirse en T.' } } },
      { id: 'estrechas', nombre: 'Manos juntas (diamante)', corto: 'Estrechas', como: ['Manos juntas bajo el pecho.', 'Codos pegados al cuerpo.'], efecto: 'Más tríceps.', primarios: ['tríceps'], secundarios: ['pectoral mayor', 'deltoides anterior'], agarre: { orientacion: 'prono', ancho: 'estrecho', con: 'barra', texto: 'Palmas juntas bajo el pecho.' }, condiciones: { hiperlaxitud: { tipo: 'precaucion', texto: 'No bloquees los codos arriba.' } } },
    ],
  }),
  g({
    id: 'enf-press-hombro', titulo: 'Agarre y codos', ejercicioIds: ['ej-press-hombro', 'ej-press-hombro-maquina', 'ej-press-hombro-unilateral'], escena: 'press-hombro', base: 'prono', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'prono', nombre: 'Prono, codos en el plano del omóplato', corto: 'Prono', como: ['Palmas hacia delante.', 'Codos algo por delante del cuerpo (≈30°).'], efecto: 'Deltoides anterior y medio con tríceps.', primarios: ['deltoides anterior', 'deltoides medio', 'tríceps'], secundarios: ['trapecio superior'], agarre: { orientacion: 'prono', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas hacia delante.' } },
      { id: 'neutro', nombre: 'Neutro, codos al frente', corto: 'Neutro', como: ['Palmas enfrentadas.', 'Codos delante del cuerpo.'], efecto: 'Más deltoides anterior; menos deltoides medio. Suele ser más cómodo para el hombro.', primarios: ['deltoides anterior', 'tríceps'], secundarios: ['deltoides medio', 'trapecio superior'], agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas enfrentadas.' }, condiciones: { hombro: { tipo: 'recomendado', texto: 'Menos riesgo de pinzamiento.' }, 'discinesia-escapular': { tipo: 'recomendado', texto: 'Más fácil controlar el omóplato.' } } },
    ],
  }),
  g({
    id: 'enf-curl', titulo: 'Tipo de agarre', ejercicioIds: ['ej-curl-biceps', 'ej-curl-martillo', 'ej-curl-concentrado'], escena: 'curl', escenaSolo: ['ej-curl-biceps', 'ej-curl-martillo'],
    base: 'supino', basePor: { 'ej-curl-martillo': 'neutro' }, nota: 'El bíceps también gira el antebrazo: con la palma hacia arriba trabaja más; con la palma hacia abajo, menos.',
    enfoques: [
      { id: 'supino', nombre: 'Supino (palmas arriba)', corto: 'Supino', como: ['Palmas hacia delante y hacia arriba al subir.'], efecto: 'Más bíceps.', primarios: ['bíceps'], secundarios: ['braquial', 'antebrazo'], agarre: { orientacion: 'supino', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas hacia arriba.' } },
      { id: 'neutro', nombre: 'Martillo (neutro)', corto: 'Martillo', como: ['Palmas enfrentadas, pulgares arriba.'], efecto: 'Más braquial y braquiorradial (antebrazo).', primarios: ['braquial', 'antebrazo'], secundarios: ['bíceps'], agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas enfrentadas, pulgares arriba.' }, condiciones: { hiperlaxitud: { tipo: 'recomendado', texto: 'Muñeca más estable.' } } },
      { id: 'prono', nombre: 'Prono (inverso)', corto: 'Inverso', como: ['Palmas hacia abajo, muñecas rectas.'], efecto: 'Más braquiorradial y extensores del antebrazo; el bíceps ayuda poco (menos peso).', primarios: ['antebrazo', 'braquial'], secundarios: ['bíceps'], agarre: { orientacion: 'prono', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas hacia abajo.' } },
    ],
  }),
  g({
    id: 'enf-triceps', titulo: 'Tipo de agarre', ejercicioIds: ['ej-triceps-polea', 'ej-triceps-polea-unilateral'], escena: 'triceps', base: 'barra', nota: 'Las tres cabezas del tríceps trabajan con cualquier agarre; cambian la comodidad de la muñeca y el recorrido.',
    enfoques: [
      { id: 'barra', nombre: 'Barra prona', corto: 'Barra', como: ['Palmas hacia abajo sobre la barra.'], efecto: 'Tríceps; permite más carga.', primarios: ['tríceps'], secundarios: [], agarre: { orientacion: 'prono', ancho: 'estrecho', con: 'barra', texto: 'Nudillos arriba, manos juntas.' } },
      { id: 'cuerda', nombre: 'Cuerda (neutro)', corto: 'Cuerda', como: ['Palmas enfrentadas; al final separa las manos.'], efecto: 'Tríceps con más recorrido al final; muñeca cómoda.', primarios: ['tríceps'], secundarios: ['antebrazo'], agarre: { orientacion: 'neutro', ancho: 'estrecho', con: 'cuerda', texto: 'Palmas enfrentadas, separa al final.' }, condiciones: { hiperlaxitud: { tipo: 'recomendado', texto: 'Muñeca en posición neutra.' } } },
      { id: 'supino', nombre: 'Supino (inverso)', corto: 'Supino', como: ['Palmas hacia arriba; menos peso.'], efecto: 'Tríceps con menos carga; algunas personas notan más la cabeza medial.', primarios: ['tríceps'], secundarios: ['antebrazo'], agarre: { orientacion: 'supino', ancho: 'estrecho', con: 'barra', texto: 'Palmas hacia arriba.' } },
    ],
  }),
  g({
    id: 'enf-laterales', titulo: 'Plano y tronco', ejercicioIds: ['ej-elevaciones-laterales', 'ej-elevacion-lateral-polea'], escena: 'laterales', base: 'plano-escapular', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'plano-escapular', nombre: 'Plano del omóplato', corto: 'Plano escapular', como: ['Brazos ~30° por delante del cuerpo.', 'Pulgar neutro o un poco hacia arriba; sube hasta los hombros.'], efecto: 'Deltoides medio con espacio para el hombro.', primarios: ['deltoides medio'], secundarios: ['deltoides anterior', 'trapecio superior'], agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas hacia el cuerpo abajo y hacia el suelo arriba.' }, condiciones: { hombro: { tipo: 'recomendado', texto: 'Plano más amable para el hombro.' } } },
      { id: 'inclinado', nombre: 'Tronco inclinado', corto: 'Inclinado', como: ['Inclina el tronco 20–30° hacia delante.', 'Sube los brazos hacia los lados.'], efecto: 'Más deltoides medio y posterior.', primarios: ['deltoides medio', 'deltoides posterior'], secundarios: ['trapecio medio'], agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas hacia el suelo arriba.' } },
    ],
  }),
  g({
    id: 'enf-aperturas-post', titulo: 'Agarre y altura de los codos', ejercicioIds: ['ej-aperturas-posteriores', 'ej-aperturas-posteriores-unilateral'], base: 'prono', nota: NOTA_GENERAL,
    enfoques: [
      { id: 'prono', nombre: 'Prono, codos altos', corto: 'Prono', como: ['Palmas hacia atrás (nudillos hacia fuera).', 'Codos a la altura de los hombros.'], efecto: 'Más deltoides posterior.', primarios: ['deltoides posterior'], secundarios: ['trapecio medio', 'romboides'], agarre: { orientacion: 'prono', ancho: 'hombros', con: 'mancuernas', texto: 'Nudillos hacia fuera.' } },
      { id: 'neutro', nombre: 'Neutro, codos más bajos', corto: 'Neutro', como: ['Palmas enfrentadas.', 'Codos a ~45° del tronco; junta los omóplatos.'], efecto: 'Más romboides y trapecio medio.', primarios: ['deltoides posterior', 'romboides'], secundarios: ['trapecio medio'], agarre: { orientacion: 'neutro', ancho: 'hombros', con: 'mancuernas', texto: 'Palmas enfrentadas.' }, condiciones: { 'discinesia-escapular': { tipo: 'recomendado', texto: 'Trabaja juntar los omóplatos.' } } },
    ],
  }),
];

export const grupoEnfoquesDe = (ejercicioId: string) => GRUPOS_ENFOQUE.find((x) => x.ejercicioIds.includes(ejercicioId));

/** Enfoque por defecto de un ejercicio dentro de su grupo. */
export const baseDe = (grupo: GrupoEnfoques, ejercicioId: string) => grupo.basePor?.[ejercicioId] ?? grupo.base;

export function escenaDe(grupo: GrupoEnfoques | undefined, ejercicioId: string): VistaId | undefined {
  if (!grupo?.escena) return undefined;
  if (grupo.escenaSolo && !grupo.escenaSolo.includes(ejercicioId)) return undefined;
  return grupo.escena;
}

// ---------- El dibujo lateral también cambia con el enfoque ----------

/** Búlgara: cadera arriba y abajo, tronco y dónde va el pie de atrás. */
const BULGARA: Record<string, { arriba: [number, number, number]; abajo: [number, number, number]; atras: number }> = {
  cuadriceps: { arriba: [-10, 95, 88], abajo: [-22, 50, 84], atras: -70 },
  equilibrado: { arriba: [-18, 94, 88], abajo: [-30, 50, 78], atras: -84 },
  gluteo: { arriba: [-28, 92, 80], abajo: [-42, 50, 54], atras: -100 },
};
const HIP_THRUST: Record<string, number> = { estandar: 40, cerca: 30, lejos: 52 };
/** Peso muerto rumano: cadera abajo (x, alto) e inclinación del tronco en la posición final. */
const RDL: Record<string, [number, number, number]> = { estandar: [-34, 84, 15], rigidas: [-28, 90, 8], flexionadas: [-38, 78, 24] };

/** La ejecución del dibujo lateral con el enfoque aplicado (si el enfoque la cambia). */
export function ejecucionConEnfoque(ejercicioId: string, base: Ejecucion, enfoque: string): Ejecucion {
  if (ejercicioId === 'ej-sentadilla-bulgara' && BULGARA[enfoque]) {
    const b = BULGARA[enfoque];
    const pose = (p: Pose, [x, h, T]: [number, number, number]): Pose => ({ ...p, h: [x, h], T, P2: { a: [b.atras, 48], d: 1 } });
    const props: Prop[] = (base.props ?? []).map((p) => (p.t === 'banco' ? { ...p, x: [b.atras - 22, b.atras + 10] } : p));
    return { ...base, props, poses: [pose(base.poses[0], b.arriba), pose(base.poses[1], b.abajo)] };
  }
  if (ejercicioId === 'ej-peso-muerto-rumano' && RDL[enfoque]) {
    const [x, h, T] = RDL[enfoque];
    return { ...base, poses: [base.poses[0], { ...base.poses[1], h: [x, h], T }] };
  }
  if (ejercicioId === 'ej-hip-thrust' && HIP_THRUST[enfoque] !== undefined) {
    const x = HIP_THRUST[enfoque];
    const pose = (p: Pose): Pose => (p.P1.a ? { ...p, P1: { ...p.P1, a: [x, p.P1.a[1]] } } : p);
    return { ...base, poses: [pose(base.poses[0]), pose(base.poses[1])] };
  }
  return base;
}
