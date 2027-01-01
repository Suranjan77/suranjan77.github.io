import type { Look, Mark } from "@/viz/kit/paint/Painted";

const gold = [1, .69, .23] as const, brass = [.65, .31, .08] as const, dark = [.12, .055, .08] as const;

// Keep the number on its enamel cartouche. Where a taller stack passes in
// front, put it just inside the track, with a short leader back to the tray.
export function plaque(m: readonly Mark[], i: number, phone: boolean) {
  const p = m[10 + i], hub = m[9];
  const covered = m.slice(20, 32).some((b, j) => {
    const scale = m[34 + j];
    return !scale.y && scale.v > p.v && Math.abs(b.x - p.x) < 62 * scale.x + 10 && Math.abs(b.y - p.y) < 11 * scale.x + 10;
  });
  if (!covered) return p.x;
  // Beside the near curve, shift *away* from the next stack. At
  // the ends of the ellipse the two trays line up vertically instead.
  const centre = Math.sign(hub.x - p.x);
  return p.x + centre * (p.v > .5 ? (phone ? -14 : -22) : (phone ? 84 : 64));
}

// Painted queues the SVG render after the WebGL frame. At carousel speed
// even one frame leaves the numbers behind. Move the existing SVG groups
// (including their Press targets) in the same frame as their trays.
export function align(layer: SVGGElement | null, m: readonly Mark[], phone: boolean) {
  if (!layer) return;
  const place = (node: SVGElement, x: number, y: number, visible: boolean) => {
    const position = `translate(${x}px, ${y}px)`, opacity = visible ? "1" : "0";
    if (node.style.transform !== position) node.style.transform = position;
    if (node.style.opacity !== opacity) node.style.opacity = opacity;
  };
  layer.querySelectorAll<SVGGElement>("[data-bay]").forEach((node, i) => {
    const p = m[10 + i], x = plaque(m, i, phone);
    const passing = m.slice(20, 32).some((b, j) => {
      const f = m[34 + j];
      return f.y > 0 && Math.abs(b.x - x) < 65 * f.x + 8 && Math.abs(b.y - p.y) < 19 * f.x + 8;
    });
    place(node, x, p.y, !passing);
  });
  const token = layer.querySelector<SVGElement>("[data-ticket]");
  if (token) place(token, m[48].x, m[48].y, m[47].v > 0 && m[47].v < 1);
}

// Project a flat part from its two screen-space edge vectors. The kit takes
// a rotation, width, height and shear, so resolve the second edge into
// components along and across the first. The plate is never transformed.
function panel({ art, cels }: Look, name: string, x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const sheet = "scenes/hash-tables/cels", [w, h] = art.size(sheet)!;
  const [l, t, u, v] = cels[name].rect;
  const width = Math.hypot(ax, ay), cross = ax * by - ay * bx;
  if (cross <= .1) return;
  art.add([sheet, l / w, t / h, u / w, v / h], x, y, width, cross / width, Math.atan2(ay, ax), 1, 30, (ax * bx + ay * by) / cross);
}

function outside({ put, glow, marks: m, line, phone, area }: Look, scale: number) {
  const { x: branch, y: flame, v: cat } = m[51];
  const u = (x: number) => (phone ? 180 : 548) + (x / 2 - 720) * scale;
  const v = (y: number) => 250 + (y / 2 - 405) * scale;
  let x = u(250), y = v(598);
  for (const link of m.slice(52, 59)) {
    put("rope", x, y, { k: scale, turn: link.v });
    x += link.x * 18 * scale;
    y += link.y * 18 * scale;
  }
  put("pull", x, y, { k: scale, turn: m[58].v });
  put("cat" + cat, u(203) + 2, v(1216) + 4, { k: scale, fx: 1, fade: .72 });
  put("cat" + cat, u(203), v(1216), { k: scale });
  for (const [px, py, r] of [[422, 507, 1], [418, 1321, 1.5], [1701, 281, .78], [2626, 531, 1], [2839, 799, 1.4]]) {
    const a = u(px), b = v(py), k = r * scale;
    const heat = .46 + .45 * flame;
    glow(a, b - 7 * k, 87 * k, 106 * k, [1, .45, .06], heat);
    line([a, b], [a + 2 * branch, b - k * (6 + heat * 8)], 3.6 * k, [1, 1, .72], heat);
  }
  // Light through the moving branches, concentrated in the existing
  // pools of sunlight. Each gap casts several smaller flecks.
  for (const [px, py] of [[812, 733], [1035, 700], [680, 1154], [1380, 1317], [2076, 1135], [2381, 875], [1511, 749]]) {
    if (u(px) < area[0] - 95 || u(px) > area[0] + area[2] + 95) continue;
    for (let i = 0; i < 12; i++) {
      const dx = (i * 47 % 133) - 60 + branch * (15 + i * 2);
      const dy = (i * 37 % 58) - 30 - branch * (10 - i);
      glow(u(px) + dx * scale, v(py) + dy * scale, 38 * scale, 15 * scale, [1, .64, .18], .5 + .28 * branch, .1);
    }
  }
}

