import { ESCENAS, type EscenaId, type OpcionesCuadro } from './escenasPP';
import { ESCENAS_SUP, type EscenaSupId } from './escenasSup';
import type { Camara, Cuadro } from './primeraPersona';
import { MUSCULOS_PP, TOLERANCIA_RODILLA, dibujar, type Capa, type Guia, type Rotulo } from './primeraPersona';
import type { NivelMusculo } from './silueta';
import { MUSCULOS_SUP, camaraBrazos, camaraPlana, dibujarSup, type CuadroSup, type Medida } from './superior3d';

/** De frente o de espaldas: el plano donde mejor se ve el camino de los codos en cada ejercicio. */
const LADO_PLANO: Record<EscenaSupId, 1 | -1> = {
  jalon: -1, remo: -1, 'remo-uno': -1, flexiones: -1, press: 1, 'press-hombro': 1, curl: 1, triceps: 1, laterales: 1,
};
/** Desde atrás o de frente, en estos el tronco tapa las manos o se confunde con ellas. */
const SOLO_BRAZOS: Partial<Record<EscenaSupId, { modo: 'cerca' | 'tenue'; titulo: string }>> = {
  remo: { modo: 'cerca', titulo: 'Desde tus ojos: brazos y agarre' },
  'remo-uno': { modo: 'cerca', titulo: 'Desde tus ojos: brazo y agarre' },
  press: { modo: 'cerca', titulo: 'Desde la cabeza del banco: brazos y agarre' },
  flexiones: { modo: 'tenue', titulo: 'Desde arriba: manos y codos' },
  curl: { modo: 'tenue', titulo: 'De frente: brazos y agarre' },
  triceps: { modo: 'tenue', titulo: 'De frente: brazos y agarre' },
};
const TITULO_PLANO = { 1: 'De frente', '-1': 'De espaldas' } as const;

/**
 * Registro común de las vistas 3D: en primera persona (tren inferior: lo que ves desde tus ojos) y de agarre (tren
 * superior: manos, agarre y camino de los codos desde fuera). Todas se dibujan igual y devuelven medidas con su
 * referencia, así la interfaz no distingue entre ellas.
 */

export type VistaId = EscenaId | EscenaSupId;

export interface Vista3D {
  id: VistaId;
  /** primera: desde tus ojos; frente: de frente, en plano; agarre: tren superior de frente o de espaldas. */
  tipo: 'primera' | 'frente' | 'agarre';
  titulo: string;
  fases: [string, string];
  queVer: string[];
  errores: Array<{ id: string; titulo: string; que: string; correccion: string }>;
  enfoques: string[];
  /** Músculos que la vista sabe dibujar (el resto se remite al mapa). */
  visibles: string[];
  dibujar: (k: number, o: OpcionesCuadro, resaltados: Record<string, NivelMusculo>) => { capas: Capa[]; guias: Guia[]; rotulos: Rotulo[]; medidas: Medida[]; /** Tren superior: la escena ya encuadrada, para dibujar el cuerpo. */ cuadro?: CuadroSup;
    /** Cuando el cuerpo taparía las manos: solo los brazos de cerca (`cerca`) o el cuerpo casi transparente (`tenue`), con su alto (el ancho es 200) y su título. */
    brazos?: { modo: 'cerca' | 'tenue'; alto: number; titulo: string } };
}

const NOMBRE_RODILLA = { 0: 'Rodilla derecha', 1: 'Rodilla izquierda' } as const;

/**
 * La prensa se ve desde el asiento (en plano). El resto de escenas de pierna, de frente y en plano: es donde se ve si la
 * rodilla sigue al pie, y las piezas de la lámina (de frente) no se deforman.
 */
