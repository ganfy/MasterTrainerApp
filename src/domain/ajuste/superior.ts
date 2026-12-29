import type { PoseArriba } from '../cuerpo/arriba';
import { APOYO_PROPS, PRESS_PROPS, pressSentado, remoApoyado } from '../dibujos/superior';
import type { Prop } from '../ejecucion';
import type { Pose, Vec } from '../figura';
import { F, type AjusteEjercicio, type Caso, type EscenaArriba, type EscenaFigura, type Marco, type PropArriba, type VistaAjuste } from './tipos';

const brazo = (u: number, zu: number, f: number, zf: number, mas: Partial<PoseArriba> = {}): PoseArriba => ({ u, zu, f, zf, ...mas });
const arriba = (a: PoseArriba, b: PoseArriba, props: PropArriba[], marco: Marco, sinAngulo?: boolean): EscenaArriba => ({ poses: [a, b], props, marco, ...(sinAngulo ? { sinAngulo } : {}) });
const caso = (id: string, corto: string, ok: boolean | undefined, que: string, escena: { arriba: EscenaArriba } | { figura: EscenaFigura }): Caso => ({ id, corto, ...(ok === undefined ? {} : { ok }), que, ...escena });
const SENTADA = { rodilla: [13, 46] as Vec };

// ---------- Elevaciones laterales ----------

const PESAS: PropArriba[] = [{ t: 'mancuerna', encima: true }];
const ABRE: Marco = [-18, 86, -42, 62];
const deFrente = (B: Pose['B1'], mas: Partial<Pose['B1']> = {}): Pose => {
  const b = { ...B, ...mas }, e = (p?: Vec): Vec | undefined => p && [-p[0], p[1]];
  const otro: Pose['B1'] = b.codo ? { ...b, codo: e(b.codo), m: e(b.m), ...(b.mu === undefined ? {} : { mu: 180 - b.mu }) } : { ...b, u: 180 - b.u!, f: 180 - b.f! };
  return { h: [0, 98], T: 90, P1: { a: [9, 8], d: 1 }, P2: { a: [-9, 8], d: -1 }, B1: b, B2: otro };
};
const LATERAL_F: Omit<EscenaFigura, 'poses'> = { vista: 'frontal', props: [{ t: 'mancuerna' }], marco: [-16, 92, 92, 200], senal: ['hombro.0', 'codo.0', 'mano.0'] };
const ladoBien: [Pose, Pose] = [deFrente({ u: -78, f: -72 }), deFrente({ u: -4, f: 4 })];