function leaves({ put, marks: m, phone }: Look, layer: number) {
  for (let j = 0; j < 14; j++) {
    const p = m[79 + j * 2], state = m[80 + j * 2];
    if (state.v !== layer) continue;
    const k = (phone ? .42 : .62) * (1 + .18 * (j % 3)), name = "leaf" + (j % 2);
    const how = { k, turn: p.v, fade: state.y, wide: state.x ? .67 + .3 * Math.cos(p.v * 2) : 1 };
    if (state.x < 32) put(name, p.x + 1 + state.x / 3, p.y + 2 + state.x, { ...how, fx: 1, fade: state.y * .6 * (1 - state.x / 32) });
    put(name, p.x, p.y, how);
  }
}

function ride(look: Look, k: number, crown: number) {
  const { put, art, marks: m, line } = look;
  const { x, y, v: angle } = m[50], c = Math.cos(angle), s = Math.sin(angle);
  const shade = (x: number, y: number, w: number, h: number, opacity: number) =>
    art.add(["scenes/hash-tables/cels", 0, 0, 0, 0], x, y, w * k, h * k, 0, opacity, 22);
  put("deck", x, y, { k, fx: 0 });
  // A rigid disc in the plane of the turntable, foreshortened along y.
  panel(look, "dial", x, y - 11.5 * k, 241 * k * c, 168 * k * s, -241 * k * s, 168 * k * c);
  shade(x + 30 * k, y - 61 * k, 624, 341, .51);
  leaves(look, 1);
  // Brass sockets on the outer ring move with each post. The floor
  // carries the load through a short stay behind the parcel trays.
  const posts = Array.from({ length: 10 }, (_, i) => {
    const a = (i + .5) * Math.PI / 5 - angle, depth = Math.cos(a);
    return { i, px: x + 223 * k * Math.sin(a), depth, base: y + 141 * k * depth - 5 * k };
  }).sort((a, b) => a.depth - b.depth);
  const column = ({ px, depth, base }: typeof posts[number]) => {
    const top = crown - 35 * k + 16 * k * depth, height = (base - top) / 212;
    const socketX = x + (px - x) * 1.26, socketY = y - 6 * k + 178 * k * depth;
    line([px, base], [socketX, socketY], 3.8 * k, brass);
    line([px, base - k], [socketX, socketY - k], 1.6 * k, gold);
    shade(socketX + 3 * k, socketY + 2 * k, 24, 14, .8);
    put("cog", socketX, socketY, { k: .16 * k, wide: 1.45, turn: 0 });
    shade(px, base, 55, 15, .74);
    put("post", px + 4 * k, base + 2 * k, { k: height, wide: .53 * k / height, fx: 1, fade: .48 });
    put("post", px, base, { k: height, wide: (.57 + .12 * depth) * k / height });
  };
  posts.filter(p => p.depth < 0).forEach(column);
  const foot = y - 12 * k, shaft = k * .86;
  for (let h = foot - 82 * shaft; h > crown - 28 * k; h -= 19 * shaft) put("shaft", x, h, { k: shaft });
  put("pillar", x + 12 * k, foot + 3 * k, { k: shaft, fx: 1, fade: .52 });
  put("pillar", x, foot, { k: shaft });
  posts.filter(p => p.depth >= 0).forEach(column);

  // One shared vertex at the peak and twenty along the eaves. Back
  // faces disappear behind the front panels as the mill drives the ring.
  const peak = crown - 141 * k;
  const rim = (a: number) => [x + 262 * k * Math.sin(a), crown - 45 * k + 16 * k * Math.cos(a)];
  const panels = Array.from({ length: 20 }, (_, i) => {
    const a = i * Math.PI / 10 - angle;
    const [l, t] = rim(a - Math.PI / 20), [r, b] = rim(a + Math.PI / 20);
    return { i, l, t, r, b, depth: Math.cos(a) };
  }).sort((a, b) => a.depth - b.depth);
  for (const { i, l, t, r, b } of panels) {
    const dx = (l + r) / 2 - x, dy = (t + b) / 2 - peak;
    panel(look, "cloth" + (i % 2), x + dx / 2, peak + dy / 2, (r - l) * 1.025, (b - t) * 1.025, dx, dy);
  }
  for (const { l, t, r, b, depth } of panels) {
    if (depth <= 0) continue;
    panel(look, "hem", (l + r) / 2, (t + b) / 2 + 10 * k, (r - l) * 1.055, b - t, 0, 36 * k);
  }
  put("vane", x, peak + 6 * k, { k });
  for (const { px, depth, i } of posts) {
    if (depth < 0) continue;
    let a = px, b = crown - 25 * k + depth * 16 * k;
    for (const link of m.slice(59 + i * 2, 61 + i * 2)) {
      const u = a + link.x * 6 * k, v = b + link.y * 6 * k;
      line([a, b], [u, v], 2.4 * k, brass);
      line([a, b], [u, v], 1.1 * k, gold);
      a = u; b = v;
    }
    put("silk", a, b, { k: .47 * k, turn: m[60 + i * 2].v });
  }
  leaves(look, 2);
  leaves(look, 3);
}

