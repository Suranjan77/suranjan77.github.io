import type { Look, Mark } from "@/viz/kit/paint/Painted";

const gold = [1, .46, .08] as const;
type Point = readonly [number, number];
const river = [-140, -86, 1280, 672] as const;
const surfaceSize = 160 * 70;

function reach({ art, plate, area, phone, time, put, glow, line }: Look, surface: Float32Array, life: Float32Array) {
  const mid = phone ? 180 : 522;
  const scale = plate(area, mid, 250, phone ? .7 : .965);
  if (time) {
    art.water(river, surface);
    // The shared colour key includes moonlit roof tiles. Restrict the
    // lighting pass to open water, in source pixels of the fixed plate.
    const light = (left: number, top: number, w: number, h: number, alpha: number) => {
      art.add(["scenes/linked-lists/plate", left / 2880, top / 1620, w / 2880, h / 1620],
        mid + (left + w / 2 - 1440) * scale / 2, 250 + (top + h / 2 - 810) * scale / 2,
        w * scale / 2, h * scale / 2, 0, alpha, 31);
    };
    light(668, 0, 1544, 1620, .9);
    for (let i = 0; i < 6; i++) {
      light(648 - i * 20, 365, 20, 910, .9 - i * .15);
      light(2212 + i * 20, 333, 20, 910, .9 - i * .15);
    }
    for (let i = 0; i < 3; i++) {
      const j = 32 + i * 3, age = life[j + 2];
      if (age > 1.25) continue;
      const radius = 5 + age * 81;
      // Moonlight catches only broken arcs of the crest.
      for (const r of [radius, radius - 14]) if (r > 6) {
        const edge = (n: number): Point => [life[j] + r * Math.cos(n * Math.PI / 22), life[j + 1] + .6 * r * Math.sin(n * Math.PI / 22)];
        for (let n = 0; n < 44; n++) {
          const light = .45 + .55 * Math.sin(n * .52 + age * 6);
          if (light > .12) line(edge(n), edge(n + 1.07), 1.2, [.72, .92, 1],
            light * (1 - age / 1.25) ** 2 * (i === 2 ? .44 : .85));
        }
      }
    }
    for (let i = 0; i < 7; i++) {
      const j = 44 + 3 * i, x = life[j], y = life[j + 1], turn = life[j + 2];
      const k = (phone ? .44 : .68) * (1 + .09 * (i % 3));
      const fade = .8 * Math.max(0, Math.min(1, x / 36, ((phone ? 295 : 1000) - x) / 36));
      put(i % 2 ? "tip" : "leaf", x, y + 2, { k, turn, fx: 1, fade });
      put(i % 2 ? "tip" : "leaf", x, y, { k, turn, fade });
    }
  }
  if (phone) put("bank", 281, -31, { k: 1.11 });
  else put("shoal", 654, 59, { k: .94 });
  if (time) for (let i = 0; i < 6; i++) {
    const t = time * (.63 + i * .06) + 4.6 * i;
    const x = (phone ? 310 : 409 + 96 * i) + 13 * Math.cos(t) + 6 * Math.sin(t * 1.6);
    const y = (phone ? 36 + i * 54 : 30) + 11 * Math.sin(t * .83);
    const flash = Math.max(0, Math.sin(t * 1.83)) ** 3;
    glow(x, y, 36, 36, [1, .7, .08], flash * .58);
    glow(x, y, 6, 6, [1, 1, .58], flash * 2, .1);
  }
}

