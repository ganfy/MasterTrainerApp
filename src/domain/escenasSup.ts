import { mezcla, type V3 } from './primeraPersona';
import {
  BARRA_EN_DEDOS, angulo, derechaDe, hombroDe, v3, type Brazo3D, type BrazoResuelto, type CuadroSup, type Implemento, type Medida, type Torso,
} from './superior3d';

/**
 * Escenas 3D del tren superior: el agarre elegido (prono, supino o neutro; ancho o estrecho) y el camino de los codos,
 * con medidas orientativas y errores comunes. `k` va de 0 (posición inicial) a 1 (final), como en el resto de figuras.
 */

/** Con qué agarre, con qué error (o ninguno) y de qué ejercicio se dibuja la escena. */
export interface OpcionesCuadro { enfoque: string; error: string | null; ejercicioId: string }

const { sum, res, esc, pto, cruz, uni, mez3, sinComponente, norma } = v3;
const rad = (g: number) => (g * Math.PI) / 180;
const V = (x: number, y: number, z: number): V3 => [x, y, z];
const ARRIBA: V3 = [0, 0, 1];
const ABAJO: V3 = [0, 0, -1];
const s = (lado: 0 | 1) => (lado === 0 ? 1 : -1);
const LADOS = [0, 1] as const;

export type EscenaSupId = 'jalon' | 'remo' | 'remo-uno' | 'press' | 'flexiones' | 'press-hombro' | 'curl' | 'triceps' | 'laterales';

export interface ErrorSup { id: string; titulo: string; que: string; correccion: string }
export interface EscenaSup {
  id: EscenaSupId;
  titulo: string;
  fases: [string, string];
  queVer: string[];
  errores: ErrorSup[];
  enfoques: string[];
  cuadro: (k: number, o: OpcionesCuadro) => CuadroSup;
}

/** Torso de pie o sentado, mirando hacia +y, inclinado `incl` grados hacia delante (negativo: hacia atrás). */
function erguido(centro: V3, incl = 0, giro = 0): Torso {
  const a = rad(incl), g = rad(giro);
  const delante0: V3 = [Math.sin(g), Math.cos(g), 0];
  return { centro, arriba: uni(sum(esc(ARRIBA, Math.cos(a)), esc(delante0, Math.sin(a)))), delante: uni(sum(esc(delante0, Math.cos(a)), esc(ABAJO, Math.sin(a)))) };
}

/** Ángulo del brazo respecto del costado, en el plano del pecho (0 = pegado al tronco, 90 = en cruz). */
export function abduccion(b: BrazoResuelto, t: Torso): number {
  const v = sinComponente(res(b.codo, b.hombro), t.delante);
  return angulo(v, esc(t.arriba, -1));
}

/** Cuánto va el codo por delante del plano del tronco, en grados (visto desde arriba). */
export function codoAdelante(b: BrazoResuelto, t: Torso): number {
  const v = sinComponente(res(b.codo, b.hombro), t.arriba);
  return (Math.atan2(pto(v, t.delante), pto(v, esc(derechaDe(t), s(b.lado)))) * 180) / Math.PI;
}

const enOtraFase = (texto: string, referencia: string): Medida => ({ texto, referencia, valor: 'en otra fase', ok: true });
const medida = (texto: string, referencia: string, valor: number, unidad: string, ok: boolean): Medida =>
  ({ texto, referencia, valor: `${ok ? '✓' : '✗'} ${Math.round(valor)}${unidad}`, ok });

/** Guías del ángulo del codo: el costado del tronco y la línea del brazo. */
function guiasAbduccion(b: BrazoResuelto, t: Torso, ok: boolean) {
  return [
    { de: b.hombro, a: sum(b.hombro, esc(t.arriba, -24)), ok: true },
    { de: b.hombro, a: sum(b.hombro, esc(uni(res(b.codo, b.hombro)), 34)), ok },
  ];
}

const HOMBROS_ARRIBA: ErrorSup = {
  id: 'hombros-arriba', titulo: 'Hombros encogidos',
  que: 'Los hombros suben hacia las orejas al tirar o empujar: trabaja de más el trapecio superior y el hombro pierde espacio.',
  correccion: 'Antes de empezar, baja los hombros (lejos de las orejas) y mantenlos así; si no puedes, baja la carga.',
};
const medidaHombros = (t: Torso) => {
  const e = t.elevacion ?? 0;
  return medida('Hombros abajo, lejos de las orejas', 'subida ≤ 1 cm', e, ' cm', e <= 1);
};

// ---------- Jalón ----------

/** Semiancho del agarre (cm), orientación, hacia dónde va el codo [fuera, delante, arriba] y altura de la barra abajo. */
const JALON: Record<string, { ancho: number; palma: 'prono' | 'supino' | 'neutro'; polo: [number, number, number]; abajo: number }> = {
  'prono-ancho': { ancho: 38, palma: 'prono', polo: [1, -0.1, -0.7], abajo: 4 },
  'prono-hombros': { ancho: 24, palma: 'prono', polo: [0.4, 0.15, -1], abajo: 3 },
  supino: { ancho: 15, palma: 'supino', polo: [0.15, 0.35, -1], abajo: 2 },
  neutro: { ancho: 11, palma: 'neutro', polo: [0.2, 0.35, -1], abajo: 2 },
};

const palmaDe = (tipo: 'prono' | 'supino' | 'neutro', lado: 0 | 1, t: Torso, prono: V3): V3 =>
  tipo === 'prono' ? prono : tipo === 'supino' ? esc(prono, -1) : esc(derechaDe(t), -s(lado));

