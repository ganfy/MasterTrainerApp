import type { Prop } from '../ejecucion';
import type { GuiaTecnica, PiePlataforma, PosePlataforma } from '../alineacion';
import type { Pose, Vec } from '../figura';
import { TRAZA } from './base';

const rad = (g: number) => (g * Math.PI) / 180;

// ---------- Prensa de piernas ----------

const pf = (x: number, y: number, r: number): PiePlataforma => ({ x, y, r });

/** Pies simétricos sobre la plataforma, con las rodillas y las caderas tal como se ven desde los pies. */
const sobrePlataforma = (x: number, y: number, r: number, rodX: number, rodDy = 29): PosePlataforma => ({
  pies: [pf(x, y, r), pf(-x, y, r)],
  rodillas: [[rodX, y + rodDy], [-rodX, y + rodDy]],
  caderas: [[10, y + rodDy + 24], [-10, y + rodDy + 24]],
});

const CADERA_PRENSA: Vec = [0, 22];
const HOMBRO_PRENSA: Vec = [-39.6, 61.6];
const PRENSA: Prop[] = [
  { t: 'linea', de: [-1.2, 2.8], a: [-71.2, 72.8], ancho: 9 },
  { t: 'banco', x: [-22, 12], h: 12 },
  { t: 'placa', ang: 45 },
  { t: 'asa', r: 3.4 },
];
/** Tobillo a `d` cm de la cadera en la dirección `ang`: la rodilla se dobla sola. */
const tobilloPrensa = (d: number, ang: number): Vec => [d * Math.cos(rad(ang)), CADERA_PRENSA[1] + d * Math.sin(rad(ang))];
const prensa = (d: number, ang: number, extra: Partial<Pose> = {}): Pose => ({
  h: CADERA_PRENSA, T: 135, P1: { a: tobilloPrensa(d, ang), d: 1 }, B1: { u: -70, f: -50 }, ...extra,
});
/** Con la pelvis despegada el hombro sigue en el respaldo y la cadera se adelanta: se fija el hombro. */
const prensaDespegada = (d: number, ang: number, T: number, R: number): Pose => ({
  s: HOMBRO_PRENSA, T, R, P1: { a: tobilloPrensa(d, ang), d: 1 }, B1: { u: -70, f: -50 },
});

