import { curlFemoral, enPrensa, PRENSA_PROPS } from '../dibujos/pierna';
import type { Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';
import { F, type AjusteEjercicio, type Caso, type Eje, type EscenaFigura, type Marco } from './tipos';

const caso = (id: string, corto: string, ok: boolean | undefined, que: string, figura: EscenaFigura): Caso => ({ id, corto, ...(ok === undefined ? {} : { ok }), que, figura });
const NOTA_EJE = 'Unos centímetros no importan: en 6 personas con radiografía, la rodilla se movió respecto al eje al empujar fuerte, aun bien colocada. Lo que se nota es un desajuste grande.';

// ---------- Extensión de cuádriceps ----------

const extension = (s: number): Pose => ({ h: [0, 56], T: 97, P1: { t: -3, s, fp: -4 }, B1: { m: [2, 58], e: 1 } });
const EXT_POSES: [Pose, Pose] = [extension(-93), extension(-48)];
const RODILLA_EXT: Vec = [45.9, 53.6];
const EXT_PROPS: Prop[] = [{ t: 'banco', x: [-28, 32], h: 48 }, { t: 'linea', de: [-16, 52], a: [-30, 130], ancho: 6 }];
const EXT_M: Marco = [2, 102, -4, 96];
const enExt = (eje: Vec, largo: number, props = EXT_PROPS): EscenaFigura => ({
  vista: 'lateral', poses: EXT_POSES, props, marco: EXT_M, eje: { en: eje, junto: 'rodilla.0', rodillo: { seg: 'pierna', lado: 7.4, largo, r: 4.6 } },
});
const EXTENSION: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'lado', titulo: 'De lado: eje y rodillo', casos: [
      caso('bien', 'Eje en la rodilla', true, 'El eje de la máquina y tu rodilla giran juntos: el rodillo no se mueve de encima del tobillo.', enExt(RODILLA_EXT, 38)),
      caso('eje', 'Eje adelantado', false, 'El respaldo está muy atrás: la rodilla queda detrás del eje y el rodillo resbala por la espinilla al subir.', enExt([57, 50], 36, [{ t: 'banco', x: [-28, 44], h: 48 }, EXT_PROPS[1]])),
      caso('empeine', 'Rodillo en el pie', false, 'El rodillo empuja el empeine: el tobillo se dobla y la palanca se hace más larga.', enExt(RODILLA_EXT, 50)),
    ],
  }],
  puntos: [
    { que: 'Eje', como: 'el punto donde gira la máquina queda a la altura de la rodilla, mirada de lado. Se logra moviendo el respaldo.', respaldo: 'fabricante', nota: NOTA_EJE },
    { que: 'Rodillo', como: 'justo encima del tobillo, por delante. No sobre el empeine.', respaldo: 'fabricante' },
    { que: 'Asiento', como: 'el borde llega casi a la corva y el muslo entero descansa.', respaldo: 'fabricante' },
    { que: 'Cadera', como: 'al fondo del asiento; las manos en las asas la mantienen ahí.', respaldo: 'fabricante' },
    { que: 'Arriba', como: 'para antes de trabar la rodilla.', respaldo: 'habitual' },
  ],
  siMolesta: 'Sube un poco el rodillo por la espinilla o recorta el recorrido: el fabricante también propone recortarlo si la rodilla se queja.',
  fuentes: [F.egym, F.hoistRodilla, F.eje],
};

// ---------- Curl femoral tumbado ----------