function cuadroJalon(k: number, o: OpcionesCuadro): CuadroSup {
  const p = JALON[o.enfoque] ?? JALON['prono-ancho'];
  const t: Torso = { ...erguido(V(0, 0, 0)), elevacion: o.error === 'hombros-arriba' ? 5 * k : 0 };
  const tras = o.error === 'tras-nuca';
  const arriba = Math.sqrt(57 ** 2 - (p.ancho - 17) ** 2);
  const brazos: Brazo3D[] = LADOS.map((lado) => {
    const der = derechaDe(t);
    const lat = esc(der, s(lado));
    const top = V(s(lado) * p.ancho, 8, arriba);
    const bottom = V(s(lado) * p.ancho, tras ? -9 : 13, tras ? 12 : p.abajo);
    const agarre = mez3(top, bottom, k);
    // Los dedos cruzan la barra en perpendicular: sin componente a lo largo de ella.
    const dedos = p.palma === 'neutro' ? uni(mez3(uni(res(top, hombroDe(t, lado))), ARRIBA, k)) : uni(sinComponente(mez3(uni(res(top, hombroDe(t, lado))), ARRIBA, k), [1, 0, 0]));
    return { lado, agarre, dedos, palma: palmaDe(p.palma, lado, t, t.delante), polo: sum(sum(esc(lat, p.polo[0]), esc(t.delante, tras ? -0.6 : p.polo[1])), esc(t.arriba, p.polo[2])) };
  });
  const cy = brazos[0].agarre[1], cz = brazos[0].agarre[2];
  const implementos: Implemento[] = p.palma === 'neutro'
    ? [
      ...brazos.map((b): Implemento => ({ t: 'asa', centro: b.agarre, eje: cruz(b.dedos, b.palma) })),
      { t: 'barra', de: sum(brazos[0].agarre, V(0, 0, 6)), a: sum(brazos[1].agarre, V(0, 0, 6)), r: 1.2 },
      { t: 'cable', de: V(0, cy, cz + 6), a: V(0, cy, 220) },
    ]
    : [{ t: 'barra', de: V(-(p.ancho + 22), cy, cz), a: V(p.ancho + 22, cy, cz) }, { t: 'cable', de: V(0, cy, cz), a: V(0, cy, 220) }];
  return {
    camara: { ojo: V(105, -170, 4), mira: V(0, 4, 15), focal: 235 },
    torso: t, brazos, implementos,
    medir: (bs, tt) => {
      const ver = bs.map((b) => angulo(sinComponente(res(b.muneca, b.codo), [0, 1, 0]), ARRIBA));
      const peor = Math.max(...ver);
      const LIM = 25;
      const delante = bs[0].agarre[1] > 4;
      return {
        guias: bs.map((b) => ({ de: b.codo, a: sum(b.codo, V(0, 0, 30)), ok: k < 0.85 || peor <= LIM })),
        medidas: [
          k >= 0.85 ? medida('Antebrazos verticales abajo (codo bajo la mano)', `≤ ${LIM}°`, peor, '°', peor <= LIM) : enOtraFase('Antebrazos verticales abajo (codo bajo la mano)', `≤ ${LIM}°`),
          { texto: 'Barra por delante de la cara, hacia el pecho', referencia: 'delante', valor: delante ? '✓ delante' : '✗ tras la nuca', ok: delante },
          medidaHombros(tt),
        ],
      };
    },
  };
}

// ---------- Remo sentado (dos brazos) ----------

const REMO: Record<string, { ancho: number; palma: 'prono' | 'supino' | 'neutro'; abajo: number; abierto: boolean }> = {
  neutro: { ancho: 7, palma: 'neutro', abajo: -24, abierto: false },
  supino: { ancho: 16, palma: 'supino', abajo: -22, abierto: false },
  'prono-ancho': { ancho: 26, palma: 'prono', abajo: -6, abierto: true },
};

function cuadroRemo(k: number, o: OpcionesCuadro): CuadroSup {
  const p = REMO[o.enfoque] ?? REMO.neutro;
  const incl = o.error === 'tronco-atras' ? mezcla(10, -24, k) : mezcla(10, 0, k);
  const t: Torso = { ...erguido(V(0, 0, 0), incl), elevacion: o.error === 'hombros-arriba' ? 5 * k : 0 };
  const der = derechaDe(t);
  const brazos: Brazo3D[] = LADOS.map((lado) => {
    const lat = esc(der, s(lado));
    const agarre = mez3(V(s(lado) * p.ancho, 54, p.abajo + 6), V(s(lado) * p.ancho, 14, p.abajo), k);
    const palma = p.palma === 'prono' ? ABAJO : p.palma === 'supino' ? ARRIBA : esc(der, -s(lado));
    const polo = p.abierto ? sum(esc(lat, 0.9), esc(t.delante, -0.5)) : sum(sum(esc(t.delante, -0.9), esc(t.arriba, -0.35)), esc(lat, 0.15));
    return { lado, agarre, dedos: [0, 1, 0], palma, polo };
  });
  const cz = brazos[0].agarre[2];
  const cy = brazos[0].agarre[1];
  const implementos: Implemento[] = p.palma === 'neutro'
    ? [...brazos.map((b): Implemento => ({ t: 'asa', centro: b.agarre, eje: cruz(b.dedos, b.palma) })), { t: 'cable', de: V(0, cy + 6, cz), a: V(0, 170, -20) }]
    : [{ t: 'barra', de: V(-(p.ancho + 10), cy, cz), a: V(p.ancho + 10, cy, cz) }, { t: 'cable', de: V(0, cy, cz), a: V(0, 170, -20) }];
  return {
    camara: { ojo: V(150, -95, 115), mira: V(0, 16, -12), focal: 215 },
    torso: t, brazos, implementos,
    medir: (bs, tt) => {
      const ab = Math.max(...bs.map((b) => abduccion(b, tt)));
      const [lo, hi] = p.abierto ? [50, 90] : [0, 40];
      const okAb = ab >= lo && ab <= hi;
      const tronco = angulo(tt.arriba, ARRIBA);
      return {
        guias: k >= 0.85 ? guiasAbduccion(bs[0], tt, okAb) : [],
        textos: k >= 0.85 ? [{ en: sum(bs[0].hombro, V(10, -6, 8)), texto: `≈${Math.round(ab / 5) * 5}°` }] : [],
        medidas: [
          k >= 0.85 ? medida(p.abierto ? 'Codos abiertos, a la altura del pecho' : 'Codos cerca del cuerpo', `${lo}–${hi}°`, ab, '°', okAb) : enOtraFase(p.abierto ? 'Codos abiertos, a la altura del pecho' : 'Codos cerca del cuerpo', `${lo}–${hi}°`),
          k >= 0.85 ? medida('Tronco quieto, sin echarte atrás', '≤ 12°', tronco, '°', tronco <= 12) : enOtraFase('Tronco quieto, sin echarte atrás', '≤ 12°'),
          medidaHombros(tt),
        ],
      };
    },
  };
}

