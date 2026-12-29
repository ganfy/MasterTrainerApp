import { hipThrustDesdePies, prensaDesdeAsiento, vistaHipThrust, vistaPrensa, vistaTalones, talonesDeFrente, type Apertura } from './dibujos/frente';
import { dibujoPropio, type Ejecucion, type VistaControl } from './ejecucion';
import { ejecucionConEnfoque } from './enfoques';
import type { Pose, Vec } from './figura';

/** La pestaña «De frente» de los ejercicios de pierna: el cuerpo entero, con tu colocación. */
export interface VistaFrente {
  control: VistaControl;
  fases: [string, string];
  queVer: string[];
}

const dePie = (id: string) => dibujoPropio(id)!;
const lado = (id: string, enfoque: string): Ejecucion => ejecucionConEnfoque(id === 'ej-hip-thrust-unilateral' ? 'ej-hip-thrust' : id, dePie(id), enfoque);

const SOBRE_EL_PIE = 'Cada rodilla apunta al segundo dedo de su pie, de principio a fin.';
const NIVELADA = 'Los dos lados de la pelvis van a la misma altura.';

// ---------- Hip thrust ----------
const HT_UNA: Apertura = { una: true, pies: 9, rodillas: [9.5, 9.5] };
const hipThrust = (id: string) => (enfoque: string): VistaFrente => {
  const una = id.endsWith('unilateral');
  return {
    control: vistaHipThrust(lado(id, enfoque), una ? HT_UNA : {}), fases: ['Cadera abajo', 'Cadera arriba'],
    queVer: una ? [SOBRE_EL_PIE, 'La pelvis sube recta: el lado libre no se queda atrás.'] : ['Las rodillas suben separadas, a la distancia de los pies.', NIVELADA, 'El pie entero sigue en el suelo.'],
  };
};

// ---------- Prensa ----------
const PIES_PRENSA: Record<string, Apertura> = { medio: {}, altos: { sube: 7 }, bajos: { sube: -7 }, ancho: { pies: 25, rodillas: [28, 23] }, estrecho: { pies: 6, rodillas: [8, 7] } };
const prensa = (id: string) => (enfoque: string): VistaFrente => ({
  control: vistaPrensa(dePie(id), { ...PIES_PRENSA[enfoque], una: id === 'ej-prensa-unilateral' }), fases: ['Abajo: rodillas dobladas', 'Arriba: casi estiradas, sin bloquear'],
  queVer: ['Rodillas en la línea de los pies, también al frenar abajo.', 'La planta entera empuja, talón incluido.', 'Arriba queda un poco de flexión.'],
});

// ---------- Sentadillas ----------
const ANCHO_PIES: Record<string, number> = { caderas: 12, sumo: 25, estrecha: 7, talones: 10 };
/** Lleva una sentadilla de frente a otro ancho de pies: las rodillas siguen a los pies. */
const abre = (p: Pose, w: number, rx: number, alza: number): Pose => ({
  ...p, P1: { ...p.P1, a: [w, 8 + alza], rodilla: [rx, (p.P1.rodilla as Vec)[1]], empeine: 8 + alza }, P2: { ...p.P2, a: [-w, 8 + alza], rodilla: [-rx, (p.P2!.rodilla as Vec)[1]], empeine: 8 + alza },
});
const sentadilla = (id: string) => (enfoque: string): VistaFrente => {
  const c = dePie(id).control!, w = ANCHO_PIES[enfoque] ?? 12, alza = enfoque === 'talones' ? 3 : 0;
  return {
    control: { ...c, titulo: 'De frente: rodillas y pies', poses: [abre(c.poses[0], w, (9 + w) / 2, alza), abre(c.poses[1], w, w + 3, alza)] }, fases: ['De pie', 'Abajo'],
    queVer: [SOBRE_EL_PIE, NIVELADA, 'El peso se reparte entre los dos pies.'],
  };
};

// ---------- A una pierna o con un pie delante ----------
const conControl = (id: string, queVer: string[]) => (): VistaFrente => ({ control: { ...dePie(id).control!, titulo: 'De frente: rodilla y pelvis' }, fases: dePie(id).fases, queVer });
const DELANTE = ['La rodilla de delante baja encima del pie.', NIVELADA, 'Pies separados a lo ancho, no en una sola línea.'];
const APOYO = ['La rodilla de apoyo no se mete hacia dentro.', NIVELADA, 'El tronco no se inclina hacia un lado.'];

// ---------- Talones ----------
const PUNTAS: Record<string, number> = { neutras: 0, dentro: -4, fuera: 5 };
const talones = (una: boolean) => (enfoque: string): VistaFrente => ({
  control: vistaTalones({ una, puntas: PUNTAS[enfoque] ?? 0 }), fases: ['Talón bajo el borde', 'Arriba del todo'],
  queVer: ['El tobillo sube derecho, encima de la base de los dedos.', 'La base del dedo gordo no se despega.', 'Rodillas estiradas, sin empujarlas hacia atrás.'],
});

const DE_FRENTE: Record<string, (enfoque: string) => VistaFrente> = {
  'ej-hip-thrust': hipThrust('ej-hip-thrust'), 'ej-hip-thrust-unilateral': hipThrust('ej-hip-thrust-unilateral'),
  'ej-prensa-piernas': prensa('ej-prensa-piernas'), 'ej-prensa-trineo': prensa('ej-prensa-trineo'), 'ej-prensa-unilateral': prensa('ej-prensa-unilateral'),
  'ej-sentadilla-goblet': sentadilla('ej-sentadilla-goblet'), 'ej-sentadilla-barra': sentadilla('ej-sentadilla-barra'), 'ej-sentadilla-caja': sentadilla('ej-sentadilla-caja'), 'ej-sentadilla-smith': sentadilla('ej-sentadilla-smith'),
  'ej-sentadilla-bulgara': conControl('ej-sentadilla-bulgara', DELANTE), 'ej-sentadilla-dividida': conControl('ej-sentadilla-dividida', DELANTE),
  'ej-zancada-atras': conControl('ej-zancada-atras', DELANTE), 'ej-zancada-caminando': conControl('ej-zancada-atras', DELANTE),
  'ej-subida-cajon': conControl('ej-subida-cajon', APOYO), 'ej-step-down': conControl('ej-step-down', APOYO), 'ej-sentadilla-una-pierna-caja': conControl('ej-sentadilla-una-pierna-caja', APOYO),
  'ej-gemelos-pie': talones(false), 'ej-gemelos-unilateral': talones(true),
};
export const IDS_DE_FRENTE = Object.keys(DE_FRENTE);
export const vistaFrenteDe = (ejercicioId: string, enfoque: string): VistaFrente | undefined => DE_FRENTE[ejercicioId]?.(enfoque);

export { hipThrustDesdePies, prensaDesdeAsiento, talonesDeFrente, HT_UNA };