const CURL_POSES: [Pose, Pose] = [curlFemoral(176, 0), curlFemoral(84, 4)];
const RODILLA_CURL: Vec = [-45.9, 44.2];
const bancoCurl = (x0: number): Prop[] => [
  { t: 'linea', de: [x0, 31], a: [84, 24], ancho: 7 }, { t: 'linea', de: [-20, 3], a: [-20, 30], ancho: 4, rol: 'estructura' }, { t: 'linea', de: [64, 3], a: [64, 22], ancho: 4, rol: 'estructura' },
  { t: 'linea', de: [-60, 3], a: [80, 3], ancho: 4, rol: 'estructura' }, { t: 'agarre' },
];
const CURL_M: Marco = [-106, 0, -4, 102];
const enCurl = (eje: Vec, largo: number, banco: number): EscenaFigura => ({
  vista: 'lateral', poses: CURL_POSES, props: bancoCurl(banco), marco: CURL_M, eje: { en: eje, junto: 'rodilla.0', rodillo: { seg: 'pierna', lado: -7, largo, r: 4.5 } },
});
const CURL: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'lado', titulo: 'De lado: eje y rodillo', casos: [
      caso('bien', 'Rodilla libre', true, 'La rodilla queda justo fuera del banco, a la altura del eje, y el rodillo encima del talón.', enCurl(RODILLA_CURL, 41, -34)),
      caso('eje', 'Rodilla en el banco', false, 'Estás muy adelante: la rodilla se aplasta contra el banco y el rodillo resbala al doblar.', enCurl([-58, 42], 32, -52)),
      caso('alto', 'Rodillo muy alto', false, 'El rodillo aprieta la mitad de la pantorrilla: menos palanca y más presión en el músculo.', enCurl(RODILLA_CURL, 23, -34)),
    ],
  }],
  puntos: [
    { que: 'Rodillas', como: 'justo fuera del borde del banco.', respaldo: 'fabricante' },
    { que: 'Eje', como: 'el punto donde gira la máquina queda a la altura de la rodilla, mirada de lado.', respaldo: 'fabricante', nota: NOTA_EJE },
    { que: 'Rodillo', como: 'por detrás del tobillo, entre la pantorrilla y el tendón de Aquiles.', respaldo: 'fabricante' },
    { que: 'Cadera', como: 'pegada al banco; si se levanta, sobra peso.', respaldo: 'habitual' },
    { que: 'Abajo', como: 'para antes de que la rodilla quede trabada recta.', respaldo: 'habitual' },
  ],
  siMolesta: 'Mueve primero el rodillo un punto hacia el talón o hacia la pantorrilla y repite con poco peso.',
  fuentes: [F.life, F.egym, F.hoistRodilla, F.eje],
};

// ---------- Abductores ----------

const abre = (z: number): Pose => ({ h: [0, 52], T: 90, P1: { t: 0, s: -90, z }, P2: { t: 180, s: -90, z }, B1: { m: [25, 62], codo: [30, 82] }, B2: { m: [-25, 62], codo: [-30, 82] } });
const almohadilla = (k: number): Prop[] => [{ t: 'banco', x: [-22, 22], h: 45 }, { t: 'rodillo', seg: 'pierna', k, lado: 7, r: 3.6, largo: 22, i: 'ambos' }];
const ABD_M: Marco = [-52, 52, -4, 100];
const inclinada = (T: number, m: Vec): Pose => ({ h: [0, 56], T, R: 0, pv: 0, c: (T - 90) * -0.3, P1: { t: -3, s: -92 }, B1: { m, e: -1 } });
const LADO_M: Marco = [-60, 86, 0, 146];
const ABDUCTOR: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'frente', titulo: 'De frente: almohadillas', casos: [
      caso('bien', 'En la rodilla', true, 'La almohadilla empuja por fuera de la rodilla y el muslo, y la fuerza sale de la cadera.', { vista: 'frontal', poses: [abre(0.24), abre(0.6)], props: almohadilla(0), marco: ABD_M }),
      caso('baja', 'En la espinilla', false, 'Más abajo, la rodilla queda en medio de la palanca y se tuerce hacia dentro.', { vista: 'frontal', poses: [abre(0.24), { ...abre(0.6), P1: { a: [38, 8], rodilla: [25, 52] }, P2: { a: [-38, 8], rodilla: [-25, 52] } }].map((p, i) => (i ? p : { ...p, P1: { a: [15, 8], rodilla: [11, 52] }, P2: { a: [-15, 8], rodilla: [-11, 52] } })) as [Pose, Pose], props: almohadilla(0.52), marco: ABD_M }),
    ],
  }, {
    id: 'lado', titulo: 'De lado: inclinación', casos: [
      caso('bien', 'Apoyada', true, 'Espalda en el respaldo y cadera a unos 90°: la forma estable de empezar.', { vista: 'lateral', poses: [inclinada(96, [4, 60]), inclinada(96, [4, 60])], props: [{ t: 'banco', x: [-28, 32], h: 48 }, { t: 'linea', de: [-16, 52], a: [-29, 126], ancho: 6 }, { t: 'rodillo', seg: 'muslo', k: 0.86, lado: 0, r: 7 }], marco: LADO_M }),
      caso('delante', 'Hacia delante', undefined, 'Con el tronco inclinado, el músculo de fuera de la cadera (tensor) ayuda menos y el glúteo medio también baja un poco.', { vista: 'lateral', poses: [inclinada(48, [40, 74]), inclinada(48, [40, 74])], props: [{ t: 'banco', x: [-28, 32], h: 48 }, { t: 'linea', de: [-16, 52], a: [-29, 126], ancho: 6 }, { t: 'rodillo', seg: 'muslo', k: 0.86, lado: 0, r: 7 }], marco: LADO_M }),
    ],
  }],
  puntos: [
    { que: 'Almohadillas', como: 'por fuera de los muslos o las rodillas, nunca en la espinilla.', respaldo: 'fabricante' },
    { que: 'Pies', como: 'apoyados en el reposapiés más cercano; se apoyan, pero no empujan.', respaldo: 'fabricante' },
    { que: 'Inclinación', como: 'elige una y anótala para repetirla.', respaldo: 'estudio', nota: 'En 14 personas, cuanto más doblada la cadera, menos trabajó el tensor. El glúteo medio fue parecido entre 45° y 90° y bajó a 135°. El estudio aún no pasó revisión.' },
    { que: 'Apertura', como: 'hasta donde la cadera no se despegue ni rebotes.', respaldo: 'habitual' },
  ],
  siMolesta: 'Abre menos y cambia un solo ajuste cada vez, así sabes cuál ayudó.',
  fuentes: [F.egym, F.abductor],
};
const conAltura: AjusteEjercicio = {
  ...ABDUCTOR,
  puntos: [ABDUCTOR.puntos[0], { que: 'Altura de los pies', como: 'la que deje las rodillas a la altura de la cadera, sin que la pelvis ruede hacia atrás.', respaldo: 'habitual' }, ...ABDUCTOR.puntos.slice(2)],
};

