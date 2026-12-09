import type { Prop } from '../ejecucion';
import type { GuiaTecnica } from '../alineacion';
import type { Pose, Vec } from '../figura';
import { TRAZA } from './base';

// ---------- Curl femoral (también a una pierna) ----------

const CURL: Prop[] = [
  { t: 'linea', de: [-92, 26], a: [112, 26], ancho: 8 },
  { t: 'rodillo', seg: 'pierna', k: 0.93, lado: -6, r: 4.5, pivote: true },
];
/** Boca abajo, con la cabeza a la derecha: `shin` es el ángulo de la espinilla (180° = estirada, 78° = talón hacia el glúteo). */
const prona = (shin: number, extra: Partial<Pose> = {}): Pose => ({
  h: [0, 38], T: 0, P1: { t: 180, s: shin }, B1: { u: -5, f: 15 }, ...extra,
});
/** Con la cadera en el aire el hombro sigue en el banco y la rodilla sigue apoyada. */
const pronaConCaderaAlta = (shin: number, R: number): Pose => ({
  s: [56, 38], T: -10, R, P1: { t: 192, s: shin }, B1: { u: -5, f: 15 },
});

export const CURL_FEMORAL: GuiaTecnica = {
  id: 'tec-curl-femoral',
  nombre: 'Curl femoral',
  ejercicioIds: ['ej-curl-femoral', 'ej-curl-femoral-unilateral', 'ej-curl-femoral-tumbado'],
  claves: [
    'El eje de giro de la máquina queda alineado con las rodillas; el rodillo, sobre el tendón de Aquiles, justo encima de los talones.',
    'Cadera pegada al banco durante todo el recorrido: sube los talones sin levantarla.',
    'Zona lumbar sin arquear: aprieta el abdomen y los glúteos ligeramente.',
    'A una pierna: la pelvis no gira y la otra pierna queda relajada; baja la carga respecto a la de dos piernas.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: eje, cadera y espalda',
      tipo: 'lateral',
      props: CURL,
      fijos: { eje: [-46, 38], apoyo: [0, 38] },
      fases: ['Boca abajo, piernas estiradas', 'Lleva los talones hacia los glúteos y vuelve despacio'],
      marcas: [
        { t: 'coincide', a: 'eje', b: 'rodilla.0', tol: 4, d: [0, 4], texto: 'Eje de la máquina a la altura de la rodilla' },
        { t: 'desvio', de: 'apoyo', a: 'cadera', eje: 'y', tol: 3, d: [0, -4], texto: 'Cadera pegada al banco' },
        { t: 'columna', max: 15, texto: 'Zona lumbar sin arquear' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Cadera abajo', poses: [prona(180), prona(78)], que: 'El eje queda en la rodilla, la cadera pegada al banco y la zona lumbar neutra mientras suben los talones.' },
        {
          id: 'eje', titulo: 'Eje desalineado',
          poses: [prona(180, { h: [8, 38] }), prona(78, { h: [8, 38] })],
          que: 'La rodilla queda por detrás del eje de giro de la máquina.',
          riesgo: 'Si el eje no coincide con la rodilla, el rodillo describe un arco distinto al de tu pierna: puede aumentar la tensión sobre la rodilla y sobre la parte posterior del muslo.',
          correccion: 'Desliza el cuerpo (o ajusta el banco) hasta que el eje quede a la altura de la rodilla y coloca el rodillo encima de los talones.',
          zonas: ['z-rodilla', 'z-isquiotibial'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'cadera-sube', titulo: 'Cadera arriba',
          poses: [pronaConCaderaAlta(180, 0), pronaConCaderaAlta(78, -25)],
          que: 'Al subir los talones la cadera se levanta del banco y la zona lumbar se arquea.',
          riesgo: 'Levantar la cadera para ayudarte a subir el peso arquea la zona lumbar y quita trabajo a los isquiotibiales: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Aprieta el abdomen y los glúteos, mantén la cadera pegada al banco y baja la carga hasta que puedas hacerlo sin que se levante.',
          zonas: ['z-lumbar', 'z-isquiotibial'], gravedad: 'riesgo', viola: [1, 2],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Bisagra de cadera ----------

const bisagra = (hip: Vec, T: number, brazo: number, extra: Partial<Pose> = {}): Pose => ({
  h: hip, T, P1: { a: [0, 8], d: 1 }, B1: { u: brazo, f: brazo }, ...extra,
});

export const BISAGRA: GuiaTecnica = {
  id: 'tec-bisagra',
  nombre: 'Bisagra de cadera',
  ejercicioIds: ['ej-peso-muerto-rumano', 'ej-peso-muerto-unilateral', 'ej-peso-muerto-trap', 'ej-swing-kettlebell', 'ej-peso-muerto-rumano-mancuernas', 'ej-peso-muerto-rumano-smith'],
  claves: [
    'El movimiento nace en la cadera: llévala hacia atrás como si cerraras un cajón con ella.',
    'Rodillas sueltas (ligeramente flexionadas) y quietas; el tronco baja y la cadera se va atrás.',
    'Columna neutra de la cabeza a la pelvis, con el cuello alineado.',
    'La barra o la mancuerna baja pegada a los muslos y las espinillas.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: espalda, barra y rodillas',
      tipo: 'lateral',
      props: [{ t: 'disco', en: 'mano', r: 6 }],
      fases: ['De pie, rodillas sueltas', 'Lleva la cadera atrás y baja el tronco con la espalda recta'],
      marcas: [
        { t: 'columna', max: 15, d: [-4, 6], texto: 'Espalda neutra, sin redondear' },
        { t: 'desvio', de: 'rodilla.0', a: 'mano.0', tol: 14, k: [0.5, 1], d: [4, 0], texto: 'La barra baja pegada a las piernas' },
        { t: 'angulo', vertice: 'rodilla.0', a: 'cadera.0', b: 'tobillo.0', rango: [135, 172], k: [0.6, 1], texto: 'Rodillas sueltas, sin bloquear ni hacer sentadilla' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Cadera atrás', poses: [bisagra([-2, 98], 90, -90), bisagra([-30, 90], 30, -103)], que: 'La cadera viaja hacia atrás, la espalda se mantiene recta y la barra roza los muslos.' },
        {
          id: 'espalda', titulo: 'Espalda redondeada',
          poses: [bisagra([-2, 98], 90, -90, { R: 0 }), bisagra([-30, 90], 30, -103, { R: 35 })],
          que: 'Al bajar, la columna se redondea (sobre todo la zona lumbar).',
          riesgo: 'Redondear la espalda mientras se carga peso deja la zona lumbar en una posición menos favorable: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Baja solo hasta donde puedas mantener la espalda neutra (suele ser a la altura de la rodilla), con el pecho orgulloso y la mirada al suelo unos metros por delante.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'barra-lejos', titulo: 'Barra lejos',
          poses: [bisagra([-2, 98], 90, -90), bisagra([-30, 90], 30, -72)],
          que: 'La barra se separa de las piernas y cuelga por delante.',
          riesgo: 'Cuanto más lejos del cuerpo baja la carga, más palanca soporta la zona lumbar: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Imagina que raspas los muslos con la barra; lleva los hombros ligeramente atrás y los codos estirados pero sueltos.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [1],
        },
        {
          id: 'sentadilla', titulo: 'Se convierte en sentadilla',
          poses: [bisagra([-2, 98], 90, -90), bisagra([-16, 70], 60, -73)],
          que: 'Las rodillas se doblan mucho y la cadera baja en vez de irse hacia atrás.',
          riesgo: 'Pasa el trabajo de glúteos e isquiotibiales a los cuádriceps y se pierde el estímulo de la bisagra.',
          correccion: 'Mantén las rodillas casi quietas, flexiónalas lo justo y empuja la cadera atrás; baja el tronco hasta sentir tensión en la parte posterior del muslo.',
          zonas: ['z-rodilla'], gravedad: 'eficacia', viola: [2],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Hip thrust y puente de glúteo ----------

interface EscenaPuente {
  id: string;
  nombre: string;
  ejercicioIds: string[];
  claves: string[];
  props: Prop[];
  /** Pose abajo (`arriba` falso) o arriba, con los pies a `pie` cm de la cadera. */
  pose: (arriba: boolean, pie: number, extra?: Partial<Pose>) => Pose;
  pies: { ok: number; lejos: number; cerca: number };
  /** Lo que cambia la pose de arriba cuando la cadera no llega a la línea. */
  noLlega: Partial<Pose>;
  fases: [string, string];
}

/** El mismo ejercicio sobre un banco (hip thrust) o en el suelo (puente): cambia la escena, no la alineación que se busca. */
function guiaPuente(e: EscenaPuente): GuiaTecnica {
  return {
    id: e.id,
    nombre: e.nombre,
    ejercicioIds: e.ejercicioIds,
    claves: e.claves,
    vistas: [
      {
        id: 'lateral',
        titulo: 'De lado: pies, línea del cuerpo y lumbar',
        tipo: 'lateral',
        props: e.props,
        fases: e.fases,
        marcas: [
          { t: 'inclinacion', de: 'tobillo.0', a: 'rodilla.0', rango: [0, 12], k: [0.8, 1], d: [10, -4], texto: 'Espinillas verticales arriba' },
          { t: 'columna', max: 15, d: [0, 14], texto: 'Zona lumbar sin arquear' },
          { t: 'angulo', vertice: 'cadera.0', a: 'hombro.0', b: 'rodilla.0', rango: [160, 180], k: [0.85, 1], d: [0, 12], texto: 'Hombros, cadera y rodillas en línea arriba' },
        ],
        estados: [
          { id: 'correcto', titulo: 'Línea completa', poses: [e.pose(false, e.pies.ok), e.pose(true, e.pies.ok)], que: 'Arriba las espinillas están verticales y hombros, cadera y rodillas forman una línea, con la zona lumbar neutra.' },
          {
            id: 'pies-lejos', titulo: 'Pies muy lejos',
            poses: [e.pose(false, e.pies.lejos), e.pose(true, e.pies.lejos)],
            que: 'Los pies quedan lejos de la cadera y las espinillas se inclinan hacia delante.',
            riesgo: 'Con los pies muy lejos los isquiotibiales trabajan casi en solitario y el glúteo pierde protagonismo; puede aumentar la carga sobre la parte posterior del muslo.',
            correccion: 'Acerca los pies hasta que arriba las espinillas queden verticales; ajusta con una repetición de prueba.',
            zonas: ['z-isquiotibial'], gravedad: 'eficacia', viola: [0],
          },
          {
            id: 'pies-cerca', titulo: 'Pies muy cerca',
            poses: [e.pose(false, e.pies.cerca), e.pose(true, e.pies.cerca)],
            que: 'Los pies quedan pegados a la cadera y las rodillas pasan por delante de ellos.',
            riesgo: 'Con los pies muy cerca los cuádriceps trabajan más y las rodillas se cargan en flexión: puede aumentar la carga sobre la parte delantera de la rodilla.',
            correccion: 'Aleja los pies un poco hasta que las espinillas queden verticales arriba.',
            zonas: ['z-rotula', 'z-rodilla'], gravedad: 'riesgo', viola: [0],
          },
          {
            id: 'arco', titulo: 'Arco lumbar',
            poses: [e.pose(false, e.pies.ok), e.pose(true, e.pies.ok, { R: -35 })],
            que: 'Arriba, en vez de extender la cadera, se arquea la zona lumbar y las costillas se abren.',
            riesgo: 'Arquear la zona lumbar al final en lugar de extender la cadera puede aumentar la compresión sobre la zona lumbar y resta trabajo al glúteo.',
            correccion: 'Baja las costillas, recoge ligeramente el mentón y piensa en llevar el ombligo hacia las costillas; sube solo hasta que la cadera quede alineada.',
            zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [1],
          },
          {
            id: 'cadera-baja', titulo: 'No llega arriba',
            poses: [e.pose(false, e.pies.ok), e.pose(true, e.pies.ok, e.noLlega)],
            que: 'La cadera se queda por debajo de la línea de hombros y rodillas.',
            riesgo: 'Se pierde la contracción final del glúteo y el ejercicio trabaja menos de lo que parece.',
            correccion: 'Baja la carga o el recorrido y llega arriba con la cadera, apretando el glúteo un segundo.',
            zonas: ['z-cadera'], gravedad: 'eficacia', viola: [2],
          },
        ],
      },
    ],
    ...TRAZA,
  };
}

const HIP_THRUST: Prop[] = [{ t: 'banco', x: [-100, -58], h: 46 }, { t: 'rodillo', seg: 'tronco', k: 0.07, lado: -12, r: 5, placa: 11 }];
const thrust = (arriba: boolean, pie: number, extra: Partial<Pose> = {}): Pose => (arriba
  ? { s: [-66, 52], T: 178, R: 0, P1: { a: [pie, 8], d: 1 }, B1: { u: 11, f: 11 }, ...extra }
  : { s: [-66, 50], T: 150, R: 0, P1: { a: [pie, 8], d: 1 }, B1: { u: -20, f: -10 } });

export const HIP_THRUST_GUIA = guiaPuente({
  id: 'tec-hip-thrust',
  nombre: 'Hip thrust',
  ejercicioIds: ['ej-hip-thrust', 'ej-hip-thrust-unilateral', 'ej-hip-thrust-smith', 'ej-hip-thrust-maquina', 'ej-hip-thrust-mancuerna'],
  claves: [
    'Pies a una distancia a la que, arriba, las espinillas quedan verticales.',
    'Arriba, hombros, cadera y rodillas forman una línea: llega con la cadera, no con la espalda baja.',
    'Costillas abajo y mentón ligeramente recogido; la zona lumbar no se arquea al final.',
    'A una pierna: se ve la versión a dos pies; con un pie la alineación del pie de apoyo es la misma y la pelvis queda nivelada, sin girar hacia el lado libre.',
  ],
  props: HIP_THRUST,
  pose: thrust,
  pies: { ok: 40, lejos: 64, cerca: 20 },
  noLlega: { T: 168 },
  fases: ['Espalda alta apoyada en el banco, cadera abajo', 'Empuja con los talones hasta alinear rodillas, cadera y hombros'],
});

/** En el suelo el hombro queda a ras y la cabeza sigue el tronco para no hundirse. Arriba, el tronco queda en línea con los muslos. */
const puente = (arriba: boolean, pie: number, extra: Partial<Pose> = {}): Pose => {
  const T = arriba ? extra.T ?? 205 : 183;
  return { s: [-66, 8], R: 0, P1: { a: [pie, 8], d: 1 }, B1: { u: -12, f: -6 }, ...(arriba ? extra : {}), T, c: 180 - T };
};

export const PUENTE_GLUTEO = guiaPuente({
  id: 'tec-puente-gluteo',
  nombre: 'Puente de glúteo',
  ejercicioIds: ['ej-puente-gluteo', 'ej-puente-una-pierna'],
  claves: [
    'Pies a una distancia a la que, arriba, las espinillas quedan verticales.',
    'Arriba, hombros, cadera y rodillas forman una línea: sube con la cadera, no arqueando la espalda baja.',
    'Costillas abajo y mentón ligeramente recogido; la zona lumbar no se arquea al final.',
    'A una pierna: se ve la versión a dos pies; con un pie la alineación del pie de apoyo es la misma y la pelvis queda nivelada, sin girar hacia el lado libre.',
  ],
  props: [],
  pose: puente,
  pies: { ok: 26, lejos: 44, cerca: 8 },
  noLlega: { T: 196 },
  fases: ['Tumbada boca arriba, cadera en el suelo', 'Empuja con los talones hasta alinear rodillas, cadera y hombros'],
});

// ---------- Plancha ----------

const plancha = (T: number, extra: Partial<Pose> = {}): Pose => ({
  s: [47, 36], T, P1: { a: [-97, 12.7], d: -1 }, B1: { u: -90, f: 0 }, ...extra,
});

export const PLANCHA: GuiaTecnica = {
  id: 'tec-plancha',
  nombre: 'Plancha',
  ejercicioIds: ['ej-plancha'],
  claves: [
    'El cuerpo forma una línea recta desde la cabeza hasta los talones.',
    'Abdomen y glúteos firmes; las costillas hacia abajo, sin hundir ni subir la cadera.',
    'Los codos (o las muñecas, en las flexiones) quedan justo debajo de los hombros.',
    'Si pierdes la línea, termina la serie: una plancha más corta y limpia vale más que una larga con la cadera caída.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: línea del cuerpo',
      tipo: 'lateral',
      estatica: true,
      fases: ['Cuerpo en línea recta, abdomen y glúteos firmes', 'Mantén la posición respirando'],
      marcas: [
        { t: 'angulo', vertice: 'cadera', a: 'hombro', b: 'tobillo.0', rango: [168, 180], texto: 'Hombro, cadera y tobillo en línea' },
        { t: 'columna', max: 12, d: [0, 14], texto: 'Zona lumbar sin hundir' },
        { t: 'desvio', de: 'hombro', a: 'codo.0', tol: 5, d: [6, 0], texto: 'Codos bajo los hombros' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Línea recta', poses: [plancha(9.1), plancha(9.1)], que: 'Hombro, cadera y tobillo forman una línea; la zona lumbar está neutra y los codos bajo los hombros.' },
        {
          id: 'cadera-caida', titulo: 'Cadera caída',
          poses: [plancha(20), plancha(20)],
          que: 'La cadera se hunde hacia el suelo y la zona lumbar se arquea.',
          riesgo: 'Dejar caer la cadera hace que la zona lumbar soporte el peso en vez del abdomen: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Aprieta glúteos y abdomen, mete ligeramente la pelvis (como si llevaras el ombligo hacia las costillas) y acorta el tiempo si no puedes sostener la línea.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'cadera-alta', titulo: 'Cadera alta',
          poses: [plancha(-4), plancha(-4)],
          que: 'La cadera sube formando una «V» invertida.',
          riesgo: 'Con la cadera alta el abdomen deja de trabajar y los hombros reciben más carga; resta trabajo útil al core.',
          correccion: 'Baja la cadera hasta alinearla con hombros y tobillos y mira al suelo, entre las manos.',
          zonas: ['z-hombro'], gravedad: 'eficacia', viola: [0],
        },
      ],
    },
  ],
  ...TRAZA,
};
