import type { Look } from "@/viz/kit/paint/Painted";

/** The lagoon's sheet of water: 160 by 70 heights, as the Blood program lays them out. */
const WATER = [-140, -86, 160 * 8, 70 * 9.6] as const, HEAD = 12;
const votes = [[.55, .36, .72], [.98, .55, .16]] as const;

/** Boats and a glass float on a lagoon. Marks: the float, each boat, then how each of them leans. */
export function draw({ art, put, plate, point, tile, ring, glow, area, marks, ink, input, time, phone }: Look) {
  const k = phone ? .62 : 1, mid = phone ? 180 : 500, ux = phone ? 53 : 138, uy = phone ? 68 : 75;
  const n = input[7], q = marks[0], cast = input[6] > 0, scale = input[3];
  art.water(WATER, ink.subarray(HEAD, HEAD + 11200));
  plate(area, mid, 250, phone ? .7 : 1, 31);
  if (input[8]) {
    const w = 5.5 * ux / 32, h = 5.5 * uy / 32;
    for (let i = 0; i < 1024; i++) tile(mid + ((i % 32) - 15.5) * w, 246 + (Math.floor(i / 32) - 15.5) * h, w * 1.18, h * 1.18, votes[input[11 + n * 4 + i]], .36);
  }
  for (let i = 0; i < 3; i++) {
    // a shoal far below, each on its own slow round
    const a = time * (.09 + i * .02) + i * 2.1, x = mid + Math.cos(a) * (240 + i * 55) * k, y = 255 + Math.sin(a) * (95 + i * 22);
    const dir = Math.cos(a + Math.PI / 2) > 0 ? 1 : -1;
    put("fish-" + Math.floor(time * 5 + i) % 3, x, y, { k: k * .8, wide: dir, fade: .55, fx: 0 });
  }
  if (cast && q.v > .01) {
    ring(q.x, q.y, ux * q.v / scale, uy * q.v, [1, .98, .82], 1, phone ? 1.2 : 1.9);
  }
  const boats = Array.from({ length: n }, (_, i) => i).sort((a, b) => marks[1 + a].y - marks[1 + b].y);
  let floated = false;
  const buoy = () => {
    const lean = marks[1 + 2 * n], won = lean.v;
    if (won > .01) { put("blossom", q.x, q.y + 4, { k: k * (.55 + .45 * won), fade: won }); glow(q.x, q.y, 260 * k, 170 * k, [.9, .6, .25], won * .6); }
    put("float", q.x + 9 * k, q.y + 12 * k, { k: k * 1.02, fx: 1, fade: .42 });
    put("float", q.x, q.y + lean.y, { k, turn: lean.x });
    glow(q.x - 7 * k, q.y - 9 * k + lean.y, 62 * k, 62 * k, [.55, .4, .12], .55);
    floated = true;
  };
  for (const i of boats) {
    const p = marks[1 + i], lean = marks[1 + n + i], name = input[11 + 4 * i + 2] ? "date" : "plum";
    if (!floated && p.y > q.y) buoy();
    const how = { k, turn: lean.x }, y = p.y + lean.y * .6;
    // its shadow lies on the sand under the clear water, away from the sun
    put(name, p.x + 15 * k, p.y + 17 * k, { k, fx: 1, fade: .4 });
    if (lean.v < .98) put(name, p.x, y, how);
    if (lean.v > .01) put(name + "-sail", p.x, y, { ...how, up: .35 + .65 * lean.v, fade: Math.min(1, lean.v * 3) });
    if (p.v && lean.v > .9) {
      const [mx, my] = point(name + "-sail", "mast", p.x, y, how);
      glow(mx, my, 34 * k, 34 * k, [1, .85, .5], .8);
    }
  }
  if (!floated) buoy();
  for (let i = 0; i < 2; i++) {
    const t = time * 33 + i * 690, x = area[0] + (t % (area[2] + 300)) - 150, y = area[1] + area[3] * (.3 + .38 * i) + 34 * Math.sin(t * .006);
    const gull = "gull-" + [0, 1, 2, 3, 2, 1][Math.floor(time * 6 + i * 3) % 6];
    put(gull, x + 60, y + 78, { k: k * .9, fx: 1, fade: .22 });
    put(gull, x, y, { k });
  }
}
