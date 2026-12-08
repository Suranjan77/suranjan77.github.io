# Task 04: attention plate: a hand-laid wash, not a highlighter box

Read `sketches/plates/qwen/RULES.md` first and obey it.

## Files you may edit

- `sketches/plates/attention.html`
- your report: `sketches/plates/qwen/reports/04.md`

## Why

The ultramarine wash on the attended word is a jittered rectangle. It reads as
a highlighter or a UI selection box. A watercolour wash laid by hand is a loose
rounded lozenge that overhangs the word, with a slow wobbly edge, and sits a
little off-register (shifted a few units right and down).

## Steps

1. Read lines 196–206 of `sketches/plates/attention.html` (`function wordWash(q, jMax, t0)`).
2. Replace the WHOLE function `wordWash` (from `function wordWash(q, jMax, t0) {`
   to its closing `}`) with exactly this:

```js
function wordWash(q, jMax, t0) {
  // a loose lozenge laid by hand: overhangs the word, slow wobbly edge, slightly off-register
  const P = G.pos[jMax], R = B.RNG(11 + jMax), pts = [];
  const cx = (P.x0 + P.x1) / 2 + 5, cy = P.base - 0.36 * G.size + 3;
  const a = (P.x1 - P.x0) / 2 + 0.38 * G.size, b = 0.78 * G.size;
  const ph = [R() * 6.283, R() * 6.283, R() * 6.283], n = 96;
  for (let k = 0; k < n; k++) {
    const th = k / n * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    // superellipse (exponent 0.6): flatter sides than an ellipse, rounder ends than a box
    const sx = Math.sign(c) * Math.abs(c) ** 0.6, sy = Math.sign(s) * Math.abs(s) ** 0.6;
    const wob = 1 + 0.05 * Math.sin(2 * th + ph[0]) + 0.035 * Math.sin(3 * th + ph[1]) + 0.02 * Math.sin(5 * th + ph[2]);
    pts.push([cx + a * sx * wob, cy + b * sy * wob]);
  }
  const path = new Path2D(); pts.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)); path.closePath();
  return new Wash({ scale: 1.5 }).add({ path, polys: [pts], color: PIGMENT.llms, origin: [cx - a * 0.6, cy], t0, dur: 0.9, alpha: 0.5, seed: 3 + jMax });
}
```

3. Make sure `lerp` is still used somewhere else in the file (search `lerp(`).
   If it is now unused, leave its definition alone anyway.
4. Run the check:

```
node sketches/divine/tools/shot.mjs sketches/plates/attention.html sketches/plates/reports/shots/q04-attention --p=0.5,0.727 --settle=6000
```

5. Write the report.

## Done when

Output contains `wrote ...q04-attention-p0.5.png` and `wrote ...q04-attention-p0.727.png`,
no `[pageerror]`, no `never reported ready`.
