# Card O48: the simulated-annealing scene frame — bench layout, dial, drip wheel and hammer

Owner: qwen. Depends on: O45, O46.

## Goal

Replace O45's `Scene.tsx` stub with the full frame for `simulated-annealing`: frozen `LAYOUT` constants for the 1920 × 1080 sheet, three controls registered on `host.controls` (furnace dial `T₀` in `0.1..1.6`, drip wheel start/stop toggle, and small hammer strike hold/button), frame-driven cooling schedule stepping when the drip wheel is running, `onStep` setting `START[step]` with seen-flag reset before writes, `report` on settle, `captionBox`, `legend`, running head *"Slow Cooling"*, and outer border. Never reads `host.pull`. Figures are added in O49–O55.

## Read

- `docs/lessons/optimisation.md` lines 304–341 — Composition coordinates and Control spec.
- `docs/build/cards/o45-simulated-annealing-model.md` — `SA_COOLING`, `SA_SEED`, `SA_STEPS`, `energy`, `runAnnealingDetailed`.
- `docs/build/cards/o46-simulated-annealing-checks.md` — `START`, `checkMet`, `Seen`.
- `src/viz/plate/controls/dial.js`, `choice.js`, `hold.js` — exact control options and proxy behaviour.

## Files

- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (replace stub; keep `SimulatedAnnealingScene` default export)
- Create: `src/viz/optimisation/simulated-annealing/Scene.test.tsx`

## Interface — `Scene.tsx`

Export `LAYOUT` and coordinate maps `railX(x)`, `railY(e)` mapping `x ∈ [-3.0, 3.0]` to `[160, 1760]` and energy `e ∈ [0.1, 2.8]` to `[760, 560]` (lower energy = deeper groove):

```ts
export const LAYOUT = {
  border: [70, 44, 1850, 1036] as readonly [number, number, number, number],
  head: [960, 86] as readonly [number, number],
  rail: [160, 560, 1760, 780] as readonly [number, number, number, number],
  furnace: [260, 300, 68] as readonly [number, number, number],           // dial centre & radius
  scale: [1000, 260, 120] as readonly [number, number, number],           // brass scale centre & radius
  chipsTray: [910, 360, 1090, 412] as readonly [number, number, number, number],
  drip: [1500, 300, 68] as readonly [number, number, number],             // drip wheel centre & radius
  hammer: [610, 310, 50] as readonly [number, number, number],            // hammer press area centre & radius
  quench: [1480, 820, 1790, 972] as readonly [number, number, number, number],
  captionBox: [160, 990, 880, 32] as readonly [number, number, number, number],
  legend: [160, 835, 520, 128] as readonly [number, number, number, number],
} as const;

export const railX = (x: number): number => 160 + ((x + 3.0) / 6.0) * 1600;
export const railY = (e: number): number => 760 - ((e - 0.1) / 2.7) * 200;
```

Controls registered on `host.controls` (all picture-native with `draw: false`):

1. `furnace = createDial(host.sheet, { centre: [260, 300], radius: 68, min: 0.1, max: 1.6, from: (-3 * Math.PI) / 4, to: (3 * Math.PI) / 4, label: "furnace heat dial", valueText: (v) => \`starting heat ${v.toFixed(2)}\`, init: START[0].tStart, draw: false })`.
2. `drip = createChoice(host.sheet, { label: "cooling drip wheel", options: [{ id: "stopped", label: "drip stopped", at: [1460, 300] }, { id: "running", label: "drip running", at: [1540, 300] }], init: "stopped", grab: 68, draw: false })`.
3. `hammer = createHold(host.sheet, { at: [610, 310], r: 50, rate: 5, decay: 8, label: "strike hammer", valueText: (v) => (v > 0.5 ? "hammer striking" : "hammer ready"), draw: false })`.

State & host wiring:
- Cache `trace = runAnnealingDetailed(SA_STEPS, tStart, SA_COOLING, SA_SEED)` whenever `tStart` changes; resetting `tStart` resets `strikes = 0` and stops the drip.
- On rising edge of `hammer` (`prev < 0.9 && cur >= 0.9`): if `strikes < SA_STEPS`, increment `strikes += 1`, set `seen.hammered = true`, update `host.describe(...)`, and call `host.sheet.invalidate()`.
- When `drip.value === "running"`: in `draw(ctx, t, layout, dt)`, accumulate `dt` and advance `strikes` by 1 every `0.06` s (roughly 7.2 s for 120 steps; under `host.reduced` jump straight to `SA_STEPS`), returning `true` while advancing; when `strikes >= SA_STEPS`, set `drip.set("stopped")` (bracketed in `auto = true`) and report settled.
- `window` `blur` listener stops the drip (`drip.set("stopped")` if running) so focus-leave never leaves the schedule running.
- On `host.onStep(stepIndex)`: set `auto = true`, reset `seen = { hammered: false, heated: false, dripped: false }`, write `START[stepIndex]`, reset `strikes = 0`, clear `auto = false`, update `host.describe(...)` with plain screen-reader summary (`"heat T: K vaults taken, R refused; billet in the shallow/deep hollow"`), and call `host.sheet.invalidate()`.
- Report `host.report(checkMet({ step: host.step, controls: { tStart, strikes, dripRunning }, settled, seen }) ? "met" : "working")`.
- Call `host.captionBox(LAYOUT.captionBox, "left")` and `host.legend(LAYOUT.legend)`. Never read `host.pull`.

## Behaviour checklist

- **Refit on resize**: `PlateStage` repositions all three control proxies, `captionBox`, and `legend` via `sheet.layout`.
- **Focus-leave stops gestures**: `hammer` blur cancels hold; `window` blur stops the cooling drip schedule so nothing stays running.
- **Every `sheet.invalidate()` trigger**: (1) `host.onStep` arrival, (2) `furnace.onChange`, (3) `drip.onChange`, (4) `hammer.onChange` / strike rising edge, (5) each drip-wheel step tick in `draw()`, (6) `build()` on mount/orientation flip.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/Scene.test.tsx`:

```tsx
import { describe, expect, it } from "vitest";
import SimulatedAnnealingScene, { LAYOUT, railX, railY } from "./Scene";
import { SA_DEEP_X, SA_START_X, energy } from "./model";

describe("simulated-annealing scene frame", () => {
  it("exports SimulatedAnnealingScene as default", () => {
    expect(typeof SimulatedAnnealingScene).toBe("function");
  });

  it("maps the double-well groove inside LAYOUT.rail with deep hollow lower on canvas than shallow", () => {
    expect(railX(-3)).toBe(160);
    expect(railX(3)).toBe(1760);
    const yShallow = railY(energy(SA_START_X));
    const yRidge = railY(energy(0));
    const yDeep = railY(energy(SA_DEEP_X));
    expect(yRidge).toBeLessThan(yShallow);
    expect(yShallow).toBeLessThan(yDeep);
    expect(yDeep).toBeLessThan(LAYOUT.rail[3]);
    expect(LAYOUT.quench[2]).toBeLessThan(LAYOUT.border[2]);
  });
});
```

## Steps

1. Replace `src/viz/optimisation/simulated-annealing/Scene.tsx` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/Scene.test.tsx` verbatim.
3. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): build simulated-annealing scene frame with bench layout and controls