// ---------- Remo a un brazo ----------

function cuadroRemoUno(k: number, o: OpcionesCuadro): CuadroSup {
  const abierto = o.enfoque === 'abierto';
  const mancuerna = o.ejercicioId === 'ej-remo-mancuerna';
  const giro = o.error === 'giro-tronco' ? 22 * k : 0;
  let t: Torso;
  if (mancuerna) {
    // Tronco casi horizontal (bisagra), pecho hacia el suelo; la cabeza hacia +y.
    const g = rad(giro);
    const arriba = uni(V(0, 0.94, 0.34));
    const pecho = uni(V(0, 0.34, -0.94));
    const lateral = uni(cruz(pecho, arriba));
    const delante = uni(sum(esc(pecho, Math.cos(g)), esc(lateral, Math.sin(g))));
    t = { centro: V(0, 0, 70), arriba, delante, elevacion: o.error === 'hombros-arriba' ? 5 * k : 0 };
  } else {
    t = { ...erguido(V(0, 0, 0), 0, giro), elevacion: o.error === 'hombros-arriba' ? 5 * k : 0 };
  }
  const der = derechaDe(t);
  const h = hombroDe(t, 0);
  const lat = der;
  const inicio = mancuerna ? sum(h, V(0, 0, -56)) : V(16, 54, -18);
  const fin = abierto
    ? sum(sum(sum(h, esc(lat, 7)), esc(t.delante, 14)), esc(t.arriba, -3))
    : sum(sum(sum(h, esc(lat, -1)), esc(t.delante, 13)), esc(t.arriba, -22));
  const agarre = mez3(inicio, fin, k);
  const dedos = mancuerna ? t.delante : V(0, 1, 0);
  const palma = abierto ? esc(t.arriba, -1) : esc(lat, -1);
  const polo = abierto ? sum(esc(lat, 1), esc(t.delante, -0.6)) : sum(esc(t.arriba, -1), esc(t.delante, -0.6));
  const brazos: Brazo3D[] = [{ lado: 0, agarre, dedos, palma, polo }];
  if (mancuerna) {
    // La otra mano se apoya en el banco, bajo el hombro.
    brazos.push({ lado: 1, agarre: sum(hombroDe(t, 1), V(0, 4, -52)), dedos: V(0, 1, 0), palma: ABAJO, polo: V(-1, -0.4, 0), mano: 'plana' });
  }
  const implementos: Implemento[] = mancuerna
    ? [{ t: 'mancuerna', centro: agarre, eje: cruz(uni(dedos), uni(sinComponente(palma, uni(dedos)))) }]
    : [{ t: 'asa', centro: agarre, eje: cruz(uni(dedos), uni(sinComponente(palma, uni(dedos)))) }, { t: 'cable', de: agarre, a: V(16, 170, -18) }];
  return {
    camara: mancuerna ? { ojo: V(120, -100, 150), mira: V(8, 8, 36), focal: 165 } : { ojo: V(150, -95, 115), mira: V(6, 16, -12), focal: 215 },
    torso: t, brazos, implementos,
    medir: (bs, tt) => {
      const ab = abduccion(bs[0], tt);
      const [lo, hi] = abierto ? [50, 90] : [0, 35];
      const okAb = ab >= lo && ab <= hi;
      return {
        guias: k >= 0.85 ? guiasAbduccion(bs[0], tt, okAb) : [],
        medidas: [
          k >= 0.85 ? medida(abierto ? 'Codo abierto, hacia fuera' : 'Codo pegado, hacia la cadera', `${lo}–${hi}°`, ab, '°', okAb) : enOtraFase(abierto ? 'Codo abierto, hacia fuera' : 'Codo pegado, hacia la cadera', `${lo}–${hi}°`),
          medida('Tronco sin girar al tirar', '≤ 8°', giro, '°', giro <= 8),
          medidaHombros(tt),
        ],
      };
    },
  };
}

// ---------- Press de pecho (tumbada, vista desde arriba) ----------

const PRESS: Record<string, { flare: number; palma: 'prono' | 'neutro'; rango: [number, number] }> = {
  prono: { flare: 50, palma: 'prono', rango: [35, 65] },
  neutro: { flare: 28, palma: 'neutro', rango: [15, 45] },
};

