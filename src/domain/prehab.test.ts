import { describe, expect, it } from 'vitest';
import movilidadesJson from '../seed/movilidades.json';
import reglasJson from '../seed/reglas.json';
import rutinasJson from '../seed/rutinasPrehab.json';
import zonasJson from '../seed/zonas.json';
import { CATEGORIAS_PREHAB, GRUPOS_PREHAB, MOMENTOS_PREHAB } from './listas';
import { categoriaDe, filtrarCatalogo, sePriorizaEnAmarillo, sinAcentos, validarPrehab, vistaDeRutina } from './prehab';
import { estadoDeMovilidad, evaluarZonas } from './semaforo';
import type { Molestia, Movilidad, Regla, RutinaPrehab, Zona } from './types';

const movilidades = movilidadesJson as unknown as Movilidad[];
const rutinas = rutinasJson as unknown as RutinaPrehab[];
const zonas = zonasJson as unknown as Zona[];
const reglas = reglasJson as unknown as Regla[];
const zonaIds = zonas.map((z) => z.id);
const catalogo = new Map(movilidades.map((m) => [m.id, m]));

const AHORA = new Date('2026-12-02T15:00:00.000Z');
let n = 0;
const reg = (zonaId: string, intensidad: number, extra: Partial<Molestia> = {}): Molestia => ({
  id: `m${++n}`, fecha: AHORA.toISOString(), zonaId, lado: 'central', intensidad,
  cualidad: 'tensión', momento: 'después', empeoraCon: [], aliviaCon: [], sesionId: null, ejercicioId: null, senales: [], ...extra,
});
const semaforos = (ms: Molestia[]) => evaluarZonas(zonas, ms, reglas, AHORA);

const rutina = (id: string) => rutinas.find((r) => r.id === id)!;

describe('categorías', () => {
  it('una fila antigua, sin categoría, cuenta como movilidad', () => {
    expect(categoriaDe({})).toBe('movilidad');
    expect(categoriaDe({ categoria: 'rehabilitación' })).toBe('rehabilitación');
  });

  it('en amarillo se priorizan la movilidad y la activación; el calentamiento y la rehabilitación van con precaución', () => {
    expect(CATEGORIAS_PREHAB.filter(sePriorizaEnAmarillo)).toEqual(['movilidad', 'activación']);
  });

  it('sinAcentos compara sin tildes ni mayúsculas', () => {
    expect(sinAcentos('Rehabilitación Glúteo')).toBe('rehabilitacion gluteo');
  });
});

describe('catálogo de calentamiento, movilidad, activación y rehabilitación', () => {
  it('tiene entradas de las cuatro categorías y ninguna categoría fuera de la lista cerrada', () => {
    for (const c of CATEGORIAS_PREHAB) expect(movilidades.filter((m) => m.categoria === c).length, c).toBeGreaterThanOrEqual(8);
    expect(movilidades.length).toBeGreaterThanOrEqual(50);
  });

  it('toda entrada tiene instrucciones, duración y una zona (salvo el cardio suave); las de rehabilitación no inventan umbrales numéricos de dolor', () => {
    for (const m of movilidades) {
      expect(m.instrucciones.length, m.id).toBeGreaterThan(30);
      expect(m.duracion.length, m.id).toBeGreaterThan(0);
      // Solo el cardio suave de entrada no trabaja una zona en particular: el semáforo nunca lo bloquea.
      if (m.id !== 'mov-cardio-suave') expect(m.zonasQueTrabaja.length, m.id).toBeGreaterThan(0);
    }
    // El texto no fija «hasta 3/10 de dolor» ni algo parecido: eso lo decide la regla del semáforo, validada por un profesional.
    for (const m of movilidades.filter((x) => x.categoria === 'rehabilitación')) {
      expect(m.instrucciones, m.id).not.toMatch(/\b\d+\s*\/\s*10\b/);
    }
  });

  it('todo el contenido sigue en borrador y marcado como generado por un modelo', () => {
    for (const r of [...movilidades, ...rutinas]) {
      expect(r.estado, r.id).toBe('borrador');
      expect(r.generadoPorModelo, r.id).toBe(true);
      expect(r.fuente, r.id).toBe('por completar');
    }
  });
});

