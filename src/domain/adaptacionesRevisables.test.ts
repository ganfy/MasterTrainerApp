import 'fake-indexeddb/auto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MasterTrainerDB } from '../db/db';
import { agregarEjercicio, agregarSerie, finalizarSesion, iniciarSesion, registrarMolestia, registrarSinMolestia } from '../db/repo';
import ejercicios from '../seed/ejercicios.json';
import { importarSemilla } from '../seed/importar';
import type { Remoto } from '../sync/remoto';
import { sincronizar } from '../sync/sync';
import { animacionAdaptada, ejecucionConAdaptacion, flexionRodilla } from './adaptacionAnimada';
import {
  CONDICIONES, ajusteAnimacionDe, condicionDe, familiaDe, notaDe,
  type AjusteAnimacion, type Condicion, type CondicionId,
} from './adaptaciones';
import { ejecucionDe, type Ejecucion } from './ejecucion';
import { GRUPOS_ENFOQUE } from './enfoques';
import { LARGO } from './figura';
import type { Ejercicio } from './types';

const EJ = ejercicios as unknown as Ejercicio[];
const ej = (id: string) => EJ.find((e) => e.id === id)!;
const cond = (id: CondicionId) => condicionDe(id)!;
const base = (id: string) => ejecucionDe(ej(id))!;

/** Copia de la condición con otro ajuste para ese ejercicio (el catálogo real no se toca). */
const conAjuste = (c: Condicion, e: Ejercicio, ajuste: AjusteAnimacion): Condicion =>
  ({ ...c, animacion: { [familiaDe(e)]: ajuste }, animacionPorEjercicio: { [e.id]: ajuste } });

/** Suma de diferencias absolutas entre dos poses (o partes de ellas): 0 = idénticas, mayor = más lejos. */
function distancia(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b);
  if (Array.isArray(a) && Array.isArray(b)) return a.reduce<number>((s, v, i) => s + distancia(v, b[i]), 0);
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    return Object.keys(a).reduce((s, k) => s + distancia((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]), 0);
  }
  return 0;
}

const maxFlexion = (e: Ejecucion) => Math.max(...e.poses.map(flexionRodilla));

// ---------- Ajustes con flexión o recorrido, tal como están hoy en el catálogo ----------

interface Caso { c: Condicion; e: Ejercicio; ajuste: AjusteAnimacion; b: Ejecucion }
const CASOS: Caso[] = EJ.flatMap((e) => {
  const b = ejecucionDe(e);
  if (!b) return [];
  return CONDICIONES.flatMap((c) => {
    const ajuste = ajusteAnimacionDe(c, e);
    return ajuste && (ajuste.flexion || ajuste.recorrido) ? [{ c, e, ajuste, b }] : [];
  });
}).filter(({ c, e, b }) => { const a = animacionAdaptada(b, c, e); return !!a && distancia(a.poses, b.poses) > 1e-9; });

const PASOS = 4;
/** El ajuste relajado `i` de `PASOS` pasos: el último es el límite neutro (no limita nada). */
function relajado(a: AjusteAnimacion, i: number): AjusteAnimacion {
  const t = i / PASOS;
  const r: AjusteAnimacion = {};
  if (a.flexion) r.flexion = i === PASOS ? [0, 180] : [a.flexion[0] * (1 - t), a.flexion[1] + (180 - a.flexion[1]) * t];
  if (a.recorrido) r.recorrido = { extremo: a.recorrido.extremo, k: i === PASOS ? 1 : a.recorrido.k + (1 - a.recorrido.k) * t };
  if (a.caderaAtras) r.caderaAtras = a.caderaAtras * (1 - t);
  if (a.inclina) r.inclina = a.inclina * (1 - t);
  return r;
}