export const slateY = (y: number, k: number) => y - 90 * k;

/** 0 crank, 1–8 rollers, 9 hub, 10–19 trays, 20–31 books, 32–33
 * reader and stop, 34–45 book scale/lift/depth, 46–49 belt and ticket.
 * 50 shaft, 51 branch/flame/cat, 52–58 rope, 59–78 tassels, 79–106 leaves. */
export function draw(look: Look) {
  const { put, plate, area, line, glow, marks: m, input, phone } = look;
  const scale = plate(area, phone ? 180 : 548, 250, phone ? .7 : 1);
  outside(look, scale);
  leaves(look, 0);
  const hub = m[9], front = m[33], gear = m[0], arm = m[32];
  const [start, end, ticket, elbow] = m.slice(46);
  const deck = phone ? .565 : 1, size = start.v, wheel = phone ? .56 : .94;
  const mid = (m[1].x + m[7].x) / 2, y = m[1].y;
  const crown = phone ? 49 : 66;
  const shadow = (name: string, x: number, y: number, k: number, fade: number, turn = 0) =>
    put(name, x, y, { k, fx: 1, fade, turn });
  const rod = (x: number, y1: number, y2: number, width: number) => {
    line([x, y1], [x, y2], width, dark);
    line([x, y1], [x, y2], width * .8, brass);
    line([x - width * .19, y1], [x - width * .19, y2], width * .22, gold);
  };

  shadow("deck", hub.x + 31 * deck, hub.y + 20 * deck, deck, .55);
  shadow("deck", hub.x + 9 * deck, hub.y + 7 * deck, deck, .76);
  ride(look, deck, crown);

  // A leather drive belt over brass pulleys. The two runs meet at a
  // single elbow, above the slate on phones.
  const belt = (a: Mark, b: Mark) => {
    const u = [a.x, a.y] as const, v = [b.x, b.y] as const;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    const pos = (t: number, d: number) => [a.x + (dx * t - dy * d) / len, a.y + (dy * t + dx * d) / len] as const;
    line(u, v, 13, dark);
    for (const side of [-1, 1]) {
      line(pos(0, side * 8), pos(len, side * 8), 2, dark);
      line(pos(0, side * 7), pos(len, side * 7), 1.1, gold);
    }
    for (let t = (end.v * 24) % 8; t < len; t += 8) {
      line(pos(t, -5), pos(t, 5), 3, brass);
      line(pos(t - 1.4, -5), pos(t - 1.4, 5), .8, gold);
    }
  };
  belt(start, elbow);
  belt(elbow, end);
  for (const p of [elbow, end]) put("wheel", p.x, p.y, { k: .25, turn: Math.PI * (.5 + 2 * end.v) });
  if (end.v > 0 && end.v < 1) {
    put("wheel", ticket.x, ticket.y, { k: .29 });
    glow(ticket.x, ticket.y, 82, 82, gold, .8);
  }

  const bays = m.slice(10, 20).map((p, i) => ({ p, i })).sort((a, b) => a.p.v - b.p.v);
  const books = m.slice(20, 32);
  const parcel = (i: number) => {
    const b = books[i], { x: k, y: lift } = m[34 + i], name = "book" + (i % 3);
    const turn = lift * (i % 2 === 0 ? -.23 : .19);
    shadow(name, b.x + k * (2 + lift * 15), b.y + k * (3 + lift * 30), k, .6 - lift * .45, turn);
    put(name, b.x, b.y, { k, turn });
  };
  for (const { p } of bays) {
    const k = (phone ? .35 : .51) + p.v * (phone ? .29 : .44);
    shadow("bay", p.x + 9 * k, p.y + 6 * k, k, .66);
  }
  for (const { p, i } of bays) {
    const k = (phone ? .35 : .51) + p.v * (phone ? .29 : .44);
    put("bay", p.x, p.y, { k });
    if (ticket.v === i) glow(p.x, p.y, 160 * k, 66 * k, input[4] ? [.25, 1, .5] : gold, .66);
    books.forEach((b, j) => {
      if (Math.floor(b.v / 10) === i && !m[34 + j].y) parcel(j);
    });
  }
  books.forEach((_, j) => { if (m[34 + j].y) parcel(j); });
  if (ticket.v >= 0 && input[5] < 0) {
    const k = phone ? .18 : .64;
    rod(arm.x + 69 * k, end.y, arm.y, phone ? 5 : 8);
    shadow("arm", arm.x + 2, arm.y + 3, k, .66);
    put("arm", arm.x, arm.y, { k });
    const eye = phone ? .43 : .72, axle = arm.x + 69 * k;
    shadow("owl", axle + 2, arm.y + 2, eye, .72);
    put("owl", axle, arm.y, { k: eye });
    const tint = arm.v === input[1] ? [.29, 1, .55] as const : gold;
    glow(arm.x, arm.y, 52, 40, tint, .72);
    for (const side of [-1, 1]) glow(axle + side * eye * 9, arm.y - eye * 4, eye * 23, eye * 23, tint, .92);
    if (arm.v >= 0) {
      const span = phone ? 26 : 33;
      line([hub.x - span, arm.y + 7 * size], [hub.x + span, arm.y + 7 * size], 1.5, tint);
    }
  }
  put("arm", front.x, front.y + (phone ? 14 : 20), { k: phone ? .23 : .34, turn: -Math.PI / 2 });

  shadow("mill", mid + 21 * size, y + 16 * size, size, .46);
  shadow("mill", mid + 5 * size, y + 6 * size, size, .72);
  put("mill", mid, y, { k: size, fx: 0 });
  for (let j = 0; j < 4; j++) {
    const p = m[1 + j * 2], drum = m[2 + j * 2];
    if (drum.v > 0 && drum.v < 1) {
      glow(p.x, p.y + (drum.v - .5) * 41 * size, 95 * size, 72 * size, gold, .58);
      glow(p.x, drum.y, 104 * size, 42 * size, gold, .54);
    }
  }
  const angle = (gear.v - 1) * Math.PI / 5;
  // Meshed spur gears. The driven ten-tooth gear shares the crank's
  // angle. Successive gears reverse, with half a pitch of clearance.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const x = mid + side * (180 + 18 * j) * size, cy = y + (2 + j * 44) * size;
      const turn = j ? Math.PI / 10 - angle : angle;
      shadow("cog", x + 2, cy + 3, size * .72, .75, turn);
      put("cog", x, cy, { k: size * .72, turn });
    }
  }
  const sy = slateY(y, size);
  shadow("slate", mid + 3, sy + 4, size, .75);
  put("slate", mid, sy, { k: size });
  shadow("wheel", gear.x + 6, gear.y + 6, wheel, .67, angle);
  put("wheel", gear.x, gear.y, { k: wheel, turn: angle });
}
