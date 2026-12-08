# Task 02: matrices plate: paler wash, calmer small cube

Read `sketches/plates/qwen/RULES.md` first and obey it.

## Files you may edit

- `sketches/plates/matrices.html`
- your report: `sketches/plates/qwen/reports/02.md`

## Why

1. In the sixth state (det < 0) the madder wash covers the solid like flat
   paint. A wash must be transparent: the paper and the lines show through.
2. Fig. 1, the small cube at the left, shows zig-zag moiré on its right face,
   because its hatch lines are too close for its size.

## Steps

1. Find the line `const WASH_ON = 0.62;` (near line 49). Change `0.62` to `0.38`.
   Change nothing else on that line.
2. Find the line that starts `  matOut1 = burin.material({ ...common, period: [0.1, 0.1, 0.12],`
   (near line 202). In that object, add `minSpacing: 8, thr: [0.0, 0.55, 0.97], `
   directly after `...common, ` so it reads:

```js
  matOut1 = burin.material({ ...common, minSpacing: 8, thr: [0.0, 0.55, 0.97], period: [0.1, 0.1, 0.12], wash: null, side: THREE.FrontSide, seed: 5 });
```

   (Keys written after `...common` override it. Keep the rest of the line as it was.)
3. Run the check:

```
node sketches/divine/tools/shot.mjs sketches/plates/matrices.html sketches/plates/reports/shots/q02-matrices --p=0,1 --settle=5000
```

4. Write the report.

## Done when

Output contains `wrote ...q02-matrices-p0.png` and `wrote ...q02-matrices-p1.png`,
and no `[pageerror]` and no `never reported ready`.