// Mark 0 is the lamp, 1..11 are hulls, 12..14 the offers, 15..25 the
// corresponding hull attitudes. Each of the ten possible links has six marks.
export function draw(look: Look) {
  const { put, point, line, glow, marks: m, phone, input, ink, time } = look;
  const surface = ink.subarray(12, 12 + surfaceSize), life = ink.subarray(12 + surfaceSize, 12 + surfaceSize + 128);
  reach(look, surface, life);
  const mid = phone ? 180 : 500, k = phone ? .56 : .86;
  // Keep the measured positions (and their labels) steady. Heave and roll
  // affect only paint, reflections and the cleats that carry the rope.
  const afloat = (p: Mark, i: number) => ({ ...p, y: p.y + life[2 * i] });
  const lamp = afloat(m[0], 0);
  const height = (x: number, y: number) => {
    const u = Math.max(0, Math.min(158, (x + 136) / 8)), v = Math.max(0, Math.min(68, (y + 81.2) / 9.6));
    const a = Math.floor(u), b = Math.floor(v), j = b * 160 + a;
    const sample = (n: number) => surface[n] + (surface[n + 1] - surface[n]) * (u - a);
    return sample(j) * (1 - v + b) + sample(j + 160) * (v - b);
  };
  for (let j = 68; j < 128; j += 5) {
    const remaining = life[j + 4];
    if (!remaining) continue;
    const dx = life[j + 2], dy = life[j + 3], speed = Math.hypot(dx, dy);
    const spread = (phone ? .61 : 1) * (9 + 81 * (.68 - remaining));
    for (const side of [-1, 1]) {
      const x = life[j] - side * dy / speed * spread;
      const y = life[j + 1] + side * dx / speed * spread * .6;
      const crest = height(x, y);
      const shine = speed * remaining * (.76 + .24 * Math.tanh(crest));
      const rim = y - crest + side * ((j % 3) - 1) * 1.4;
      glow(x, rim, 30, 7, [.3, .75, 1], shine * .42);
      line([x - 4, rim], [x + 1 + j % 4, rim], 1.25, [.68, .95, 1], shine);
    }
  }

  const hulls = m.slice(1, 12).map((p, i) => {
    const way = m[15 + i], size = k * (i > 5 ? 1 - .17 * way.v : 1);
    const name = i === 0 ? "quill" : i <= 5 && way.v < .98 ? "green" : i > 5 || way.y < .5 ? "unlit" : "book";
    return { p: afloat(p, i + 1), i, name, way, how: { k: size, turn: way.x + life[2 * i + 3] } };
  });
  const floating = hulls.filter(({ p, i }) => !i || p.v).sort((a, b) => a.p.y - b.p.y);
  function water(name: string, { x, y }: Mark, size: number, wide = 1) {
    put(name, x, y + 10 * size, { k: size, wide, fx: 1, fade: .87 });
    const slope = height(x, y + 35) - height(x, y + 24);
    put(name + "-light", x + slope * 2, y, { k: size, wide, fx: 0, fade: .68 + .28 * Math.tanh(slope) });
  }
  for (const { p, name, how } of floating) water(name, p, how.k);
  const ferry = phone ? .55 : .93, face = phone ? -1 : 1;
  water("lamp", lamp, ferry, face);
  const how = { k: ferry, wide: face, turn: life[1] };
  const [lx, ly] = point("lamp", "flame", lamp.x, lamp.y, how);
  glow(lx, ly, 268 * ferry, 240 * ferry, gold, input[2] ? 1 : .72);
  function reflection(x: number, y: number, size: number, strength: number) {
    for (let i = 0; i < 13; i++) {
      const v = y + (15 + 4 * i) * size;
      const slope = height(x, v - 5) - height(x, v + 5);
      const light = Math.max(.02, Math.min(1, .55 + .62 * slope));
      const shift = (height(x - 6, v) - height(x + 6, v)) * 5;
      glow(x + shift + (i % 3 - 1) * 4 * size, v, (23 + 26 * light - i) * size,
        5 * size, gold, strength * light * (1 - i / 13), .22);
    }
  }
  reflection(lx, ly, ferry, 1.2);
  if (time && !phone) {
    reflection(186, 384, 1.15, .93);
    reflection(812, 384, 1.15, .93);
  }
  for (const { p, i, name, how, way } of floating) {
    const warmth = Math.max(0, 1 - Math.abs(i - lamp.v));
    if (way.y) glow(p.x, p.y + 6, 244 * how.k, 120 * how.k, gold, .44 * way.y);
    put(name, p.x, p.y, how);
    if (name === "green") {
      put("book", p.x, p.y, { ...how, fade: way.v });
    } else if (i && i <= 5 && way.y > 0 && way.y < 1) {
      put(way.y < .5 ? "book" : "unlit", p.x, p.y, { ...how, fade: Math.min(way.y, 1 - way.y) });
    }
    if (warmth) glow(p.x, p.y, 175 * how.k, 113 * how.k, gold, warmth * .69);
  }
  // Resolve the moving cleats on the painted hulls. On the narrow river
  // successive barges face opposite ways, so the tow line zigzags down it.
  const cleat = (i: number, right: boolean) => {
    const { p, name, how } = hulls[i];
    return point(name, right ? "loop" : "mast", p.x, p.y, how);
  };
  for (let i = 1; i <= 10; i++) {
    const at = 26 + (i - 1) * 6, { x: off, y: cast, v: prev } = m[at];
    if (prev < 0 || cast <= off) continue;
    const right = !phone || (i > 5 ? i - 5 : i) % 2 === 1;
    const a = cleat(prev, right), b = cleat(i, phone ? right : false);
    const sample = (u: number, sag: number): Point => {
      const t = off + u * (cast - off), arc = 4 * cast * (1 - cast) * u;
      return [
        a[0] + (b[0] - a[0]) * t + (phone ? (right ? 1 : -1) * sag : 0),
        a[1] + (b[1] - a[1]) * t + (phone ? 0 : sag) - 27 * arc + 40 * off * (1 - off) * (1 - u),
      ];
    };
    let last = sample(0, 0);
    for (let j = 1; j <= 6; j++) {
      const next = j === 6 ? sample(1, 0) : sample(m[at + j].x, m[at + j].y * (cast - off));
      const w = phone ? 2.2 : 2.8;
      // Overlap the ends at bends so that strand highlights never open a gap.
      const joint: Point = [next[0] + (next[0] - last[0]) * .09, next[1] + (next[1] - last[1]) * .09];
      line(last, joint, w + 1, [.17, .055, .04]);
      line(last, joint, w, i > 5 ? [.67, .53, .4] : [.95, .47, .12]);
      line(last, joint, w * .6, [1, .9, .55], .97, 13);
      last = next;
    }
  }
  put("lamp", lamp.x, lamp.y, how);
  const [handX, handY] = point("lamp", "loop", lamp.x, lamp.y, how);
  const stroke = life[30];
  put("oar", handX, handY, { k: ferry, wide: face, turn: life[1] + face * (1.36 + stroke * .73) });
  glow(lx, ly, 95 * ferry, 95 * ferry, [1, .68, .16], 1);

  const pier = phone ? .59 : 1, y = phone ? 443 : 434;
  for (let i = 12; i <= 14; i++) if (m[i].v) {
    const p = afloat(m[i], i);
    water("green", p, k);
    put("green", p.x, p.y, { k, turn: life[2 * i + 1] });
  }
  put("jetty", mid, y, { k: pier });
  for (const side of [-1, 1]) glow(mid + side * 296 * pier, y, 152 * pier, 150 * pier, gold, .55);
}