function cuadroPress(k: number, o: OpcionesCuadro): CuadroSup {
  const p = PRESS[o.enfoque] ?? PRESS.prono;
  const incl = o.ejercicioId === 'ej-press-inclinado-mancuernas' ? 30 : 0;
  const a = rad(incl);
  const t: Torso = { centro: V(0, 0, 30 + incl * 0.6), arriba: uni(V(0, Math.cos(a), Math.sin(a))), delante: uni(V(0, -Math.sin(a), Math.cos(a))) };
  const der = derechaDe(t);
  const flare = o.error === 'codos-abiertos' ? 86 : p.flare;
  const uno = o.ejercicioId === 'ej-press-pecho-unilateral';
  const maquina = o.ejercicioId === 'ej-press-pecho-maquina' || uno;
  const brazos: Brazo3D[] = (uno ? [0 as const] : LADOS).map((lado) => {
    const lat = esc(der, s(lado));
    const fl = rad(flare), d = rad(28);
    const enPlano = sum(esc(lat, Math.sin(fl)), esc(t.arriba, -Math.cos(fl)));
    const codo = sum(hombroDe(t, lado), esc(sum(esc(enPlano, Math.cos(d)), esc(t.delante, -Math.sin(d))), 29));
    const abajo = sum(codo, esc(t.delante, 31));
    const arribaP = sum(sum(hombroDe(t, lado), esc(t.delante, 56)), esc(t.arriba, -4));
    const palma = p.palma === 'prono' ? esc(t.arriba, -1) : esc(der, -s(lado));
    return { lado, agarre: sum(mez3(abajo, arribaP, k), esc(uni(sinComponente(palma, t.delante)), BARRA_EN_DEDOS)), dedos: t.delante, palma, polo: sum(enPlano, esc(t.delante, -0.7)) };
  });
  if (uno) {
    brazos.push({ lado: 1, agarre: sum(sum(t.centro, esc(t.arriba, -30)), esc(t.delante, 12)), dedos: esc(der, 1), palma: esc(t.delante, -1), polo: esc(der, -1) });
  }
  const bancoC = sum(t.centro, esc(t.delante, -10));
  const banco = [
    sum(sum(bancoC, esc(der, 14)), esc(t.arriba, 22)), sum(sum(bancoC, esc(der, -14)), esc(t.arriba, 22)),
    sum(sum(bancoC, esc(der, -14)), esc(t.arriba, -60)), sum(sum(bancoC, esc(der, 14)), esc(t.arriba, -60)),
  ];
  const implementos: Implemento[] = brazos.filter((b) => !(uno && b.lado === 1)).map((b) => {
    const eje = cruz(uni(b.dedos), uni(sinComponente(b.palma, uni(b.dedos))));
    return maquina ? { t: 'asa', centro: b.agarre, eje } : { t: 'mancuerna', centro: b.agarre, eje };
  });
  return {
    camara: { ojo: V(30, -120, 190), mira: V(0, -4, 44), focal: 225 },
    torso: t, brazos, implementos,
    superficies: [{ clase: 'banco', puntos: banco }],
    medir: (bs, tt) => {
      const usados = uno ? [bs[0]] : bs;
      const ab = Math.max(...usados.map((b) => abduccion(b, tt)));
      const ok = ab >= p.rango[0] && ab <= p.rango[1];
      const vert = Math.max(...usados.map((b) => angulo(res(b.muneca, b.codo), tt.delante)));
      return {
        guias: k <= 0.15 ? guiasAbduccion(bs[0], tt, ok) : [],
        textos: k <= 0.15 ? [{ en: sum(sum(bs[0].hombro, esc(tt.arriba, -10)), esc(derechaDe(tt), 12)), texto: `≈${Math.round(ab / 5) * 5}°` }] : [],
        medidas: [
          k <= 0.15 ? medida('Codos respecto del tronco, abajo', `${p.rango[0]}–${p.rango[1]}°`, ab, '°', ok) : enOtraFase('Codos respecto del tronco, abajo', `${p.rango[0]}–${p.rango[1]}°`),
          k <= 0.15 ? medida('Muñeca sobre el codo (antebrazo vertical)', '≤ 20°', vert, '°', vert <= 20) : enOtraFase('Muñeca sobre el codo (antebrazo vertical)', '≤ 20°'),
        ],
      };
    },
  };
}

// ---------- Flexiones (vista desde arriba y detrás) ----------

const FLEX: Record<string, { ancho: number; flare: number; giro: number; rango: [number, number] }> = {
  hombros: { ancho: 22, flare: 45, giro: 8, rango: [30, 60] },
  anchas: { ancho: 34, flare: 68, giro: 18, rango: [55, 80] },
  estrechas: { ancho: 8, flare: 15, giro: -25, rango: [0, 32] },
};

function cuadroFlexiones(k: number, o: OpcionesCuadro): CuadroSup {
  const p = FLEX[o.enfoque] ?? FLEX.hombros;
  const rodillas = o.ejercicioId === 'ej-flexiones-rodillas';
  const manosZ = o.ejercicioId === 'ej-flexiones-inclinadas' ? 45 : 0;
  const apoyo = rodillas ? V(0, -86, 4) : V(0, -138, 4);
  // k = 0: arriba (brazos estirados); k = 1: abajo.
  const centro = V(0, 0, manosZ + mezcla(52, 14, k));
  const arriba = uni(res(centro, apoyo));
  const der: V3 = [1, 0, 0];
  const t: Torso = { centro, arriba, delante: uni(cruz(arriba, der)) };
  const flare = o.error === 'codos-abiertos' ? 88 : p.flare;
  const brazos: Brazo3D[] = LADOS.map((lado) => {
    const lat = esc(der, s(lado));
    const fl = rad(flare);
    const dedos = uni(sum(V(0, 1, 0), esc(lat, Math.tan(rad(p.giro)))));
    return {
      lado, agarre: V(s(lado) * p.ancho, -4 + 4.5, manosZ + 1.3), dedos, palma: ABAJO, mano: 'plana',
      polo: sum(sum(esc(lat, Math.sin(fl)), esc(t.arriba, -Math.cos(fl))), esc(t.delante, -0.5)),
    };
  });
  const cadera = sum(sum(t.centro, esc(t.arriba, -48)), o.error === 'cadera-caida' ? V(0, 0, -9) : V(0, 0, 0));
  const piernas = LADOS.map((lado) => {
    const c = sum(cadera, V(s(lado) * 9, 0, 0));
    if (rodillas) {
      const rod = sum(apoyo, V(s(lado) * 9, 0, 0));
      return { cadera: c, rodilla: rod, tobillo: sum(rod, V(0, -34, 24)) };
    }
    const tob = sum(apoyo, V(s(lado) * 8, 0, 4));
    return { cadera: c, rodilla: mez3(c, tob, 0.52), tobillo: tob };
  });
  const superficies = [{
    clase: 'suelo' as const,
    puntos: [V(-90, -170, 0), V(90, -170, 0), V(90, 60, 0), V(-90, 60, 0)],
    lineas: [-60, -30, 0, 30, 60].map((x) => ({ de: V(x, -170, 0), a: V(x, 60, 0), clase: 'textura' as const })),
  }];
  if (manosZ > 0) {
    superficies.push({ clase: 'suelo', puntos: [V(-50, -18, manosZ), V(50, -18, manosZ), V(50, 16, manosZ), V(-50, 16, manosZ)], lineas: [] });
  }
  return {
    camara: { ojo: V(40, 70, manosZ + 165), mira: V(0, -24, manosZ + 10), focal: 150 },
    torso: t, brazos, piernas, superficies,
    medir: (bs, tt) => {
      const ab = Math.max(...bs.map((b) => abduccion(b, tt)));
      const ok = ab >= p.rango[0] && ab <= p.rango[1];
      const caida = o.error === 'cadera-caida' ? 9 : 0;
      return {
        guias: k >= 0.85 ? guiasAbduccion(bs[0], tt, ok) : [],
        textos: k >= 0.85 ? [{ en: sum(bs[0].hombro, V(14, -14, 6)), texto: `≈${Math.round(ab / 5) * 5}°` }] : [],
        medidas: [
          k >= 0.85 ? medida('Codos respecto del tronco, abajo', `${p.rango[0]}–${p.rango[1]}°`, ab, '°', ok) : enOtraFase('Codos respecto del tronco, abajo', `${p.rango[0]}–${p.rango[1]}°`),
          medida('Cuerpo en línea, sin que caiga la cadera', '≤ 3 cm', caida, ' cm', caida <= 3),
        ],
      };
    },
  };
}

