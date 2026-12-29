import type { Ejecucion, VistaControl } from './ejecucion';
import type { VistaFrente } from './vistaFrente';

/** Un dibujo de la guía: desde dónde se mira, lo que marcan sus números y lo que se comprueba en él. */
export interface VistaGuia {
  id: string;
  corto: string;
  escena: Pick<Ejecucion, 'vista' | 'poses' | 'media' | 'props' | 'guias' | 'cerca' | 'ajustes' | 'espalda'>;
  fases: [string, string];
  numeros: string[];
  claves: string[];
  /** En vez de la figura, los huesos del antebrazo girando. */
  antebrazo?: [number, number];
}

const desde = (v: { vista: string; espalda?: boolean }) => (v.vista === 'lateral' ? 'De lado' : v.espalda ? 'Por detrás' : 'De frente');
/** «Vista posterior: escápulas» → «Escápulas»: distingue dos dibujos mirados desde el mismo sitio. */
const detalle = (t: string) => { const d = (t.split(':')[1] ?? t).trim(); return d.charAt(0).toUpperCase() + d.slice(1); };

export function vistasDeGuia(e: Ejecucion, frente?: VistaFrente): VistaGuia[] {
  const una = (id: string, c: VistaControl, fases: [string, string], claves: string[]): VistaGuia =>
    ({ id, corto: desde(c), escena: { vista: c.vista, poses: c.poses, media: c.media, props: c.props, guias: c.guias, cerca: c.cerca, espalda: c.espalda }, fases, numeros: [], claves });
  const l: VistaGuia[] = [{ id: 'principal', corto: desde(e), escena: e, fases: e.fases, numeros: (e.ajustes ?? []).map((a) => a.texto), claves: e.claves ?? [] }];
  if (e.antebrazo) l.unshift({ ...l[0], id: 'antebrazo', corto: 'Por dentro', antebrazo: e.antebrazo });
  // El dibujo de frente con el cuerpo entero reemplaza al de control si enseña lo mismo.
  if (e.control && !(frente && desde(e.control) === 'De frente')) l.push(una('control', e.control, e.fases, e.control.claves ?? []));
  if (frente) l.push(una('frente', frente.control, frente.fases, frente.queVer));
  return l.map((v, i) => (i > 0 && l.slice(0, i).some((o) => o.corto === v.corto) ? { ...v, corto: detalle(v.id === 'frente' ? frente!.control.titulo : e.control!.titulo) } : v));
}
