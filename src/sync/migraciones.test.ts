import { describe, expect, it } from 'vitest';
import sql001 from '../../supabase/migrations/001_esquema_inicial.sql?raw';
import sql002 from '../../supabase/migrations/002_rutina_semanal.sql?raw';
import sql003 from '../../supabase/migrations/003_reemplazos_por_dia.sql?raw';
import sql008 from '../../supabase/migrations/008_orden_del_dia.sql?raw';
import sql004 from '../../supabase/migrations/004_semaforo_y_prehab.sql?raw';
import sql009 from '../../supabase/migrations/009_tests_criterios.sql?raw';
import sql010 from '../../supabase/migrations/010_semilla_catalogo_v4.sql?raw';
import sql019 from '../../supabase/migrations/019_molestias_fuera_y_contexto.sql?raw';
import sql020 from '../../supabase/migrations/020_dolor_sordo_y_doms.sql?raw';
import ejercicios from '../seed/ejercicios.json';
import movilidades from '../seed/movilidades.json';
import rutinasPrehab from '../seed/rutinasPrehab.json';
import reglas from '../seed/reglas.json';
import aristas from '../seed/aristas.json';
import tests from '../seed/tests.json';
import {
  ACCIONES_SEMAFORO, APLICA_A, CATEGORIAS_PREHAB, CONFIANZAS, CUALIDADES, ESTADOS, ESTADOS_HIPOTESIS, GRUPOS_DOMS, GRUPOS_PREHAB,
  LADOS, LADOS_SERIE, MEDIDAS, MOMENTOS, MOMENTOS_PREHAB, ORIGEN_DATO, ORIGENES, PATRONES, SENALES_ALARMA,
  TIPOS_ARISTA, TIPOS_CARGA, TIPOS_CONSIDERACION, TIPOS_CRITERIO, TIPOS_REGLA, UNIDADES_TEST,
} from '../domain/listas';
import { validarCriterios } from '../domain/tests';

// Las listas cerradas viven en dos sitios: src/domain/listas.ts (la app) y los CHECK de las migraciones (la nube).
// Si se desalinean, la nube rechaza filas que la app considera válidas y la sincronización se atasca sin avisar.
// Estas pruebas fallan en cuanto cambia una sola de las dos.

const SQL = [sql001, sql002, sql003, sql004, sql019, sql020].join('\n');

const textos = (trozo: string) => [...trozo.matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1].replace(/''/g, "'"));
const orden = (xs: readonly string[]) => [...xs].sort();

/** Todas las listas «columna in ('a','b',…)» del SQL, con sus valores ordenados. */
function listasIn(sql: string, columna: string): string[][] {
  return [...sql.matchAll(new RegExp(`\\b${columna}\\s+in\\s*\\(([^)]*)\\)`, 'g'))].map((m) => orden(textos(m[1])));
}

function esperaLista(columna: string, esperada: readonly string[], sql: string = SQL) {
  const encontradas = listasIn(sql, columna);
  expect(encontradas, `no hay un CHECK de «${columna}» con ${JSON.stringify(orden(esperada))}`).toContainEqual(orden(esperada));
}

describe('migraciones: los CHECK coinciden con las listas cerradas de la app', () => {
  it('ejercicios: patrón, tipo de carga y unidad de medida', () => {
    esperaLista('patron', PATRONES);
    esperaLista('tipo_carga', TIPOS_CARGA);
    esperaLista('medida', MEDIDAS);
  });

  it('molestias: lado, cualidad, momento y señales de alarma', () => {
    esperaLista('lado', LADOS);
    esperaLista('lado', LADOS_SERIE);
    esperaLista('cualidad', CUALIDADES, sql020);
    esperaLista('grupo', GRUPOS_DOMS, sql020);
    esperaLista('momento', MOMENTOS, sql019);
    const senales = [...sql004.matchAll(/senales\s*<@\s*array\[([^\]]*)\]/g)].map((m) => orden(textos(m[1])));
    expect(senales).toEqual([orden(SENALES_ALARMA)]);
  });

  it('prehab: categoría de cada entrada, grupo y momento de cada rutina', () => {
    esperaLista('categoria', CATEGORIAS_PREHAB, sql004);
    esperaLista('grupo', GRUPOS_PREHAB, sql004);
    esperaLista('cuando', MOMENTOS_PREHAB, sql004);
  });

  it('trazabilidad y reglas del semáforo', () => {
    esperaLista('origen', ORIGENES);
    esperaLista('estado', ESTADOS);
    esperaLista('estado', ESTADOS_HIPOTESIS);
    esperaLista('confianza', CONFIANZAS);
    esperaLista('aplica_a', APLICA_A);
    esperaLista('tipo', TIPOS_REGLA);
    esperaLista('tipo', TIPOS_ARISTA);
    esperaLista('origen_dato', ORIGEN_DATO);
  });

  it('las acciones del semáforo de las reglas son de la lista cerrada', () => {
    for (const r of reglas) {
      const medidas = ((r.accion as { medidas?: string[] }).medidas ?? []);
      for (const m of medidas) expect(ACCIONES_SEMAFORO as readonly string[], `${r.id}: «${m}»`).toContain(m);
    }
  });
});