const PLANO: VistaAjuste = {
  id: 'arriba', titulo: 'Desde arriba: hacia dónde abres', casos: [
    caso('bien', 'Un poco delante', true, 'Los brazos abren en una V amplia: el codo queda por delante de la línea de los hombros.', { arriba: arriba(brazo(30, 0.35, 38, 0.4), brazo(30, 1, 40, 1), PESAS, ABRE) }),
    caso('atras', 'Codos hacia atrás', false, 'Los codos se van por detrás de la línea de los hombros y el pecho se queda abierto con peso.', { arriba: arriba(brazo(-18, 0.35, -10, 0.4), brazo(-20, 1, -12, 1), PESAS, ABRE) }),
    caso('delante', 'Muy delante', false, 'Ya es una elevación frontal: el trabajo pasa a la parte de delante del hombro.', { arriba: arriba(brazo(60, 0.35, 68, 0.4), brazo(60, 1, 68, 1), PESAS, ABRE) }),
  ],
};
const ELEVACIONES: AjusteEjercicio = {
  titulo: 'Ángulos',
  vistas: [PLANO, {
    id: 'frente', titulo: 'De frente: altura y codo', casos: [
      caso('bien', 'Hasta el hombro', true, 'Mano y codo llegan juntos a la altura del hombro, con el codo apenas doblado.', { figura: { ...LATERAL_F, poses: ladoBien } }),
      caso('alto', 'Más arriba', false, 'Al pasar del hombro, el cuello se encoge y el trapecio termina el movimiento.', { figura: { ...LATERAL_F, poses: [ladoBien[0], deFrente({ u: 34, f: 40, es: 3 })] } }),
      caso('doblado', 'Codo a 90°', undefined, 'Con el antebrazo hacia delante el peso queda más cerca: se siente más ligero en el hombro.', { figura: { ...LATERAL_F, poses: [deFrente({ codo: [22, 127], m: [24, 124], mu: -60 }), deFrente({ codo: [45, 151], m: [48, 149], mu: -40 })] } }),
    ],
  }],
  puntos: [
    { que: 'Hacia dónde', como: 'unos 30° por delante de la línea de los hombros.', respaldo: 'habitual', nota: 'Al medir 20 hombros por dentro, mover el brazo 20° hacia delante o hacia atrás cambió el espacio menos de medio milímetro. Elige lo que sientas cómodo.' },
    { que: 'Altura', como: 'para cuando el codo llegue al hombro.', respaldo: 'habitual', nota: 'El tramo más justo está antes, entre 50° y 70°. Si molesta ahí, parar en el hombro no lo evita: baja el peso o sube menos.' },
    { que: 'Codo', como: 'apenas doblado, y sin cambiar durante la serie. No lo estires hasta el tope.', respaldo: 'estudio', nota: 'Doblado a 90° trabajó menos el deltoides del medio y más el de delante y el trapecio.' },
    { que: 'Mano', como: 'palma al suelo o con el pulgar un poco más alto; nunca el pulgar hacia abajo, como vaciando una jarra.', respaldo: 'estudio', nota: 'Con el brazo girado hacia fuera queda más espacio en el hombro entre 60° y 90°. Girado hacia dentro trabaja más la parte de atrás.' },
    { que: 'Muñeca', como: 'recta, en línea con el antebrazo: la mancuerna no cuelga.', respaldo: 'habitual' },
  ],
  siMolesta: 'Adelanta un poco más los codos, sube solo hasta donde no moleste o dobla más el codo para acercar el peso.',
  fuentes: [F.laterales, F.plano, F.estrecho],
};

// ---------- Press de pecho en máquina ----------

