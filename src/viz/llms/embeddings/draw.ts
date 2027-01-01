import type { Look } from "@/viz/kit/paint/Painted";

export const figures = ["cat", "car", "kitten", "lorry", "dog", "blank"];
const thread = [.86, .74, .5] as const, flame = [1, .66, .28] as const;
const inside = { cat: [1, .6, .2], car: [1, .2, .18], kitten: [1, .45, .5], dog: [.95, .55, .25], lorry: [.2, .9, .5], blank: [.35, .6, 1] } as Record<string, readonly [number, number, number]>;

/** Glass figures hung in a round hall. Marks: six words, the knob, both ends of its rail, six swings, the turn. */
export function draw({ put, plate, point, glow, line, area, marks: m, input, time, phone }: Look) {
  const k = phone ? .58 : 1, mid = phone ? 180 : 500, [turn] = [m[15].x], unit = m[15].y, base = m[15].v;
  const one = m[input[1]], two = m[input[2]], won = m[9].v;
  plate(area, mid, 250, phone ? .7 : 1);
  for (let i = 0; i < 26; i++) {
    const a = (i * .6180339) % 1, b = (i * .7548776) % 1;
    glow(area[0] + a * area[2], area[1] + b * area[3] * .6, 9, 9, [.8, .85, 1], .25 + .35 * Math.sin(time * (1.1 + a) + i * 4), .1);
  }
  for (let i = 0; i < 2; i++) put("shaft", mid + (i - .5) * 190 * k + 12 * Math.sin(time * .2 + i), 190, { k: k * 1.4, turn: .34, fade: .2 + .07 * Math.sin(time * .5 + i * 2), fx: 0 });
  // The two hoops stand at right angles to each other and turn with the words.
  const centre = base - unit, hoops = [["ringA", turn], ["ringB", turn + Math.PI / 2]] as const;
  for (const [name, a] of hoops) put(name, mid, centre, { k: k * .98, wide: Math.max(.035, Math.abs(Math.cos(a))), fade: .8 });

  const far = [0, 1, 2, 3, 4, 5].sort((a, b) => m[b].v - m[a].v);
  const size = (i: number) => k / (1 + .1 * m[i].v);
  for (const i of far) {
    const p = m[i], name = figures[i], how = { k: size(i), turn: m[9 + i].x }, [lx, ly] = point(name, "loop", p.x, p.y, how);
    line([lx, ly], [p.x, area[1] - 30], 1.1, thread, .75 - .12 * p.v, 0);
  }
  // The straight link, with a pearl at every quarter step, a large one at each whole step.
  const length = m[7].v, steps = Math.floor((length - .05) / .25);
  const along = (t: number) => [one.x + (two.x - one.x) * t, one.y + (two.y - one.y) * t] as const;
  const glass = (i: number) => {
    const p = m[i], name = figures[i], picked = i === input[1] || i === input[2], s = size(i), breath = 1 + .06 * Math.sin(time * 2.3 + i * 1.7);
    if (picked) glow(p.x, p.y, 235 * s * breath, 235 * s * breath, inside[name], .5 + .3 * won, .4);
    put(name, p.x, p.y, { k: s, turn: m[9 + i].x });
    glow(p.x, p.y, 74 * s * breath, 74 * s * breath, flame, name === "blank" ? .12 : picked ? .62 : .34, .25);
  };
  const back = far.filter(i => i !== input[1] && i !== input[2]), pair = far.filter(i => i === input[1] || i === input[2]);
  for (const i of back.filter(i => m[i].v > m[pair[1]].v)) glass(i);
  glass(pair[0]);
  line([one.x, one.y], [two.x, two.y], 2.2, [1, .82, .46], .95, 0);
  for (let j = 1; j <= steps; j++) {
    const [x, y] = along(j * .25 / length), whole = j % 4 === 0;
    put(whole ? "bead-big" : "bead", x, y, { k, fx: 0 });
    glow(x, y, (whole ? 40 : 22) * k, (whole ? 40 : 22) * k, [1, .9, .65], .55);
  }
  glass(pair[1]);
  for (const i of back.filter(i => m[i].v <= m[pair[1]].v)) glass(i);

  const target = input[6];
  if (target >= 0) for (const side of target ? [-1, 1] : [1]) {
    const x = (one.x + two.x) / 2 + side * unit * target / 2;
    put("sight", x, one.y, { k: k * (1.05 - .08 * won) });
    if (won > .01) glow(x, one.y, 210 * k, 210 * k, [.3, 1, .7], won * .55);
  }
  if (phone) line([m[7].x, m[7].y], [m[8].x, m[8].y], 5, [.78, .52, .2]);
  put("knob", m[6].x, m[6].y, { k: phone ? .72 : 1 });
  glow(m[6].x, m[6].y, 84, 84, [.15, .9, .6], .5);
  for (let i = 0; i < 2; i++) {
    const a = time * (.5 + i * .17) + i * 3, home = m[input[1 + i]];
    put("moth" + [0, 1, 2, 3, 2, 1][Math.floor(time * 11 + i * 2) % 6], home.x + Math.cos(a) * 62 * k, home.y - 20 * k + Math.sin(a * 1.7) * 34 * k, { k: k * .9, wide: Math.sin(a) > 0 ? -1 : 1 });
  }
}