describe('migraciones: seguridad', () => {
  it('toda tabla creada tiene la seguridad por filas (RLS) activada', () => {
    const creadas = [...SQL.matchAll(/create table (?:if not exists )?public\.(\w+)/g)].map((m) => m[1]);
    expect(creadas.length).toBeGreaterThanOrEqual(13);
    for (const t of creadas) {
      expect(SQL, `${t} sin RLS`).toMatch(new RegExp(`alter table public\\.${t} enable row level security`));
    }
  });

  it('la tabla de rutinas de prehab tiene trazabilidad, índices y las cuatro políticas por usuaria', () => {
    expect(sql004).toMatch(/constraint rutinas_prehab_trazabilidad check/);
    expect(sql004).toMatch(/create trigger rutinas_prehab_actualizado/);
    for (const p of ['leer', 'crear', 'editar', 'borrar']) expect(sql004).toContain(`policy rutinas_prehab_${p} on public.rutinas_prehab`);
    expect(sql004).toMatch(/revoke all on table public\.rutinas_prehab from anon/);
  });

  it('las columnas nuevas son aditivas: tienen valor por defecto para no romper a los clientes anteriores', () => {
    expect(sql004).toMatch(/add column if not exists senales text\[\] not null default '\{\}'/);
    expect(sql004).toMatch(/add column if not exists categoria text not null default 'movilidad'/);
  });
});

