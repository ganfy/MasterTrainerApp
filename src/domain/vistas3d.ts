import { ESCENAS, type EscenaId, type OpcionesCuadro } from './escenasPP';
import { ESCENAS_SUP, type EscenaSupId } from './escenasSup';
import { MUSCULOS_PP, TOLERANCIA_RODILLA, dibujar, type Capa, type Guia, type Rotulo } from './primeraPersona';
import type { NivelMusculo } from './silueta';
import { MUSCULOS_SUP, dibujarSup, type Medida } from './superior3d';

/**
 * Registro común de las vistas 3D: en primera persona (tren inferior: lo que ves desde tus ojos) y de agarre (tren
 * superior: manos, agarre y camino de los codos desde fuera). Todas se dibujan igual y devuelven medidas con su
 * referencia, así la interfaz no distingue entre ellas.
 */

export type VistaId = EscenaId | EscenaSupId;

export interface Vista3D {
  id: VistaId;
  tipo: 'primera' | 'agarre';
  titulo: string;
  fases: [string, string];
  queVer: string[];
  errores: Array<{ id: string; titulo: string; que: string; correccion: string }>;
  enfoques: string[];
  /** Músculos que la vista sabe dibujar (el resto se remite al mapa). */
  visibles: string[];
  dibujar: (k: number, o: OpcionesCuadro, resaltados: Record<string, NivelMusculo>) => { capas: Capa[]; guias: Guia[]; rotulos: Rotulo[]; medidas: Medida[] };
}

const NOMBRE_RODILLA = { 0: 'Rodilla derecha', 1: 'Rodilla izquierda' } as const;

const inferiores = Object.values(ESCENAS).map((e): Vista3D => ({
  id: e.id, tipo: 'primera', titulo: e.titulo, fases: e.fases, queVer: e.queVer, errores: e.errores, enfoques: e.enfoques, visibles: MUSCULOS_PP,
  dibujar: (k, o, r) => {
    const d = dibujar(e.cuadro(k, o), r);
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

const superiores = Object.values(ESCENAS_SUP).map((e): Vista3D => ({
  id: e.id, tipo: 'agarre', titulo: e.titulo, fases: e.fases, queVer: e.queVer, errores: e.errores, enfoques: e.enfoques, visibles: MUSCULOS_SUP,
  dibujar: (k, o, r) => dibujarSup(e.cuadro(k, o), r),
}));

export const VISTAS: Record<VistaId, Vista3D> = Object.fromEntries([...inferiores, ...superiores].map((v) => [v.id, v])) as Record<VistaId, Vista3D>;
