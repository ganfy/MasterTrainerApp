import type { Ejecucion, Prop } from '../ejecucion';
import type { Pose } from '../figura';

/** Core. En los ejercicios tumbados la cabeza queda a la izquierda. */
const BANCO: Prop[] = [{ t: 'banco', x: [-76, 24], h: 45 }, { t: 'agarre', oculto: true }];

/**
 * Dragon flag: solo se apoyan la cabeza y la parte alta de la espalda. El cuerpo baja como una pieza alrededor de los
 * hombros; `g` es cuánto queda por encima de la horizontal y `flex`, cuánto se doblan las rodillas.
 */
const bandera = (g: number, flex: number): Pose => ({
  s: [-40, 53], T: 180 + g, c: -g, pv: 10, R: 8,
  P1: { t: g, s: g - flex, fp: 30 }, B1: { m: [-76, 49], e: -1, es: -3 },
});

export const CORE: Record<string, Ejecucion> = {
  'dragon flag con rodillas dobladas': {
    vista: 'lateral', titulo: 'Vista lateral',
    fases: ['Arriba, con el peso en los hombros y las rodillas dobladas', 'Baja en 5 s como una sola pieza: del hombro a la rodilla no se dobla nada'],
    props: BANCO,
    poses: [bandera(62, 105), bandera(16, 105)],
    guias: [{ t: 'linea', de: 'hombro', a: 'rodilla.0', mas: 5 }],
    claves: ['Línea recta hombro, cadera y rodilla', 'El peso va en los hombros, no en el cuello', 'Apoya los pies antes de que la lumbar se arquee'],
    ajustes: [
      { texto: 'Manos agarradas al borde del banco, detrás de la cabeza.', ancla: { seg: 'antebrazo', k: 1 }, d: [-10, 26] },
      { texto: 'Se apoya la parte alta de la espalda; el cuello queda suelto.', ancla: { seg: 'tronco', k: 0.96, lado: 7 }, d: [4, -20] },
    ],
  },
};