describe('rutinas por grupo', () => {
  it('hay rutinas para cada grupo y los grupos de las rutinas son los de la lista', () => {
    const grupos = new Set(rutinas.map((r) => r.grupo));
    for (const g of GRUPOS_PREHAB) expect(grupos.has(g), g).toBe(true);
    for (const g of grupos) expect(GRUPOS_PREHAB as readonly string[]).toContain(g);
  });

  it('cada grupo tiene una rutina de antes de entrenar y, salvo el cuerpo completo, una de después con rehabilitación', () => {
    for (const g of GRUPOS_PREHAB) {
      const delGrupo = rutinas.filter((r) => r.grupo === g);
      expect(delGrupo.some((r) => r.cuando === 'antes de entrenar'), `${g}: antes`).toBe(true);
      if (g === 'cuerpo completo') continue;
      const despues = delGrupo.filter((r) => r.cuando === MOMENTOS_PREHAB[1]);
      expect(despues.length, `${g}: después`).toBeGreaterThan(0);
      expect(despues.some((r) => r.bloques.some((b) => b.categoria === 'rehabilitación')), `${g}: rehabilitación`).toBe(true);
    }
  });

  it('las rutinas de antes de entrenar no llevan rehabilitación: eso va aparte, y con precaución', () => {
    for (const r of rutinas.filter((x) => x.cuando === 'antes de entrenar')) {
      expect(r.bloques.some((b) => b.categoria === 'rehabilitación'), r.id).toBe(false);
    }
  });

  it('todas las entradas del catálogo forman parte de alguna rutina', () => {
    const usadas = new Set(rutinas.flatMap((r) => r.bloques.flatMap((b) => b.movilidadIds)));
    for (const m of movilidades) expect(usadas.has(m.id), m.id).toBe(true);
  });

  it('las rutinas son breves: de 3 a 30 minutos y de 2 a 10 entradas', () => {
    for (const r of rutinas) {
      expect(r.duracionMin, r.id).toBeGreaterThanOrEqual(3);
      expect(r.duracionMin, r.id).toBeLessThanOrEqual(30);
      const entradas = r.bloques.reduce((s, b) => s + b.movilidadIds.length, 0);
      expect(entradas, r.id).toBeGreaterThanOrEqual(2);
      expect(entradas, r.id).toBeLessThanOrEqual(10);
    }
  });
});

describe('validarPrehab', () => {
  it('la semilla es válida', () => {
    expect(validarPrehab(movilidades, rutinas, zonaIds)).toEqual([]);
  });

  it('detecta ids repetidos, categorías y zonas desconocidas', () => {
    const m = structuredClone(movilidades);
    m.push({ ...m[0] });
    (m[1] as { categoria: string }).categoria = 'estiramiento';
    m[2].zonasQueTrabaja = ['z-inventada'];
    const e = validarPrehab(m, rutinas, zonaIds).join('\n');
    expect(e).toMatch(/id repetido/);
    expect(e).toMatch(/categoría inválida «estiramiento»/);
    expect(e).toMatch(/zona desconocida z-inventada/);
  });

  it('detecta una entrada en el bloque de otra categoría, repetida, ausente del catálogo o un bloque vacío', () => {
    const r = structuredClone(rutina('rut-calentamiento-general'));
    const act = movilidades.find((m) => m.categoria === 'activación')!;
    r.bloques[0].movilidadIds.push(act.id, r.bloques[0].movilidadIds[0], 'mov-no-existe');
    r.bloques.push({ categoria: 'movilidad', movilidadIds: [] });
    const e = validarPrehab(movilidades, [r], zonaIds).join('\n');
    expect(e).toMatch(new RegExp(`${act.id} es de activación y está en el bloque calentamiento`));
    expect(e).toMatch(/repetido/);
    expect(e).toMatch(/mov-no-existe no está en el catálogo/);
    expect(e).toMatch(/bloque movilidad vacío/);
  });

  it('exige bloques en orden y sin repetir categoría', () => {
    const r = structuredClone(rutina('rut-calentamiento-general'));
    const mov = movilidades.find((m) => m.categoria === 'movilidad')!;
    r.bloques.push({ categoria: 'movilidad', movilidadIds: [mov.id] }, { categoria: 'calentamiento', movilidadIds: [] });
    expect(validarPrehab(movilidades, [r], zonaIds).join('\n')).toMatch(/fuera de orden o repetidos/);
  });

  it('exige grupo y momento de las listas, una duración razonable y la trazabilidad', () => {
    const r = structuredClone(rutina('rut-calentamiento-general')) as unknown as Record<string, unknown>;
    r.grupo = 'meñique';
    r.cuando = 'siempre';
    r.duracionMin = 90;
    r.fuente = '';
    const e = validarPrehab(movilidades, [r as unknown as RutinaPrehab], zonaIds).join('\n');
    expect(e).toMatch(/grupo inválido/);
    expect(e).toMatch(/momento inválido/);
    expect(e).toMatch(/duración fuera de 3 a 30 minutos/);
    expect(e).toMatch(/fuente/);
  });

  it('una rutina sin bloques o sin objetivo no pasa', () => {
    const r = structuredClone(rutina('rut-calentamiento-general'));
    r.bloques = [];
    r.objetivo = ' ';
    const e = validarPrehab(movilidades, [r], zonaIds).join('\n');
    expect(e).toMatch(/no tiene bloques/);
    expect(e).toMatch(/falta nombre u objetivo/);
  });
});