// ---------- Press de hombro (vista de frente) ----------

const PH: Record<string, { adelante: number; ancho: number; palma: 'prono' | 'neutro'; rango: [number, number] }> = {
  prono: { adelante: 25, ancho: 26, palma: 'prono', rango: [10, 45] },
  neutro: { adelante: 62, ancho: 18, palma: 'neutro', rango: [40, 90] },
};

function cuadroPressHombro(k: number, o: OpcionesCuadro): CuadroSup {
  const p = PH[o.enfoque] ?? PH.prono;
  const t: Torso = { ...erguido(V(0, 0, 0)), elevacion: o.error === 'hombros-arriba' ? 5 * k : 0 };
  const der = derechaDe(t);
  const adelante = o.error === 'codos-atras' ? -14 : p.adelante;
  const uno = o.ejercicioId === 'ej-press-hombro-unilateral';
  const maquina = o.ejercicioId === 'ej-press-hombro-maquina';
  const brazos: Brazo3D[] = (uno ? [0 as const] : LADOS).map((lado) => {
    const lat = esc(der, s(lado));
    const hz = uni(sum(esc(lat, Math.cos(rad(adelante))), esc(t.delante, Math.sin(rad(adelante)))));
    const codo = sum(hombroDe(t, lado), esc(uni(sum(esc(hz, 27), esc(t.arriba, -11))), 29));
    const abajo = sum(codo, esc(t.arriba, 31));
    const arriba = sum(sum(sum(hombroDe(t, lado), esc(t.arriba, 56)), esc(lat, -4)), esc(t.delante, p.palma === 'neutro' ? 4 : 2));
    const palma = p.palma === 'prono' ? t.delante : esc(der, -s(lado));
    return { lado, agarre: sum(mez3(abajo, arriba, k), esc(uni(sinComponente(palma, t.arriba)), BARRA_EN_DEDOS)), dedos: t.arriba, palma, polo: sum(hz, esc(t.arriba, -0.6)) };
  });
  if (uno) brazos.push({ lado: 1, agarre: sum(hombroDe(t, 1), V(-6, 6, -42)), dedos: ABAJO, palma: V(1, 0, 0), polo: V(-1, -0.6, 0) });
  const implementos: Implemento[] = brazos.filter((b) => !(uno && b.lado === 1)).map((b) => {
    const eje = cruz(uni(b.dedos), uni(sinComponente(b.palma, uni(b.dedos))));
    return maquina ? { t: 'asa', centro: b.agarre, eje } : { t: 'mancuerna', centro: b.agarre, eje };
  });
  return {
    camara: { ojo: V(-55, 165, -2), mira: V(0, 0, 16), focal: 175 },
    torso: t, brazos, implementos,
    medir: (bs, tt) => {
      const usados = uno ? [bs[0]] : bs;
      const ad = Math.min(...usados.map((b) => codoAdelante(b, tt)));
      const ok = ad >= p.rango[0] && ad <= p.rango[1];
      const vert = Math.max(...usados.map((b) => angulo(res(b.muneca, b.codo), tt.arriba)));
      return {
        guias: k <= 0.15 ? usados.map((b) => ({ de: b.codo, a: sum(b.codo, esc(tt.arriba, 34)), ok: vert <= 20 })) : [],
        medidas: [
          k <= 0.15 ? medida('Codos por delante del tronco, abajo', `${p.rango[0]}–${p.rango[1]}°`, ad, '°', ok) : enOtraFase('Codos por delante del tronco, abajo', `${p.rango[0]}–${p.rango[1]}°`),
          k <= 0.15 ? medida('Antebrazo vertical, bajo la mano', '≤ 20°', vert, '°', vert <= 20) : enOtraFase('Antebrazo vertical, bajo la mano', '≤ 20°'),
          medidaHombros(tt),
        ],
      };
    },
  };
}

// ---------- Curl (vista de frente y de lado) ----------

