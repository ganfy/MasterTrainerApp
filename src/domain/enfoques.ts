import type { CondicionId } from './adaptaciones';
import type { Ejecucion, Prop } from './ejecucion';
import type { EscenaId } from './escenasPP';
import type { Pose } from './figura';
import { TRAZA } from './tecnica/base';
import type { Trazabilidad } from './types';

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
}

export interface GrupoEnfoques extends Trazabilidad {
  id: string;
  titulo: string;
  ejercicioIds: string[];
  /** Vista en primera persona y ejercicios que la muestran (todos si no se dice). */
  escena?: EscenaId;
  escenaSolo?: string[];
  enfoques: Enfoque[];
  /** Enfoque por defecto. */
  base: string;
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
];

export const grupoEnfoquesDe = (ejercicioId: string) => GRUPOS_ENFOQUE.find((x) => x.ejercicioIds.includes(ejercicioId));

export function escenaDe(grupo: GrupoEnfoques | undefined, ejercicioId: string): EscenaId | undefined {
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

/** La ejecución del dibujo lateral con el enfoque aplicado (si el enfoque la cambia). */
export function ejecucionConEnfoque(ejercicioId: string, base: Ejecucion, enfoque: string): Ejecucion {
  if (ejercicioId === 'ej-sentadilla-bulgara' && BULGARA[enfoque]) {
    const b = BULGARA[enfoque];
    const pose = (p: Pose, [x, h, T]: [number, number, number]): Pose => ({ ...p, h: [x, h], T, P2: { a: [b.atras, 48], d: 1 } });
    const props: Prop[] = (base.props ?? []).map((p) => (p.t === 'banco' ? { ...p, x: [b.atras - 22, b.atras + 10] } : p));
    return { ...base, props, poses: [pose(base.poses[0], b.arriba), pose(base.poses[1], b.abajo)] };
  }
  if (ejercicioId === 'ej-hip-thrust' && HIP_THRUST[enfoque] !== undefined) {
    const x = HIP_THRUST[enfoque];
    const pose = (p: Pose): Pose => (p.P1.a ? { ...p, P1: { ...p.P1, a: [x, p.P1.a[1]] } } : p);
    return { ...base, poses: [pose(base.poses[0]), pose(base.poses[1])] };
  }
  return base;
}