// ---------- Prensa ----------

const PRENSA_M: Marco = [-74, 90, -4, 134];
const alto = (d: number, sube: number, fp: number): Pose => {
  const p = enPrensa(d, {}, fp), a = p.P1.a!;
  return { ...p, P1: { ...p.P1, a: [a[0] - sube * 0.34, a[1] + sube * 0.94] } };
};
const PRENSA: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'lado', titulo: 'De lado: respaldo y pies', casos: [
      caso('bien', 'Cadera apoyada', true, 'Abajo la rodilla llega a unos 90° y la cadera no se despega del respaldo.', { vista: 'lateral', poses: [enPrensa(12, {}, -8), enPrensa(27, {}, 6)], props: [...PRENSA_PROPS, { t: 'placa', ang: 20 }], marco: PRENSA_M, senal: ['cadera', 'rodilla.0', 'tobillo.0'] }),
      caso('cerca', 'Demasiado abajo', false, 'El respaldo está muy cerca: las rodillas llegan al pecho y la pelvis rueda.', { vista: 'lateral', poses: [enPrensa(-8, { h: [1.5, 25], pv: 24 }, -26), enPrensa(27, {}, 6)], props: [...PRENSA_PROPS, { t: 'placa', ang: 20 }], marco: PRENSA_M, senal: ['cadera', 'rodilla.0', 'tobillo.0'] }),
      caso('altos', 'Pies más altos', undefined, 'La rodilla se dobla menos y la cadera, más: el glúteo gana trabajo y el cuádriceps lo pierde.', { vista: 'lateral', poses: [alto(9, 13, 4), alto(24, 13, 18)], props: [...PRENSA_PROPS, { t: 'placa', ang: 20 }], marco: PRENSA_M, senal: ['cadera', 'rodilla.0', 'tobillo.0'] }),
    ],
  }],
  puntos: [
    { que: 'Respaldo', como: 'a la distancia en que, con el peso abajo, la rodilla quede a unos 90° y el pie plano.', respaldo: 'fabricante' },
    { que: 'Pies', como: 'enteros en la plataforma, al ancho de las caderas y con las puntas apenas hacia fuera.', respaldo: 'fabricante' },
    { que: 'Altura de los pies', como: 'más arriba, más glúteo; más abajo, más cuádriceps.', respaldo: 'estudio', nota: 'Salió en uno de los dos estudios y con mucho peso; en el otro casi no cambió.' },
    { que: 'Rodillas', como: 'siguen la línea de los pies y arriba no se traban.', respaldo: 'fabricante' },
    { que: 'Topes', como: 'ponlos justo por debajo de tu punto más bajo.', respaldo: 'habitual' },
  ],
  siMolesta: 'Sube un poco los pies o baja menos: las dos cosas doblan menos la rodilla.',
  fuentes: [F.egym, F.hoistPrensa, F.munson, F.prensa],
};

// ---------- Hip thrust ----------

