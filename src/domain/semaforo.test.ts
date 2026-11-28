import { describe, expect, it } from 'vitest';
import aristas from '../seed/aristas.json';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import reglasJson from '../seed/reglas.json';
import zonasJson from '../seed/zonas.json';
import { ACCIONES_SEMAFORO, SENALES_ALARMA } from './listas';
import type { Senal } from './listas';
import { ordenarPorSimilitud, masSimilares } from './similitud';
import { categoriaDe } from './prehab';
import {
  AVISO_PROFESIONAL, alertasDe, estadoDeEjercicio, evaluarZonas, leerReglaSemaforo, reglasDeSemaforo, sugerirMovilidad,
  sugerirSustitutos, validarReglasSemaforo, zonasEnAlerta, type EstadoZona,
} from './semaforo';
import type { Arista, Ejercicio, Molestia, Movilidad, Regla, Zona } from './types';

const reglas = reglasJson as unknown as Regla[];
const zonas = zonasJson as unknown as Zona[];
const catalogo = ejercicios as unknown as Ejercicio[];
const todasMovilidades = movilidades as unknown as Movilidad[];
const todasAristas = aristas as unknown as Arista[];

/** Un martes por la mañana, a mitad de semana. */
const AHORA = new Date('2026-12-02T15:00:00.000Z');
const DIA = 86_400_000;
let n = 0;

/** Un registro hecho hace `dias` días (a la misma hora de AHORA). */
function reg(zonaId: string, dias: number, intensidad: number, extra: Partial<Molestia> = {}): Molestia {
  return {
    id: `m${++n}`, fecha: new Date(AHORA.getTime() - dias * DIA).toISOString(), zonaId, lado: 'central', intensidad,
    cualidad: intensidad > 0 ? 'tensión' : null, momento: intensidad > 0 ? 'después' : null,
    empeoraCon: [], aliviaCon: [], sesionId: null, ejercicioId: null, senales: [], ...extra,
  };
}
const estados = (ms: Molestia[]) => evaluarZonas(zonas, ms, reglas, AHORA);
const estadoDe = (ms: Molestia[], zona: string): EstadoZona => estados(ms).get(zona)!.estado;
const ej = (id: string) => catalogo.find((e) => e.id === id)!;

describe('reglas del semáforo (datos)', () => {
  it('las reglas de la semilla están bien formadas y cubren cada señal de alarma', () => {
    expect(validarReglasSemaforo(reglas)).toEqual([]);
    expect(reglasDeSemaforo(reglas).length).toBeGreaterThanOrEqual(10);
    for (const s of SENALES_ALARMA) {
      expect(reglasDeSemaforo(reglas).some((r) => r.color === 'rojo' && r.condicion.tipo === 'registro' && r.condicion.senal === s), s).toBe(true);
    }
  });

  it('toda regla roja pide no recomendar ejercicios de la zona y consultar a un profesional', () => {
    for (const r of reglasDeSemaforo(reglas).filter((x) => x.color === 'rojo')) {
      expect(r.medidas, r.id).toContain('consultar a un profesional');
      expect(r.medidas, r.id).toContain('no recomendar ejercicios de la zona');
    }
  });

  it('cada regla trae explicación, trazabilidad y está en borrador (umbrales por validar)', () => {
    for (const r of reglas) {
      expect(r.explicacion.length, r.id).toBeGreaterThan(30);
      expect(r.estado, r.id).toBe('borrador');
      expect(r.generadoPorModelo, r.id).toBe(true);
    }
    for (const r of reglas.filter((x) => x.tipo === 'semáforo' && !('relacion' in x.condicion))) {
      expect(r.explicacion, r.id).toMatch(/pendiente de validación profesional/);
    }
  });

  it('una regla mal escrita se rechaza con el motivo, no se ignora', () => {
    const base = reglas.find((r) => r.id === 'sem-rojo-intensidad')!;
    const mal = (condicion: Record<string, unknown>, accion: Record<string, unknown> = base.accion) => leerReglaSemaforo({ ...base, condicion, accion }).errores.join(' | ');
    expect(mal({ intensidadMin: 7, ventanaDias: 7, colorFavorito: 'rojo' })).toMatch(/criterio desconocido/);
    expect(mal({ ventanaDias: 7 })).toMatch(/sin ningún criterio/);
    expect(mal({ intensidadMin: 7 })).toMatch(/ventanaDias/);
    expect(mal({ intensidadMin: 11, ventanaDias: 7 })).toMatch(/intensidadMin/);
    expect(mal({ intensidadMin: 8, intensidadMax: 3, ventanaDias: 7 })).toMatch(/mayor que/);
    expect(mal({ senal: 'me duele', ventanaDias: 7 })).toMatch(/lista cerrada/);
    expect(mal({ momentoEn: ['siempre'], ventanaDias: 7 })).toMatch(/momentoEn/);
    expect(mal({ tendencia: 'empeora', registros: 1, ventanaDias: 7 })).toMatch(/registros/);
    expect(mal({ tendencia: 'empeora', registros: 3, cualidad: 'ardor', ventanaDias: 7 })).toMatch(/no se combina/);
    expect(mal({ intensidadMin: 7, ventanaDias: 7 }, { color: 'rojo', medidas: ['continuar y registrar'] })).toMatch(/debe incluir/);
    expect(mal({ intensidadMin: 7, ventanaDias: 7 }, { color: 'morado', medidas: [] })).toMatch(/color/);
    expect(mal({ intensidadMin: 7, ventanaDias: 7 }, { color: 'rojo', medidas: ['curar'] })).toMatch(/medidas/);
    expect(() => reglasDeSemaforo([{ ...base, condicion: { ventanaDias: 7 } }])).toThrow(/Reglas del semáforo inválidas/);
  });

  it('quitar la regla de una señal de alarma deja un hueco que se detecta', () => {
    const sin = reglas.filter((r) => r.id !== 'sem-rojo-golpe');
    expect(validarReglasSemaforo(sin).join(' ')).toMatch(/golpe o lesión reciente/);
  });

  it('las medidas de todas las reglas salen de la lista cerrada', () => {
    for (const r of reglasDeSemaforo(reglas)) for (const m of r.medidas) expect(ACCIONES_SEMAFORO).toContain(m);
  });
});

