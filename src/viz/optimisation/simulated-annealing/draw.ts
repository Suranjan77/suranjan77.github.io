import type { Look } from "@/viz/kit/paint/Painted";

const gold = [1, .72, .3] as const, fire = [1, .48, .12] as const;

/** Balloons among needle peaks. Each rock sinks into the sea of cloud to the height its cost asks for. */
export function draw({ put, plate, point, glow, line, area, marks: m, input, time, phone }: Look) {
  const paired = !!input[1], k = phone ? .56 : 1, mid = phone ? 180 : 500, heat = input[2], unit = m[1].v, zero = m[1].y;
  plate(area, mid, 250, phone ? .7 : 1);
  for (let i = 0; i < 3; i++) {
    const t = time * 15 + i * 130, x = area[0] + area[2] + 120 - t % (area[2] + 300);
    put("cranes" + (Math.floor(time * 7 + i * 2) % 6 + 1), x + i * 46, 92 + i * 24 + 9 * Math.sin(t * .02), { k: k * (.62 - i * .08), wide: -1 });
  }
  const balloon = (name: string, x: number, y: number, size: number, turn: number, flame: number) => {
    // the basket swings under the silk, so the whole leans round its floor
    const how = { k: size, turn: turn + .012 * Math.sin(time * .9 + x) }, [fx, fy] = point(name, "flame", x, y, how);
    put(name, x, y, how);
    const beat = flame * (1 + .12 * Math.sin(time * 31) + .08 * Math.sin(time * 47));
    put("flame" + (Math.floor(time * 13) % 4 + 1), fx, fy, { ...how, k: size * (.45 + beat), fx: 0 });
    glow(fx, fy - 42 * size, 190 * size, 210 * size, fire, .2 + beat * .75, .3);
    glow(fx, fy, 60 * size, 60 * size, gold, .5 + beat * .5);
  };
  const cloud = (y: number, pace: number, size: number, fade = 1) => {
    // Every second piece is mirrored, so that each end meets its own image.
    const wide = 1440 * size, two = wide * 2, from = area[0] - wide / 2 - (((time * pace) % two) + two) % two;
    for (let i = 0, x = from; x < area[0] + area[2] + wide; i++, x += wide - 1) put("cloudfront", x, y, { k: size, wide: i % 2 ? -1 : 1, fade, fx: 0 });
  };
  const lamp = (x: number, y: number, size: number, lit: number) => { put("lantern", x, y, { k: size }); glow(x, y - 9 * size, 88 * size, 88 * size, [.25, .95, .55], lit); };

  if (paired) {
    const size = phone ? .36 : .8;
    for (let j = 0; j < 7; j++) put("peakS" + [1, 3, 2, 4, 3, 1, 2][j], m[2 + j].x, m[2 + j].y, { k: size, wide: j > 3 ? -1 : 1 });
    for (const j of [0, 1]) lamp(m[10 + 2 * j].x, m[10 + 2 * j].y + (phone ? 7 : 15), phone ? .5 : .85, j ? .25 : .7);
    for (const j of [0, 1]) balloon(j ? "balloon" : "balloon-green", m[9 + 2 * j].x, m[9 + 2 * j].y, phone ? .27 : .5, m[13 + j].x, .12 + .5 * m[13 + j].y + .02 * (j ? input[2] * .65 : input[2]));
  } else {
    const [, , top, rim, feet, air] = m, hidden = input[19] > 0 && !input[5];
    if (input[19]) {
      const y = zero - input[20] * unit, pole = 60 * k;
      put("flagred", rim.x + 92 * k, y + pole, { k });
      line([rim.x - 70 * k, y], [rim.x + 92 * k, y], 1.6, [.9, .2, .14], .9, 60);
    }
    put("peakB", rim.x, rim.y, { k });
    put("peakA", top.x, zero, { k });
    lamp(top.x - 62 * k, zero + 3 * k, k, .6);
    if (!hidden) put("ring", top.x, top.y, { k, turn: .02 * Math.sin(time), fx: 30 });
    if (air.v > .01) for (let i = 0; i < 5; i++) glow(rim.x + (i - 2) * 46 * k, rim.y - 14 * k - 9 * Math.sin(i * 2 + time), 80 * k, 80 * k, gold, air.v * .55);
    balloon("balloon", feet.x, feet.y, k, air.x, air.y);
  }
  const shelf = phone ? 408 : 404;
  cloud(shelf - 14, 5, 1.12);
  cloud(shelf + 26, -9, 1);
  // The heat stands in the glass as a column of light.
  const grip = m[0], foot = 410, slim = phone ? .62 : 1;
  put("gauge", grip.x, foot, { wide: slim });
  line([grip.x, grip.y], [grip.x, foot], 11 * slim, [1, .36, .1]);
  line([grip.x - 2 * slim, grip.y], [grip.x - 2 * slim, foot], 3.5 * slim, [1, .8, .38], .9);
  glow(grip.x, (grip.y + foot) / 2, 84 * slim, foot - grip.y + 60, fire, .15 + heat * .09, .2);
  for (let i = 0; i <= 5; i++) line([grip.x + 11 * slim, 402 - 67 * i], [grip.x + 20 * slim, 402 - 67 * i], 1.6, [1, .86, .55]);
  put("grip", grip.x, grip.y, { k: phone ? .6 : .8 });
  glow(grip.x, grip.y, phone ? 50 : 76, phone ? 50 : 76, gold, .55);
}