const RESPALDO: PropArriba[] = [{ t: 'caja', x: [-19, 19], y: [-20, -11], rol: 'cojin' }];
const PRESS_A: PropArriba[] = [...RESPALDO, { t: 'asa', pivote: [50, -26], encima: true }];
const PRESS_M: Marco = [-28, 80, -36, 72];
const estirado = brazo(66, 0.95, 98, 1, { hombro: [-1, 2], ...SENTADA });
const PRESS_L: Omit<EscenaFigura, 'poses'> = { vista: 'lateral', props: PRESS_PROPS, marco: [-46, 76, 40, 162], senal: ['hombro', 'codo.0', 'mano.0'] };
const asiento = (dif: number): Prop[] => PRESS_PROPS.map((p): Prop => (p.t === 'banco' ? { ...p, h: p.h + dif } : p));
const frentePress = (codo: Vec, m: Vec): Pose => ({
  h: [0, 56], T: 90, P1: { a: [14, 8], rodilla: [14, 50] }, P2: { a: [-14, 8], rodilla: [-14, 50] }, B1: { codo, m, es: -0.6 }, B2: { codo: [-codo[0], codo[1]], m: [-m[0], m[1]], es: -0.6 },
});
const PRESS_F: Omit<EscenaFigura, 'poses'> = { vista: 'frontal', props: [{ t: 'banco', x: [-18, 18], h: 48 }, { t: 'asa', r: 3.4 }], marco: [-20, 66, 62, 148], senal: ['hombro.0', 'codo.0'] };
const CODOS_PRESS: VistaAjuste = {
  id: 'arriba', titulo: 'Desde arriba: hasta dónde vuelve el codo', casos: [
    caso('bien', 'En línea', true, 'Al volver, el codo para en la línea de los hombros.', { arriba: arriba(brazo(-4, 0.9, 92, 1, { hombro: [0, -2], ...SENTADA }), estirado, PRESS_A, PRESS_M) }),
    caso('detras', 'Codo detrás', false, 'El codo pasa por detrás del cuerpo y el hombro aguanta el peso estirado por delante.', { arriba: arriba(brazo(-36, 0.95, 84, 1, { hombro: [0, 1], ...SENTADA }), estirado, PRESS_A, PRESS_M) }),
  ],
};
const ABERTURA_PRESS: VistaAjuste = {
  id: 'frente', titulo: 'De frente: cuánto abres el codo', casos: [
    caso('bien', 'Medio camino', true, 'El codo queda entre el costado y el hombro, como una flecha.', { figura: { ...PRESS_F, poses: [frentePress([40, 97], [36, 105]), frentePress([25, 105], [20, 107])] } }),
    caso('t', 'Codos en T', undefined, 'A la altura del hombro. En el modelo, la articulación recibió algo más de fuerza en un tramo corto.', { figura: { ...PRESS_F, poses: [frentePress([45, 111], [40, 109]), frentePress([27, 110], [20, 108])] } }),
    caso('pegado', 'Codos pegados', undefined, 'Junto a las costillas. En el modelo, empujó más hacia arriba el hombro.', { figura: { ...PRESS_F, poses: [frentePress([26, 87], [24, 102]), frentePress([20, 100], [19, 106])] } }),
  ],
};
const PRESS: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'lado', titulo: 'De lado: altura del asiento', casos: [
      caso('bien', 'Asas al pecho', true, 'Con el asiento en su sitio, las asas quedan a mitad del pecho y el antebrazo empuja recto.', { figura: { ...PRESS_L, poses: [pressSentado([22, 105], [-1, 97], 2), pressSentado([50, 107], [27, 102], -0.4)] } }),
      caso('bajo', 'Asiento bajo', false, 'Las asas quedan a la altura del cuello: los codos suben y el hombro se encoge.', { figura: { ...PRESS_L, props: asiento(-14), poses: [pressSentado([22, 105], null, 0, { h: [0, 42], B1: { m: [22, 105], codo: [-1, 94], es: 3 } }), pressSentado([50, 107], null, 0, { h: [0, 42], B1: { m: [50, 107], codo: [26, 100], es: 3 } })] } }),
      caso('alto', 'Asiento alto', false, 'Las asas quedan en la barriga: empujas hacia abajo, con la muñeca doblada.', { figura: { ...PRESS_L, props: asiento(16), poses: [pressSentado([22, 105], [-3, 105], 2, { h: [0, 72], P1: { t: -5, s: -100 } }), pressSentado([49, 107], [26, 111], -0.4, { h: [0, 72], P1: { t: -5, s: -100 } })] } }),
    ],
  }, CODOS_PRESS, ABERTURA_PRESS],
  puntos: [
    { que: 'Asiento', como: 'súbelo o bájalo hasta que las asas queden a mitad del pecho, por debajo del hombro.', respaldo: 'fabricante' },
    { que: 'Respaldo', como: 'espalda entera apoyada, con los omóplatos atrás y abajo.', respaldo: 'estudio', nota: 'En un modelo con 10 personas y barra, juntar los omóplatos bajó la carga del hombro. No prueba que evite lesiones.' },
    { que: 'Inicio', como: 'pon el tope donde el codo quede en la línea del cuerpo, no detrás.', respaldo: 'habitual' },
    { que: 'Codo', como: 'a medio camino entre pegado y en T.', respaldo: 'estudio', nota: 'El modelo comparó 45°, 70° y 90°: las diferencias fueron pequeñas y no salió un ángulo mejor que los demás.' },
    { que: 'Muñeca', como: 'el asa descansa sobre el antebrazo, no en los dedos: nudillos y antebrazo en línea.', respaldo: 'habitual' },
  ],
  siMolesta: 'Mueve primero el tope de inicio y después la altura del asiento, uno cada vez.',
  fuentes: [F.egym, F.munson, F.modeloPress],
};
const PRESS_LIBRE: AjusteEjercicio = {
  titulo: 'Ángulos',
  vistas: [{
    id: 'arriba', titulo: 'Desde arriba: dónde van los codos', casos: [
      caso('bien', 'Un poco delante', true, 'Los codos apuntan algo hacia delante y las mancuernas suben encima de ellos.', { arriba: arriba(brazo(32, 0.9, 40, 0.2, { mu: 70, rodilla: [13, 46] }), brazo(38, 0.45, 150, 0.3, { mu: 70, rodilla: [13, 46] }), [...RESPALDO, { t: 'mancuerna', encima: true }], [-22, 66, -36, 52]) }),
      caso('atras', 'Codos hacia atrás', false, 'Los codos abren hasta pasar la línea de los hombros y el brazo queda girado al máximo.', { arriba: arriba(brazo(-16, 0.95, -6, 0.2, { mu: 80, rodilla: [13, 46] }), brazo(-10, 0.5, 170, 0.3, { mu: 80, rodilla: [13, 46] }), [...RESPALDO, { t: 'mancuerna', encima: true }], [-22, 66, -36, 52]) }),
    ],
  }],
  puntos: [
    { que: 'Codos', como: 'unos 30° por delante de la línea de los hombros, debajo de las mancuernas.', respaldo: 'habitual', nota: 'Al medir 20 hombros por dentro, cambiar ese ángulo 20° movió el espacio menos de medio milímetro: manda la comodidad.' },
    { que: 'Abajo', como: 'baja hasta que las mancuernas queden junto a las orejas, o antes si molesta.', respaldo: 'habitual' },
    { que: 'Antebrazos', como: 'verticales todo el recorrido, con la muñeca recta.', respaldo: 'habitual' },
  ],
  siMolesta: 'Prueba con las palmas enfrentadas y los codos más adelantados.',
  fuentes: [F.plano],
};