describe('semáforo: casos de prueba de la especificación', () => {
  describe('rojo', () => {
    it.each(SENALES_ALARMA)('señal de alarma «%s» → rojo, sin ejercicios de la zona y con aviso de consultar', (senal) => {
      const r = estados([reg('z-lumbar', 1, 2, { senales: [senal as Senal] })]).get('z-lumbar')!;
      expect(r.estado).toBe('rojo');
      expect(r.medidas).toEqual(expect.arrayContaining(['no recomendar ejercicios de la zona', 'consultar a un profesional']));
      expect(r.consultarProfesional).toBe(true);
      expect(r.reglas[0].evidencias.join(' ')).toMatch(/hace 1 días|ayer/);
      expect(AVISO_PROFESIONAL).toMatch(/profesional/);
    });

    it('intensidad 7 o más → rojo, aunque sea baja la 6 (amarillo)', () => {
      expect(estadoDe([reg('z-rodilla', 0, 7)], 'z-rodilla')).toBe('rojo');
      expect(estadoDe([reg('z-rodilla', 0, 10)], 'z-rodilla')).toBe('rojo');
      expect(estadoDe([reg('z-rodilla', 0, 6)], 'z-rodilla')).toBe('amarillo');
    });

    it('empeoramiento en tres registros seguidos → rojo', () => {
      const sube = [reg('z-hombro', 4, 3), reg('z-hombro', 2, 4), reg('z-hombro', 0, 5)];
      const r = estados(sube).get('z-hombro')!;
      expect(r.estado).toBe('rojo');
      expect(r.reglas.map((x) => x.reglaId)).toContain('sem-rojo-empeora');
      expect(r.reglas.find((x) => x.reglaId === 'sem-rojo-empeora')!.evidencias[0]).toMatch(/3\/10.*→.*4\/10.*→.*5\/10/);
    });

    it('si no sube cada vez (se repite, baja o son solo dos) no es rojo', () => {
      expect(estadoDe([reg('z-hombro', 4, 3), reg('z-hombro', 2, 3), reg('z-hombro', 0, 5)], 'z-hombro')).toBe('amarillo');
      expect(estadoDe([reg('z-hombro', 4, 5), reg('z-hombro', 2, 4), reg('z-hombro', 0, 5)], 'z-hombro')).toBe('amarillo');
      expect(estadoDe([reg('z-hombro', 2, 3), reg('z-hombro', 0, 5)], 'z-hombro')).toBe('amarillo');
    });

    it('una subida pequeña (por debajo de 3/10) no cuenta como empeoramiento', () => {
      expect(estadoDe([reg('z-hombro', 4, 0), reg('z-hombro', 2, 1), reg('z-hombro', 0, 2)], 'z-hombro')).toBe('verde');
    });

    it('varios registros el mismo día cuentan como uno (el máximo del día) y cada lado va por separado', () => {
      const mismoDia = [reg('z-hombro', 4, 3), reg('z-hombro', 2, 4), reg('z-hombro', 2, 6), reg('z-hombro', 0, 5)];
      expect(estadoDe(mismoDia, 'z-hombro')).toBe('amarillo'); // 3 → 6 → 5: no sube cada día
      const alternando = [
        reg('z-hombro', 4, 3, { lado: 'izquierdo' }), reg('z-hombro', 2, 4, { lado: 'derecho' }), reg('z-hombro', 0, 5, { lado: 'izquierdo' }),
      ];
      expect(estadoDe(alternando, 'z-hombro')).toBe('amarillo');
    });
  });

  describe('amarillo', () => {
    it('intensidad 4 a 6 durante o después del ejercicio → amarillo con ajustes', () => {
      for (const i of [4, 5, 6]) {
        for (const momento of ['durante el ejercicio', 'después'] as const) {
          const r = estados([reg('z-rodilla', 1, i, { momento })]).get('z-rodilla')!;
          expect(r.estado, `${i} ${momento}`).toBe('amarillo');
          expect(r.medidas).toEqual(['regresar o sustituir el ejercicio', 'reducir carga o volumen', 'priorizar movilidad']);
          expect(r.consultarProfesional).toBe(false);
        }
      }
    });

    it('que no se asienta a la mañana siguiente → amarillo; si baja, no', () => {
      expect(estadoDe([reg('z-rodilla', 1, 2), reg('z-rodilla', 0, 3, { momento: 'a la mañana siguiente' })], 'z-rodilla')).toBe('amarillo');
      expect(estadoDe([reg('z-rodilla', 1, 2), reg('z-rodilla', 0, 2, { momento: 'a la mañana siguiente' })], 'z-rodilla')).toBe('verde');
      expect(estadoDe([reg('z-rodilla', 0, 1, { momento: 'a la mañana siguiente' })], 'z-rodilla')).toBe('verde');
    });

    it('hormigueo o entumecimiento, aunque sea leve y no se irradie → amarillo', () => {
      const r = estados([reg('z-codo', 0, 2, { cualidad: 'hormigueo o entumecimiento' })]).get('z-codo')!;
      expect(r.estado).toBe('amarillo');
      expect(r.reglas[0].reglaId).toBe('sem-amarillo-hormigueo');
    });
  });

  describe('verde', () => {
    it('intensidad 0 a 3 → verde y continuar', () => {
      for (const i of [0, 1, 2, 3]) {
        const r = estados([reg('z-rodilla', 0, i)]).get('z-rodilla')!;
        expect(r.estado, String(i)).toBe('verde');
        expect(r.medidas).toEqual(['continuar y registrar']);
        expect(r.consultarProfesional).toBe(false);
      }
    });
  });

  describe('sin registro no es sin molestia', () => {
    it('una zona sin registros no está en verde: está sin registro y lo dice', () => {
      const r = estados([]).get('z-rodilla')!;
      expect(r.estado).toBe('sin registro');
      expect(r.reglas).toEqual([]);
      expect(r.ultimoRegistro).toBeNull();
      expect(r.registros).toBe(0);
    });

    it('un 0 registrado sí es evidencia: verde', () => {
      const r = estados([reg('z-rodilla', 0, 0)]).get('z-rodilla')!;
      expect(r.estado).toBe('verde');
      expect(r.reglas[0].evidencias[0]).toMatch(/sin molestia/);
    });

    it('un registro antiguo ya no cuenta: sin registro reciente', () => {
      const r = estados([reg('z-rodilla', 10, 0)]).get('z-rodilla')!;
      expect(r.estado).toBe('sin registro');
      expect(r.ultimoRegistro).not.toBeNull();
    });

    it('lo que pasa en otra zona no cuenta para esta', () => {
      expect(estadoDe([reg('z-hombro', 0, 9)], 'z-rodilla')).toBe('sin registro');
    });
  });

  describe('ventanas de tiempo', () => {
    it('el amarillo cuenta 7 días; después deja de contar', () => {
      expect(estadoDe([reg('z-rodilla', 6, 5)], 'z-rodilla')).toBe('amarillo');
      expect(estadoDe([reg('z-rodilla', 8, 5)], 'z-rodilla')).toBe('sin registro');
    });

    it('una señal de alarma cuenta 14 días y la intensidad alta 7', () => {
      expect(estadoDe([reg('z-lumbar', 13, 2, { senales: ['golpe o lesión reciente'] })], 'z-lumbar')).toBe('rojo');
      expect(estadoDe([reg('z-lumbar', 15, 2, { senales: ['golpe o lesión reciente'] })], 'z-lumbar')).toBe('sin registro');
      expect(estadoDe([reg('z-lumbar', 6, 8)], 'z-lumbar')).toBe('rojo');
      expect(estadoDe([reg('z-lumbar', 8, 8)], 'z-lumbar')).toBe('sin registro');
    });

    it('gana el color más grave aunque lo último haya sido mejor, y la explicación dice hasta cuándo cuenta', () => {
      const r = estados([reg('z-lumbar', 2, 8), reg('z-lumbar', 0, 0)]).get('z-lumbar')!;
      expect(r.estado).toBe('rojo');
      expect(r.otras.map((x) => x.reglaId)).toContain('sem-verde-asienta');
      const vence = new Date(r.reglas[0].vence!).getTime();
      expect(vence).toBe(AHORA.getTime() - 2 * DIA + 7 * DIA);
    });
  });

  describe('zonas contenidas en otras (rótula en rodilla)', () => {
    it('una señal roja en la rótula pone la rodilla en amarillo (no en rojo) y lo marca como heredado', () => {
      const e = estados([reg('z-rotula', 0, 8)]);
      expect(e.get('z-rotula')!.estado).toBe('rojo');
      const rodilla = e.get('z-rodilla')!;
      expect(rodilla.estado).toBe('amarillo');
      expect(rodilla.propio).toBe('sin registro');
      expect(rodilla.heredado).toBe(true);
      expect(rodilla.reglas[0].reglaId).toBe('sem-hereda-contenida');
      expect(rodilla.reglas[0].evidencias[0]).toMatch(/rótula/i);
    });

    it('una señal roja en la rodilla pone en rojo a la rótula', () => {
      const e = estados([reg('z-rodilla', 0, 8)]);
      expect(e.get('z-rotula')!.estado).toBe('rojo');
      expect(e.get('z-rotula')!.heredado).toBe(true);
      expect(e.get('z-rotula')!.consultarProfesional).toBe(true);
    });

    it('el amarillo de la rodilla pasa a la rótula, pero el verde no', () => {
      expect(estados([reg('z-rodilla', 0, 5)]).get('z-rotula')!.estado).toBe('amarillo');
      expect(estados([reg('z-rodilla', 0, 0)]).get('z-rotula')!.estado).toBe('sin registro');
    });

    it('lo grave de una zona hija no pasa a su hermana', () => {
      const e = estados([reg('z-ingle', 0, 9)]);
      expect(e.get('z-cadera')!.estado).toBe('amarillo');
      expect(e.get('z-isquiotibial')!.estado).toBe('sin registro');
    });

    it('lo heredado de un hijo no baja a otros hijos de la zona', () => {
      // si la rótula (hija de la rodilla) está en rojo, la rodilla queda en amarillo pero no es motivo para marcar al resto
      const e = estados([reg('z-aquiles', 0, 9)]);
      expect(e.get('z-tobillo')!.estado).toBe('amarillo');
      expect(e.get('z-rodilla')!.estado).toBe('sin registro');
    });
  });
});