function cuadroCurl(k: number, o: OpcionesCuadro): CuadroSup {
  const t = erguido(V(0, 0, 0), o.error === 'balanceo' ? -16 * k : 0);
  const der = derechaDe(t);
  const beta = rad(mezcla(8, 138, k));
  const deriva = o.error === 'codos-adelante' ? 13 * k : 0;
  const brazos: Brazo3D[] = LADOS.map((lado) => {
    const h = hombroDe(t, lado);
    const codo = sum(h, esc(uni(sum(sum(esc(t.arriba, -28), esc(t.delante, 2 + deriva)), esc(der, s(lado) * 2))), 29));
    const F = uni(sum(esc(t.arriba, -Math.cos(beta)), esc(t.delante, Math.sin(beta))));
    const sup = uni(sum(esc(t.delante, Math.cos(beta)), esc(t.arriba, Math.sin(beta))));
    const palma = o.enfoque === 'neutro' ? esc(der, -s(lado)) : o.enfoque === 'prono' ? esc(sup, -1) : sup;
    return { lado, agarre: sum(sum(codo, esc(F, 31)), esc(uni(sinComponente(palma, F)), BARRA_EN_DEDOS)), dedos: F, palma, polo: esc(t.delante, -1) };
  });
  const implementos: Implemento[] = brazos.map((b) => ({ t: 'mancuerna', centro: b.agarre, eje: cruz(uni(b.dedos), uni(sinComponente(b.palma, uni(b.dedos)))) }));
  return {
    camara: { ojo: V(95, 150, -8), mira: V(0, 6, -30), focal: 180 },
    torso: t, brazos, implementos,
    medir: (bs, tt) => {
      const d = Math.max(...bs.map((b) => pto(res(b.codo, b.hombro), tt.delante)));
      const balanceo = angulo(tt.arriba, ARRIBA);
      return {
        guias: bs.map((b) => ({ de: b.hombro, a: sum(b.hombro, esc(tt.arriba, -36)), ok: d <= 5 })),
        medidas: [
          medida('Codo pegado al costado, sin adelantarse', '≤ 5 cm', Math.max(0, d), ' cm', d <= 5),
          medida('Tronco quieto, sin balanceo', '≤ 6°', balanceo, '°', balanceo <= 6),
        ],
      };
    },
  };
}

// ---------- Tríceps en polea (vista de frente y de lado) ----------

function cuadroTriceps(k: number, o: OpcionesCuadro): CuadroSup {
  const t = erguido(V(0, 0, 0), 10);
  const der = derechaDe(t);
  const beta = rad(mezcla(120, 8, k));
  const cuerda = o.enfoque === 'cuerda';
  const uno = o.ejercicioId === 'ej-triceps-polea-unilateral';
  const brazos: Brazo3D[] = (uno ? [0 as const] : LADOS).map((lado) => {
    const h = hombroDe(t, lado);
    const abre = o.error === 'codos-abiertos' ? 12 * (1 - k) : 0;
    const adel = o.error === 'codos-adelante' ? 13 * (1 - k) : 0;
    const codo = sum(h, esc(uni(sum(sum(esc(t.arriba, -28), esc(t.delante, 4 + adel)), esc(der, s(lado) * (1 + abre)))), 29));
    const sep = cuerda && !uno ? esc(der, s(lado) * 7 * k) : V(0, 0, 0);
    const F = uni(sum(sum(esc(t.arriba, -Math.cos(beta)), esc(t.delante, Math.sin(beta))), esc(sep, 1 / 26)));
    const sup = uni(sum(esc(t.delante, Math.cos(beta)), esc(t.arriba, Math.sin(beta))));
    const palma = cuerda ? esc(der, -s(lado)) : o.enfoque === 'supino' ? sup : esc(sup, -1);
    return { lado, agarre: sum(sum(codo, esc(F, 31)), esc(uni(sinComponente(palma, F)), BARRA_EN_DEDOS)), dedos: F, palma, polo: esc(t.delante, -1) };
  });
  const anclaje = sum(t.centro, V(0, 34, 110));
  let implementos: Implemento[];
  if (cuerda) {
    const medio = mez3(brazos[0].agarre, brazos[brazos.length - 1].agarre, 0.5);
    const nudo = sum(medio, V(0, 0, 13));
    implementos = [...brazos.map((b): Implemento => ({ t: 'barra', de: nudo, a: sum(b.agarre, V(0, 0, -3)), r: 1.2, cuerda: true })), { t: 'cable', de: nudo, a: anclaje }];
  } else if (uno) {
    implementos = [{ t: 'asa', centro: brazos[0].agarre, eje: cruz(uni(brazos[0].dedos), uni(sinComponente(brazos[0].palma, uni(brazos[0].dedos)))) }, { t: 'cable', de: brazos[0].agarre, a: anclaje }];
  } else {
    const a = brazos[0].agarre, b = brazos[1].agarre;
    const medio = mez3(a, b, 0.5);
    const e = uni(res(a, b));
    implementos = [{ t: 'barra', de: sum(b, esc(e, -6)), a: sum(a, esc(e, 6)), r: 1.4 }, { t: 'cable', de: medio, a: anclaje }];
  }
  if (uno) brazos.push({ lado: 1, agarre: sum(hombroDe(t, 1), V(-4, 8, -46)), dedos: ABAJO, palma: V(1, 0, 0), polo: V(-1, -0.6, 0) });
  return {
    camara: { ojo: V(95, 150, 4), mira: V(0, 8, -30), focal: 180 },
    torso: t, brazos, implementos,
    medir: (bs, tt) => {
      const usados = uno ? [bs[0]] : bs;
      const der2 = derechaDe(tt);
      const deriva = Math.max(...usados.map((b) => {
        const ref = sum(b.hombro, esc(uni(sum(sum(esc(tt.arriba, -28), esc(tt.delante, 4)), esc(der2, s(b.lado)))), 29));
        return norma(res(b.codo, ref));
      }));
      return {
        guias: usados.map((b) => ({ de: b.hombro, a: sum(b.hombro, esc(tt.arriba, -36)), ok: deriva <= 5 })),
        medidas: [medida('Codos quietos junto al cuerpo', '≤ 5 cm', deriva, ' cm', deriva <= 5)],
      };
    },
  };
}