// ---------- Fuentes (para vigilar que los umbrales no se escriban a mano) ----------

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
function fuentes(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === 'seed' ? [] : fuentes(p);
    return /\.(ts|tsx)$/.test(n) && !/\.test\./.test(n) ? [p] : [];
  });
}
/** Código sin comentarios ni textos entre comillas (lo que queda son los números y nombres del programa). */
const soloCodigo = (s: string) => s
  .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
  .replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g, '""');
const leer = (p: string) => soloCodigo(readFileSync(p, 'utf8'));

describe('Las adaptaciones son provisionales y revisables', () => {
  // 1. Superables
  // Propiedad: relajar un ajuste de flexión o recorrido paso a paso acerca la animación a la base, sin saltos hacia atrás.
  // Importa porque la persona mejora: el tope de hoy (rodilla ≤ 60°, recorrido al 75 %) debe poder ampliarse hasta no limitar nada.
  // Si falla: revisa `limitarFlexion` y `aplicar` (adaptacionAnimada.ts): el límite neutro no debe dejar rastro, y relajar nunca debe alejar.
  it('1. Superables: al relajar la flexión o el recorrido la animación se acerca a la base y, al llegar, es idéntica', () => {
    expect(CASOS.length).toBeGreaterThan(10);
    for (const { c, e, ajuste, b } of CASOS) {
      const id = `${c.id} / ${e.id}`;
      const pasos = Array.from({ length: PASOS + 1 }, (_, i) => {
        const a = relajado(ajuste, i);
        return { a, e: ejecucionConAdaptacion(b, conAjuste(c, e, a), e) };
      });
      const d = pasos.map((p) => distancia(p.e.poses, b.poses));
      expect(d[0], `${id}: el ajuste de partida debe cambiar el dibujo`).toBeGreaterThan(0);
      for (let i = 1; i < d.length; i++) expect(d[i], `${id}: el paso ${i} no debe alejarse de la base`).toBeLessThanOrEqual(d[i - 1] + 1e-6);
      if (ajuste.flexion) {
        const f = pasos.map((p) => maxFlexion(p.e));
        for (let i = 1; i < f.length; i++) expect(f[i], `${id}: flexión máxima, paso ${i}`).toBeGreaterThanOrEqual(f[i - 1] - 1e-6);
        pasos.forEach((p, i) => { if (p.a.flexion![1] < 180) expect(f[i], `${id}: tope del paso ${i}`).toBeLessThanOrEqual(p.a.flexion![1] + 0.5); });
      }
      expect(pasos[PASOS].e, `${id}: al llegar a la base`).toEqual(b);
    }
  });

  it('1b. Superables: el recorrido real de la lista (condromalacia 0–60°, pata de ganso ≤80°, lumbar 75 %, hombro 80 % y 85 %) está cubierto', () => {
    const cubre = (id: CondicionId, f: (a: AjusteAnimacion) => boolean) => expect(CASOS.some((x) => x.c.id === id && f(x.ajuste)), id).toBe(true);
    cubre('condromalacia', (a) => a.flexion?.[1] === 60);
    cubre('pata-de-ganso', (a) => a.flexion?.[1] === 80);
    cubre('lumbar', (a) => a.recorrido?.k === 0.75);
    cubre('hombro', (a) => a.recorrido?.k === 0.8);
    cubre('hombro', (a) => a.recorrido?.k === 0.85);
  });

  // 2. Reversibles
  // Propiedad: aplicar adaptaciones no modifica la animación base (ni al aplicarlas, ni en cualquier orden), y sin ellas queda la base.
  // Importa porque la persona puede desmarcar una condición cuando ya no le aplica: lo que ve debe ser exactamente lo de antes.
  // Si falla: alguna función de adaptacionAnimada.ts muta su entrada (usa copias, no asignaciones) o `ejecucionDe` devuelve algo compartido modificado.
  it('2. Reversibles: tras aplicar cualquier condición a cualquier ejercicio, la base sigue idéntica', () => {
    let aplicadas = 0;
    for (const e of EJ) {
      const b = ejecucionDe(e);
      if (!b) continue;
      const antes = structuredClone(b);
      for (const c of [...CONDICIONES, ...[...CONDICIONES].reverse()]) {
        const a = animacionAdaptada(b, c, e);
        if (a) aplicadas++;
        expect(b, `${e.id} tras ${c.id}`).toEqual(antes);
        expect(ejecucionDe(e), `${e.id} tras ${c.id} (otra lectura)`).toEqual(antes);
      }
    }
    expect(aplicadas).toBeGreaterThan(50);
  });

  it('2b. Reversibles: una condición que no cambia nada visible devuelve la base tal cual y animacionAdaptada es null', () => {
    const sin = CONDICIONES.map((c) => ({ ...c, animacion: undefined, animacionPorEjercicio: undefined }));
    for (const e of EJ) {
      const b = ejecucionDe(e);
      for (const c of sin) {
        expect(ejecucionConAdaptacion(b!, c, e) === b || !b, `${e.id}/${c.id}`).toBe(true);
        expect(animacionAdaptada(b, c, e), `${e.id}/${c.id}`).toBeNull();
      }
    }
    expect(animacionAdaptada(null, cond('condromalacia'), ej('ej-prensa-piernas'))).toBeNull();
  });

  // 3. Son datos, no código
  // Propiedad: cambiar un valor del catálogo (flexion, recorrido, cuna, caderaAtras) cambia lo que se dibuja, y quitarlo quita el efecto.
  // Importa porque revisar una adaptación debe ser editar un dato, no reescribir lógica ni tocar la interfaz.
  // Si falla: algún valor está fijado en el código en vez de leerse del ajuste; muévelo al catálogo (adaptaciones.ts).
  it('3. Son datos: otro valor en el catálogo cambia el dibujo, y sin ajuste no hay efecto', () => {
    const prensa = ej('ej-prensa-piernas');
    // Topes por encima de la pose menos flexionada de la prensa (≈43°): por debajo se ignoran (ver el it.todo de abajo).
    const topes = [50, 60, 75].map((m) => maxFlexion(ejecucionConAdaptacion(base(prensa.id), conAjuste(cond('condromalacia'), prensa, { flexion: [0, m] }), prensa)));
    expect(topes[0]).toBeLessThan(topes[1] - 5);
    expect(topes[1]).toBeLessThan(topes[2] - 5);
    topes.forEach((t, i) => expect(t).toBeLessThanOrEqual([50, 60, 75][i] + 0.5));

    const rdl = ej('ej-peso-muerto-rumano');
    const b = base(rdl.id);
    const T = (k: number) => ejecucionConAdaptacion(b, conAjuste(cond('lumbar'), rdl, { recorrido: { extremo: 1, k } }), rdl).poses[1].T;
    expect(T(0.5)).not.toBeCloseTo(T(0.75), 3);
    expect(T(0.5)).toBeCloseTo(b.poses[0].T + (b.poses[1].T - b.poses[0].T) * 0.5, 6);

    const goblet = ej('ej-sentadilla-goblet');
    const bg = base(goblet.id);
    const cuna = (cm: number) => ejecucionConAdaptacion(bg, conAjuste(cond('tobillo-rigido'), goblet, { cuna: cm }), goblet);
    expect(cuna(3).poses[0].P1.a![1] - cuna(1.5).poses[0].P1.a![1]).toBeCloseTo(1.5, 6);
    expect(cuna(3).props!.some((p) => p.t === 'banco' && p.h === 3)).toBe(true);

    const bul = ej('ej-sentadilla-bulgara');
    const bb = base(bul.id);
    const atras = (k: number) => ejecucionConAdaptacion(bb, conAjuste(cond('condromalacia'), bul, { caderaAtras: k }), bul).poses[1].h![0];
    expect(atras(0.2) - atras(0.13)).toBeCloseTo(-0.07 * LARGO.muslo, 6);

    const vacia = { ...cond('condromalacia'), animacion: undefined, animacionPorEjercicio: undefined };
    expect(animacionAdaptada(base(prensa.id), vacia, prensa)).toBeNull();
  });

  // 3b. Nada de umbrales de adaptación escritos a mano fuera del catálogo
  // Propiedad: los archivos que usan las adaptaciones no contienen 60, 75, 80, 85, 0.13, 0.75, 0.8, 0.85 ni 1.5 como número de código.
  // Importa porque un umbral duplicado en la interfaz sobrevive a una revisión del catálogo y contradice el dato revisado.
  // Si falla: el número que señala el mensaje debe leerse de `AjusteAnimacion` en el catálogo; si no es un umbral, justifícalo aquí.
  it('3b. Son datos: fuera del catálogo no hay umbrales de adaptación como números de código', () => {
    const SOSPECHOSOS = new Set(['60', '75', '80', '85', '0.13', '0.75', '0.8', '0.85', '1.5']);
    const usan = fuentes(RAIZ).filter((p) => /from '(\.\.?\/)+(domain\/)?(adaptaciones|adaptacionAnimada)'/.test(readFileSync(p, 'utf8')));
    const nombres = usan.map((p) => relative(RAIZ, p));
    expect(nombres).toEqual(expect.arrayContaining(['domain/adaptacionAnimada.ts', 'ui/Adaptaciones.tsx', 'ui/ConAdaptacion.tsx']));
    // enfoques.ts mezcla poses de dibujo (p. ej. [-28, 92, 80]) con colocaciones; solo declara `efectos`, y eso se vigila abajo.
    for (const p of usan.filter((f) => !/domain[\\/](adaptaciones|enfoques)\.ts$/.test(f))) {
      const numeros = leer(p).match(/(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g) ?? [];
      expect(numeros.filter((n) => SOSPECHOSOS.has(n)), relative(RAIZ, p)).toEqual([]);
    }
    // Ningún otro archivo da un valor a los parámetros de adaptación.
    const asignaciones = /\b(flexion|recorrido|caderaAtras|inclina|cuna)\s*:\s*[[{\d.-]/;
    for (const p of fuentes(RAIZ).filter((f) => !/domain[\\/]adaptaciones\.ts$/.test(f))) {
      expect(asignaciones.test(leer(p)), `${relative(RAIZ, p)} da valores a un ajuste de adaptación`).toBe(false);
    }
  });

  // 4. Combinables sin pisarse
  // Propiedad: con varias condiciones marcadas cada una genera su propia animación, y calcular una no altera las demás ni la base.
  // Importa porque la persona puede tener a la vez, por ejemplo, condromalacia y valgo, y cada pauta debe poder revisarse por separado.
  // Si falla: una adaptación comparte estado con otra (objeto reutilizado o mutado); haz que `aplicar` copie lo que cambia.
  it('4. Combinables: con varias condiciones marcadas, cada animación es la suya y no depende de las otras', () => {
    let ejerciciosConVarias = 0;
    for (const e of EJ) {
      const b = ejecucionDe(e);
      if (!b) continue;
      const solas = new Map(CONDICIONES.map((c) => [c.id, animacionAdaptada(b, c, e)] as const).filter((x): x is [CondicionId, Ejecucion] => !!x[1]));
      if (solas.size < 2) continue;
      ejerciciosConVarias++;
      const antes = structuredClone(b);
      const copiaSolas = structuredClone([...solas.values()]);
      const orden = (marcadas: Condicion[]) => marcadas.map((c) => [c.id, animacionAdaptada(b, c, e)] as const);
      for (const marcadas of [CONDICIONES, [...CONDICIONES].reverse()]) {
        for (const [id, a] of orden(marcadas)) expect(a, `${e.id}/${id}`).toEqual(solas.get(id) ?? null);
      }
      expect([...solas.values()], `${e.id}: las animaciones ya calculadas no cambian`).toEqual(copiaSolas);
      expect(b, `${e.id}: la base no cambia`).toEqual(antes);
      const lista = [...solas.entries()];
      for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
        expect(lista[i][1], `${e.id}: ${lista[i][0]} y ${lista[j][0]} no son la misma animación`).not.toEqual(lista[j][1]);
      }
    }
    expect(ejerciciosConVarias).toBeGreaterThan(5);
  });

  // 3c. Un tope más estricto nunca dibuja más recorrido (pendiente: hoy no se cumple)
  // Propiedad: bajar el tope de flexión de una adaptación nunca debe dibujar MÁS recorrido que un tope más alto.
  // Importa porque al reevaluar se puede ajustar en cualquier dirección: endurecer una pauta no puede, en silencio, quitarla.
  // Si falla: en `acercar`/`limitarFlexion`, un tope por debajo de la pose menos flexionada debe llevar ambas poses al tope, no ignorarlo.
  it.todo('3c. Un tope de flexión más estricto que la pose menos flexionada (p. ej. [0,40] en la prensa, que empieza en ≈43°) hoy se IGNORA y dibuja el recorrido completo (104°): debe dibujar como mucho lo que dibuja un tope más alto');

  // 5. Valores provisionales fijados a propósito
  // Propiedad: los valores clínicos de hoy (topes de flexión, porcentajes de recorrido, cuña) están fijados en una tabla.
  // Importa porque son un primer borrador generado por un modelo: cambiarlos debe ser una decisión consciente, con criterio profesional.
  // Si falla: no «arregles» el test; reevalúa con criterio profesional y actualiza esta tabla, el catálogo y los textos que repiten el valor.
  const PRENSAS = ['ej-prensa-piernas', 'ej-prensa-trineo', 'ej-prensa-unilateral'];
  const EXTENSIONES = ['ej-extension-cuadriceps', 'ej-extension-cuadriceps-unilateral'];
  const TABLA: Array<[string, () => unknown, unknown]> = [
    ['condromalacia · rodilla · flexión', () => cond('condromalacia').animacion!.rodilla!.flexion, [0, 60]],
    ['condromalacia · rodilla · cadera atrás', () => cond('condromalacia').animacion!.rodilla!.caderaAtras, 0.13],
    ['condromalacia · rodilla · inclinación', () => cond('condromalacia').animacion!.rodilla!.inclina, 8],
    ...PRENSAS.map((id): [string, () => unknown, unknown] => [`condromalacia · ${id} · flexión`, () => cond('condromalacia').animacionPorEjercicio![id]!.flexion, [0, 60]]),
    ...EXTENSIONES.map((id): [string, () => unknown, unknown] => [`condromalacia · ${id} · flexión`, () => cond('condromalacia').animacionPorEjercicio![id]!.flexion, [45, 90]]),
    ['pata de ganso · rodilla · flexión', () => cond('pata-de-ganso').animacion!.rodilla!.flexion, [0, 80]],
    ['lumbar · bisagra · recorrido', () => cond('lumbar').animacion!.bisagra!.recorrido, { extremo: 1, k: 0.75 }],
    ['hombro · empuje · recorrido', () => cond('hombro').animacion!.empuje!.recorrido, { extremo: 0, k: 0.8 }],
    ['hombro · empuje vertical · recorrido', () => cond('hombro').animacion!['empuje-vertical']!.recorrido, { extremo: 1, k: 0.85 }],
    ['tobillo rígido · rodilla · cuña (cm)', () => cond('tobillo-rigido').animacion!.rodilla!.cuna, 1.5],
  ];
  it.each(TABLA)('5. Valor provisional: %s', (nombre, valor, esperado) => {
    expect(valor(), `Valor provisional cambiado: reevalúa con criterio profesional y actualiza este test, el catálogo y los textos (${nombre})`).toEqual(esperado);
  });

  it('5b. Todas las condiciones siguen en borrador, generadas por modelo y con la fuente por completar', () => {
    expect(CONDICIONES.map((c) => c.id).sort()).toEqual(
      ['condromalacia', 'discinesia-escapular', 'hiperlaxitud', 'hombro', 'ligamento-medial', 'lumbar', 'pata-de-ganso', 'pie-plano', 'tobillo-rigido', 'valgo'],
    );
    for (const c of CONDICIONES) {
      expect(c.estado, c.id).toBe('borrador');
      expect(c.generadoPorModelo, c.id).toBe(true);
      expect(c.fuente, c.id).toBe('por completar');
      expect(c.revisadoPor, c.id).toBeNull();
    }
  });

  // 5c. Las colocaciones no fijan valores propios
  // Propiedad: las colocaciones solo declaran efectos y notas; los números de la adaptación viven en la condición, no en cada colocación.
  // Importa porque un valor repetido en cada colocación no se revisa de una sola vez.
  // Si falla: mueve el valor al catálogo de la condición (`porEfecto`/`animacion`) y deja en la colocación solo el efecto.
  it('5c. Las colocaciones declaran efectos, no ajustes numéricos', () => {
    for (const g of GRUPOS_ENFOQUE) for (const e of g.enfoques) {
      for (const clave of ['flexion', 'recorrido', 'caderaAtras', 'inclina', 'cuna', 'animacion']) expect(clave in e, `${g.id}/${e.id}`).toBe(false);
      for (const id of Object.keys(e.condiciones ?? {})) expect(condicionDe(id as CondicionId), `${g.id}/${e.id}: ${id}`).toBeDefined();
    }
    // Una condición «desmarcada» no deja nota: sin su id no hay nota, con él sí, y siempre sale de los datos.
    const prensa = GRUPOS_ENFOQUE.find((g) => g.ejercicioIds.includes('ej-prensa-piernas'))!;
    expect(prensa.enfoques.some((e) => notaDe(e, 'condromalacia'))).toBe(true);
  });

  // 7. Privacidad
  // Propiedad: las condiciones marcadas (`mt.condiciones`) y las preferencias de enfoque se quedan en el dispositivo; no viajan a la nube.
  // Importa porque son datos de salud: la nube solo recibe lo que la persona registra a propósito (sesiones, series, molestias…).
  // Si falla: alguien añadió esas preferencias a una tabla sincronizada o al código de `src/sync/`; quítalas de ahí.
  describe('7. Privacidad', () => {
    const memoria = new Map<string, string>();
    beforeEach(() => {
      memoria.clear();
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => memoria.get(k) ?? null, setItem: (k: string, v: string) => void memoria.set(k, v),
        removeItem: (k: string) => void memoria.delete(k), clear: () => memoria.clear(),
      });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('el código de src/sync/ no lee las preferencias del dispositivo', () => {
      const sync = fuentes(join(RAIZ, 'sync'));
      expect(sync.length).toBeGreaterThan(3);
      for (const p of sync) {
        const t = readFileSync(p, 'utf8');
        expect(/localStorage|sessionStorage|usePreferencia|mt\.condiciones|mt\.enfoque|mt\.pestana/.test(t), relative(RAIZ, p)).toBe(false);
      }
    });

    it('ninguna tabla sincronizada tiene columnas de condiciones marcadas ni de enfoque elegido', async () => {
      const { TABLAS_DATOS, TABLAS_CATALOGO } = await import('../sync/mapa');
      const db = new MasterTrainerDB('test-privacidad-esquema');
      const columnas = (nombre: string) => db.table(nombre).schema.indexes.map((i) => i.name).concat(db.table(nombre).schema.primKey.name);
      for (const t of [...TABLAS_DATOS, ...TABLAS_CATALOGO]) {
        expect(columnas(t.local).filter((c) => /enfoque|adapta|^condiciones$/i.test(c)), t.local).toEqual([]);
      }
      const migraciones = readdirSync(join(RAIZ, '..', 'supabase', 'migrations')).filter((n) => n.endsWith('.sql'));
      for (const n of migraciones) {
        expect(/mt\.condiciones|mt\.enfoque|condiciones_marcadas|enfoque_elegido/.test(readFileSync(join(RAIZ, '..', 'supabase', 'migrations', n), 'utf8')), n).toBe(false);
      }
    });

    it('al sincronizar con condiciones y enfoque elegidos, nada de eso sale en lo que se sube', async () => {
      const SENTINELA = 'enfoque-privado-7f3a91';
      memoria.set('mt.condiciones', JSON.stringify(['condromalacia', 'lumbar', 'hombro']));
      memoria.set('mt.enfoque.prensa.ej-prensa-piernas', JSON.stringify(SENTINELA));
      memoria.set('mt.pestana-ejercicio', JSON.stringify('adapta'));

      const subido: Array<{ tabla: string; filas: Record<string, unknown>[] }> = [];
      const remoto: Remoto = {
        async upsert(tabla, filas) { subido.push({ tabla, filas }); },
        async marcarBorradas() { /* nada */ },
        async traer() { return []; },
        async borrarDatosDeLaUsuaria() { /* nada */ },
      };
      const db = new MasterTrainerDB('test-privacidad-subida');
      await importarSemilla(db);
      const s = await iniciarSesion(db, new Date('2026-11-27T10:00:00'));
      await agregarEjercicio(db, s.id, 'ej-prensa-piernas');
      await agregarSerie(db, { sesionId: s.id, ejercicioId: 'ej-prensa-piernas', lado: 'ambos', repeticiones: 10, carga: 80, rpe: 7 });
      await registrarMolestia(db, { zonaId: 'z-rodilla', lado: 'derecho', intensidad: 2, cualidad: 'punzada', momento: 'después', sesionId: s.id, ejercicioId: 'ej-prensa-piernas' });
      await registrarSinMolestia(db, s.id, 'ej-prensa-piernas');
      await finalizarSesion(db, s.id, 7, new Date('2026-11-27T10:50:00'));
      await sincronizar(db, remoto);

      expect(subido.length).toBeGreaterThan(2);
      const texto = JSON.stringify(subido);
      for (const c of CONDICIONES) expect(texto.includes(c.id), `la condición «${c.id}» salió en un payload`).toBe(false);
      expect(texto.includes(SENTINELA), 'el enfoque elegido salió en un payload').toBe(false);
      expect(texto).not.toMatch(/mt\.condiciones|mt\.enfoque/);
      for (const { tabla, filas } of subido) for (const f of filas) {
        expect(Object.keys(f).filter((k) => /enfoque|adapta|^condiciones$/i.test(k)), tabla).toEqual([]);
      }
    });
  });

  // 8. Señal de reevaluación
  // Propiedad: cuando una zona lleva tiempo en verde, la app puede sugerir reevaluar la adaptación de las condiciones de esa zona.
  // Importa porque «superable» solo sirve si la persona recibe la pista de cuándo probar a relajar, sin que la app decida por ella.
  // Si falla (al implementarlo): la sugerencia debe salir de los registros de molestias, sin reglas clínicas nuevas, y sin cambiar la adaptación sola.
  it.todo('8a. Existe una señal por zona que diga «lleva N días en verde» (hoy el semáforo solo da el color de la última ventana de 7 días, sin duración)');
  it.todo('8b. Cada condición del catálogo declara a qué zona(s) del catálogo corresponde (p. ej. condromalacia → z-rodilla/z-rotula); hoy `Condicion` no tiene ese dato');
  it.todo('8c. Si la zona de una condición marcada lleva el tiempo que fije la regla en verde, se muestra «Podrías reevaluar esta adaptación» (nunca se relaja sola)');
  it.todo('8d. Una zona en amarillo o rojo, o sin registro, no genera la sugerencia de reevaluar');
});
