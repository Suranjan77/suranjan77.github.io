# Card O33: the particle-swarm scene frame — layout, controls, step wiring and captions

Owner: qwen. Depends on: O30, O31.

## Goal

Replace O30's `Scene.tsx` stub with the full frame for `particle-swarm`: frozen `LAYOUT` constants for the 1920 × 1080 sheet, four controls registered on `host.controls` (momentum lever `w`, call horn dial `c₂`, flight progress path handle `0..60`, and bird loupe choice), `onStep` setting `START[step]` with seen-flag reset before writes, `report` on settle, `captionBox`, `legend`, running head *"The Flock"*, and outer border. Never reads `host.pull`. Figures are added in O34–O39.

## Read

- `docs/lessons/optimisation.md` lines 215–252 — Composition coordinates and Control spec.
- `docs/build/cards/o30-particle-swarm-model.md` — `PSO_C1`, `PSO_COUNT`, `PSO_FLIGHTS`, `PSO_SEED`, `tracePso`.
- `docs/build/cards/o31-particle-swarm-checks.md` — `START`, `checkMet`, `Seen`.
- `src/viz/plate/PlateStage.tsx` lines 45–69 — `PlateHost`, `PlateScene`, `PlateMount`.
- `src/viz/plate/controls/path.js`, `dial.js`, `choice.js` — exact control options and proxy behaviour.

## Files

- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (replace stub; keep `ParticleSwarmScene` default export)
- Create: `src/viz/optimisation/particle-swarm/Scene.test.tsx`

## Interface — `Scene.tsx`

Export `LAYOUT` and coordinate maps `fieldX(x)`, `fieldY(y)` (mapping `x ∈ [-2.5, 2.5]` to `[140, 1420]` and `y ∈ [-2.1, 2.1]` to `[980, 120]`, y-up in model space to y-down on canvas) so O34–O39 draw against the exact same constants:

```ts
export const LAYOUT = {
  border: [70, 44, 1850, 1036] as readonly [number, number, number, number],
  head: [960, 86] as readonly [number, number],
  fields: [140, 120, 1420, 980] as readonly [number, number, number, number],
  speedRule: [140, 102, 540, 114] as readonly [number, number, number, number],
  steeple: [1600, 200] as readonly [number, number],
  lever: [1510, 420, 1510, 620] as readonly [number, number, number, number], // y 620 = 0.2, y 420 = 1.2
  horn: [1680, 520, 64] as readonly [number, number, number],                 // dial centre & radius
  c1Tablet: [1580, 640, 1740, 678] as readonly [number, number, number, number],
  ledger: [1500, 700, 1820, 960] as readonly [number, number, number, number],
  flightTrack: [140, 1002, 920, 1002] as readonly [number, number, number, number],
  captionBox: [960, 992, 500, 32] as readonly [number, number, number, number],
  legend: [1500, 968, 320, 56] as readonly [number, number, number, number],
} as const;

export const fieldX = (x: number): number => 140 + ((x + 2.5) / 5.0) * 1280;
export const fieldY = (y: number): number => 980 - ((y + 2.1) / 4.2) * 860;
```

Controls registered on `host.controls` (all `draw: false` for picture-native handles except `flights` which may use `draw: true` or a clean handle):