describe('ejercicios y zonas en alerta', () => {
  it('un ejercicio que carga una zona en rojo queda en rojo; en amarillo, con precaución; si no, nada', () => {
    const rojo = estados([reg('z-lumbar', 0, 8)]);
    expect(estadoDeEjercicio(ej('ej-peso-muerto-rumano'), rojo).nivel).toBe('rojo');
    expect(estadoDeEjercicio(ej('ej-prensa-trineo'), rojo).nivel).toBeNull();
    const amarillo = estados([reg('z-lumbar', 0, 5)]);
    expect(estadoDeEjercicio(ej('ej-peso-muerto-rumano'), amarillo).nivel).toBe('amarillo');
    expect(estadoDeEjercicio(ej('ej-peso-muerto-rumano'), amarillo).zonas[0].zonaId).toBe('z-lumbar');
  });

  it('las zonas en alerta salen de la más grave a la menos', () => {
    const lista = zonasEnAlerta(estados([reg('z-lumbar', 0, 5), reg('z-hombro', 0, 8), reg('z-codo', 0, 1)]));
    expect(lista.map((r) => [r.zonaId, r.estado])).toEqual([['z-hombro', 'rojo'], ['z-escapula', 'rojo'], ['z-lumbar', 'amarillo']]);
  });

  it('ninguna zona en rojo produce un ejercicio sugerido que la cargue (reemplazos ordenados y sustituciones)', () => {
    for (const zona of zonas) {
      const sem = estados([reg(zona.id, 0, 9)]);
      const alertas = alertasDe(sem);
      expect(sem.get(zona.id)!.estado).toBe('rojo');
      for (const base of catalogo) {
        const candidatos = ordenarPorSimilitud(base, catalogo, { alertas, zonas });
        for (const c of masSimilares(candidatos, 50)) {
          expect(estadoDeEjercicio(c.ejercicio, sem).nivel, `${base.id} → ${c.ejercicio.id} con ${zona.id} en rojo`).not.toBe('rojo');
        }
        // los bloqueados van al final de la lista, nunca entre los primeros
        const primerBloqueado = candidatos.findIndex((c) => c.bloqueado);
        if (primerBloqueado >= 0) expect(candidatos.slice(primerBloqueado).every((c) => c.bloqueado)).toBe(true);
        for (const s of sugerirSustitutos({ ejercicio: base, zonaId: zona.id, catalogo, zonas, molestias: [], semaforos: sem, reglas })) {
          expect(estadoDeEjercicio(s.ejercicio, sem).nivel, `${base.id} → ${s.ejercicio.id} con ${zona.id} en rojo`).not.toBe('rojo');
        }
      }
    }
  });

  it('los reemplazos que cargan una zona en amarillo bajan y llevan aviso', () => {
    const sem = estados([reg('z-rodilla', 0, 5)]);
    const base = ej('ej-sentadilla-goblet');
    const sin = ordenarPorSimilitud(base, catalogo, { zonas });
    const con = ordenarPorSimilitud(base, catalogo, { zonas, alertas: alertasDe(sem) });
    const antes = sin.find((c) => c.ejercicio.id === 'ej-sentadilla-barra')!;
    const despues = con.find((c) => c.ejercicio.id === 'ej-sentadilla-barra')!;
    expect(despues.puntaje).toBeLessThan(antes.puntaje);
    expect(despues.avisos.join(' ')).toMatch(/amarillo/);
    expect(despues.bloqueado).toBe(false);
    // uno que no carga la rodilla no cambia
    const puente = con.find((c) => c.ejercicio.id === 'ej-puente-gluteo')!;
    expect(puente.puntaje).toBe(sin.find((c) => c.ejercicio.id === 'ej-puente-gluteo')!.puntaje);
    expect(puente.avisos).toEqual([]);
  });
});

