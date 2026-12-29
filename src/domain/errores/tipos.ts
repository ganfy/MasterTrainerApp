import type { Vec } from '../figura';
import { EJERCICIOS_RX } from '../ejerciciosRX';
import type { EstructuraRX, TestRX } from '../testsRX';

/**
 * Errores uno al lado del otro: la forma correcta y la que conviene evitar, moviéndose a la vez, con la parte que se tuerce
 * marcada y, cuando ayuda a entenderlo, lo que pasa por dentro. El error se dibuja exagerado a propósito, para que se
 * distinga en el teléfono. No todo error lesiona: cada uno dice si carga de más o si solo resta trabajo.
 */
export interface ErrorRX extends TestRX {
  id: string;
  /** Nombre corto, para elegirlo. */
  corto: string;
  /** `cuida`: puede cargar de más una zona; `resta`: no lesiona, el músculo trabaja menos. */
  tipo: 'cuida' | 'resta';
  /** Qué zona carga de más, o qué se pierde. */
  zona: string;
  /** Línea que se compara (articulaciones con nombre; `nudillos.0` es el centro del puño). */
  senal: string[];
  /** Encuadre: centro (punto con nombre, más un desplazamiento) y medio lado, en cm. Con `sigue` acompaña a ese punto. */
  marco: { punto: string; d: Vec; r: number; sigue?: boolean };
  /** De frente, pero visto desde atrás. */
  espalda?: boolean;
  /** Por fuera casi no se ve: solo rayos X. */
  soloRX?: boolean;
  corrige: string;
  /** Conviene cuidarlo sobre todo si las articulaciones ceden de más (hiperlaxitud). */
  laxitud?: boolean;
}

/** Los errores de un ejercicio, según el agarre elegido. */
export type PorAgarre = (enfoque?: string) => ErrorRX[];

export const BIEN = { id: 'recomendada', titulo: 'Así', ok: true } as const;
export const MAL = { id: 'evitar', titulo: 'Así no', ok: false } as const;

/** Lo que le falta a unos rayos X que ya existen para verse como error comparado: la misma pareja de posturas, lado a lado. */
export type DeRX = Pick<ErrorRX, 'corto' | 'tipo' | 'zona' | 'senal' | 'marco' | 'corrige' | 'laxitud'>;
export const deRX = (testId: string, m: DeRX, /** Procesos que se comparan, si no son todos. */ solo?: string[]): ErrorRX[] => {
  const t = EJERCICIOS_RX.find((x) => x.testId === testId);
  const estados = t?.estados.map((e) => (solo ? { ...e, procesos: e.procesos?.filter((p) => solo.includes(p.efecto)) } : e));
  return t && estados ? [{ ...t, ...m, estados, id: `rx-${testId}` }] : [];
};
export const FACETAS = 'https://www.wheelessonline.com/issls/section-2-chapter-10-function-and-dysfunction-of-the-facet-joint/';

export const LUMBAR: EstructuraRX[] = [
  { piezas: ['carilla-0'], nombre: 'Carillas de las vértebras', texto: 'Los topes de atrás: se juntan al arquear la espalda.', color: 'cartilago', d: [-14.6, 8] },
  { piezas: ['disco-1'], nombre: 'Discos', texto: 'Las almohadillas que reparten el peso entre vértebras.', color: 'menisco', d: [12.6, 8] },
  { piezas: ['pelvis'], nombre: 'Pelvis', texto: 'Si se adelanta, la espalda se arquea por encima.', color: 'hueso', d: [12.6, -12] },
];
