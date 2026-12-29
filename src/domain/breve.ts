/** Textos cortos para leer con el teléfono en la mano: el dibujo guía y la frase solo lo acompaña. El texto entero queda en el detalle. */

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** La primera frase. */
export const primeraFrase = (t: string): string => t.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t;

/** La primera idea: hasta el primer punto, o hasta los dos puntos o el punto y coma si lo de antes ya se entiende solo. */
export const primeraIdea = (t: string): string => {
  for (const m of t.matchAll(/[.;:](?=\s|$)/g)) if (m.index >= (m[0] === '.' ? 4 : 26)) return t.slice(0, m.index).trim();
  return t.replace(/[.\s]+$/, '');
};

/** «Qué: cómo», en dos partes; sin dos puntos, todo es el cómo. */
export const quePartes = (t: string): { que?: string; como: string } => {
  const m = t.match(/^([^:.;]{3,46}):\s+(.+)$/s);
  return m ? { que: m[1], como: primeraIdea(m[2]) } : { como: mayuscula(primeraIdea(t)) };
};
