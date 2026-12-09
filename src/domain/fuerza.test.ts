import { describe, expect, it } from 'vitest';
import { camposConsultaSL, etiquetaNivel, kgParaSL, leerResultadoPegado, mejorSerie, normalizarCodigo, nuevoCodigo, unoRM } from './fuerza';

describe('1RM estimado (como Strength Level)', () => {
  it('una repetición es el propio peso', () => expect(unoRM(100, 1)).toBe(100));
  it('Brzycki con menos de 8', () => expect(unoRM(100, 5)).toBe(112.5));
  it('Epley con más de 10', () => expect(unoRM(100, 12)).toBe(140));
  it('entre 8 y 10, interpola', () => {
    expect(unoRM(100, 8)).toBe(124.1); // Brzycki puro
    expect(unoRM(100, 10)).toBe(133.3); // Epley puro
    const nueve = unoRM(100, 9)!;
    expect(nueve).toBeGreaterThan(124.1);
    expect(nueve).toBeLessThan(133.3);
  });
  it('sin datos válidos, null', () => {
    expect(unoRM(0, 5)).toBeNull();
    expect(unoRM(50, 0)).toBeNull();
  });
});

describe('kilos para Strength Level', () => {
  const lado20 = { modo: 'lado', cuantas: 1, base: 20 } as const;
  it('barra: el total con la barra', () => expect(kgParaSL({ carga: 40, repeticiones: 10, forma: lado20 }, 0)).toBe(100));
  it('mancuernas anotadas en total: el peso de una', () => expect(kgParaSL({ carga: 10, repeticiones: 12 }, 2)).toBe(5));
  it('mancuernas por unidad (2 × 8): el peso de una', () => {
    expect(kgParaSL({ carga: 8, repeticiones: 10, forma: { modo: 'unidad', cuantas: 2, base: 0 } }, 2)).toBe(8);
  });
  it('sin la base del trineo no se consulta', () => {
    expect(kgParaSL({ carga: 40, repeticiones: 12, forma: { modo: 'lado', cuantas: 1, base: null } }, 0)).toBeNull();
  });
  it('la mejor serie por 1RM y cuántas faltan de base', () => {
    const r = mejorSerie([
      { carga: 40, repeticiones: 10, forma: lado20 },
      { carga: 45, repeticiones: 8, forma: lado20 }, // 110 × 8 ≈ 136,6 > 100 × 10 ≈ 133,3
      { carga: 50, repeticiones: 5, forma: { modo: 'lado', cuantas: 1, base: null } },
    ], 0);
    expect(r.mejor?.kg).toBe(110);
    expect(r.sinBase).toBe(1);
  });
});

describe('consulta y resultado', () => {
  it('campos del formulario', () => {
    expect(camposConsultaSL({ slug: 'hip-thrust', sexo: 'mujer', edad: null, pesoCorporal: 60, kg: 100, repeticiones: 10 }))
      .toMatchObject({ exercise: 'hip-thrust', gender: 'female', bodymass: '60', liftmass: '100', repetitions: '10', source: 'standards' });
    expect(camposConsultaSL({ slug: 'squat', sexo: 'hombre', edad: 30, pesoCorporal: 80, kg: 100, repeticiones: 5 }))
      .toMatchObject({ gender: 'male', ageyears: '30' });
  });
  it('lee el nivel y el % de un texto pegado', () => {
    expect(leerResultadoPegado('Your Hip Thrust level is Intermediate. You are stronger than 62% of lifters.'))
      .toEqual({ nivel: 'intermedio', percentil: 62 });
    expect(leerResultadoPegado('Nivel: Avanzada · más fuerte que el 81 %')).toEqual({ nivel: 'avanzado', percentil: 81 });
    expect(leerResultadoPegado('nada útil')).toEqual({ nivel: null, percentil: null });
  });
  it('etiquetas según el perfil', () => {
    expect(etiquetaNivel('novato', 'mujer')).toBe('Novata');
    expect(etiquetaNivel('novato', 'hombre')).toBe('Novato');
  });
  it('códigos legibles', () => {
    expect(nuevoCodigo(() => 0)).toBe('AAAAAA');
    expect(nuevoCodigo()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(normalizarCodigo(' ab-c 12x ')).toBe('ABC12X');
  });
});

describe('prueba real de «Ver en Strength Level» (2026-12-08)', () => {
  // Formulario enviado desde ganfy.github.io con hip-thrust, mujer, 60 kg corporal, 60 kg × 10, 30 años.
  // Strength Level respondió «Novice», 1RM 80 kg y 33 %: el 1RM de la app coincide y el texto copiado se lee bien.
  it('el 1RM coincide con el suyo y el texto que devuelve se lee', () => {
    expect(unoRM(60, 10)).toBe(80);
    const texto = "Your Strength Level for Hip Thrust is Novice\n★★★\n\nWe estimate that your one-rep max is 80 kg\n\nYou're stronger than\n\n33% of female lifters your age weighing 60 kg";
    expect(leerResultadoPegado(texto)).toEqual({ nivel: 'novato', percentil: 33 });
  });
});
