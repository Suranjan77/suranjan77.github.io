/** A colour with two numbers, red and blue, each from 0 to 255. Green is always halfway between them. */
export type Colour = { r: number; b: number };

export const wide = 16, high = 10;

/** A sunset over the sea. The small steps between neighbours keep the pixels from being exactly alike. */
export const photo: readonly Colour[] = Array.from({ length: wide * high }, (_, i) => {
  const x = i % wide, y = Math.floor(i / wide), wobble = ((x * 7 + y * 13) % 5 - 2) * 5, other = ((x * 5 + y * 3) % 7 - 3) * 4;
  const near = Math.hypot(x - 10.5, (y - 4) * 1.1);
  const mix = (r: number, b: number) => ({ r: Math.max(0, Math.min(255, r + wobble)), b: Math.max(0, Math.min(255, b + other)) });
  if (y >= 5 && x < 6 - (y - 5) * .2 && y - 5 >= Math.abs(x - 2) - 2) return mix(38, 28);
  if (near < 1.8 && y < 6) return mix(243, 196);
  if (y >= 6) return Math.abs(x - 10.5) < 1.6 && y % 2 === 0 ? mix(214, 120) : mix(34, 104 - (y - 6) * 8);
  const warm = Math.max(0, Math.min(1, (y + 1.5 - near * .12) / 5.6));
  return mix(70 + 165 * warm, 172 - 96 * warm);
});

/** The nearest colour for every pixel. The first one wins a tie. */
export function choose(pixels: readonly Colour[], colours: readonly Colour[]): number[] {
  return pixels.map(p => {
    let best = 0, least = Infinity;
    colours.forEach((c, j) => {
      const far = (p.r - c.r) ** 2 + (p.b - c.b) ** 2;
      if (far < least) { least = far; best = j; }
    });
    return best;
  });
}

/** Each colour moves to the average of its pixels. A colour without pixels stays where it is. */
export function move(pixels: readonly Colour[], colours: readonly Colour[], chosen: readonly number[]): Colour[] {
  return colours.map((c, j) => {
    const own = pixels.filter((_, i) => chosen[i] === j);
    // One decimal, because the page keeps the colours in its address.
    const mean = (key: "r" | "b") => Math.round(own.reduce((sum, p) => sum + p[key], 0) / own.length * 10) / 10;
    return own.length ? { r: mean("r"), b: mean("b") } : c;
  });
}

/** The mean squared distance from a pixel to its colour. */
export function error(pixels: readonly Colour[], colours: readonly Colour[]): number {
  const chosen = choose(pixels, colours);
  return pixels.reduce((sum, p, i) => sum + (p.r - colours[chosen[i]].r) ** 2 + (p.b - colours[chosen[i]].b) ** 2, 0) / pixels.length;
}

export const oneRound = (pixels: readonly Colour[], colours: readonly Colour[]) => move(pixels, colours, choose(pixels, colours));

const same = (a: readonly Colour[], b: readonly Colour[]) => a.every((c, j) => c.r === b[j].r && c.b === b[j].b);

/** Rounds until no colour moves. */
export function settle(pixels: readonly Colour[], start: readonly Colour[]) {
  let colours = [...start], rounds = 0;
  for (; rounds < 60; rounds++) {
    const next = oneRound(pixels, colours);
    if (same(next, colours)) break;
    colours = next;
  }
  return { colours, rounds };
}

export const settled = (pixels: readonly Colour[], colours: readonly Colour[]) => same(oneRound(pixels, colours), colours);