// ---------- Remos ----------

const TIRA_M: Marco = [-28, 80, -38, 70];
const alFrente = (mas: Partial<PoseArriba>) => brazo(74, 0.95, 97, 1, { hombro: [-1.4, 4], ...mas });
const remo = (props: PropArriba[], mas: Partial<PoseArriba>): VistaAjuste => ({
  id: 'arriba', titulo: 'Desde arriba: dónde van los codos', casos: [
    caso('bien', 'Codos cerca', true, 'El codo pasa junto a las costillas y para al llegar al costado. Trabaja más el dorsal.', { arriba: arriba(alFrente(mas), brazo(-58, 0.62, 95, 1, { hombro: [0, -3], ...mas }), props, TIRA_M, true) }),
    caso('abiertos', 'Codos abiertos', undefined, 'También vale, con las manos más separadas: el trapecio trabaja más y el dorsal, menos.', { arriba: arriba(brazo(62, 0.95, 84, 1, { hombro: [-1.4, 4], ...mas }), brazo(-20, 0.92, 88, 0.95, { hombro: [0, -3], ...mas }), props, TIRA_M, true) }),
    caso('lejos', 'Codo muy atrás', false, 'El codo sigue cuando los omóplatos ya no dan más, y el hombro rueda hacia delante.', { arriba: arriba(alFrente(mas), brazo(-80, 1, 98, 0.95, { hombro: [-1.6, 6], ...mas }), props, TIRA_M, true) }),
  ],
});
const PUNTO_CODO = { que: 'Codo', como: 'cerca del cuerpo, y para cuando llegue al costado.', respaldo: 'estudio', nota: 'En 14 personas, con agarre estrecho el dorsal trabajó cerca de un 24% más al tirar y con agarre ancho trabajó más el trapecio. Parar en el costado es costumbre: nadie lo ha comparado.' } as const;
const APOYO_M: Marco = [-42, 86, 34, 162];
const REMO_APOYADO: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'lado', titulo: 'De lado: altura del asiento', casos: [
      caso('bien', 'Antebrazo recto', true, 'El apoyo queda en el pecho y, al agarrar, el antebrazo va paralelo al suelo.', { figura: { vista: 'lateral', props: APOYO_PROPS, marco: APOYO_M, senal: ['codo.0', 'mano.0'], poses: [remoApoyado([57, 98], 0.6, -3), remoApoyado([22, 90], -1.4, 2.6)] } }),
      caso('bajo', 'Asiento bajo', false, 'El apoyo llega al cuello y tiras hacia abajo desde los hombros encogidos.', { figura: { vista: 'lateral', props: APOYO_PROPS.map((p): Prop => (p.t === 'banco' ? { ...p, h: 34 } : p)), marco: APOYO_M, senal: ['codo.0', 'mano.0'], poses: [remoApoyado([57, 98], 2.4, -3, { h: [0, 42] }), remoApoyado([24, 96], 2.2, 1, { h: [0, 42] })] } }),
    ],
  }, remo([{ t: 'caja', x: [-9, 9], y: [13, 20], rol: 'cojin' }, { t: 'asa', pivote: [9, 66], vertical: true, encima: true }], SENTADA)],
  puntos: [
    { que: 'Asiento', como: 'a la altura en que el antebrazo quede paralelo al suelo al agarrar las asas.', respaldo: 'fabricante' },
    { que: 'Apoyo', como: 'en el pecho, por debajo de las clavículas; la cadera, un poco por detrás de los hombros.', respaldo: 'fabricante' },
    { que: 'Distancia', como: 'llegas a las asas con los brazos estirados sin despegar el pecho.', respaldo: 'habitual' },
    PUNTO_CODO,
    { que: 'Muñeca', como: 'recta: tira el codo, la mano solo engancha.', respaldo: 'habitual' },
  ],
  siMolesta: 'Prueba el asa neutra y corta el final del recorrido antes de tocar el asiento.',
  fuentes: [F.egym, F.remo],
};
const REMO_POLEA: AjusteEjercicio = {
  titulo: 'Ángulos',
  vistas: [remo([{ t: 'caja', x: [-14, 14], y: [-16, 14], rol: 'cojin' }, { t: 'asa', vertical: true, encima: true }, { t: 'cable', a: [0, 90], encima: true }], SENTADA)],
  puntos: [
    PUNTO_CODO,
    { que: 'Rodillas', como: 'algo dobladas, con los pies enteros en la plataforma.', respaldo: 'habitual' },
    { que: 'Tronco', como: 'los hombros quedan encima de la cadera: el cable tira a la altura del ombligo.', respaldo: 'habitual' },
    { que: 'Muñeca', como: 'recta, con el agarre en el centro de la mano.', respaldo: 'habitual' },
  ],
  siMolesta: 'Cambia el triángulo por un agarre más ancho o para un poco antes del costado.',
  fuentes: [F.remo],
};

