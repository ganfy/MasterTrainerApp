import 'fake-indexeddb/auto';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ejercicios from '../seed/ejercicios.json';
import { animacionAdaptada } from '../domain/adaptacionAnimada';
import { CONDICIONES, condicionDe, type CondicionId } from '../domain/adaptaciones';
import { ejecucionDe } from '../domain/ejecucion';
import { grupoEnfoquesDe } from '../domain/enfoques';
import type { Ejercicio } from '../domain/types';
import { Adaptaciones } from './Adaptaciones';
import { AnimacionAdaptada, ConAdaptacion } from './ConAdaptacion';

const EJ = ejercicios as unknown as Ejercicio[];
const ej = (id: string) => EJ.find((e) => e.id === id)!;
const DESCARGO = 'Pauta general de ejecución, no un tratamiento: si tienes un diagnóstico, manda la de tu profesional';

const conAdaptacion = (id: string, condiciones: CondicionId[]) =>
  renderToStaticMarkup(<ConAdaptacion ejercicio={ej(id)} base={ejecucionDe(ej(id))} condiciones={condiciones} />);
const adapta = (id: string, condiciones: CondicionId[]) =>
  renderToStaticMarkup(<Adaptaciones ejercicio={ej(id)} ejecucion={ejecucionDe(ej(id))} grupo={grupoEnfoquesDe(id)} condiciones={condiciones} onCambiar={() => {}} onEnfoque={() => {}} />);
/** Los ids de los degradados del SVG (`useId`) cambian con la posición en el árbol: no son contenido. */
const sinIds = (h: string) => h.replace(/cu_R_[a-z0-9]+_/g, 'cu_ID');
const tarjetas = (h: string) => [...h.matchAll(/<article class="adapta-tarjeta"><h4>([^<]*)<\/h4>/g)].map((m) => m[1]);

describe('Las adaptaciones son provisionales y revisables (interfaz)', () => {
  // 6. Siempre aparece el descargo
  // Propiedad: toda animación adaptada que se muestra lleva el aviso de que es una pauta general y manda la del profesional.
  // Importa porque la adaptación es provisional y no sustituye un diagnóstico: quien la ve debe saberlo siempre, en cada condición.
  // Si falla: `AnimacionAdaptada` (ConAdaptacion.tsx) debe mostrar el descargo sin condiciones; no lo muevas a una rama opcional.
  it('6. Toda animación adaptada, de cualquier ejercicio y condición, muestra el descargo', () => {
    let n = 0;
    for (const e of EJ) {
      const b = ejecucionDe(e);
      for (const c of CONDICIONES) {
        const a = animacionAdaptada(b, c, e);
        if (!a) continue;
        n++;
        expect(renderToStaticMarkup(<AnimacionAdaptada ejecucion={a} condicion={c} ejercicio={e} />), `${e.id}/${c.id}`).toContain(DESCARGO);
      }
    }
    expect(n).toBeGreaterThan(50);
  });

  it('6b. El descargo sale también por las dos puertas de entrada: «Con tu adaptación» y la pestaña «Adapta»', () => {
    expect(conAdaptacion('ej-prensa-piernas', ['condromalacia'])).toContain(DESCARGO);
    expect(adapta('ej-prensa-piernas', ['condromalacia'])).toContain(DESCARGO);
    // La pestaña lleva además su propio aviso de borrador pendiente de revisión.
    expect(adapta('ej-prensa-piernas', ['condromalacia'])).toContain('Borrador pendiente de revisión');
  });

  // 2c. Reversibles en pantalla
  // Propiedad: sin condiciones marcadas no se ve ninguna animación adaptada ni ninguna nota ✓/▲; al marcar aparecen, al desmarcar se van.
  // Importa porque la persona que supera una molestia desmarca la condición y debe volver a ver solo la guía normal del ejercicio.
  // Si falla: la interfaz está guardando o mostrando una adaptación aunque la condición no esté marcada; deriva todo de `condiciones`.
  it('2c. Reversibles: desmarcar la condición quita la animación adaptada y las notas ✓/▲ de esa condición', () => {
    const id = 'ej-prensa-piernas';
    const ninguna = adapta(id, []);
    expect(tarjetas(ninguna)).toEqual([]);
    expect(ninguna).not.toContain('con-adaptacion');
    expect(ninguna).not.toContain('adapta-enf');
    expect(conAdaptacion(id, [])).toBe('');

    const marcada = adapta(id, ['condromalacia']);
    expect(tarjetas(marcada)).toEqual(['Condromalacia o dolor patelofemoral']);
    expect(marcada).toContain('class="con-adaptacion"');
    expect(marcada).toMatch(/adapta-enf (recomendado|precaucion)/);
    expect(conAdaptacion(id, ['condromalacia'])).toContain('Con tu adaptación');

    // Volver a desmarcar deja exactamente lo de antes de marcar.
    expect(adapta(id, [])).toBe(ninguna);
    expect(conAdaptacion(id, [])).toBe('');
  });

  it('2d. Reversibles: una condición que no cambia nada visible en el ejercicio no deja animación adaptada', () => {
    expect(animacionAdaptada(ejecucionDe(ej('ej-sentadilla-goblet')), condicionDe('hiperlaxitud')!, ej('ej-sentadilla-goblet'))).toBeNull();
    expect(conAdaptacion('ej-sentadilla-goblet', ['hiperlaxitud'])).toBe('');
  });

  // 4b. Combinables en pantalla
  // Propiedad: con varias condiciones marcadas se ofrece cada una por separado y desmarcar una no quita las demás.
  // Importa porque la persona puede tener a la vez varias y revisarlas una a una, a su ritmo.
  // Si falla: la interfaz mezcla las condiciones o depende de un orden; cada condición debe tener su propia tarjeta y su propia animación.
  it('4b. Combinables: cada condición marcada tiene su tarjeta y desmarcar una no toca las otras', () => {
    const id = 'ej-sentadilla-goblet';
    const todas: CondicionId[] = ['valgo', 'condromalacia', 'pata-de-ganso'];
    const h = conAdaptacion(id, todas);
    for (const c of todas) expect(h, c).toContain(`>${condicionDe(c)!.nombre}<`); // un chip por condición
    expect(tarjetas(adapta(id, todas))).toEqual(expect.arrayContaining(todas.map((c) => condicionDe(c)!.nombre)));

    const sinValgo = tarjetas(adapta(id, ['condromalacia', 'pata-de-ganso']));
    expect(sinValgo).not.toContain('Valgo de rodilla');
    expect(sinValgo).toEqual(expect.arrayContaining(['Condromalacia o dolor patelofemoral', 'Tendinopatía de la pata de ganso']));
    // Cada tarjeta es la misma estando sola o acompañada.
    const sola = sinIds(adapta(id, ['condromalacia'])).match(/<article class="adapta-tarjeta">[\s\S]*?<\/article>/)![0];
    expect(sinIds(adapta(id, ['valgo', 'condromalacia'])).includes(sola)).toBe(true);
  });
});