1. `lever = createPathHandle(host.sheet, { path: (p) => [1510, 620 - p * 200], label: "momentum lever", valueText: (p) => \`momentum ${(0.2 + p * 1.0).toFixed(2)}\`, init: (START[0].w - 0.2) / 1.0, play: false, draw: false })`.
2. `horn = createDial(host.sheet, { centre: [1680, 520], radius: 64, min: 0.5, max: 2.8, from: (-3 * Math.PI) / 4, to: (3 * Math.PI) / 4, label: "call horn", valueText: (v) => \`call horn ${v.toFixed(1)}\`, init: START[0].c2, draw: false })`.
3. `flights = createPathHandle(host.sheet, { path: (p) => [140 + p * 780, 1002], label: "flight progress", valueText: (p) => \`flight ${Math.round(p * PSO_FLIGHTS)} of ${PSO_FLIGHTS}\`, init: 0, play: true, draw: true })`.
4. `loupe = createChoice(host.sheet, { label: "inspect bird", options: [{ id: "none", label: "all birds", at: [1456, 150] }, ...Array.from({ length: PSO_COUNT }, (_, idx) => ({ id: \`bird-${idx}\`, label: \`bird ${idx + 1}\`, at: [fieldX(0), fieldY(0)] }))], init: "none", draw: false })` — note: option `at` positions are used for keyboard stepping through the flock; pointer hover/click updates active bird if desired, and Tab visits lever → horn → flights → loupe.

State & host wiring:
- Cache `trace = tracePso(PSO_COUNT, PSO_FLIGHTS, w, PSO_C1, c2, PSO_SEED)` whenever `w` or `c2` changes.
- Keep `auto = true` guard around programmatic writes in `host.onStep(stepIndex)`: reset `seen = { flown: false, tuned: false }`, write `START[stepIndex]` via `.set(..., true)`, clear `auto = false`, update `host.describe(...)` with plain screen-reader summary (`"flight N: momentum W, horn C — lantern at depth D, K birds within a wingspan of it"`), and call `host.sheet.invalidate()`.
- On any manual change to `lever` or `horn`, set `seen.tuned = true`, recompute `trace`, update `host.describe(...)`, and call `host.sheet.invalidate()`.
- On any manual change to `flights`, set `seen.flown = true`, update `host.describe(...)`, and call `host.sheet.invalidate()`.
- Poll settled state (`!lever.dragging && !horn.dragging && !flights.dragging` and spring velocity settled): call `host.report(checkMet({ step: host.step, controls: { w, c2, flight }, settled, seen }) ? "met" : "working")`.
- Call `host.captionBox(LAYOUT.captionBox, "left")` and `host.legend(LAYOUT.legend)`.
- Never read `host.pull`.

## Behaviour checklist

- **Refit on resize**: `PlateStage` calls `controls.place()` on resize; all four controls reposition their proxies via `sheet.layout`, and `captionBox`/`legend` follow automatically.
- **Focus-leave stops gestures**: `window` blur / `proxy` blur cancels any active drag or playback on `lever`, `horn`, `flights` (kit controls handle `blur`, and Scene releases no extra timers).
- **Every `sheet.invalidate()` trigger**: (1) `host.onStep` arrival after writing `START`, (2) `lever.onChange`, (3) `horn.onChange`, (4) `flights.onChange`, (5) `loupe.onChange`, (6) `build()` on mount/orientation flip.

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/Scene.test.tsx`:

```tsx
import { describe, expect, it } from "vitest";
import ParticleSwarmScene, { LAYOUT, fieldX, fieldY } from "./Scene";

describe("particle-swarm scene frame", () => {
  it("exports ParticleSwarmScene as default", () => {
    expect(typeof ParticleSwarmScene).toBe("function");
  });

  it("maps field coordinates inside LAYOUT.fields with positive clearances", () => {
    const [x0, y0, x1, y1] = LAYOUT.fields;
    expect(fieldX(-2.5)).toBe(x0);
    expect(fieldX(2.5)).toBe(x1);
    expect(fieldY(-2.1)).toBe(y1);
    expect(fieldY(2.1)).toBe(y0);
    expect(LAYOUT.ledger[0]).toBeGreaterThan(x1);
    expect(LAYOUT.ledger[2]).toBeLessThan(LAYOUT.border[2]);
    expect(LAYOUT.steeple[0]).toBeGreaterThan(x1);
  });
});
```

## Steps

1. Replace `src/viz/optimisation/particle-swarm/Scene.tsx` per Interface.
2. Create `src/viz/optimisation/particle-swarm/Scene.test.tsx` verbatim.
3. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): build particle-swarm scene frame with layout and controls