// ---------- Jalón ----------

const JALON_M: Marco = [-22, 64, -44, 42];
const JALON_PROPS: PropArriba[] = [{ t: 'barra', ancho: 58, encima: true }];
const JALON: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'arriba', titulo: 'Desde arriba: por dónde baja la barra', casos: [
      caso('bien', 'Por delante', true, 'La barra pasa por delante de la cara y los codos quedan a los lados, algo adelantados.', { arriba: arriba(brazo(34, 0.6, 40, 0.3, { mu: 90, ...SENTADA }), brazo(4, 0.72, 86, 0.35, { mu: 90, hombro: [0, -2], ...SENTADA }), JALON_PROPS, JALON_M, true) }),
      caso('nuca', 'Tras la nuca', false, 'Para que la barra pase detrás, los brazos giran hasta el final y los codos se van atrás.', { arriba: arriba(brazo(20, 0.6, 10, 0.3, { mu: 90, ...SENTADA }), brazo(-28, 0.72, -84, 0.2, { mu: 90, hombro: [0, -1], ...SENTADA }), JALON_PROPS, JALON_M, true) }),
    ],
  }],
  puntos: [
    { que: 'Rodillo', como: 'baja hasta tocar firme la parte alta de los muslos, no las rodillas: te ancla para que no subas con la barra.', respaldo: 'fabricante' },
    { que: 'Asiento', como: 'pies planos y rodillas a unos 90°; el pecho queda debajo de la polea.', respaldo: 'habitual' },
    { que: 'Manos', como: 'abiertas hasta que, con la barra abajo, los antebrazos queden casi verticales.', respaldo: 'habitual' },
    { que: 'Barra', como: 'por delante, hasta la parte alta del pecho.', respaldo: 'estudio', nota: 'En 24 personas el dorsal trabajó igual por delante que tras la nuca: por detrás no se gana nada.' },
    { que: 'Muñeca', como: 'recta y colgada de la barra: no la dobles para terminar.', respaldo: 'habitual' },
  ],
  siMolesta: 'Cierra un poco las manos o usa el agarre neutro.',
  fuentes: [F.egym, F.nuca],
};