describe('sustitución ante una molestia amarilla', () => {
  const sem = estados([reg('z-rodilla', 0, 5, { ejercicioId: 'ej-sentadilla-bulgara' })]);
  const args = { ejercicio: ej('ej-sentadilla-bulgara'), zonaId: 'z-rodilla', catalogo, zonas, molestias: [] as Molestia[], semaforos: sem, reglas };

  it('propone como máximo tres, todos sustitutos o regresiones del ejercicio, y sin cargar la zona', () => {
    const r = sugerirSustitutos({ ...args, ejercicio: ej('ej-sentadilla-barra') });
    const permitidos = new Set([...ej('ej-sentadilla-barra').sustitutos, ...ej('ej-sentadilla-barra').regresion]);
    expect(r.length).toBeLessThanOrEqual(3);
    for (const s of r) {
      expect(permitidos.has(s.ejercicio.id), s.ejercicio.id).toBe(true);
      expect(s.ejercicio.zonasCargadas).not.toContain('z-rodilla');
      expect(s.razones.length).toBeGreaterThan(0);
    }
  });

  it('si ningún sustituto evita la zona, no inventa: devuelve vacío', () => {
    expect(sugerirSustitutos(args)).toEqual([]); // sus sustitutos y regresiones cargan todos la rodilla
  });

  it('un candidato que sí carga la zona entra solo con historial limpio (cinco registros sin pasar de 3/10)', () => {
    const limpios = Array.from({ length: 5 }, (_, i) => reg('z-rodilla', 10 + i, i % 2, { ejercicioId: 'ej-zancada-atras' }));
    const r = sugerirSustitutos({ ...args, molestias: limpios });
    expect(r.map((s) => s.ejercicio.id)).toContain('ej-zancada-atras');
    const limpio = r.find((s) => s.ejercicio.id === 'ej-zancada-atras')!;
    expect(limpio.limpio).toBe(true);
    expect(limpio.razones.join(' ')).toMatch(/historial limpio: 5 registros/);
    // con cuatro no basta; con uno de 4/10 tampoco
    expect(sugerirSustitutos({ ...args, molestias: limpios.slice(0, 4) }).map((s) => s.ejercicio.id)).not.toContain('ej-zancada-atras');
    const sucio = [...limpios.slice(0, 4), reg('z-rodilla', 12, 4, { ejercicioId: 'ej-zancada-atras' })];
    expect(sugerirSustitutos({ ...args, molestias: sucio }).map((s) => s.ejercicio.id)).not.toContain('ej-zancada-atras');
  });

  it('se ordenan por parecido de movimiento y se respeta lo excluido', () => {
    const r = sugerirSustitutos({ ...args, ejercicio: ej('ej-peso-muerto-rumano'), zonaId: 'z-lumbar', semaforos: estados([reg('z-lumbar', 0, 5)]) });
    for (let i = 1; i < r.length; i++) expect(r[i - 1].puntaje).toBeGreaterThanOrEqual(r[i].puntaje);
    const fuera = r.length ? r[0].ejercicio.id : '';
    expect(sugerirSustitutos({ ...args, ejercicio: ej('ej-peso-muerto-rumano'), zonaId: 'z-lumbar', semaforos: estados([reg('z-lumbar', 0, 5)]), excluir: [fuera] }).map((s) => s.ejercicio.id)).not.toContain(fuera);
  });
});