describe('vistaDeRutina', () => {
  const estadoCon = (ms: Molestia[]) => {
    const s = semaforos(ms);
    return (m: Movilidad) => estadoDeMovilidad(m, s);
  };

  it('resuelve cada entrada, en el orden de los bloques, y reúne las zonas sin repetir', () => {
    const r = rutina('rut-calentamiento-general');
    const v = vistaDeRutina(r, catalogo, estadoCon([]));
    expect(v.faltantes).toEqual([]);
    expect(v.total).toBe(r.bloques.reduce((s, b) => s + b.movilidadIds.length, 0));
    expect(v.bloques.map((b) => b.categoria)).toEqual(r.bloques.map((b) => b.categoria));
    expect(v.bloques[0].items.map((i) => i.movilidad.id)).toEqual(r.bloques[0].movilidadIds);
    expect(new Set(v.zonas).size).toBe(v.zonas.length);
    expect(v.bloqueadas).toBe(0);
    expect(v.conPrecaucion).toBe(0);
    for (const b of v.bloques) for (const i of b.items) expect(i.estado.nivel).toBeNull();
  });

  it('una zona en rojo bloquea las entradas que la trabajan; en amarillo las deja con precaución', () => {
    const r = rutinas.find((x) => x.grupo === 'hombros' && x.cuando === MOMENTOS_PREHAB[1])!;
    const entradas = r.bloques.flatMap((b) => b.movilidadIds).map((id) => catalogo.get(id)!);
    const trabajanHombro = entradas.filter((m) => m.zonasQueTrabaja.includes('z-hombro')).length;
    expect(trabajanHombro).toBeGreaterThan(0);

    const rojo = vistaDeRutina(r, catalogo, estadoCon([reg('z-hombro', 8)]));
    expect(rojo.bloqueadas).toBeGreaterThanOrEqual(trabajanHombro);
    expect(rojo.conPrecaucion + rojo.bloqueadas).toBeLessThanOrEqual(rojo.total);

    const amarillo = vistaDeRutina(r, catalogo, estadoCon([reg('z-hombro', 5)]));
    expect(amarillo.bloqueadas).toBe(0);
    expect(amarillo.conPrecaucion).toBeGreaterThanOrEqual(trabajanHombro);
  });

  it('una entrada que ya no está en el catálogo se informa y no rompe la vista; un bloque que queda vacío se omite', () => {
    const r: RutinaPrehab = {
      ...rutina('rut-calentamiento-general'),
      bloques: [
        { categoria: 'calentamiento', movilidadIds: ['mov-cardio-suave', 'mov-borrada'] },
        { categoria: 'movilidad', movilidadIds: ['mov-borrada-2'] },
      ],
    };
    const v = vistaDeRutina(r, catalogo, estadoCon([]));
    expect(v.faltantes).toEqual(['mov-borrada', 'mov-borrada-2']);
    expect(v.total).toBe(1);
    expect(v.bloques).toHaveLength(1);
  });
});

describe('filtrarCatalogo', () => {
  it('sin filtros devuelve todo, con calentamiento primero y rehabilitación al final', () => {
    const todos = filtrarCatalogo(movilidades);
    expect(todos).toHaveLength(movilidades.length);
    const orden = todos.map((m) => CATEGORIAS_PREHAB.indexOf(categoriaDe(m)));
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
  });

  it('filtra por categoría, por zona y por texto sin distinguir tildes', () => {
    const rehab = filtrarCatalogo(movilidades, { categoria: 'rehabilitación' });
    expect(rehab.length).toBeGreaterThan(0);
    for (const m of rehab) expect(m.categoria).toBe('rehabilitación');

    const rodilla = filtrarCatalogo(movilidades, { zonaId: 'z-rodilla' });
    expect(rodilla.length).toBeGreaterThan(0);
    for (const m of rodilla) expect(m.zonasQueTrabaja).toContain('z-rodilla');

    const sinTilde = filtrarCatalogo(movilidades, { texto: 'activacion' });
    const conTilde = filtrarCatalogo(movilidades, { texto: 'activación' });
    expect(sinTilde.map((m) => m.id)).toEqual(conTilde.map((m) => m.id));

    const combinado = filtrarCatalogo(movilidades, { categoria: 'activación', zonaId: 'z-cadera' });
    for (const m of combinado) {
      expect(m.categoria).toBe('activación');
      expect(m.zonasQueTrabaja).toContain('z-cadera');
    }
  });

  it('un texto que no coincide con nada devuelve una lista vacía; los espacios solos no filtran', () => {
    expect(filtrarCatalogo(movilidades, { texto: 'zzzz-no-existe' })).toEqual([]);
    expect(filtrarCatalogo(movilidades, { texto: '   ' })).toHaveLength(movilidades.length);
  });

  it('las filas antiguas, sin categoría, se tratan como movilidad', () => {
    const vieja = { ...movilidades[0] } as Partial<Movilidad>;
    delete vieja.categoria;
    const r = filtrarCatalogo([vieja as Movilidad], { categoria: 'movilidad' });
    expect(r).toHaveLength(1);
    expect(filtrarCatalogo([vieja as Movilidad], { categoria: 'calentamiento' })).toEqual([]);
  });
});