const DE_FRENTE: Partial<Record<EscenaId, string>> = {
  dividida: 'De frente: rodilla y pie de delante',
  sentadilla: 'De frente: rodillas y pies',
  hipthrust: 'Desde los pies: rodillas y cadera',
  gemelos: 'De frente: tobillos y pies',
  unipodal: 'De frente: rodilla y pie de apoyo',
};
const camarasInf = new Map<string, Camara>();
function camaraFrontal(cs: Cuadro[]): Camara {
  const pts = cs.flatMap((c) => c.piernas.flatMap((p) => [p.cadera, p.pie.talon, sum3(p.pie.talon, [0, 24, 0])]));
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[2]);
  // Rodillas: entre cadera y tobillo, pueden salir hacia los lados.
  const [x0, x1, z0, z1] = [Math.min(...xs) - 22, Math.max(...xs) + 22, Math.min(0, ...zs) - 8, Math.max(...zs) + 14];
  const escala = Math.min(196 / (x1 - x0), 138 / (z1 - z0), 2.4);
  const mira: [number, number, number] = [(x0 + x1) / 2, 0, (z0 + z1) / 2];
  return { ojo: [mira[0], 400, mira[2]], mira, focal: 400, arriba: [0, 0, 1], orto: true, escala };
}
const sum3 = (a: readonly number[], b: readonly number[]): [number, number, number] => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const inferiores = Object.values(ESCENAS).map((e): Vista3D => ({
  id: e.id, tipo: DE_FRENTE[e.id] ? 'frente' : 'primera', titulo: DE_FRENTE[e.id] ?? e.titulo,
  fases: e.fases, queVer: e.queVer, errores: e.errores, enfoques: e.enfoques, visibles: MUSCULOS_PP,
  dibujar: (k, o, r) => {
    let cuadro = e.cuadro(k, o);
    if (DE_FRENTE[e.id]) {
      const clave = `${e.id}|${o.enfoque}|${o.error}|${o.ejercicioId}`;
      let cam = camarasInf.get(clave);
      if (!cam) { cam = camaraFrontal([e.cuadro(0, o), e.cuadro(1, o)]); camarasInf.set(clave, cam); }
      cuadro = { ...cuadro, camara: cam, cadera: { arriba: e.id === 'hipthrust' ? [0, -0.94, 0.34] : [0, 0, 1] } };
    }
    const d = dibujar(cuadro, r);
    return {
      ...d,
      medidas: d.lecturas.map((l) => ({
        texto: `${NOMBRE_RODILLA[l.lado]} hacia el 2.º–3.er dedo`,
        referencia: `±${TOLERANCIA_RODILLA} cm`,
        valor: l.ok ? '✓ en línea' : `✗ ${Math.abs(Math.round(l.desvio))} cm ${l.desvio < 0 ? 'dentro' : 'fuera'}`,
        ok: l.ok,
      })),
    };
  },
}));

const camaras = new Map<string, Camara>();
const superiores = Object.values(ESCENAS_SUP).map((e): Vista3D => ({
  id: e.id, tipo: 'agarre', visibles: MUSCULOS_SUP,
  titulo: `${TITULO_PLANO[LADO_PLANO[e.id]]}: ${e.titulo.split(': ')[1] ?? e.titulo}`,
  fases: e.fases, queVer: e.queVer, errores: e.errores, enfoques: e.enfoques,
  dibujar: (k, o) => {
    // Vista plana (2D) con un encuadre fijo para todo el recorrido.
    const clave = `${e.id}|${o.enfoque}|${o.error}|${o.ejercicioId}`;
    let cam = camaras.get(clave);
    if (!cam) { cam = camaraPlana([e.cuadro(0, o), e.cuadro(1, o)], LADO_PLANO[e.id]); camaras.set(clave, cam); }
    const solo = SOLO_BRAZOS[e.id];
    // Los errores se ven en el cuerpo entero: hombros, tronco o codos respecto de él.
    if (solo && !o.error) {
      const m = camaraBrazos([e.cuadro(0, o), e.cuadro(0.5, o), e.cuadro(1, o)], solo.modo === 'cerca' ? 'cabeza' : LADO_PLANO[e.id], k);
      const cuadro: CuadroSup = { ...e.cuadro(k, o), camara: m.camara, ...(solo.modo === 'cerca' ? { superficies: undefined } : {}) };
      const d = dibujarSup(cuadro);
      return { ...d, ...(solo.modo === 'cerca' ? { guias: [], rotulos: [] } : {}), cuadro, brazos: { ...solo, alto: m.alto } };
    }
    const cuadro: CuadroSup = { ...e.cuadro(k, o), camara: cam };
    return { ...dibujarSup(cuadro), brazos: undefined, cuadro };
  },
}));

export const VISTAS: Record<VistaId, Vista3D> = Object.fromEntries([...inferiores, ...superiores].map((v) => [v.id, v])) as Record<VistaId, Vista3D>;
