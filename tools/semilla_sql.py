#!/usr/bin/env python3
"""Genera el SQL del catálogo semilla (src/seed/*.json) para Supabase.

Uso:
  python3 tools/semilla_sql.py completo            → supabase/migrations/010_semilla_catalogo_v4.sql (todo, idempotente)

La 005 queda como estaba cuando se aplicó (catálogo v3). La 010 es la que se genera desde la semilla: va después de la 009,
que añade las columnas de los tests (criterios, condiciones, demostración).
  python3 tools/semilla_sql.py hashes              → consulta SQL que devuelve «id:hash» por fila de la nube
  python3 tools/semilla_sql.py comparar <json>     → compara el resultado de esa consulta con la semilla
  python3 tools/semilla_sql.py delta <json> <dir>  → escribe en <dir> solo lo que falta o cambió, en trozos pequeños

Las filas del catálogo general no llevan usuaria; el upsert no toca nunca filas personales (user_id no nulo) y no
reescribe las que ya son idénticas, para no mover su updated_at (cursor de sincronización de los clientes).
"""
import json, sys, hashlib, os
from decimal import Decimal

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEMILLA = os.path.join(RAIZ, 'src', 'seed')
TRAZA = [('fuente', 'fuente', 'por completar'), ('origen', 'origen', 'investigación'), ('estado', 'estado', 'borrador'),
         ('confianza', 'confianza', 'bajo'), ('aplica_a', 'aplicaA', 'general'), ('revisado_por', 'revisadoPor', None),
         ('fecha_revision', 'fechaRevision', None), ('generado_por_modelo', 'generadoPorModelo', False)]
SEP_ARR, SEP_COL = '|', '¦'

def cargar(nombre):
    with open(os.path.join(SEMILLA, nombre + '.json'), encoding='utf-8') as f:
        return json.load(f)

# Tablas: (archivo, tabla, [(columna SQL, clave JSON, tipo)], tipos: t=text, a=text[], b=bool, n=numeric, i=int, j=jsonb)
TABLAS = {
    'ejercicios': ('ejercicios', 'ejercicios', [
        ('nombre', 'nombre', 't'), ('patron', 'patron', 't'), ('musculos_primarios', 'musculosPrimarios', 'a'),
        ('musculos_secundarios', 'musculosSecundarios', 'a'), ('zonas_cargadas', 'zonasCargadas', 'a'), ('tipo_carga', 'tipoCarga', 't'),
        ('equipo', 'equipo', 'a'), ('contraindicado_en', 'contraindicadoEn', 'a'), ('progresion', 'progresion', 'a'),
        ('regresion', 'regresion', 'a'), ('sustitutos', 'sustitutos', 'a'), ('unilateral', 'unilateral', 'b'),
        ('medida', 'medida', 't'), ('instrucciones', 'instrucciones', 't'), ('ejecucion_de', 'ejecucionDe', 't')]),
    'movilidades': ('movilidades', 'movilidades', [
        ('nombre', 'nombre', 't'), ('categoria', 'categoria', 't'), ('zonas_que_trabaja', 'zonasQueTrabaja', 'a'),
        ('duracion', 'duracion', 't'), ('instrucciones', 'instrucciones', 't')]),
    'rutinas_prehab': ('rutinasPrehab', 'rutinas_prehab', [
        ('nombre', 'nombre', 't'), ('grupo', 'grupo', 't'), ('cuando', 'cuando', 't'), ('duracion_min', 'duracionMin', 'i'),
        ('objetivo', 'objetivo', 't'), ('bloques', 'bloques', 'j')]),
    'reglas': ('reglas', 'reglas', [
        ('tipo', 'tipo', 't'), ('condicion', 'condicion', 'j'), ('accion', 'accion', 'j'), ('peso', 'peso', 'n'),
        ('explicacion', 'explicacion', 't')]),
    'aristas': ('aristas', 'aristas', [
        ('origen_id', 'origenId', 't'), ('destino_id', 'destinoId', 't'), ('tipo', 'tipo', 't'), ('peso', 'peso', 'n'),
        ('origen_dato', 'origenDato', 't')]),
    'tests': ('tests', 'tests', [
        ('nombre', 'nombre', 't'), ('evalua_id', 'evaluaId', 't'), ('procedimiento', 'procedimiento', 't'),
        ('unidad', 'unidad', 't'), ('criterio_referencia', 'criterioReferencia', 't'), ('con_lado', 'conLado', 'b'),
        ('criterios', 'criterios', 'j'), ('condicion_ids', 'condicionIds', 'a'), ('demo_id', 'demoId', 't')]),
}

def q(s):
    return "'" + str(s).replace("'", "''") + "'"

