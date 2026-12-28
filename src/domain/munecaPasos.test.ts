import { describe, expect, it } from 'vitest';
import { aprietaBorde, estiraBorde, muneca3D, tiraFunda } from './huesos/muneca3d';
import { MARTILLO, PASOS_MUNECA, SUPINO, SUPINO_AL_PULGAR, SUPINO_ENROLLADO, SUPINO_LADEADO } from './munecaPasos';

const puntos = (d: string) => [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), -Number(m[2])] as const);
const inclina = (d: string) => { const p = puntos(d), a = p[0], b = p[p.length - 1]; return (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI; };
const largo = (d: string) => { const p = puntos(d); return p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0); };

describe('muñeca por el lado del meñique', () => {
  it('la funda tira más en cada paso: martillo, palma arriba, ladeada y enrollada', () => {
    const t = [MARTILLO, SUPINO, SUPINO_LADEADO, SUPINO_ENROLLADO].map(tiraFunda);
    for (let i = 1; i < t.length; i++) expect(t[i] - t[i - 1]).toBeGreaterThan(0.12);
  });
  it('el tendón sale torcido con la palma arriba, unos 30°, y casi recto en martillo', () => {
    expect(Math.abs(inclina(muneca3D(MARTILLO).salida))).toBeLessThan(14);
    expect(inclina(muneca3D(SUPINO).salida)).toBeGreaterThan(20);
    expect(inclina(muneca3D(SUPINO).salida)).toBeLessThan(36);
    expect(inclina(muneca3D(SUPINO_LADEADO).salida)).toBeGreaterThan(inclina(muneca3D(SUPINO).salida) + 10);
  });
  it('hacia el pulgar el borde del meñique se alarga; hacia el meñique se acorta y se aprieta', () => {
    const [a, b, c] = [SUPINO_AL_PULGAR, SUPINO, SUPINO_LADEADO].map((p) => muneca3D(p));
    for (const x of ['salida', 'tendonPalma', 'cinta'] as const) {
      expect(largo(a[x]), x).toBeGreaterThan(largo(b[x]));
      expect(largo(b[x]), x).toBeGreaterThan(largo(c[x]));
    }
    expect(estiraBorde(SUPINO_AL_PULGAR)).toBeGreaterThan(estiraBorde(SUPINO) + 0.4);
    expect(aprietaBorde(SUPINO_LADEADO)).toBeGreaterThan(aprietaBorde(SUPINO) + 0.4);
    expect(aprietaBorde(SUPINO_AL_PULGAR)).toBeLessThan(aprietaBorde(SUPINO));
  });
  it('cada paso dice qué haces, qué cambia y qué hacer, en una frase corta, y señala como mucho tres cosas', () => {
    for (const p of PASOS_MUNECA) {
      for (const t of [p.haces, p.dentro, p.mejor]) expect(t.length, t).toBeLessThan(125);
      expect(p.numeros.length).toBeLessThanOrEqual(3);
    }
  });
});