// La migración 010 la genera tools/semilla_sql.py a partir de src/seed/*.json (la 005 quedó como se aplicó). Si se
// edita la semilla y no se regenera, la nube se queda con otro catálogo que la app: «python3 tools/semilla_sql.py completo».
describe('migración 010: está al día con la semilla', () => {
  type Fila = { id: string };
  // Para cada tabla: sus filas y los textos de cada fila que deben aparecer tal cual en la migración.
  const tablas: [string, readonly Fila[], (f: never) => string[]][] = [
    ['ejercicios', ejercicios, (f: { nombre: string; instrucciones: string }) => [f.nombre, f.instrucciones]],
    ['movilidades', movilidades, (f: { nombre: string; instrucciones: string }) => [f.nombre, f.instrucciones]],
    ['rutinas_prehab', rutinasPrehab, (f: { nombre: string; objetivo: string }) => [f.nombre, f.objetivo]],
    ['reglas', reglas, (f: { explicacion: string }) => [f.explicacion]],
    ['aristas', aristas, (f: { origenId: string; destinoId: string }) => [f.origenId, f.destinoId]],
    ['tests', tests, (f: { nombre: string; procedimiento: string; criterios: unknown }) => [f.nombre, f.procedimiento, JSON.stringify(f.criterios)]],
  ];

  function bloque(tabla: string): string {
    const m = sql010.match(new RegExp(`insert into public\\.${tabla} \\([^)]*\\) values\\n([\\s\\S]*?)\\non conflict`));
    if (!m) throw new Error(`la migración 010 no tiene el insert de ${tabla}`);
    return m[1];
  }

  for (const [tabla, semilla, textosFila] of tablas) {
    it(`${tabla}: mismas filas y mismos textos que la semilla`, () => {
      const sql = bloque(tabla);
      const ids = [...sql.matchAll(/^\('([^']+)'/gm)].map((m) => m[1]);
      expect(orden(ids)).toEqual(orden(semilla.map((f) => f.id)));
      for (const fila of semilla) {
        for (const parte of textosFila(fila as never)) {
          const escapado = parte.replace(/'/g, "''");
          expect(sql, `${tabla} ${fila.id}: falta «${parte.slice(0, 40)}…»`).toContain(escapado);
        }
      }
    });
  }

  it('las cantidades que dicen la documentación y la app son las de la nube', () => {
    expect(ejercicios.length).toBe(142);
    expect(ejercicios.filter((e) => (e as { unilateral: boolean }).unilateral).length).toBe(49);
    expect(movilidades.length).toBe(59);
    expect(rutinasPrehab.length).toBe(22);
    expect(reglas.length).toBe(16);
    expect(tests.length).toBe(8);
  });
});

describe('migración 009: tests con criterio estructurado', () => {
  it('las columnas nuevas son aditivas (con valor por defecto u opcionales)', () => {
    expect(sql009).toMatch(/add column if not exists criterios jsonb not null default '\[\]'::jsonb/);
    expect(sql009).toMatch(/add column if not exists condicion_ids text\[\] not null default '\{\}'/);
    expect(sql009).toMatch(/add column if not exists demo_id text,/);
    expect(sql009).toMatch(/add column if not exists sustituye_id text references public\.tests\(id\)/);
    expect(sql009).toMatch(/add column if not exists toma uuid/);
    expect(sql009).toMatch(/add column if not exists molestia_id uuid;/);
  });

  it('el CHECK de los tipos de criterio y el de la unidad coinciden con las listas de la app', () => {
    const tipos = [...sql009.matchAll(/e->>'tipo' in \(([^)]*)\)/g)].map((m) => orden(textos(m[1])));
    expect(tipos[0]).toEqual(orden(TIPOS_CRITERIO));
    esperaLista('unidad', UNIDADES_TEST, sql009);
  });

  it('el criterio personal se sube sin enviar la usuaria: user_id toma auth.uid() por defecto', () => {
    expect(sql009).toMatch(/alter table public\.tests alter column user_id set default auth\.uid\(\)/);
    expect(sql009).toMatch(/check \(sustituye_id is null or aplica_a = 'personal'\)/);
  });

  it('cada test de la semilla tiene criterios válidos para la app (y por tanto para el CHECK)', () => {
    for (const t of tests) {
      expect(validarCriterios(t.criterios, t), t.id).toEqual([]);
      expect(UNIDADES_TEST as readonly string[], t.id).toContain(t.unidad);
    }
  });
});

describe('migración 006: seguimiento de molestias', () => {
  it('añade las columnas que usa la app, opcionales para no romper clientes anteriores', async () => {
    const { default: sql006 } = await import('../../supabase/migrations/006_seguimiento_molestias.sql?raw');
    expect(sql006).toMatch(/add column if not exists previa_id uuid;/);
    expect(sql006).toMatch(/add column if not exists tras_hacer text\[\] default '\{\}';/);
    expect(sql006).not.toMatch(/not null/);
  });
});

describe('migración 007: rutinas guardadas y consideraciones', () => {
  it('crea las dos tablas con RLS, política por usuaria, trigger de actualización y sin acceso anónimo', async () => {
    const { default: sql007 } = await import('../../supabase/migrations/007_rutinas_y_consideraciones.sql?raw');
    for (const t of ['rutinas', 'consideraciones']) {
      expect(sql007).toMatch(new RegExp(`create table if not exists public\\.${t} \\(`));
      expect(sql007).toMatch(new RegExp(`alter table public\\.${t} enable row level security`));
      expect(sql007).toMatch(new RegExp(`revoke all on table public\\.${t} from anon`));
      expect(sql007).toMatch(new RegExp(`create policy ${t}_propias on public\\.${t} for all to authenticated`));
      expect(sql007).toMatch(new RegExp(`create trigger ${t}_actualizado before insert or update on public\\.${t}`));
    }
    expect(sql007).toMatch(/user_id uuid not null default auth\.uid\(\) references auth\.users\(id\) on delete cascade/);
  });

  it('el CHECK del tipo de consideración coincide con la lista cerrada de la app', async () => {
    const { default: sql007 } = await import('../../supabase/migrations/007_rutinas_y_consideraciones.sql?raw');
    esperaLista('tipo', TIPOS_CONSIDERACION, sql007);
  });

  it('las columnas coinciden con los campos que sube la app (snake_case)', async () => {
    const { default: sql007 } = await import('../../supabase/migrations/007_rutinas_y_consideraciones.sql?raw');
    for (const col of ['nombre', 'enfoque', 'items', 'creada', 'tipo', 'titulo', 'texto', 'condicion_id', 'ejercicio_ids', 'zona_ids', 'activa']) {
      expect(sql007, col).toMatch(new RegExp(`\\b${col}\\b`));
    }
  });
});

describe('migración 008 (orden del día)', () => {
  it('añade a sesiones una columna orden (lista) aditiva, con valor por defecto', () => {
    expect(sql008).toMatch(/alter table public\.sesiones/i);
    expect(sql008).toMatch(/add column if not exists orden jsonb not null default '\[\]'::jsonb/i);
    expect(sql008).toMatch(/jsonb_typeof\(orden\) = 'array'/i);
  });
});

describe('migración 012 (ejercicios propios)', () => {
  it('el ejercicio propio se sube sin enviar la usuaria: user_id toma auth.uid() por defecto', async () => {
    const { default: sql012 } = await import('../../supabase/migrations/012_ejercicios_propios.sql?raw');
    expect(sql012).toMatch(/alter table public\.ejercicios alter column user_id set default auth\.uid\(\)/);
  });
});
