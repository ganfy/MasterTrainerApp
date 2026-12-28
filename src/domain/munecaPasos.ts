import type { PosturaMuneca } from './huesos/muneca3d';

/**
 * El lado del meñique de la muñeca en agarre supino, contado en pasos: una cosa cada vez, con lo que cambia por dentro y qué
 * hacer en su lugar. Enseña qué estructuras trabajan ahí; no dice cuál le duele a nadie.
 */
export interface PasoMuneca {
  id: string;
  corto: string;
  titulo: string;
  /** De qué postura a cuál se mueve. */
  mueve: [PosturaMuneca, PosturaMuneca];
  /** Con `comparado`, al lado se ve el mismo agarre con la muñeca recta. */
  comparado?: boolean;
  haces: string;
  dentro: string;
  mejor: string;
  /** Qué números se señalan. */
  numeros: Array<'tendon' | 'funda' | 'almohadilla' | 'palma' | 'cinta'>;
}

export const MARTILLO: PosturaMuneca = { giro: 90, menique: 0, palma: 0 };
export const SUPINO: PosturaMuneca = { giro: 0, menique: 0, palma: 0 };
export const SUPINO_LADEADO: PosturaMuneca = { giro: 0, menique: 30, palma: 0 };
/** El pulgar se acerca al antebrazo: el borde del meñique se alarga. */
export const SUPINO_AL_PULGAR: PosturaMuneca = { giro: 0, menique: -22, palma: 0 };
export const SUPINO_ENROLLADO: PosturaMuneca = { giro: 0, menique: 30, palma: 46 };

export const PASOS_MUNECA: PasoMuneca[] = [
  {
    id: 'martillo', corto: '1. Martillo', titulo: 'Pulgar hacia arriba', mueve: [MARTILLO, MARTILLO], numeros: ['tendon', 'funda'],
    haces: 'Agarras como un martillo, con el pulgar hacia arriba.',
    dentro: 'El tendón del lado del meñique baja casi recto por su surco y su funda apenas lo sujeta.',
    mejor: 'Es el agarre de partida si la palma hacia arriba te molesta.',
  },
  {
    id: 'gira', corto: '2. Palma arriba', titulo: 'Giras la palma hacia arriba', mueve: [MARTILLO, SUPINO], numeros: ['tendon', 'funda'],
    haces: 'Giras el antebrazo hasta que la palma mira al techo.',
    dentro: 'El radio da la vuelta, el cúbito se queda, y el tendón sale de su surco torcido, unos 30°.',
    mejor: 'Gira solo hasta donde vas cómodo: media vuelta también trabaja el bíceps.',
  },
  {
    id: 'menique', corto: '3. Se ladea', titulo: 'La mano cae hacia el meñique', mueve: [SUPINO, SUPINO_LADEADO], comparado: true, numeros: ['tendon', 'almohadilla'],
    haces: 'El peso vence a la mano y la inclina hacia el meñique.',
    dentro: 'El tendón se dobla más y la almohadilla queda apretada entre el cúbito y la mano.',
    mejor: 'Agarra el mango por el centro y deja los nudillos en línea con el antebrazo.',
  },
  {
    id: 'enrolla', corto: '4. Se enrolla', titulo: 'Y además se enrolla hacia ti', mueve: [SUPINO_LADEADO, SUPINO_ENROLLADO], comparado: true, numeros: ['tendon', 'funda'],
    haces: 'Para terminar el recorrido, enrollas la muñeca.',
    dentro: 'Es cuando más tira la funda: el tendón empuja contra ella para salirse del surco.',
    mejor: 'Termina con el codo, no con la mano. Si la muñeca se dobla sola, baja el peso.',
  },
];

export const NUMEROS_MUNECA = {
  tendon: { nombre: 'Tendón del lado del meñique', tecnico: 'cubital posterior', color: 'tendon' },
  funda: { nombre: 'Funda que lo sujeta al hueso', tecnico: 'vaina del cubital posterior', color: 'ligamento' },
  almohadilla: { nombre: 'Almohadilla de la muñeca', tecnico: 'fibrocartílago triangular', color: 'menisco' },
  palma: { nombre: 'Tendón del lado de la palma', tecnico: 'cubital anterior', color: 'tendon' },
  cinta: { nombre: 'Cinta entre el cúbito y la mano', tecnico: 'ligamentos del lado cubital', color: 'ligamento' },
} as const;

export const FUENTES_MUNECA = ['https://pmc.ncbi.nlm.nih.gov/articles/PMC3812850', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5344855', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7655646',
  // Hacia dónde se alarga cada tendón, y los ligamentos de ese lado.
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC5793998/', 'https://pubmed.ncbi.nlm.nih.gov/8423325/', 'https://radiopaedia.org/articles/ulnar-collateral-ligament-of-the-wrist', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3699274'];

/** Los dos lados del mismo borde: lo que se estira al ir hacia el pulgar y lo que se aprieta al ir hacia el meñique. */
export const LADOS_MUNECA = {
  al_pulgar: { titulo: 'Hacia el pulgar', p: SUPINO_AL_PULGAR, numeros: ['tendon', 'palma', 'cinta'], dentro: 'El borde del meñique se estira: el tendón del dorso, el de la palma y la cinta que une el hueso con la mano.' },
  al_menique: { titulo: 'Hacia el meñique', p: SUPINO_LADEADO, numeros: ['almohadilla'], dentro: 'Ese borde se acorta y la almohadilla queda apretada.' },
  mejor: 'Nudillos en línea con el antebrazo. Si estirar ese lado molesta, no lo fuerces ni lo estires para probar.',
} as const;