// ---------- Face pull, aperturas y tríceps ----------

const CARA_M: Marco = [-28, 82, -36, 74];
const CARA: AjusteEjercicio = {
  titulo: 'Ángulos',
  vistas: [{
    id: 'arriba', titulo: 'Desde arriba: dónde terminan los codos', casos: [
      caso('bien', 'Codos abiertos', true, 'Los codos abren hasta la línea de los hombros y las manos llegan junto a las orejas.', { arriba: arriba(brazo(78, 0.95, 100, 1, { hombro: [-1, 3] }), brazo(-6, 0.9, 122, 0.45, { hombro: [0, -2] }), [{ t: 'asa', vertical: true, encima: true }, { t: 'cable', a: [0, 100], solo: false, encima: true }], CARA_M) }),
      caso('cerrados', 'Codos cerrados', false, 'Los codos van pegados hacia atrás: es un remo y el hombro de atrás trabaja menos.', { arriba: arriba(brazo(78, 0.95, 100, 1, { hombro: [-1, 3] }), brazo(-64, 0.7, 98, 0.9, { hombro: [0, -2] }), [{ t: 'asa', vertical: true, encima: true }, { t: 'cable', a: [0, 100], encima: true }], CARA_M) }),
    ],
  }],
  puntos: [
    { que: 'Polea', como: 'a la altura de la cara.', respaldo: 'habitual' },
    { que: 'Codos', como: 'a la altura de los hombros, y paran en su línea.', respaldo: 'habitual' },
    { que: 'Manos', como: 'separa las puntas de la cuerda y termina con las manos algo más altas que los codos.', respaldo: 'habitual' },
    { que: 'Muñeca', como: 'recta: la cuerda sale entre el pulgar y el índice.', respaldo: 'habitual' },
  ],
  siMolesta: 'Baja la polea hasta el pecho y deja los codos un poco más bajos.',
  fuentes: [],
};
const APERTURA_M: Marco = [-20, 88, -44, 64];
const APERTURA_PROPS: PropArriba[] = [{ t: 'caja', x: [-11, 11], y: [13, 21], rol: 'cojin' }, { t: 'asa', vertical: true, encima: true }];
const abierta = (codo: Vec, m: Vec, es: number, re: number, h = 52): Pose => ({
  h: [0, h], T: 90, P1: { a: [16, 8], rodilla: [17, 50] }, P2: { a: [-16, 8], rodilla: [-17, 50] }, B1: { codo, m, es, re }, B2: { codo: [-codo[0], codo[1]], m: [-m[0], m[1]], es, re },
});
const APERTURA_F: Omit<EscenaFigura, 'poses'> = { vista: 'frontal', espalda: true, props: [{ t: 'banco', x: [-20, 20], h: 45 }, { t: 'asa', r: 3.4 }], marco: [-16, 84, 56, 156], senal: ['hombro.0', 'codo.0', 'mano.0'] };
const APERTURAS: AjusteEjercicio = {
  titulo: 'Ajuste',
  vistas: [{
    id: 'arriba', titulo: 'Desde arriba: hasta dónde abres', casos: [
      caso('bien', 'En línea', true, 'Abres hasta la línea de los hombros y paras ahí, con el codo apenas doblado.', { arriba: arriba(brazo(80, 1, 90, 1, { hombro: [-1, 4], ...SENTADA }), brazo(2, 1, 12, 1, { hombro: [0, -2], ...SENTADA }), APERTURA_PROPS, APERTURA_M) }),
      caso('pasado', 'Pasarte', false, 'Los brazos siguen por detrás con impulso: el músculo ya terminó y el hombro se estira por delante.', { arriba: arriba(brazo(80, 1, 90, 1, { hombro: [-1, 4], ...SENTADA }), brazo(-28, 1, -20, 1, { hombro: [0, 0], ...SENTADA }), APERTURA_PROPS, APERTURA_M) }),
    ],
  }, {
    id: 'detras', titulo: 'Por detrás: altura del asiento', casos: [
      caso('bien', 'Manos algo bajas', true, 'Las asas quedan un poco por debajo del hombro.', { figura: { ...APERTURA_F, poses: [abierta([20, 107], [15, 106], 0, -2.8), abierta([43, 105], [67, 105], -1, 1.6)] } }),
      caso('bajo', 'Asiento bajo', false, 'Las manos quedan por encima del hombro y el cuello se encoge en cada repetición.', { figura: { ...APERTURA_F, props: [{ t: 'banco', x: [-20, 20], h: 31 }, { t: 'asa', r: 3.4 }], poses: [abierta([20, 103], [15, 109], 2.6, -2.8, 38), abierta([42, 105], [65, 112], 3, 0.6, 38)] } }),
    ],
  }],
  puntos: [
    { que: 'Asiento', como: 'a la altura en que las manos queden un poco por debajo del hombro.', respaldo: 'fabricante' },
    { que: 'Apoyo', como: 'pecho pegado a la almohadilla; no te sientes hacia atrás.', respaldo: 'fabricante' },
    { que: 'Codo', como: 'apenas doblado y siempre igual. No lo bloquees recto.', respaldo: 'fabricante' },
    { que: 'Final', como: 'para en la línea de los hombros.', respaldo: 'habitual' },
  ],
  siMolesta: 'Baja un punto las manos y recorta el final antes de quitar peso.',
  fuentes: [F.egym, F.munson],
};
const TRICEPS_M: Marco = [-28, 56, -30, 54];
const TRICEPS: AjusteEjercicio = {
  titulo: 'Ángulos',
  vistas: [{
    id: 'arriba', titulo: 'Desde arriba: codos y antebrazos', casos: [
      caso('bien', 'Paralelos', true, 'Los codos quedan junto a las costillas y los antebrazos, uno paralelo al otro.', { arriba: arriba(brazo(60, 0.22, 98, 1, { hombro: [0, 1] }), brazo(50, 0.12, 80, 0.3, { hombro: [0, 1], mu: 84 }), [{ t: 'asa', vertical: true, encima: true }], TRICEPS_M, true) }),
      caso('abiertos', 'Codos abiertos', false, 'Los codos salen hacia los lados: el hombro y el pecho ayudan y la muñeca se tuerce.', { arriba: arriba(brazo(14, 0.7, 126, 1, { hombro: [0, 2] }), brazo(14, 0.6, 122, 0.45, { hombro: [0, 2], mu: 100 }), [{ t: 'asa', vertical: true, encima: true }], TRICEPS_M, true) }),
    ],
  }],
  puntos: [
    { que: 'Codo', como: 'junto a las costillas y quieto: solo gira el antebrazo.', respaldo: 'habitual' },
    { que: 'Arriba', como: 'sube hasta un poco más de 90°; si el codo se adelanta, te pasaste.', respaldo: 'habitual' },
    { que: 'Abajo', como: 'estira sin golpear el tope. Si tu codo pasa de recto, para un poco antes.', respaldo: 'habitual' },
    { que: 'Muñeca', como: 'recta; con cuerda, las manos se separan al final sin doblarla.', respaldo: 'habitual' },
  ],
  siMolesta: 'La cuerda deja girar la mano más que la barra: prueba con ella primero.',
  fuentes: [],
};

