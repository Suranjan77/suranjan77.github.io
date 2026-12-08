# Task 03: landscape plate: an exact wash on the valley floor

Read `sketches/plates/qwen/RULES.md` first and obey it.

## Files you may edit

- `sketches/plates/landscape.html`
- your report: `sketches/plates/qwen/reports/03.md`

## Why

The green wash near the minimum is a soft, blurred ellipse. Blur is forbidden
on a plate. The wash must have a crisp edge, and it must be an exact shape
from the maths: the region where the loss is below a level, i.e. the floor of
the valley. The loss is (line 21):

```js
const f = (x, y) => ((1 - x) ** 2 + 100 * (y - x * x) ** 2) / 10;
```

The wash region is `f(x, y) < LEVEL` with `LEVEL = 0.05`. Multiply by 10:
`(1 - x)^2 + 100 (y - x^2)^2 < 0.5`. For each x with `(1 - x)^2 < 0.5` the
y-range is `x^2 - h(x) < y < x^2 + h(x)` where `h(x) = sqrt((0.5 - (1 - x)^2) / 100)`.

## Step A: the plan wash (2D, Fig. 2)

1. Read lines 186–198 of `sketches/plates/landscape.html` (`function buildPlanWash(g)`).
2. Replace the WHOLE function `buildPlanWash` (from `function buildPlanWash(g) {`
   to its closing `}` before the blank line) with exactly this:

```js
function buildPlanWash(g) {
  // the valley floor: the exact region f(x, y) < 0.05, as a closed ring in plan coordinates
  const w = new Wash({ scale: 1.2 }), [mx, my] = planPt(...MINIMUM), pts = [];
  const A = 0.5, xa = 1 - Math.sqrt(A), xb = 1 + Math.sqrt(A), n = 90;
  const h = x => Math.sqrt(Math.max(0, (A - (1 - x) ** 2) / 100));
  for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n; pts.push(planPt(x, x * x + h(x))); }
  for (let i = n; i >= 0; i--) { const x = xa + (xb - xa) * i / n; pts.push(planPt(x, x * x - h(x))); }
  const ring = B.ring(pts);
  w.add({ path: ring.path, polys: ring.polys, color: PIGMENT.calculus, origin: [mx, my], t0: 4.3, dur: 1.7, alpha: 0.5, seed: 3 });
  return w;
}
```

   `planPt(x, y)` already exists in the file and returns a plan-world `[X, Y]`;
   check that with a search for `planPt =` or `function planPt` before you
   finish. If it takes an array instead of two numbers, adapt the calls.

## Step B: the 3D wash (Fig. 1)

1. Find `const WASH_GLSL = ` (near line 226). Inside it, replace ONLY the body
   of `float washMask(vec3 p){ ... }` (the 4 lines between `float washMask(vec3 p){`
   and its closing `}`) with:

```glsl
  // object space -> loss coordinates: pos.x = x/2, pos.z = -(y-1)/2
  float x=p.x*2.0, y=1.0-2.0*p.z;
  float g=(1.0-x)*(1.0-x)+100.0*(y-x*x)*(y-x*x);      // 10 * f(x, y)
  float lvl=0.5*uBloom;                                 // the wash grows outward along the level sets as uBloom goes 0 -> 1
  float e=fwidth(g)*1.2;                                // a crisp, one-pixel edge: no feathering
  return (1.0-smoothstep(lvl-e, lvl+e, g))*step(0.01,uBloom);
```

   Keep the line `float toneAdd(vec3 p, vec2 uv){ return -0.42*uv.x; }` and the
   first line `uniform float uBloom;` unchanged.
2. Note: `fwidth` is used inside a function that is called from straight-line
   code, not inside a loop or branch, so it is allowed. If the check reports a
   shader compile error mentioning `fwidth`, replace `fwidth(g)*1.2` with `0.02`.

## Check

```
node sketches/divine/tools/shot.mjs sketches/plates/landscape.html sketches/plates/reports/shots/q03-landscape --p=0.5 --settle=8000
```

## Done when

Output contains `wrote ...q03-landscape-p0.5.png`, no `[pageerror]`, no
`never reported ready`, no shader error. Write the report.