def arr(v):
    if not v:
        return "'{}'"
    return "'{" + ','.join('"' + str(x).replace('\\', '\\\\').replace('"', '\\"') + '"' for x in v).replace("'", "''") + "}'"

def num(v):
    return format(Decimal(str(v)).normalize(), 'f')

def lit(v, tipo):
    if v is None:
        return 'null'
    if tipo == 't': return q(v)
    if tipo == 'a': return arr(v)
    if tipo == 'b': return 'true' if v else 'false'
    if tipo in 'ni': return num(v) if tipo == 'n' else str(int(v))
    if tipo == 'j': return q(json.dumps(v, ensure_ascii=False, separators=(',', ':'))) + '::jsonb'
    raise ValueError(tipo)

def columnas_traza(filas):
    """Columnas de trazabilidad que se escriben: las que alguna fila no tiene por defecto (y generado_por_modelo si alguna es true)."""
    out = []
    for col, clave, defecto in TRAZA:
        if any(f.get(clave, defecto) != defecto for f in filas):
            out.append((col, clave, {'generado_por_modelo': 'b', 'fecha_revision': 't'}.get(col, 't')))
    return out

def upsert(tabla_clave, filas):
    archivo, tabla, cols = TABLAS[tabla_clave]
    todas = [('id', 'id', 't')] + cols + columnas_traza(filas)
    nombres = [c for c, _, _ in todas]
    valores = ['(' + ','.join(lit(f.get(k), t) for _, k, t in todas) + ')' for f in filas]
    sets = ','.join(f'{c}=excluded.{c}' for c in nombres[1:])
    nuevos = ','.join(f'excluded.{c}' for c in nombres[1:])
    viejos = ','.join(f'public.{tabla}.{c}' for c in nombres[1:])
    return (f"insert into public.{tabla} ({','.join(nombres)}) values\n" + ',\n'.join(valores) +
            f"\non conflict (id) do update set {sets}\nwhere public.{tabla}.user_id is null and ({viejos}) is distinct from ({nuevos});\n")

# ---- Hash por fila (para comparar con la nube sin traer el contenido) ----

def pg_jsonb(v):
    """Texto que Postgres da a un jsonb (jsonb::text): claves ordenadas por longitud y bytes, separadores ', ' y ': '."""
    if isinstance(v, dict):
        pares = sorted(v.items(), key=lambda kv: (len(kv[0].encode('utf-8')), kv[0].encode('utf-8')))
        return '{' + ', '.join(json.dumps(k, ensure_ascii=False) + ': ' + pg_jsonb(x) for k, x in pares) + '}'
    if isinstance(v, list):
        return '[' + ', '.join(pg_jsonb(x) for x in v) + ']'
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if v is None:
        return 'null'
    if isinstance(v, (int, float)):
        return json.dumps(v)
    return json.dumps(v, ensure_ascii=False)

def todas_traza():
    return [(c, k, 'b' if c == 'generado_por_modelo' else 't') for c, k, _ in TRAZA]

def sql_hash(tabla_clave, filas):
    archivo, tabla, cols = TABLAS[tabla_clave]
    partes = []
    for c, _, t in cols + todas_traza():
        if t == 'a': partes.append(f"array_to_string({c},'{SEP_ARR}')")
        elif t == 'b': partes.append(f"{c}::text")
        elif t == 'n': partes.append(f"trim_scale({c})::text")
        elif t == 'i': partes.append(f"{c}::text")
        elif t == 'j': partes.append(f"{c}::text")
        elif c in ('revisado_por', 'fecha_revision', 'ejecucion_de'): partes.append(f"coalesce({c}::text,'∅')")
        else: partes.append(c)
    return f"select '{tabla}' t, id, left(md5(concat_ws('{SEP_COL}', {', '.join(partes)})), 8) h from public.{tabla} where user_id is null"

def py_hash(tabla_clave, fila):
    archivo, tabla, cols = TABLAS[tabla_clave]
    partes = []
    for c, k, t in cols + todas_traza():
        defecto = {a: d for _, a, d in TRAZA}.get(k)
        v = fila.get(k, defecto)
        if t == 'a': partes.append(SEP_ARR.join(v or []))
        elif t == 'b': partes.append('true' if v else 'false')
        elif t == 'n': partes.append(num(v))
        elif t == 'i': partes.append(str(int(v)))
        elif t == 'j': partes.append(pg_jsonb(v))
        elif c in ('revisado_por', 'fecha_revision', 'ejecucion_de'): partes.append('∅' if v is None else str(v))
        else: partes.append(str(v))
    return hashlib.md5(SEP_COL.join(partes).encode('utf-8')).hexdigest()[:8]

