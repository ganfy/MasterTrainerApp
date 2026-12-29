import { MOVILIDAD } from './dibujos/movilidad';
import { MOVILIDAD_RESTANTE } from './dibujos/restantes';
import type { Ejecucion } from './ejecucion';
import type { Pose, Vec } from './figura';

/**
 * Dibujos animados de las entradas de prehab, con el mismo muñeco que los ejercicios. Los demás están en `dibujos/`.
 */

const m = (primarios: string[], secundarios: string[] = []) => ({ primarios, secundarios });

// ---------- Posturas base ----------

const IZQ = (u: number, f: number) => ({ u: 180 - u, f: 180 - f });

const DIBUJOS: Record<string, () => Ejecucion | undefined> = {
  'mov-flexor-cadera-arrodillada': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['En media rodilla, tronco erguido', 'Mete la pelvis apretando el glúteo de atrás y avanza unos centímetros'],
    props: [{ t: 'colchoneta', x: [-66, 14] }],
    poses: [
      { h: [-9, 52], T: 90, pv: -4, P1: { a: [-54, 9], rodilla: [-11, 7] }, P2: { a: [34, 8], d: 1 }, B1: { m: [2, 62], codo: [-14, 78] }, B2: { m: [2, 62], codo: [-14, 78] } },
      { h: [4, 50.5], T: 91, pv: 16, P1: { a: [-54, 9], rodilla: [-11, 7] }, P2: { a: [34, 8], d: 1 }, B1: { m: [15, 60], codo: [-1, 77] }, B2: { m: [15, 60], codo: [-1, 77] } },
    ],
    claves: ['Primero se mete la pelvis; luego avanzas', 'El estiramiento se nota delante de la cadera de atrás, no en la lumbar', 'Rodilla de atrás sobre algo blando'],
    guias: [{ t: 'linea', de: 'cadera', a: 'hombro', mas: 6 }],
    musculos: m(['flexores de cadera'], ['glúteo mayor']),
  }),
  'mov-90-90-rotacion': () => {
    // Los pies casi no se mueven: las rodillas caen a un lado, pasan por arriba y caen al otro. De frente, los muslos se ven acortados.
    const lado = (s: 1 | -1): Pose => {
      const fuera = { a: [20 * s, 7] as Vec, rodilla: [51 * s, 11] as Vec }, dentro = { a: [-41 * s, 8] as Vec, rodilla: [1 * s, 15] as Vec };
      return {
        h: [-2 * s, 13], T: 90 - 3 * s, c: 2 * s, P1: s === 1 ? fuera : dentro, P2: s === 1 ? dentro : fuera,
        B1: { m: [40, 15], codo: [34, 42] }, B2: { m: [-40, 15], codo: [-34, 42] },
      };
    };
    return {
      vista: 'frontal', titulo: 'Vista frontal', fases: ['Las dos rodillas dobladas a 90° y caídas hacia un lado', 'Levántalas, pásalas por el centro y déjalas caer al otro lado'],
      poses: [lado(1), lado(-1)],
      media: { h: [0, 13], T: 90, c: 0, P1: { a: [27, 8], rodilla: [22, 47] }, P2: { a: [-27, 8], rodilla: [-22, 47] }, B1: { m: [40, 15], codo: [34, 42] }, B2: { m: [-40, 15], codo: [-34, 42] } },
      claves: ['Una cadera gira hacia fuera y la otra hacia dentro', 'Manos atrás para sostener el tronco alto', 'Si la ingle o la rodilla molestan, baja menos las rodillas'],
      musculos: m(['rotadores externos de cadera', 'glúteo medio'], ['aductores']),
    };
  },
  'mov-circulos-brazos': () => ({
    vista: 'lateral', titulo: 'Vista lateral', fases: ['Brazos abajo: súbelos por delante hasta arriba del todo', 'Sigue el círculo por detrás, abriendo los brazos, hasta volver abajo; luego, al revés'],
    poses: [
      { h: [0, 98], T: 90, R: 0, c: 0, P1: { a: [0, 8], d: 1 }, B1: { u: -88, f: -84, re: 0 } },
      { h: [0, 98], T: 90, R: 0, c: 0, P1: { a: [0, 8], d: 1 }, B1: { u: 272, f: 276, re: 0 } },
    ],
    media: { h: [0, 98], T: 91, R: -8, c: -2, P1: { a: [0, 8], d: 1 }, B1: { u: 88, f: 92, re: 0 } },
    claves: ['Círculo grande y lento, sin dolor', 'Costillas abajo: el brazo sube sin arquear la espalda', 'Si arriba molesta, haz el círculo más pequeño'],
    control: {
      titulo: 'Vista posterior: escápulas', vista: 'frontal', espalda: true,
      poses: [
        { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: -84, f: -82 }, B2: IZQ(-84, -82) },
        { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: -84, f: -82 }, B2: IZQ(-84, -82) },
      ],
      media: { h: [0, 98], T: 90, P1: { a: [9, 8] }, P2: { a: [-9, 8] }, B1: { u: 80, f: 86 }, B2: IZQ(80, 86) },
      claves: ['El omóplato gira hacia arriba con el brazo y vuelve con él'],
    },
    musculos: m(['deltoides'], ['trapecio superior', 'trapecio inferior', 'serrato']),
  }),
};

/** Dibujo de una entrada de prehab, o null si no tiene. */
export function ejecucionDeMovilidad(id: string): Ejecucion | null {
  return (MOVILIDAD_RESTANTE[id] ?? MOVILIDAD[id] ?? DIBUJOS[id])?.() ?? null;
}

export const IDS_PREHAB_CON_DIBUJO = [...new Set([...Object.keys(DIBUJOS), ...Object.keys(MOVILIDAD), ...Object.keys(MOVILIDAD_RESTANTE)])];