export const PRENSA_PIERNAS: GuiaTecnica = {
  id: 'tec-prensa',
  nombre: 'Prensa de piernas',
  ejercicioIds: ['ej-prensa-piernas', 'ej-prensa-trineo', 'ej-prensa-unilateral'],
  claves: [
    'Pies al ancho de las caderas, en el centro de la plataforma y con las puntas apenas hacia fuera.',
    'Las rodillas siguen la dirección de los pies: ni se cierran ni se abren más que ellos.',
    'Pelvis y espalda baja pegadas al asiento durante todo el recorrido: baja solo hasta donde se mantienen así.',
    'Arriba, las rodillas quedan sueltas, sin bloquearlas; a una pierna, la pelvis no gira ni se levanta.',
  ],
  vistas: [
    {
      id: 'pies',
      titulo: 'Los pies en la plataforma',
      tipo: 'plataforma',
      estatica: true,
      plataforma: { w: 64, h: 46 },
      fijos: { centro: [0, 23] },
      fases: ['Pies en el centro de la plataforma', 'Las rodillas siguen la línea de los pies'],
      marcas: [
        { t: 'desvio', de: 'dedo.0', a: 'rodilla.0', tol: 4, texto: 'Rodilla derecha en línea con la punta del pie' },
        { t: 'desvio', de: 'dedo.1', a: 'rodilla.1', tol: 4, texto: 'Rodilla izquierda en línea con la punta del pie' },
        { t: 'desvio', de: 'centro', a: 'pie.0', eje: 'y', tol: 7, d: [14, -9], texto: 'Pies en el centro de la plataforma, sin subir ni bajar' },
        { t: 'inclinacion', de: 'talon.0', a: 'dedo.0', rango: [0, 25], texto: 'Puntas apenas hacia fuera' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Pies centrados', poses: [sobrePlataforma(11, 23, 10, 13), sobrePlataforma(11, 23, 10, 13)], que: 'Pies al ancho de las caderas, centrados, con las puntas un poco hacia fuera y las rodillas sobre la línea de los pies.' },
        {
          id: 'rodillas-dentro', titulo: 'Rodillas hacia dentro',
          poses: [sobrePlataforma(11, 23, 10, 3), sobrePlataforma(11, 23, 10, 3)],
          que: 'Las rodillas se cierran hacia dentro y dejan de seguir la línea de los pies, sobre todo al empujar.',
          riesgo: 'Con las rodillas cerradas hacia dentro puede aumentar la carga sobre la rodilla, en especial con peso alto o al cansarte.',
          correccion: 'Empuja las rodillas ligeramente hacia fuera, hacia el meñique, sin que se separen de la línea de los pies; si no lo logras, baja la carga o el recorrido.',
          zonas: ['z-rodilla'], gravedad: 'riesgo', viola: [0, 1],
        },
        {
          id: 'pies-bajos', titulo: 'Pies en el borde inferior',
          poses: [sobrePlataforma(11, 12, 10, 13), sobrePlataforma(11, 12, 10, 13)],
          que: 'Los pies quedan en el borde inferior de la plataforma y los talones apenas apoyan.',
          riesgo: 'Con los pies muy bajos las rodillas viajan más hacia delante y los talones tienden a despegarse: puede aumentar la carga sobre la parte delantera de la rodilla.',
          correccion: 'Sube los pies hasta que el talón apoye entero y empuja con todo el pie. Ponerlos algo bajos para dar más trabajo al cuádriceps es válido (mira «Colocación»); el borde, no.',
          zonas: ['z-rotula', 'z-rodilla'], gravedad: 'riesgo', viola: [2],
        },
        {
          id: 'pies-altos', titulo: 'Pies en el borde superior',
          poses: [sobrePlataforma(11, 34, 10, 13), sobrePlataforma(11, 34, 10, 13)],
          que: 'Los pies quedan en el borde superior de la plataforma, con los dedos casi fuera.',
          riesgo: 'Con los pies muy altos la cadera se flexiona más y la pelvis tiende a despegarse del asiento al bajar: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Baja los pies hasta que apoyen enteros y detén el recorrido antes de que la pelvis se despegue. Ponerlos algo altos para dar más trabajo al glúteo es válido (mira «Colocación»); el borde, no.',
          zonas: ['z-lumbar', 'z-cadera'], gravedad: 'riesgo', viola: [2],
        },
        {
          id: 'puntas-fuera', titulo: 'Puntas muy abiertas',
          poses: [sobrePlataforma(14, 23, 40, 21), sobrePlataforma(14, 23, 40, 21)],
          que: 'Los pies se separan y giran mucho hacia fuera, a unos 40°.',
          riesgo: 'Con las puntas muy abiertas la rodilla y la cadera trabajan en un giro mayor del que suele ser cómodo: puede aumentar la carga sobre la ingle y la cadera.',
          correccion: 'Junta un poco los pies y gira las puntas solo lo justo (hasta unos 15–25°), lo que permita que la rodilla siga a la punta sin esfuerzo.',
          zonas: ['z-cadera', 'z-ingle'], gravedad: 'riesgo', viola: [3],
        },
      ],
    },
    {
      id: 'lateral',
      titulo: 'De lado: pelvis y rodillas',
      tipo: 'lateral',
      props: PRENSA,
      fijos: { asiento: CADERA_PRENSA },
      fases: ['Rodillas flexionadas, pelvis contra el asiento', 'Empuja hasta casi estirar, sin bloquear'],
      marcas: [
        { t: 'coincide', a: 'cadera', b: 'asiento', tol: 4, d: [-14, -6], texto: 'Pelvis pegada al asiento' },
        { t: 'columna', max: 15, d: [-4, 8], texto: 'Espalda baja sin redondear' },
        { t: 'angulo', vertice: 'rodilla.0', a: 'cadera.0', b: 'tobillo.0', rango: [90, 172], k: [0.6, 1], texto: 'Rodilla sin bloquear arriba' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Pelvis firme', poses: [prensa(69, 42), prensa(86, 38)], que: 'La pelvis y la espalda baja siguen en contacto con el asiento y arriba la rodilla queda suelta.' },
        {
          id: 'pelvis', titulo: 'Pelvis despegada',
          poses: [prensaDespegada(69, 42, 143, 35), prensaDespegada(86, 38, 135, 0)],
          que: 'Al bajar, la pelvis se despega del asiento y la espalda baja se redondea.',
          riesgo: 'Bajar más de lo que permite la movilidad hace que la pelvis se enrolle bajo el cuerpo: puede aumentar la carga sobre la zona lumbar, sobre todo con peso alto.',
          correccion: 'Detén el descenso justo antes de que la pelvis se despegue, aunque sea más arriba de lo que esperabas; con el tiempo y con movilidad suele mejorar.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0, 1],
        },
        {
          id: 'bloqueo', titulo: 'Rodillas bloqueadas',
          poses: [prensa(69, 42), prensa(89.9, 38)],
          que: 'Arriba las rodillas llegan a estirarse del todo y se «cuelgan» de la articulación.',
          riesgo: 'Bloquear las rodillas con carga lleva la articulación al final de su recorrido y deja de trabajar el músculo: puede aumentar la carga sobre la rodilla.',
          correccion: 'Detén el empuje con una ligera flexión de rodillas, unos 10–15° antes de estirar del todo, y baja con control.',
          zonas: ['z-rodilla'], gravedad: 'riesgo', viola: [2],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Sentadilla ----------

/** De frente: las rodillas se dan tal como se proyectan (los huesos se ven acortados). */
const sentFrontal = (h: Vec, kx: number, ky: number, kxIzq: number, kyIzq: number, manos: number): Pose => ({
  h, T: 90,
  P1: { a: [18, 8], rodilla: [kx, ky] }, P2: { a: [-18, 8], rodilla: [kxIzq, kyIzq] },
  B1: { m: [3, manos], e: 1 }, B2: { m: [-3, manos], e: -1 },
});

const sentLateral = (h: Vec, T: number, extra: Partial<Pose> = {}): Pose => ({
  h, T, P1: { a: [0, 8], d: 1, ta: 0 }, B1: { u: -60, f: 40 }, ...extra,
});

export const SENTADILLA: GuiaTecnica = {
  id: 'tec-sentadilla',
  nombre: 'Sentadilla',
  ejercicioIds: ['ej-sentadilla-barra', 'ej-sentadilla-goblet', 'ej-sentadilla-caja', 'ej-sentadilla-smith', 'ej-sentadilla-talones-elevados'],
  claves: [
    'Pies un poco más abiertos que las caderas, con las puntas hacia fuera lo que te resulte cómodo.',
    'Las rodillas siguen la línea de los pies al bajar y al subir; no se cierran hacia dentro.',
    'Talones y antepié apoyados: el peso se reparte por todo el pie.',
    'Columna neutra de arriba abajo: el tronco se inclina hacia delante lo justo, sin redondear la espalda baja.',
  ],
  vistas: [
    {
      id: 'frontal',
      titulo: 'De frente: rodillas y cadera',
      tipo: 'frontal',
      fijos: { _centro: [0, 0] },
      fases: ['De pie, pies al ancho de las caderas o un poco más', 'Baja con las rodillas sobre la línea de los pies'],
      marcas: [
        { t: 'desvio', de: 'tobillo.0', a: 'rodilla.0', tol: 5, d: [8, 4], texto: 'Rodilla derecha sobre la línea del pie' },
        { t: 'desvio', de: 'tobillo.1', a: 'rodilla.1', tol: 5, d: [-8, 4], texto: 'Rodilla izquierda sobre la línea del pie' },
        { t: 'desvio', de: '_centro', a: 'cadera', tol: 4, d: [0, 16], texto: 'Cadera centrada entre los pies' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Rodillas en línea', poses: [sentFrontal([0, 98], 18, 54, -18, 54, 134), sentFrontal([0, 56], 21, 36, -21, 36, 96)], que: 'Las rodillas se abren un poco hacia fuera siguiendo los pies y la cadera baja centrada.' },
        {
          id: 'valgo', titulo: 'Rodillas hacia dentro',
          poses: [sentFrontal([0, 98], 18, 54, -18, 54, 134), sentFrontal([0, 56], 10, 38, -10, 38, 96)],
          que: 'Las rodillas se cierran hacia dentro al bajar o al empezar a subir.',
          riesgo: 'Con las rodillas hacia dentro puede aumentar la carga sobre la rodilla y la cara interna del muslo, sobre todo con peso alto o al llegar al cansancio.',
          correccion: 'Piensa en abrir las rodillas hacia el meñique manteniendo el pie entero apoyado; baja la carga si no puedes mantenerlas en línea, y fortalece glúteos y abductores.',
          zonas: ['z-rodilla', 'z-cadera'], gravedad: 'riesgo', viola: [0, 1],
        },
        {
          id: 'desplazamiento', titulo: 'Cadera a un lado',
          poses: [sentFrontal([0, 98], 18, 54, -18, 54, 134), sentFrontal([9, 56], 24, 38, -12, 40, 96)],
          que: 'Al bajar la cadera se desplaza hacia un lado: un muslo trabaja más que el otro.',
          riesgo: 'Una cadera que se va hacia un lado reparte la carga de forma desigual: puede aumentar la carga sobre la rodilla y la zona lumbar de ese lado.',
          correccion: 'Baja más despacio y reparte el peso en los dos pies; si persiste, reduce la profundidad o prueba una sentadilla con apoyo (caja) y revisa la movilidad de cadera y tobillo.',
          zonas: ['z-rodilla', 'z-lumbar'], gravedad: 'riesgo', viola: [0, 1, 2],
        },
      ],
    },
    {
      id: 'lateral',
      titulo: 'De lado: espalda, tronco y talones',
      tipo: 'lateral',
      fijos: { _suelo: [0, 0] },
      fases: ['De pie, con el pecho alto', 'Baja con la espalda neutra y vuelve a subir'],
      marcas: [
        { t: 'columna', max: 15, d: [-8, 12], texto: 'Espalda neutra, sin redondear la zona lumbar' },
        { t: 'inclinacion', de: 'cadera', a: 'hombro', rango: [0, 50], d: [-4, -10], texto: 'Tronco inclinado lo justo' },
        { t: 'desvio', de: '_suelo', a: 'talon.0', eje: 'y', tol: 1.5, d: [-6, -6], texto: 'Talones apoyados en el suelo' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Espalda neutra', poses: [sentLateral([-2, 98], 90), sentLateral([-28, 56], 60)], que: 'La espalda se mantiene neutra, el tronco se inclina de forma moderada y los talones siguen en el suelo.' },
        {
          id: 'espalda', titulo: 'Espalda redondeada',
          poses: [sentLateral([-2, 98], 90, { R: 0 }), sentLateral([-28, 56], 60, { R: 35 })],
          que: 'Al llegar abajo la zona lumbar se redondea («guiño» de la pelvis).',
          riesgo: 'Redondear la zona lumbar con carga la deja en una posición menos favorable: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Baja solo hasta donde puedas mantener la espalda neutra; abre un poco los pies y trabaja la movilidad de cadera y tobillo.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'talones', titulo: 'Talones despegados',
          poses: [sentLateral([-2, 98], 90), sentLateral([-26, 58], 62, { P1: { a: [0, 12], d: 1, ta: 5 } })],
          que: 'Los talones se levantan al bajar y el peso se va hacia la punta.',
          riesgo: 'Con los talones en el aire el peso se desplaza hacia delante: puede aumentar la carga sobre la parte delantera de la rodilla y el tobillo, y se pierde estabilidad.',
          correccion: 'Empuja con todo el pie; si no llegas, abre un poco los pies, eleva ligeramente los talones sobre discos y trabaja la movilidad de tobillo.',
          zonas: ['z-rotula', 'z-tobillo'], gravedad: 'riesgo', viola: [2],
        },
        {
          id: 'tronco', titulo: 'Tronco muy inclinado',
          poses: [sentLateral([-2, 98], 90), sentLateral([-40, 62], 28)],
          que: 'El tronco se inclina hacia delante hasta quedar casi horizontal, como un «buenos días».',
          riesgo: 'Con el tronco muy inclinado la zona lumbar trabaja con más palanca: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Mantén el pecho alto y mira al frente; ajusta la anchura de los pies y la profundidad, y refuerza los cuádriceps y el core.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [1],
        },
      ],
    },
  ],
  ...TRAZA,
};

// ---------- Extensión de cuádriceps (también a una pierna) ----------

const EXTENSION: Prop[] = [
  { t: 'banco', x: [-28, 38], h: 48 },
  { t: 'linea', de: [-16, 52], a: [-30, 130], ancho: 6 },
  { t: 'rodillo', seg: 'pierna', k: 0.85, lado: 7, r: 4.5 },
];
/** Sentada: la rodilla va de 90° a casi estirada. `s` fija el hombro cuando la cadera se desliza. */
const extension = (arriba: boolean, extra: Partial<Pose> = {}): Pose => ({
  h: [0, 56], T: 96, P1: { t: 0, s: arriba ? -10 : -90 }, B1: { u: -90, f: -60 }, ...extra,
});
const HOMBRO_EXT: Vec = [-5.85, 111.7];
const extensionDeslizada = (arriba: boolean): Pose => ({
  s: HOMBRO_EXT, T: 106, P1: { t: 0, s: arriba ? -10 : -90 }, B1: { u: -90, f: -60 },
});

/** De frente, una pierna trabaja y la otra descansa con la rodilla a 90°. */
const extFrontal = (rod: Vec, tob: Vec, T = 90): Pose => ({
  h: [0, 56], T,
  P1: { a: tob, rodilla: rod }, P2: { a: [-10, 8], rodilla: [-10, 52] },
  B1: { u: -75, f: -90 }, B2: { u: -105, f: -90 },
});

export const EXTENSION_CUADRICEPS: GuiaTecnica = {
  id: 'tec-extension-cuadriceps',
  nombre: 'Extensión de cuádriceps',
  ejercicioIds: ['ej-extension-cuadriceps', 'ej-extension-cuadriceps-unilateral'],
  claves: [
    'El eje de giro de la máquina queda a la altura de la rodilla: ajusta el respaldo hasta lograrlo.',
    'Cadera al fondo del asiento y espalda apoyada; las manos sujetan, no tiran.',
    'Sube hasta casi estirar la rodilla, sin bloquearla, y baja con control (sin dejar caer la carga).',
    'A una pierna: la pelvis se queda nivelada y el tronco quieto; la rodilla y el pie siguen la misma línea, sin girar la pierna hacia fuera.',
  ],
  vistas: [
    {
      id: 'lateral',
      titulo: 'De lado: eje, rodilla y cadera',
      tipo: 'lateral',
      props: EXTENSION,
      fijos: { eje: [46, 56], asiento: [0, 56] },
      fases: ['Sentada con la rodilla a 90°', 'Estira la rodilla sin bloquearla y baja con control'],
      marcas: [
        { t: 'coincide', a: 'eje', b: 'rodilla.0', tol: 4, d: [0, 6], texto: 'Eje de la máquina a la altura de la rodilla' },
        { t: 'angulo', vertice: 'rodilla.0', a: 'cadera.0', b: 'tobillo.0', rango: [0, 175], k: [0.7, 1], texto: 'Rodilla sin bloquear arriba' },
        { t: 'desvio', de: 'asiento', a: 'cadera', tol: 4, d: [0, -8], texto: 'Cadera al fondo del asiento' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Eje en la rodilla', poses: [extension(false), extension(true)], que: 'El eje queda a la altura de la rodilla, la cadera al fondo del asiento y arriba la rodilla no llega a bloquearse.' },
        {
          id: 'eje', titulo: 'Eje desalineado',
          poses: [extension(false, { h: [-8, 56] }), extension(true, { h: [-8, 56] })],
          que: 'La rodilla queda detrás (o delante) del eje de giro de la máquina.',
          riesgo: 'Si el eje no coincide con la rodilla, el rodillo describe un arco distinto al de tu pierna: puede aumentar la tensión sobre la parte delantera de la rodilla y cambiar la resistencia durante el recorrido.',
          correccion: 'Ajusta el respaldo (o el asiento) hasta que el eje de giro quede a la altura de la rodilla y vuelve a colocar el rodillo sobre las espinillas, encima de los tobillos.',
          zonas: ['z-rotula', 'z-rodilla'], gravedad: 'riesgo', viola: [0, 2],
        },
        {
          id: 'bloqueo', titulo: 'Rodilla bloqueada',
          poses: [extension(false), extension(true, { P1: { t: 0, s: 0 } })],
          que: 'Arriba la rodilla se estira del todo y se bloquea, o la carga se lanza con impulso.',
          riesgo: 'Llevar la rodilla al final del recorrido con carga o con impulso puede aumentar la carga sobre la articulación y el tendón de la rodilla.',
          correccion: 'Detén el movimiento un poco antes de estirar del todo, aprieta el cuádriceps un segundo y baja en 2–3 segundos; baja el peso si necesitas impulso.',
          zonas: ['z-rodilla', 'z-rotula'], gravedad: 'riesgo', viola: [1],
        },
        {
          id: 'desliza', titulo: 'Cadera adelantada',
          poses: [extensionDeslizada(false), extensionDeslizada(true)],
          que: 'La cadera se desliza hacia delante en el asiento y el tronco se reclina para ayudar a subir el peso.',
          riesgo: 'Al despegar la pelvis del respaldo se pierde el apoyo y la zona lumbar se arquea para compensar: puede aumentar la carga sobre la zona lumbar.',
          correccion: 'Siéntate hasta el fondo, con la espalda en el respaldo, y sujeta las asas sin tirar; si la carga es demasiado alta, bájala.',
          zonas: ['z-lumbar'], gravedad: 'riesgo', viola: [0, 2],
        },
      ],
    },
    {
      id: 'frontal',
      titulo: 'De frente: una pierna',
      tipo: 'frontal',
      props: [{ t: 'banco', x: [-22, 22], h: 45 }],
      fases: ['La pierna que trabaja, a 90°; la otra descansa', 'Estira esa rodilla manteniendo cadera y pie en línea'],
      marcas: [
        { t: 'desvio', de: 'tobillo.0', a: 'rodilla.0', tol: 4, d: [10, 8], texto: 'Pie en línea con la rodilla' },
        { t: 'nivel', de: 'cadera.0', a: 'cadera.1', tol: 3, d: [0, 10], texto: 'Pelvis nivelada' },
        { t: 'desvio', de: 'cadera.0', a: 'rodilla.0', tol: 6, d: [-10, 4], texto: 'Rodilla bajo la cadera, sin cerrarse' },
      ],
      estados: [
        { id: 'correcto', titulo: 'Pierna alineada', poses: [extFrontal([10, 52], [10, 8]), extFrontal([10, 52], [10, 46])], que: 'La pelvis está nivelada y la rodilla y el pie siguen la misma línea mientras la pierna se estira.' },
        {
          id: 'rodilla-dentro', titulo: 'Rodilla hacia dentro',
          poses: [extFrontal([10, 52], [10, 8]), extFrontal([-1, 52], [10, 46])],
          que: 'Al estirar, la rodilla se cierra hacia dentro y el pie queda fuera de su línea.',
          riesgo: 'Una rodilla que se cierra mientras se estira con carga puede aumentar la tensión sobre la rodilla, sobre todo con peso alto o al cansarte.',
          correccion: 'Baja la carga y estira llevando la rodilla y el pie en la misma línea, con la rótula apuntando al segundo dedo.',
          zonas: ['z-rodilla'], gravedad: 'riesgo', viola: [0, 2],
        },
        {
          id: 'pie-fuera', titulo: 'Pierna hacia fuera',
          poses: [extFrontal([10, 52], [10, 8]), extFrontal([10, 52], [26, 46])],
          que: 'La pierna se abre hacia fuera al estirarla, girando desde la cadera.',
          riesgo: 'Girar la pierna hacia fuera para ayudarte a subir la carga puede aumentar la carga sobre la cara interna de la rodilla y la ingle.',
          correccion: 'Mantén el pie al frente (o con una punta ligeramente hacia fuera), estira en línea recta y baja el peso hasta que puedas hacerlo así.',
          zonas: ['z-rodilla', 'z-ingle'], gravedad: 'riesgo', viola: [0],
        },
        {
          id: 'cadera-sube', titulo: 'Cadera inclinada',
          poses: [extFrontal([10, 52], [10, 8], 82), extFrontal([10, 52], [10, 46], 82)],
          que: 'La pelvis se inclina: una cadera se levanta del asiento y el tronco se carga hacia un lado.',
          riesgo: 'Al despegar una cadera del asiento y cargar el tronco hacia un lado, puede aumentar la carga sobre la zona lumbar y la cadera.',
          correccion: 'Apoya ambas caderas y agarra las asas del lado contrario; si no puedes mantener la pelvis nivelada, reduce el peso.',
          zonas: ['z-lumbar', 'z-cadera'], gravedad: 'riesgo', viola: [1],
        },
      ],
    },
  ],
  ...TRAZA,
};