const HT_M: Marco = [-112, 66, -6, 106];
const empuje = (x: number, dT = 0, pv = 12): [Pose, Pose] => [
  { s: [-66 + x, 51], T: 152 + dT, pv: 0, c: 14, P1: { a: [40, 8], d: 1 }, B1: { m: [-20 + x, 34], e: -1 } },
  { s: [-66 + x, 52], T: 179 + dT, pv, c: -14, P1: { a: [40, 8], d: 1 }, B1: { m: [-20 + x, 61], e: -1 } },
];
const HT_PROPS: Prop[] = [{ t: 'banco', x: [-104, -58], h: 46 }, { t: 'rodillo', seg: 'tronco', k: 0.07, lado: -12, r: 5, placa: 11 }];
const enBanco = (poses: [Pose, Pose]): EscenaFigura => ({ vista: 'lateral', poses, props: HT_PROPS, marco: HT_M, senal: ['hombro', 'cadera', 'rodilla.0'], marca: [-58, 50] });
const HIP_THRUST: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'lado', titulo: 'De lado: dónde apoya el banco', casos: [
      caso('bien', 'Bajo los omóplatos', true, 'El borde del banco queda justo debajo de los omóplatos y la espalda gira sobre él.', enBanco(empuje(0))),
      caso('alto', 'En el cuello', false, 'Te sentaste muy lejos: solo apoya la nuca y los hombros, y el cuello carga.', enBanco(empuje(17))),
      caso('bajo', 'En media espalda', false, 'El borde queda muy abajo: ahí la espalda se arquea en vez de girar.', enBanco([empuje(-15)[0], { ...empuje(-15, 5, -10)[1], R: -28, Rc: 0.35 }])),
    ],
  }],
  puntos: [
    { que: 'Banco', como: 'su borde queda justo debajo de los omóplatos y, arriba, hombros, cadera y rodillas van a la misma altura.', respaldo: 'habitual', nota: 'Una guía de técnica recomienda entre 30 y 40 cm.' },
    { que: 'Barra', como: 'en el pliegue de la cadera, con almohadilla; no sobre el abdomen.', respaldo: 'habitual' },
    { que: 'Pies', como: 'al ancho de las caderas y a la distancia en que, arriba, la espinilla quede vertical.', respaldo: 'habitual' },
    { que: 'Manos', como: 'abiertas en la barra, solo para que no ruede; la muñeca, recta.', respaldo: 'habitual' },
  ],
  siMolesta: 'Mueve los pies un poco: más cerca carga más la rodilla y más lejos, los isquios.',
  fuentes: [F.empuje],
};

// ---------- Curl de bíceps en máquina ----------

const predicador = (f: number, h: Vec = [-6, 58], u = -42, T = 80): Pose => ({ h, T, R: 8, Rc: 0.6, c: -4, P1: { a: [38, 8], d: 1 }, B1: { u, f } });
const PRED_PROPS = (h: number): Prop[] => [{ t: 'banco', x: [-26, 8], h }, { t: 'linea', de: [10, 96], a: [36, 74], ancho: 8 }, { t: 'linea', de: [30, 4], a: [30, 74], ancho: 4, rol: 'estructura' }, { t: 'agarre', oculto: true }];
const enCurlM = (poses: [Pose, Pose], h: number, eje: Vec): EscenaFigura => ({
  vista: 'lateral', poses, props: PRED_PROPS(h), marco: [-36, 74, 58, 168], eje: { en: eje, junto: 'codo.0', rodillo: { seg: 'antebrazo', lado: 0, largo: 31, r: 3.2 } } satisfies Eje,
});
const EJE_CODO: Vec = [24.5, 94.5];
const PREDICADOR: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'lado', titulo: 'De lado: codo y eje', casos: [
      caso('bien', 'Codo en el eje', true, 'El codo queda justo donde gira la máquina y el brazo entero descansa en la almohadilla.', enCurlM([predicador(-34), predicador(88)], 50, EJE_CODO)),
      caso('bajo', 'Asiento bajo', false, 'El codo queda por detrás del eje y el hombro se encoge: el asa resbala en la mano al doblar.', enCurlM([predicador(-20, [-22, 44], -20), predicador(96, [-22, 44], -20)], 37, EJE_CODO)),
    ],
  }],
  puntos: [
    { que: 'Codo', como: 'en línea con el punto donde gira la máquina.', respaldo: 'fabricante' },
    { que: 'Asiento', como: 'a la altura en que la almohadilla te quede en la axila.', respaldo: 'fabricante' },
    { que: 'Muñeca', como: 'recta, con el asa en el centro de la mano.', respaldo: 'habitual' },
    { que: 'Abajo', como: 'para antes de estirar del todo si tu codo pasa de recto.', respaldo: 'habitual' },
  ],
  siMolesta: 'Sube un punto el asiento y comprueba otra vez el codo.',
  fuentes: [F.egym],
};

export const AJUSTE_PIERNA: Record<string, AjusteEjercicio> = {
  'ej-extension-cuadriceps': EXTENSION, 'ej-extension-cuadriceps-unilateral': EXTENSION,
  'ej-curl-femoral': CURL, 'ej-curl-femoral-tumbado': CURL, 'ej-curl-femoral-unilateral': CURL,
  'ej-abduccion-maquina': ABDUCTOR, 'multiabductor en maquina': conAltura,
  'ej-prensa-trineo': PRENSA, 'ej-prensa-piernas': PRENSA, 'ej-prensa-unilateral': PRENSA,
  'ej-hip-thrust': HIP_THRUST, 'ej-hip-thrust-unilateral': HIP_THRUST,
  'curl de biceps en maquina': PREDICADOR,
};