// ---------- Elevaciones laterales (vista de frente) ----------

function cuadroLaterales(k: number, o: OpcionesCuadro): CuadroSup {
  const inclinado = o.enfoque === 'inclinado';
  const t: Torso = { ...erguido(V(0, 0, 0), inclinado ? 25 : 0), elevacion: o.error === 'hombros-arriba' ? 5 * k : 0 };
  const der = derechaDe(t);
  const th = rad(mezcla(12, o.error === 'muy-alto' ? 120 : 88, k));
  const polea = o.ejercicioId === 'ej-elevacion-lateral-polea';
  const lados = polea ? [0 as const] : LADOS;
  const brazos: Brazo3D[] = lados.map((lado) => {
    const latH = uni(sinComponente(esc(der, s(lado)), ARRIBA));
    const delH = uni(sinComponente(t.delante, ARRIBA));
    const plano = inclinado ? latH : uni(sum(esc(latH, Math.cos(rad(30))), esc(delH, Math.sin(rad(30)))));
    const dir = uni(sum(esc(ABAJO, Math.cos(th)), esc(plano, Math.sin(th))));
    const neutra = uni(sum(esc(plano, -Math.cos(th)), esc(ABAJO, Math.sin(th))));
    const palma = o.error === 'pulgar-abajo' ? uni(sinComponente(esc(t.delante, -1), dir)) : neutra;
    return { lado, agarre: sum(hombroDe(t, lado), esc(dir, 57)), dedos: dir, palma, polo: sum(esc(delH, -0.6), esc(ARRIBA, 0.4)) };
  });
  if (polea) brazos.push({ lado: 1, agarre: sum(hombroDe(t, 1), V(-4, 6, -44)), dedos: ABAJO, palma: V(1, 0, 0), polo: V(-1, -0.6, 0) });
  const implementos: Implemento[] = polea
    ? [{ t: 'asa', centro: brazos[0].agarre, eje: cruz(uni(brazos[0].dedos), uni(sinComponente(brazos[0].palma, uni(brazos[0].dedos)))) }, { t: 'cable', de: brazos[0].agarre, a: V(-40, 10, -100) }]
    : brazos.map((b) => ({ t: 'mancuerna', centro: b.agarre, eje: cruz(uni(b.dedos), uni(sinComponente(b.palma, uni(b.dedos)))) }));
  return {
    camara: { ojo: V(-40, 170, 36), mira: V(0, 4, -8), focal: 225 },
    torso: t, brazos, implementos,
    medir: (bs, tt) => {
      const usados = polea ? [bs[0]] : bs;
      const alto = Math.max(...usados.map((b) => b.agarre[2] - b.hombro[2]));
      const pulgar = Math.max(...usados.map((b) => angulo(b.palma, ABAJO)));
      return {
        guias: usados.map((b) => ({ de: sum(b.hombro, esc(derechaDe(tt), s(b.lado) * -6)), a: sum(b.hombro, esc(uni(sinComponente(esc(derechaDe(tt), s(b.lado)), ARRIBA)), 64)), ok: alto <= 6 })),
        medidas: [
          k >= 0.85 ? medida('Mano a la altura del hombro, no más', '≤ 6 cm por encima', Math.max(0, alto), ' cm', alto <= 6) : enOtraFase('Mano a la altura del hombro, no más', '≤ 6 cm por encima'),
          k >= 0.85 ? medida('Pulgar neutro o un poco hacia arriba', 'palma hacia abajo ±40°', pulgar, '°', pulgar <= 40) : enOtraFase('Pulgar neutro o un poco hacia arriba', 'palma hacia abajo ±40°'),
          medidaHombros(tt),
        ],
      };
    },
  };
}

// ---------- Catálogo ----------