// ---------- Curls ----------

const CURL_M: Marco = [-26, 54, -26, 54];
const curl = (con: string): AjusteEjercicio => ({
  titulo: 'Ángulos',
  vistas: [{
    id: 'arriba', titulo: 'Desde arriba: codos y manos', casos: [
      caso('bien', 'Codo al costado', true, 'El codo queda debajo del hombro y el antebrazo sale recto, apenas hacia fuera.', { arriba: arriba(brazo(0, 0.12, 80, 0.35, { mu: 80 }), brazo(0, 0.12, 80, 1), [{ t: 'mancuerna', encima: true }], CURL_M, true) }),
      caso('abierto', 'Codo hacia fuera', false, 'El codo se separa y la mano entra hacia el pecho: el hombro ayuda y la muñeca se ladea.', { arriba: arriba(brazo(-4, 0.4, 104, 0.35, { mu: 80 }), brazo(-4, 0.55, 112, 1, { mu: 80 }), [{ t: 'mancuerna', encima: true }], CURL_M, true) }),
    ],
  }],
  puntos: [
    { que: 'Codo', como: 'debajo del hombro, junto a las costillas, durante toda la serie.', respaldo: 'habitual' },
    { que: 'Antebrazo', como: 'sigue su línea natural: sale un poco hacia fuera, no hacia el centro.', respaldo: 'habitual' },
    { que: 'Muñeca', como: `recta en los dos sentidos: ni doblada hacia atrás ni ladeada. ${con}`, respaldo: 'habitual' },
    { que: 'Abajo', como: 'estira con control; si tu codo pasa de recto, para un poco antes.', respaldo: 'habitual' },
  ],
  siMolesta: 'Con las palmas enfrentadas (martillo) la muñeca gira menos.',
  fuentes: [],
});

export const AJUSTE_SUPERIOR: Record<string, AjusteEjercicio> = {
  'ej-elevaciones-laterales': ELEVACIONES, 'ej-elevacion-lateral-polea': { ...ELEVACIONES, vistas: [{ ...PLANO, casos: PLANO.casos.map((c) => ({ ...c, arriba: c.arriba && { ...c.arriba, props: [{ t: 'asa', encima: true }] } })) as VistaAjuste['casos'] }] },
  'ej-press-pecho-maquina': PRESS, 'ej-press-hombro': PRESS_LIBRE, 'ej-press-hombro-unilateral': PRESS_LIBRE,
  'ej-remo-pecho-apoyado': REMO_APOYADO, 'ej-remo-polea': REMO_POLEA, 'ej-remo-polea-unilateral': REMO_POLEA,
  'ej-jalon': JALON, 'ej-face-pull': CARA, 'ej-aperturas-posteriores': APERTURAS, 'ej-triceps-polea': TRICEPS, 'ej-triceps-polea-unilateral': TRICEPS,
  'ej-curl-biceps': curl('Agarra la mancuerna por el centro.'), 'ej-curl-martillo': curl('El pulgar mira al techo.'),
};
