import { describe, expect, it } from 'vitest';
import {
  ajustar, crearReloj, descansoDe, formatoTiempo, pausar, reanudar, restante, segundosDeTexto, terminado, tocaDescanso, transcurrido,
} from './reloj';

describe('cronómetro y temporizador', () => {
  it('cuenta por marcas de tiempo y la pausa no suma', () => {
    let r = crearReloj('cronometro', 1000);
    expect(transcurrido(r, 6000)).toBe(5000);
    r = pausar(r, 6000);
    expect(transcurrido(r, 60_000)).toBe(5000);
    r = reanudar(r, 60_000);
    expect(transcurrido(r, 62_000)).toBe(7000);
  });

  it('el temporizador termina en cero y se puede alargar', () => {
    const r = crearReloj('temporizador', 0, 60);
    expect(restante(r, 45_000)).toBe(15_000);
    expect(terminado(r, 59_999)).toBe(false);
    expect(terminado(r, 90_000)).toBe(true);
    expect(restante(ajustar(r, 15, 10_000), 10_000)).toBe(65_000);
    // Ya terminado, «+15» son 15 s desde ahora, no desde cuando se puso.
    expect(restante(ajustar(r, 15, 90_000), 90_000)).toBe(15_000);
  });

  it('escribe el tiempo en minutos y segundos', () => {
    expect(formatoTiempo(65_900)).toBe('1:05');
    expect(formatoTiempo(400, true)).toBe('0:01');
    expect(formatoTiempo(0, true)).toBe('0:00');
  });

  it('lee los segundos de un objetivo y no inventa si no los hay', () => {
    expect(segundosDeTexto('3 × 20 s')).toBe(20);
    expect(segundosDeTexto('30-40 s')).toBe(30);
    expect(segundosDeTexto('2 × 40 s por lado')).toBe(40);
    expect(segundosDeTexto('10-15 min')).toBe(600);
    expect(segundosDeTexto('8 por lado')).toBeNull();
    expect(segundosDeTexto('2 × 10 pasos por lado')).toBeNull();
    expect(segundosDeTexto('3 series')).toBeNull();
  });

  it('descanso de la línea y descanso en unilaterales', () => {
    expect(descansoDe({}, 90)).toBe(90);
    expect(descansoDe({ descanso: 0 }, 90)).toBe(0);
    expect(descansoDe({ descanso: 120 }, 90)).toBe(120);
    expect(tocaDescanso(false, 1)).toBe(true);
    expect(tocaDescanso(true, 1)).toBe(false);
    expect(tocaDescanso(true, 2)).toBe(true);
  });
});
