import { puntos as P } from '../cuerpo/geometria';
import type { PiezaHueso } from './tipos';

/** Arco de circunferencia (cm), para las superficies articulares que giran alrededor de un centro. */
const arco = (cx: number, cy: number, r: number, de: number, a: number, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const g = ((de + ((a - de) * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(g), cy + r * Math.sin(g)] as const;
  });

/**
 * Pierna y pie de lado (cara externa: el peroné queda más cerca). El eje del tobillo pasa por el centro de la polea del
 * astrágalo, (0, −90), y el de la rodilla por el centro de los cóndilos, (0, −46): así, al moverse, las superficies se
 * deslizan sin separarse.
 */
export const PIERNA_LATERAL: PiezaHueso[] = [
  // ----- Fémur -----
  { id: 'femur', t: 'hueso', h: 'muslo', p: P('-1.9,-3.4 -3,-0.9 -3.4,1 -2.2,1.6 -0.9,0.4 1.6,-2.6 1.9,-6 2.5,-14 2.7,-24 2.4,-34 2.3,-39 2.8,-42 3.3,-44.2 3,-46.4 1.8,-48.4 -0.2,-49.1 -2.4,-48.6 -3.8,-46.8 -3.8,-44.4 -2.4,-42.6 -1,-41 -0.6,-38 -0.2,-30 0,-20 -0.3,-12 -1.1,-6.5') },
  { id: 'cabeza-femur', t: 'hueso', h: 'muslo', p: arco(0, 0, 2.4, 0, 330, 14) },
  { id: 'condilo-linea', t: 'linea', h: 'muslo', p: P('-3.2,-44 -1.2,-44.8 1,-44.2 2.6,-43.4') },
  // ----- Rótula -----
  { id: 'rotula', t: 'hueso', h: 'rotula', p: P('3.7,-43.6 4.9,-43.3 5.7,-44.4 5.8,-46 5,-47.8 4.1,-48 3.6,-46.6 3.5,-45') },
  // ----- Tibia -----
  { id: 'tibia', t: 'hueso', h: 'pierna', p: P('-3.3,-49.3 -1.2,-49.6 1,-49.6 2.8,-49.4 3.4,-50.4 3.2,-52 3.6,-53.6 3,-56 2.2,-60 1.8,-68 1.5,-76 1.5,-82 1.9,-86 2.35,-88 2.25,-89.2 1.75,-88.85 0.95,-88.12 0,-87.9 -0.95,-88.12 -1.75,-88.85 -2.35,-89.5 -2.55,-88.4 -2,-86 -1.3,-82 -1,-76 -1,-68 -1.2,-60 -1.8,-55.5 -3.1,-52.4') },
  { id: 'meseta-linea', t: 'linea', h: 'pierna', p: P('-3,-50.8 0,-50.9 3,-50.8') },
  { id: 'tibia-linea', t: 'linea', h: 'pierna', p: P('-0.2,-58 0.2,-68 0.2,-78 -0.1,-84') },
  // ----- Astrágalo: la polea (domo) es un arco centrado en el eje -----
  { id: 'astragalo', t: 'hueso', h: 'pie', p: [...arco(0, -90, 1.95, 20, 165, 8), ...P('-2.6,-90.3 -2.5,-91 -1.2,-91.6 0.4,-91.9 1.6,-92.6 3,-92.9 4.6,-93 5.1,-92 4.9,-90.7 3.8,-90.1 2.6,-90')] },
  // ----- Calcáneo -----
  { id: 'calcaneo', t: 'hueso', h: 'pie', p: P('-1.6,-91.9 -3,-92.3 -4.6,-92.6 -5.3,-93.8 -5.4,-95.6 -4.8,-97.1 -3.2,-97.2 -1,-96.5 1.6,-95.7 3.8,-95.4 4.3,-94.4 4,-93.3 2.6,-93.1 1.4,-93 0.6,-92.4 -0.4,-92') },
  { id: 'seno-tarso', t: 'linea', h: 'pie', p: P('0.6,-92.5 1.6,-93.1 2.8,-93.2') },
  // ----- Mediopié -----
  { id: 'navicular', t: 'hueso', h: 'pie', p: P('5.3,-90.7 6.3,-91 6.5,-92.2 6.2,-93.4 5.3,-93.3 5.35,-92') },
  { id: 'cunas', t: 'hueso', h: 'pie', p: P('6.7,-91.1 8.2,-91.7 8.9,-92.4 8.8,-94 7.6,-94.2 6.6,-93.7 6.8,-92.4') },
  { id: 'cuboides', t: 'hueso', h: 'pie', p: P('4.5,-93.5 6.2,-93.7 7.4,-94.3 7.5,-95.5 6.2,-96 4.7,-95.7 4.3,-94.7') },
  // ----- Metatarsianos y dedos -----
  { id: 'metatarso-1', t: 'hueso', h: 'pie', p: P('9.1,-92.4 10,-92.8 11.2,-94.2 12.3,-94.9 13.1,-95.6 13,-96.7 12.1,-97 11.2,-96.3 10,-95 9,-94.2 8.9,-93.2') },
  { id: 'metatarso-5', t: 'hueso', h: 'pie', p: P('7.7,-94.4 9,-95 10.6,-95.9 11.8,-96.3 11.9,-97.1 10.8,-97.2 9.2,-96.7 7.6,-96 7.1,-96.2 7.3,-95.2'), encima: true },
  { id: 'falange-1', t: 'hueso', h: 'pie', p: P('13.4,-95.7 14.2,-96 15.4,-96.1 15.9,-96.4 15.8,-97.2 14.8,-97.1 13.6,-97.2 13.2,-96.5') },
  { id: 'falange-2', t: 'hueso', h: 'pie', p: P('16.2,-96.3 17.2,-96.5 18.2,-96.9 18.1,-97.4 17,-97.3 16.2,-97.3') },
  // ----- Peroné, el más cercano -----
  { id: 'perone', t: 'hueso', h: 'pierna', encima: true, p: P('-2.6,-50.8 -1.4,-51 -0.8,-52.2 -1.1,-54 -1.2,-60 -1,-70 -0.8,-80 -0.4,-86 0.5,-88.4 0.9,-90.4 0.4,-92 -0.5,-92.2 -1.2,-90.8 -1.5,-88 -1.7,-84 -2,-76 -2.2,-66 -2.2,-57 -2.7,-53.4 -3.1,-52') },
  // ----- Cartílago -----
  { id: 'cartilago-tibia', t: 'cartilago', h: 'pierna', g: 0.34, p: arco(0, -90, 2.05, 38, 142, 6) },
  { id: 'cartilago-astragalo', t: 'cartilago', h: 'pie', g: 0.34, p: arco(0, -90, 1.86, 28, 158, 7) },
  // ----- Partes blandas -----
  { id: 'soleo', t: 'musculo', h: 'pierna', p: P('-1.6,-54 -2.4,-58 -3.6,-64 -3.9,-70 -3.4,-75.5 -2.7,-78 -2.1,-75 -1.9,-66 -1.5,-58') },
  { id: 'gemelo', t: 'musculo', h: 'pierna', p: P('-3,-47.5 -4.6,-50 -5.6,-56 -5.6,-62 -4.6,-68 -3.4,-73 -3.2,-69 -3.2,-62 -2.6,-55') },
  { id: 'aquiles', t: 'tendon', recto: true, h: ['pierna', 'pie', -72, -94], g: 1, p: P('-3.3,-73 -3.4,-78 -3.7,-83 -4.2,-88 -4.8,-92 -5.2,-94.2') },
  { id: 'fascia-plantar', t: 'ligamento', h: 'pie', g: 0.4, p: P('-3.6,-97.2 0,-96.8 4,-96.6 8,-97 12.4,-97.3') },
  { id: 'lig-peroneoastragalino', t: 'ligamento', h: ['pierna', 'pie', -89.5, -91], g: 0.45, p: P('0.7,-90.4 1.7,-91 2.9,-91.4') },
  { id: 'lig-peroneocalcaneo', t: 'ligamento', h: ['pierna', 'pie', -91, -93], g: 0.45, p: P('-0.4,-92 -1.2,-93.2 -2,-94.2') },
];