def pendientes(nube):
    """nube: lista de {t, id, h}. Devuelve {tabla: [filas por subir]} y un resumen."""
    en_nube = {(r['t'], r['id']): r['h'] for r in nube}
    sube, resumen = {}, []
    for t in ('ejercicios', 'movilidades', 'rutinas_prehab', 'reglas', 'aristas', 'tests'):
        filas = cargar(TABLAS[t][0])
        nuevas, cambiadas, iguales = [], [], 0
        for f in filas:
            clave = (TABLAS[t][1], f['id'])
            if t in ('rutinas_prehab', 'reglas') or clave not in en_nube:
                nuevas.append(f)
            elif en_nube[clave] != py_hash(t, f):
                cambiadas.append(f)
            else:
                iguales += 1
        sube[t] = nuevas + cambiadas
        resumen.append(f'{t}: {len(nuevas)} nuevas, {len(cambiadas)} cambiadas, {iguales} iguales' + (f'  → cambiadas: {[f["id"] for f in cambiadas]}' if cambiadas else ''))
        sobran = [i for (tt, i) in en_nube if tt == TABLAS[t][1] and i not in {f["id"] for f in filas}]
        if sobran:
            resumen.append(f'   ¡en la nube pero no en la semilla: {sobran}!')
    return sube, resumen

def main():
    cmd = sys.argv[1]
    if cmd == 'completo':
        cab = ('-- 010: catálogo semilla v4, al día con la v11 (generado desde src/seed/*.json; requiere la 009).\n'
               '-- 142 ejercicios (49 unilaterales), 59 entradas de prehab, 22 rutinas de prehab, 16 reglas y 8 tests con criterio estructurado.\n'
               '-- Todo el contenido es borrador generado por un modelo (fuente «por completar»): pendiente de fuentes y revisión profesional.\n'
               '-- Idempotente: no toca filas personales ni reescribe las que ya son iguales. Generado con tools/semilla_sql.py.\n\n'
               '-- Columna de la 015 (ejecuciones alternativas): se añade aquí también para que la semilla se pueda aplicar\n'
               '-- sobre una base nueva, en orden. En la nube ya existe y no cambia nada.\n'
               'alter table public.ejercicios add column if not exists ejecucion_de text;\n\n')
        trozos = [upsert(t, cargar(TABLAS[t][0])) for t in ('ejercicios', 'movilidades', 'rutinas_prehab', 'reglas', 'aristas', 'tests')]
        with open(os.path.join(RAIZ, 'supabase', 'migrations', '010_semilla_catalogo_v4.sql'), 'w', encoding='utf-8') as f:
            f.write(cab + '\n'.join(trozos))
        print('escrito', sum(len(t) for t in trozos), 'caracteres')
    elif cmd == 'hashes-filas':
        print('\nunion all\n'.join(sql_hash(t, cargar(TABLAS[t][0])) for t in TABLAS) + ';')
    elif cmd == 'hashes':
        por_fila = '\nunion all\n'.join(sql_hash(t, cargar(TABLAS[t][0])) for t in TABLAS)
        print(f"select t, count(*) n, left(md5(string_agg(id || ':' || h, ',' order by id collate \"C\")), 12) agg from (\n{por_fila}\n) x group by t order by t;")
    elif cmd == 'agregados':
        for t in sorted(TABLAS):
            filas = cargar(TABLAS[t][0])
            lineas = [f"{f['id']}:{py_hash(t, f)}" for f in sorted(filas, key=lambda f: f['id'].encode('utf-8'))]
            print(TABLAS[t][1], len(filas), hashlib.md5(','.join(lineas).encode('utf-8')).hexdigest()[:12])
    elif cmd in ('comparar', 'delta'):
        with open(sys.argv[2], encoding='utf-8') as f:
            nube = json.load(f)
        sube, resumen = pendientes(nube)
        print('\n'.join(resumen))
        if cmd == 'delta':
            destino = sys.argv[3]
            os.makedirs(destino, exist_ok=True)
            n = 0
            for t, filas in sube.items():
                if not filas:
                    continue
                # Trozos de unas 25 filas como máximo y ~24 KB, para que cada llamada sea manejable.
                trozo, tam = [], 0
                def volcar():
                    nonlocal n, trozo, tam
                    if trozo:
                        n += 1
                        with open(os.path.join(destino, f'{n:02d}_{t}.sql'), 'w', encoding='utf-8') as g:
                            g.write(upsert(t, trozo))
                        trozo, tam = [], 0
                for fila in filas:
                    tam_fila = len(json.dumps(fila, ensure_ascii=False))
                    if trozo and (tam + tam_fila > 22000 or len(trozo) >= 30):
                        volcar()
                    trozo.append(fila); tam += tam_fila
                volcar()
            print('trozos escritos:', n)
    else:
        print('comando desconocido', cmd)

if __name__ == '__main__':
    main()