describe('movilidad ante una molestia', () => {
  it('propone movilizaciones de la zona o de sus contribuyentes de peso alto, tres como máximo, con su motivo', () => {
    const sem = estados([reg('z-rodilla', 0, 5)]);
    const r = sugerirMovilidad({ objetivos: ['z-rodilla'], movilidades: todasMovilidades, aristas: todasAristas, zonas, semaforos: sem, reglas });
    expect(r.length).toBeGreaterThan(0);
    expect(r.length).toBeLessThanOrEqual(3);
    for (const s of r) {
      expect(s.razones.length).toBeGreaterThan(0);
      // trabaja la rodilla o la cadera (contribuye a la rodilla con peso 0,7)
      expect(s.movilidad.zonasQueTrabaja.some((z) => ['z-rodilla', 'z-cadera', 'z-rotula'].includes(z)), s.movilidad.id).toBe(true);
    }
    // el tobillo contribuye a la rodilla solo con peso 0,5: no alcanza
    const soloTobillo = todasMovilidades.filter((m) => m.zonasQueTrabaja.every((z) => z === 'z-tobillo'));
    expect(sugerirMovilidad({ objetivos: ['z-rodilla'], movilidades: soloTobillo, aristas: todasAristas, zonas, semaforos: sem, reglas })).toEqual([]);
  });

  it('no propone ninguna que trabaje una zona en rojo', () => {
    const sem = estados([reg('z-rodilla', 0, 5), reg('z-cadera', 0, 9)]);
    const r = sugerirMovilidad({ objetivos: ['z-rodilla'], movilidades: todasMovilidades, aristas: todasAristas, zonas, semaforos: sem, reglas });
    for (const s of r) expect(s.movilidad.zonasQueTrabaja).not.toContain('z-cadera');
  });

  it('se puede limitar a ciertas categorías: con molestia no se propone calentamiento ni rehabilitación', () => {
    const sem = estados([reg('z-cadera', 0, 5)]);
    const todas = sugerirMovilidad({ objetivos: ['z-cadera'], movilidades: todasMovilidades, aristas: todasAristas, zonas, semaforos: sem, reglas, max: 50 });
    expect(new Set(todas.map((s) => categoriaDe(s.movilidad))).size).toBeGreaterThan(2);
    const suaves = sugerirMovilidad({
      objetivos: ['z-cadera'], movilidades: todasMovilidades, aristas: todasAristas, zonas, semaforos: sem, reglas, max: 50,
      categorias: ['movilidad', 'activación'],
    });
    expect(suaves.length).toBeGreaterThan(0);
    for (const s of suaves) expect(['movilidad', 'activación'], s.movilidad.id).toContain(categoriaDe(s.movilidad));
    // una fila antigua, sin categoría, cuenta como movilidad
    const vieja = { ...todasMovilidades.find((m) => m.zonasQueTrabaja.includes('z-cadera'))! } as Partial<Movilidad>;
    delete vieja.categoria;
    const r = sugerirMovilidad({
      objetivos: ['z-cadera'], movilidades: [vieja as Movilidad], aristas: todasAristas, zonas, semaforos: sem, reglas,
      categorias: ['movilidad'],
    });
    expect(r).toHaveLength(1);
  });

  it('el máximo es el de la regla y se puede pedir menos', () => {
    const sem = estados([reg('z-cadera', 0, 5)]);
    const todas = sugerirMovilidad({ objetivos: ['z-cadera'], movilidades: todasMovilidades, aristas: todasAristas, zonas, semaforos: sem, reglas, max: 10 });
    expect(todas.length).toBeGreaterThan(3);
    expect(sugerirMovilidad({ objetivos: ['z-cadera'], movilidades: todasMovilidades, aristas: todasAristas, zonas, semaforos: sem, reglas })).toHaveLength(3);
    expect(sugerirMovilidad({ objetivos: ['z-cadera'], movilidades: todasMovilidades, aristas: todasAristas, zonas, semaforos: sem, reglas, max: 1 })).toHaveLength(1);
  });
});

