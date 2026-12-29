import { ESCENAS_SUP, type EscenaSupId, type OpcionesCuadro } from './escenasSup';
import type { Camara, Capa, Guia, Rotulo } from './primeraPersona';
import type { NivelMusculo } from './silueta';
import { MUSCULOS_SUP, camaraBrazos, camaraPlana, dibujarSup, type CuadroSup, type Medida } from './superior3d';

/** De frente o de espaldas: el plano donde mejor se ve el camino de los codos en cada ejercicio. */
const LADO_PLANO: Record<EscenaSupId, 1 | -1> = {
  jalon: -1, remo: -1, 'remo-uno': -1, flexiones: -1, press: 1, 'press-hombro': -1, curl: 1, triceps: 1, laterales: 1,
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

/** Vistas del agarre (tren superior): manos y camino de los codos desde fuera, con medidas y su referencia. */
export type VistaId = EscenaSupId;

export interface Vista3D {
  id: VistaId;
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

const camaras = new Map<string, Camara>();
const superiores = Object.values(ESCENAS_SUP).map((e): Vista3D => ({
  id: e.id, visibles: MUSCULOS_SUP,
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

export const VISTAS: Record<VistaId, Vista3D> = Object.fromEntries(superiores.map((v) => [v.id, v])) as Record<VistaId, Vista3D>;
