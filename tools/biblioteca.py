#!/usr/bin/env python3
"""Genera src/domain/biblioteca.json a partir de una copia local de hasaneyldrm/exercises-dataset.

Uso: python3 tools/biblioteca.py RUTA_AL_DATASET COMMIT

Solo se copian datos y textos (licencia MIT del dataset). Los GIF e imágenes son © Gym visual y NO se copian:
la app los enlaza desde el repositorio original, fijado a un commit, con su atribución.
Los emparejamientos se revisaron a mano mirando las miniaturas; si una versión de la biblioteca difiere de la
de la app (por ejemplo, con barra en vez de mancuernas), se anota en `nota`.
"""
import json, sys, pathlib

# id de la app -> (id de la biblioteca, nota opcional sobre diferencias)
EMPAREJAMIENTOS = {
    'ej-sentadilla-bulgara': ('0410', None),
    'ej-prensa-trineo': ('1463', None),
    'ej-prensa-piernas': ('0739', None),
    'ej-sentadilla-goblet': ('1760', None),
    'ej-sentadilla-caja': ('0291', 'En la imagen, con mancuernas.'),
    'ej-sentadilla-barra': ('1462', None),
    'ej-zancada-atras': ('0381', None),
    'ej-zancada-lateral': ('1410', 'En la imagen, con barra.'),
    'ej-subida-cajon': ('0431', None),
    'ej-sentadilla-dividida': ('2810', 'En la imagen, con barra.'),
    'ej-extension-cuadriceps': ('0585', None),
    'ej-extension-cuadriceps-unilateral': ('0585', 'En la imagen, con las dos piernas.'),
    'ej-puente-gluteo': ('1409', 'En la imagen, con barra; sin ella es igual.'),
    'ej-puente-una-pierna': ('3645', None),
    'ej-peso-muerto-rumano': ('1459', None),
    'ej-peso-muerto-unilateral': ('1757', None),
    'ej-peso-muerto-trap': ('0811', None),
    'ej-curl-femoral': ('0586', None),
    'ej-curl-femoral-unilateral': ('3195', None),
    'ej-curl-nordico': ('0496', None),
    'ej-patada-gluteo': ('0228', None),
    'ej-abduccion-maquina': ('0597', None),
    'ej-aduccion-maquina': ('0598', None),
    'ej-aduccion-polea': ('0168', None),
    'ej-abduccion-tumbada': ('0710', None),
    'ej-gemelos-pie': ('1373', None),
    'ej-gemelos-unilateral': ('0409', None),
    'ej-gemelos-sentada': ('0594', None),
    'ej-aterrizaje-unipodal': ('1374', None),
    'ej-sentadilla-salto': ('0514', None),
    'ej-salto-lateral': ('3361', None),
    'ej-sentadilla-smith': ('0770', None),
    'ej-zancada-caminando': ('1460', None),
    'ej-prensa-unilateral': ('1425', None),
    'ej-sentadilla-una-pierna-caja': ('0411', 'En la imagen, sin caja: sentadilla a una pierna libre.'),
    'ej-hiperextension': ('0488', None),
    'ej-swing-kettlebell': ('0549', None),
    'ej-plancha-copenhague': ('1775', None),
    'ej-flexiones': ('0662', None),
    'ej-flexiones-inclinadas': ('0493', None),
    'ej-flexiones-rodillas': ('3211', None),
    'ej-press-banca-mancuernas': ('0289', None),
    'ej-press-inclinado-mancuernas': ('0314', None),
    'ej-press-pecho-maquina': ('0577', None),
    'ej-aperturas-pecho-maquina': ('0596', None),
    'ej-press-hombro': ('0405', None),
    'ej-press-hombro-maquina': ('0603', None),
    'ej-press-hombro-unilateral': ('0361', None),
    'ej-elevaciones-laterales': ('0334', None),
    'ej-elevacion-lateral-polea': ('0192', None),
    'ej-triceps-polea': ('0200', None),
    'ej-triceps-polea-unilateral': ('1723', None),
    'ej-jalon': ('0150', None),
    'ej-jalon-neutro': ('2616', None),
    'ej-jalon-unilateral': ('3563', None),
    'ej-pullover-polea': ('0199', None),
    'ej-remo-polea': ('0861', None),
    'ej-remo-mancuerna': ('0292', None),
    'ej-remo-pecho-apoyado': ('0588', None),
    'ej-remo-invertido': ('0499', None),
    'ej-dominada-asistida': ('0017', None),
    'ej-face-pull': ('0203', None),
    'ej-curl-biceps': ('0294', None),
    'ej-curl-martillo': ('0313', None),
    'ej-curl-concentrado': ('0297', None),
    'ej-rotacion-externa-banda': ('0235', 'En la imagen, con polea en vez de banda.'),
    'ej-extension-muneca': ('0358', None),
    'ej-plancha-lateral': ('0705', None),
    'ej-dead-bug': ('0276', None),
    'ej-pallof': ('0979', None),
    'ej-elevacion-piernas': ('0472', None),
    'ej-crunch-polea': ('0175', None),
    'ej-paseo-granjero': ('2133', None),
    # Prehab
    'mov-gemelos-pared': ('1377', None),
    'mov-mariposa': ('1494', None),
    'mov-rana': ('2571', None),
    'mov-figura-4': ('2567', 'En la imagen, sentada; acostada el estiramiento es el mismo.'),
    'mov-isquios-banda': ('1576', 'En la imagen, sin banda.'),
    'mov-cuello-lateral': ('1403', None),
    'mov-circulos-tobillo': ('1368', None),
    'mov-circulos-muneca': ('1428', None),
    'mov-flexores-muneca': ('0721', None),
    'mov-gusano': ('1471', None),
    'mov-rotacion-lumbar-supina': ('3639', None),
    'mov-serrato-pared': ('3011', 'En la imagen, apoyada en un banco en vez de en la pared.'),
    'mov-dead-bug-suave': ('0276', 'En la imagen, versión completa con brazos y piernas.'),
    'mov-elevacion-talones': ('1373', None),
    'mov-elevacion-talones-excentrica': ('0409', None),
    'mov-zancada-caminando': ('1460', None),
    'mov-puente-gluteo-pausa': ('1409', 'En la imagen, con barra; sin ella es igual.'),
    'mov-rotacion-externa-banda': ('0235', 'En la imagen, con polea en vez de banda.'),
    'mov-excentrico-extensores-muneca': ('0358', None),
    'mov-excentrico-flexores-muneca': ('0364', None),
}


def main() -> None:
    raiz = pathlib.Path(sys.argv[1])
    commit = sys.argv[2]
    datos = {e['id']: e for e in json.loads((raiz / 'data' / 'exercises.json').read_text())}
    salida = {'origen': 'https://github.com/hasaneyldrm/exercises-dataset', 'commit': commit,
              'licenciaDatos': 'MIT', 'atribucionMedios': '© Gym visual — https://gymvisual.com/', 'entradas': {}}
    for app_id, (bid, nota) in sorted(EMPAREJAMIENTOS.items()):
        e = datos[bid]
        salida['entradas'][app_id] = {
            'id': bid, 'nombre': e['name'], 'gif': e['gif_url'], 'imagen': e['image'],
            'objetivo': e['target'], 'secundarios': e['secondary_muscles'], 'equipo': e['equipment'],
            'pasos': e['instruction_steps']['es'], 'nota': nota,
        }
    destino = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'domain' / 'biblioteca.json'
    destino.write_text(json.dumps(salida, ensure_ascii=False, indent=1) + '\n')
    print(f'{len(salida["entradas"])} entradas → {destino}')


if __name__ == '__main__':
    main()