describe('explicación obligatoria', () => {
  it('todo resultado con color trae las reglas que lo causan, con datos, fuente, estado y hasta cuándo cuenta', () => {
    const casos: Molestia[][] = [
      [reg('z-lumbar', 1, 2, { senales: ['dolor nocturno o en reposo que aumenta'] })],
      [reg('z-rodilla', 0, 8)],
      [reg('z-hombro', 4, 3), reg('z-hombro', 2, 4), reg('z-hombro', 0, 5)],
      [reg('z-rodilla', 0, 5)],
      [reg('z-rodilla', 0, 1, { momento: 'a la mañana siguiente' })],
    ];
    for (const ms of casos) {
      for (const r of estados(ms).values()) {
        if (r.estado === 'sin registro') continue;
        expect(r.reglas.length, r.zonaId).toBeGreaterThan(0);
        for (const x of r.reglas) {
          expect(x.explicacion.length).toBeGreaterThan(30);
          expect(x.evidencias.length).toBeGreaterThan(0);
          expect(x.fuente).toBe('por completar');
          expect(x.estado).toBe('borrador');
          expect(x.color).toBe(r.estado);
        }
        expect(r.pendienteValidacion).toBe(true);
        expect(r.medidas.length).toBeGreaterThan(0);
        expect(r.consultarProfesional).toBe(r.estado === 'rojo');
      }
    }
  });

  it('toda salida roja incluye el aviso de consultar a un profesional', () => {
    for (const zona of zonas) {
      for (const ms of [[reg(zona.id, 0, 7)], [reg(zona.id, 0, 1, { senales: ['golpe o lesión reciente'] })]]) {
        const r = estados(ms).get(zona.id)!;
        expect(r.estado).toBe('rojo');
        expect(r.consultarProfesional, zona.id).toBe(true);
        expect(r.medidas).toContain('no recomendar ejercicios de la zona');
      }
    }
  });
});