export const ESCENAS_SUP: Record<EscenaSupId, EscenaSup> = {
  jalon: {
    id: 'jalon', titulo: 'Desde atrás: agarre y codos',
    fases: ['Arriba: brazos casi estirados, hombros abajo', 'Abajo: barra al pecho, codos bajo las manos'],
    queVer: ['Los codos bajan hacia las costillas, bajo las manos', 'Hombros lejos de las orejas', 'La barra baja por delante de la cara'],
    errores: [HOMBROS_ARRIBA, {
      id: 'tras-nuca', titulo: 'Tras la nuca',
      que: 'La barra baja por detrás de la cabeza: el hombro tiene que girar al máximo con carga.',
      correccion: 'Baja siempre la barra por delante, hacia la parte alta del pecho, con el pecho un poco hacia arriba.',
    }],
    enfoques: Object.keys(JALON), cuadro: cuadroJalon,
  },
  remo: {
    id: 'remo', titulo: 'Desde atrás y arriba: agarre y codos',
    fases: ['Brazos estirados, omóplatos separados', 'Tira hasta el abdomen o el pecho, omóplatos juntos'],
    queVer: ['Empieza el tirón juntando los omóplatos', 'Los codos van hacia atrás, no hacia arriba', 'El tronco no se echa atrás para ayudar'],
    errores: [HOMBROS_ARRIBA, {
      id: 'tronco-atras', titulo: 'Te echas atrás',
      que: 'El tronco se balancea hacia atrás al final: tira la cadera y la zona lumbar, no la espalda alta.',
      correccion: 'Fija el tronco casi vertical y baja la carga hasta que el tirón salga de los brazos y los omóplatos.',
    }],
    enfoques: Object.keys(REMO), cuadro: cuadroRemo,
  },
  'remo-uno': {
    id: 'remo-uno', titulo: 'Desde atrás y arriba: el camino del codo',
    fases: ['Brazo estirado, omóplato separado', 'Tira llevando el codo atrás'],
    queVer: ['El codo va hacia la cadera (o hacia fuera, si abres)', 'El tronco no gira para subir la pesa', 'Hombro lejos de la oreja'],
    errores: [HOMBROS_ARRIBA, {
      id: 'giro-tronco', titulo: 'El tronco gira',
      que: 'El pecho se abre hacia el lado que tira para ganar recorrido.',
      correccion: 'Mantén los hombros paralelos al suelo (o al frente) y baja la carga.',
    }],
    enfoques: ['cadera', 'abierto'], cuadro: cuadroRemoUno,
  },
  press: {
    id: 'press', titulo: 'Desde arriba: codos respecto del tronco',
    fases: ['Abajo: pesas a la altura del pecho, antebrazos verticales', 'Arriba: brazos casi estirados sobre el pecho'],
    queVer: ['Abajo, los codos forman una flecha con el tronco, no una T', 'Muñecas sobre los codos', 'Omóplatos atrás y abajo en el banco'],
    errores: [{
      id: 'codos-abiertos', titulo: 'Codos en T',
      que: 'Los codos se abren a 90° del tronco, en línea con los hombros.',
      correccion: 'Acerca los codos (unos 30–60° del tronco) y baja la pesa hacia la mitad del pecho.',
    }],
    enfoques: Object.keys(PRESS), cuadro: cuadroPress,
  },
  flexiones: {
    id: 'flexiones', titulo: 'Desde arriba: manos y codos',
    fases: ['Arriba: brazos estirados, cuerpo en línea', 'Abajo: pecho cerca del suelo'],
    queVer: ['Codos en flecha, no en T', 'Cuerpo recto de la cabeza a los pies', 'Manos a la altura del pecho, no por delante de la cabeza'],
    errores: [{
      id: 'codos-abiertos', titulo: 'Codos en T',
      que: 'Los codos se abren en cruz al bajar.',
      correccion: 'Gira un poco las manos hacia fuera y lleva los codos hacia atrás, a unos 45° del tronco.',
    }, {
      id: 'cadera-caida', titulo: 'Cadera caída',
      que: 'La cadera se hunde y la zona lumbar se arquea.',
      correccion: 'Aprieta glúteos y abdomen; si no aguantas la línea, haz la versión inclinada o de rodillas.',
    }],
    enfoques: Object.keys(FLEX), cuadro: cuadroFlexiones,
  },
  'press-hombro': {
    id: 'press-hombro', titulo: 'De frente: agarre y codos',
    fases: ['Abajo: manos a la altura de los hombros', 'Arriba: brazos casi estirados sobre la cabeza'],
    queVer: ['Codos un poco por delante del cuerpo', 'Antebrazos verticales abajo', 'Hombros abajo al empezar'],
    errores: [{
      id: 'codos-atras', titulo: 'Codos por detrás',
      que: 'Los codos quedan por detrás del tronco, abiertos en cruz.',
      correccion: 'Adelanta un poco los codos (plano del omóplato, unos 30°) o usa el agarre neutro.',
    }, HOMBROS_ARRIBA],
    enfoques: Object.keys(PH), cuadro: cuadroPressHombro,
  },
  curl: {
    id: 'curl', titulo: 'De frente y de lado: agarre y codos',
    fases: ['Brazos estirados', 'Sube doblando el codo, sin moverlo'],
    queVer: ['El codo se queda junto al costado', 'Tronco quieto', 'La muñeca sigue la línea del antebrazo'],
    errores: [{
      id: 'codos-adelante', titulo: 'Codos adelante',
      que: 'El codo se adelanta al subir: el hombro ayuda y el bíceps descansa arriba.',
      correccion: 'Deja el codo junto al costado y sube solo hasta donde no se mueve.',
    }, {
      id: 'balanceo', titulo: 'Balanceo',
      que: 'El tronco se echa atrás para subir la pesa.',
      correccion: 'Apoya la espalda en una pared o baja la carga.',
    }],
    enfoques: ['supino', 'neutro', 'prono'], cuadro: cuadroCurl,
  },
  triceps: {
    id: 'triceps', titulo: 'De frente y de lado: agarre y codos',
    fases: ['Codos doblados, manos a la altura del pecho', 'Estira los codos hacia abajo'],
    queVer: ['Codos quietos junto al cuerpo', 'Solo se mueve el antebrazo', 'Con cuerda, separa las manos al final'],
    errores: [{
      id: 'codos-abiertos', titulo: 'Codos abiertos',
      que: 'Los codos se separan del cuerpo al empezar a empujar.',
      correccion: 'Pega los codos a los costados y baja la carga.',
    }, {
      id: 'codos-adelante', titulo: 'Codos adelante',
      que: 'Los codos suben y bajan: empuja el hombro, no el tríceps.',
      correccion: 'Fija los codos a los lados; el movimiento es solo del codo hacia abajo.',
    }],
    enfoques: ['barra', 'cuerda', 'supino'], cuadro: cuadroTriceps,
  },
  laterales: {
    id: 'laterales', titulo: 'De frente: altura y giro de la mano',
    fases: ['Brazos a los lados', 'Sube hasta la altura de los hombros'],
    queVer: ['Mano a la altura del hombro, no más', 'Pulgar neutro o un poco hacia arriba', 'Hombros abajo'],
    errores: [{
      id: 'pulgar-abajo', titulo: 'Pulgar hacia abajo',
      que: 'La mano gira con el pulgar hacia el suelo («vaciar la lata»): el hombro queda en rotación interna.',
      correccion: 'Mantén la palma hacia el suelo o el pulgar un poco hacia arriba.',
    }, {
      id: 'muy-alto', titulo: 'Por encima del hombro',
      que: 'Las manos suben claramente por encima de los hombros.',
      correccion: 'Detente a la altura de los hombros: más arriba trabaja el trapecio y el hombro pierde espacio.',
    }, HOMBROS_ARRIBA],
    enfoques: ['plano-escapular', 'inclinado'], cuadro: cuadroLaterales,
  },
};
