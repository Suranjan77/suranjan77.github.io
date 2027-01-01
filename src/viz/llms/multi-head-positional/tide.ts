import { head } from "./experiment";

const base = [0, 1].map(id => head(id, 0, 0, 0, 0));

// Unwrapped angles keep a half turn going the right way even across zero.
export function dial(id: number, word: number, shift: number, gap: number, rope: number, projection: number) {
  const [x, y] = base[id].keys[word], length = Math.hypot(x, y);
  const rate = 90 * (id + 1) * rope, query = shift * rate;
  const relative = Math.atan2(y, x) * 180 / Math.PI + (word === 1 ? gap : word) * rate + 180 * id * projection;
  const score = 2 * length * Math.cos(relative * Math.PI / 180);
  return { query, key: query + relative, length, score: Math.abs(score) < 1e-10 ? 0 : score };
}

export function rail(small: boolean) {
  const start = small ? 37 : 218, pitch = small ? 47.5 : 116;
  return { x: (gap: number) => start + pitch * gap, read: (x: number) => (x - start) / pitch };
}

export const readers = (shift: number, gap: number, rope = 1, projection = 0) =>
  [0, 1].map(i => head(i, shift, gap, rope, projection));

export function locks(shift: number, gap: number, replay: number) {
  const [a, b] = readers(shift, gap);
  const sign = replay % 2 ? -1 : 1;
  const start = [{ shift: 0, gap: 4 }, { shift: 0, gap: 1 }, { shift: 1, gap: 4 }];
  return [
    { start: start[0], won: a.dots[1] === sign * 4, sign },
    { start: start[1], won: a.q[1] === sign * 2 && a.dots[1] === 4 && b.dots[1] === -2, sign },
    { start: start[2], won: a.dots[1] === -sign * 4 && b.dots[1] === -2, sign },
  ];
}

export const parts = (word: number, shift: number, gap: number, rope: number, projection: number, old: ReturnType<typeof readers>) =>
  [0, 1].flatMap(i => {
    const d = dial(i, word, shift, gap, rope, projection);
    return [d.query, d.key, d.length, old[i].dots[word]];
  });
