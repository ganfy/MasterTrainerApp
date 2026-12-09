import type { GuiaTecnica } from '../alineacion';
import type { Pose, Vec } from '../figura';
import { TRAZA } from './base';

// ---------- Zancada y sentadilla dividida ----------

const zan = (hip: Vec, T: number, delante: Pose['P1'], extra: Partial<Pose> = {}): Pose => ({
  h: hip, T, P1: delante, P2: { a: [-66, 16], d: 1, ta: 10 }, B1: { u: -90, f: -90 }, ...extra,
});
const PIE_DELANTE: Pose['P1'] = { a: [0, 8], d: 1, ta: 0 };

/** De frente: la pierna que baja (derecha) y la de atrás, más baja y más atrás. */
const zanF = (h: Vec, kx: number, ky: number, rodAtras: Vec, T = 90): Pose => ({
  h, T, P1: { a: [14, 8], rodilla: [kx, ky] }, P2: { a: [-14, 14], rodilla: rodAtras },
  B1: { u: -80, f: -95 }, B2: { u: -100, f: -85 },
});

export const ZANCADA: GuiaTecnica = {
  id: 'tec-zancada',
  nombre: 'Zancada y sentadilla dividida',
  ejercicioIds: ['ej-zancada-atras', 'ej-zancada-caminando', 'ej-sentadilla-dividida', 'ej-sentadilla-bulgara', 'ej-sentadilla-bulgara-smith'],
  claves: [
    'Paso lo bastante largo para que, abajo, la espinilla delantera quede casi vertical y el talón apoyado.',
    'Tronco erguido o con una ligera inclinación, con la espalda neutra.',
    'La rodilla de delante sigue la línea del pie y no se cierra hacia dentro.',
    'La pelvis queda nivelada: no cae hacia un lado ni gira al bajar.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: paso, tronco y talón',
      tipo: 'lateral',
      fijos: { _suelo: [0, 0] },
      fases: ['De pie, un pie delante y otro detrás', 'Baja en vertical hasta que el muslo quede casi paralelo'],
      marcas: [
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 25], d: [-6, -6], texto: 'Tronco casi erguido' },
        { t: 'columna', max: 15, d: [-4, 12], texto: 'Espalda neutra' },
        { t: 'inclinacion', de: 'tobillo.0', a: 'rodilla.0', rango: [0, 35], k: [0.5, 1], d: [8, 4], texto: 'Espinilla delantera casi vertical' },
        { t: 'desvio', de: '_suelo', a: 'talon.0', eje: 'y', tol: 1.5, d: [-8, -6], texto: 'Talón delantero apoyado' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Paso largo', poses: [zan([-28, 92], 88, PIE_DELANTE), zan([-33, 56], 84, PIE_DELANTE)], que: 'El paso es largo, el tronco queda erguido y el talón de delante sigue apoyado.' },
        {
          id: 'tronco', titulo: 'Tronco caído',
          poses: [zan([-28, 92], 88, PIE_DELANTE), zan([-40, 62], 45, PIE_DELANTE)],
          que: 'El tronco se inclina hacia delante al bajar.',
          riesgo: 'Con el tronco muy inclinado la zona lumbar trabaja con más palanca y la cadera se carga más que la rodilla: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Mira al frente, saca el pecho y baja en vertical; si no puedes, acorta el recorrido o prueba con un apoyo.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'espalda', titulo: 'Espalda redondeada',
          poses: [zan([-28, 92], 88, PIE_DELANTE, { R: 0 }), zan([-33, 56], 84, PIE_DELANTE, { R: 35 })],
          que: 'La zona lumbar se redondea al llegar abajo.',
          riesgo: 'Redondear la zona lumbar con carga la deja en una posición menos favorable: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Baja solo hasta donde mantienes la espalda neutra y recoge ligeramente las costillas.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [1],
        },
        {
          id: 'paso-corto', titulo: 'Paso demasiado corto',
          poses: [zan([-28, 92], 88, { a: [-18, 8], d: 1, ta: 0 }), zan([-33, 56], 84, { a: [-18, 14], d: 1, ta: 6 })],
          que: 'El pie de delante queda muy cerca del de atrás: la rodilla se adelanta mucho y el talón se despega.',
          riesgo: 'Con el paso corto la rodilla de delante viaja muy por delante del pie y el talón se levanta: puede aumentar la carga sobre la parte delantera de la rodilla.',
          correccion: 'Alarga el paso hasta que todo el pie quede apoyado abajo. Un paso algo corto con el talón apoyado es una variante válida para dar más trabajo al cuádriceps (mira «Largo del paso»); que el talón se despegue, no.',
          zonas: ['z-rotula', 'z-rodilla'], gravedad: 'riesgo', viola: [2, 3],
        },
      ],
    },
    {
      id: 'frontal',
      titulo: 'De frente: rodilla y pelvis',
      tipo: 'frontal',
      fases: ['De pie, un pie delante y otro detrás', 'Baja con la rodilla de delante sobre la línea del pie'],
      marcas: [
        { t: 'desvio', de: 'tobillo.0', a: 'rodilla.0', tol: 5, d: [8, 4], texto: 'Rodilla delantera sobre la línea del pie' },
        { t: 'nivel', de: 'cadera.0', a: 'cadera.1', tol: 4, d: [0, 10], texto: 'Pelvis nivelada' },
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 6], d: [-12, 6], texto: 'Tronco sin inclinarse hacia un lado' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Rodilla alineada', poses: [zanF([0, 96], 15, 52, [-14, 56]), zanF([0, 66], 17, 40, [-14, 30])], que: 'La rodilla de delante sigue la línea del pie y la pelvis baja nivelada.' },
        {
          id: 'valgo', titulo: 'Rodilla hacia dentro',
          poses: [zanF([0, 96], 15, 52, [-14, 56]), zanF([0, 66], 5, 40, [-14, 30])],
          que: 'La rodilla de delante se cierra hacia dentro al bajar.',
          riesgo: 'Con la rodilla cerrada hacia dentro puede aumentar la carga sobre la rodilla, sobre todo con peso o cuando te cansas.',
          correccion: 'Empuja la rodilla hacia el meñique, sin separarla de la línea del pie, y refuerza glúteo medio y abductores.',
          zonas: ['z-rodilla'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'cadera-cae', titulo: 'Pelvis inclinada',
          poses: [zanF([0, 96], 15, 52, [-14, 56]), zanF([0, 66], 17, 40, [-14, 30], 100)],
          que: 'La pelvis se inclina hacia un lado y el tronco se carga hacia él.',
          riesgo: 'Una pelvis que cae hacia un lado reparte mal la carga: puede aumentar la carga sobre la cadera, la rodilla y la zona lumbar de la pierna que soporta.',
          correccion: 'Aprieta el glúteo de la pierna de delante, mantén las caderas a la misma altura y reduce el recorrido o la carga hasta lograrlo.',
          zonas: ['z-cadera', 'z-lumbar'], gravedad: 'riesgo', viola: [1, 2],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Apoyo a una pierna (step-down, sentadilla a una pierna, aterrizaje unipodal) ----------

const uni = (h: Vec, T: number, rod: Vec, libre: Pose['P2']): Pose => ({
  h, T, P1: { a: [10, 8], rodilla: rod }, P2: libre, B1: { u: -80, f: -100 }, B2: { u: -100, f: -80 },
});
const LIBRE_ARRIBA: Pose['P2'] = { a: [-9, 24], rodilla: [-9, 56] };
const LIBRE_ABAJO: Pose['P2'] = { a: [-9, 16], rodilla: [-9, 42] };

export const UNIPODAL: GuiaTecnica = {
  id: 'tec-unipodal',
  nombre: 'Apoyo a una pierna',
  ejercicioIds: ['ej-step-down', 'ej-sentadilla-una-pierna-caja', 'ej-aterrizaje-unipodal', 'ej-equilibrio-unipodal', 'ej-subida-cajon', 'ej-peso-muerto-unilateral', 'ej-zancada-lateral'],
  claves: [
    'La rodilla de la pierna que soporta sigue la línea del pie (hacia el segundo dedo): no se cierra hacia dentro.',
    'La pelvis queda nivelada: la cadera del lado libre no cae ni se va hacia fuera.',
    'El tronco se mantiene erguido, sin inclinarse hacia el lado que soporta ni hacia el contrario.',
    'Baja y sube despacio; si pierdes la alineación, reduce el recorrido o añade un apoyo con la mano.',
  ],
  vistas: [
    {
      id: 'frontal',
      titulo: 'De frente: rodilla, pelvis y tronco',
      tipo: 'frontal',
      fases: ['De pie sobre una pierna', 'Baja con la rodilla y la pelvis alineadas'],
      marcas: [
        { t: 'desvio', de: 'tobillo.0', a: 'rodilla.0', tol: 5, d: [8, 4], texto: 'Rodilla sobre la línea del pie' },
        { t: 'nivel', de: 'cadera.0', a: 'cadera.1', tol: 4, d: [0, 10], texto: 'Pelvis nivelada' },
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 6], d: [-12, 6], texto: 'Tronco sin inclinarse hacia un lado' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Todo alineado', poses: [uni([3, 98], 90, [11, 53], LIBRE_ARRIBA), uni([3, 72], 90, [13, 40], LIBRE_ABAJO)], que: 'La rodilla sigue la línea del pie, la pelvis está nivelada y el tronco erguido.' },
        {
          id: 'valgo', titulo: 'Rodilla hacia dentro',
          poses: [uni([3, 98], 90, [11, 53], LIBRE_ARRIBA), uni([3, 72], 90, [3, 40], LIBRE_ABAJO)],
          que: 'Al bajar, la rodilla se cierra hacia dentro y deja de seguir la línea del pie («valgo dinámico»).',
          riesgo: 'Con la rodilla hacia dentro al apoyar sobre una pierna puede aumentar la carga sobre la rodilla, y es una posición que conviene vigilar en los aterrizajes.',
          correccion: 'Empuja la rodilla hacia el meñique, reduce el recorrido y fortalece glúteo medio y abductores; si pierdes el control, usa un apoyo ligero con la mano.',
          zonas: ['z-rodilla'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'cadera-cae', titulo: 'Pelvis inclinada',
          poses: [uni([3, 98], 90, [11, 53], LIBRE_ARRIBA), uni([3, 72], 100, [13, 40], LIBRE_ABAJO)],
          que: 'La cadera del lado libre cae y el tronco se inclina hacia un lado.',
          riesgo: 'Una pelvis que cae hacia el lado libre carga de más la cadera y la zona lumbar de la pierna de apoyo: puede aumentar la carga sobre esas zonas.',
          correccion: 'Aprieta el glúteo de la pierna de apoyo, mantén las caderas a la misma altura y reduce el recorrido hasta lograrlo.',
          zonas: ['z-cadera', 'z-lumbar'], gravedad: 'riesgo', viola: [1, 2],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Aterrizaje ----------

const aterriza = (hip: Vec, T: number, extra: Partial<Pose> = {}): Pose => ({
  h: hip, T, P1: { a: [0, 8], d: 1, ta: 0 }, B1: { u: -60, f: 30 }, ...extra,
});
const aterrizaF = (h: Vec, kx: number, ky: number): Pose => ({
  h, T: 90, P1: { a: [18, 8], rodilla: [kx, ky] }, P2: { a: [-18, 8], rodilla: [-kx, ky] },
  B1: { u: -60, f: 20 }, B2: { u: -120, f: 160 },
});

export const ATERRIZAJE: GuiaTecnica = {
  id: 'tec-aterrizaje',
  nombre: 'Aterrizaje',
  ejercicioIds: ['ej-aterrizaje', 'ej-salto-vertical', 'ej-sentadilla-salto', 'ej-salto-cajon', 'ej-zancada-salto', 'ej-salto-lateral'],
  claves: [
    'Aterriza con las rodillas ya flexionadas y la cadera atrás, amortiguando con todo el cuerpo y en silencio.',
    'Las rodillas siguen la línea de los pies al caer: no se cierran hacia dentro.',
    'Tronco algo inclinado, con la espalda neutra y la mirada al frente.',
    'Si el aterrizaje suena fuerte o las rodillas se cierran, baja la altura o el volumen.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: amortiguar',
      tipo: 'lateral',
      fases: ['Contacto con el suelo, rodillas ya flexionadas', 'Absorbe el impacto con cadera y rodillas'],
      marcas: [
        { t: 'angulo', vertice: 'rodilla.0', a: 'cadera.0', b: 'tobillo.0', rango: [90, 165], d: [10, 8], texto: 'Rodillas flexionadas al amortiguar' },
        { t: 'columna', max: 15, d: [-8, 8], texto: 'Espalda neutra' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Aterrizaje suave', poses: [aterriza([-8, 94], 80), aterriza([-20, 70], 62)], que: 'Las rodillas están flexionadas al contacto y la cadera se va atrás para absorber el impacto.' },
        {
          id: 'rigido', titulo: 'Aterrizaje rígido',
          poses: [aterriza([-2, 97.5], 90), aterriza([-3, 96], 88)],
          que: 'Se cae con las rodillas casi estiradas y casi sin amortiguar.',
          riesgo: 'Sin flexionar rodillas y cadera, el impacto se transmite directamente a las articulaciones: puede aumentar la carga sobre la rodilla, el tobillo y la zona lumbar.',
          correccion: 'Flexiona rodillas y cadera ya en el contacto, lleva la cadera hacia atrás y aterriza en silencio; empieza con alturas bajas.',
          zonas: ['z-rodilla', 'z-tobillo', 'z-lumbar'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'espalda', titulo: 'Espalda redondeada',
          poses: [aterriza([-8, 94], 80, { R: 0 }), aterriza([-20, 70], 62, { R: 30 })],
          que: 'Al absorber el impacto la espalda se redondea.',
          riesgo: 'Redondear la espalda en el impacto puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Mantén el pecho alto y la mirada al frente; si no puedes, baja la altura del salto.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [1],
        },
      ],
    },
    {
      id: 'frontal',
      titulo: 'De frente: rodillas',
      tipo: 'frontal',
      fases: ['Contacto con el suelo', 'Absorbe con las rodillas sobre la línea de los pies'],
      marcas: [
        { t: 'desvio', de: 'tobillo.0', a: 'rodilla.0', tol: 5, d: [8, 4], texto: 'Rodilla derecha sobre la línea del pie' },
        { t: 'desvio', de: 'tobillo.1', a: 'rodilla.1', tol: 5, d: [-8, 4], texto: 'Rodilla izquierda sobre la línea del pie' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Rodillas en línea', poses: [aterrizaF([0, 94], 18, 52), aterrizaF([0, 68], 21, 40)], que: 'Las rodillas se mantienen sobre la línea de los pies mientras se absorbe el impacto.' },
        {
          id: 'valgo', titulo: 'Rodillas hacia dentro',
          poses: [aterrizaF([0, 94], 18, 52), aterrizaF([0, 68], 9, 42)],
          que: 'Al caer, las rodillas se cierran hacia dentro.',
          riesgo: 'Las rodillas hacia dentro en un aterrizaje pueden aumentar la carga sobre la rodilla, sobre todo con la fatiga o a una sola pierna.',
          correccion: 'Piensa en empujar las rodillas hacia fuera al caer, reduce la altura y fortalece glúteos y abductores; repasa la técnica con alturas bajas.',
          zonas: ['z-rodilla'], gravedad: 'riesgo', viola: [0, 1],
        },
      ],
    },
  ],
  ...TRAZA,
};
