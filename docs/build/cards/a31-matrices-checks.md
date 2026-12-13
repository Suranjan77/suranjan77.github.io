# Card A31: the matrices-as-transformations checks — START and six bench gates

Owner: qwen. Depends on: A30.

## Goal

Replace A30's `checks.ts` and `checks.test.ts` stubs with the real starting state (`START`) and
per-step gates (`checkMet`) for the cutter's bench's six steps. This lesson was one of the nine old
plate lessons exporting `restsOn` (plus `applyTurn` and `parseYaw`); this card explicitly deletes
`restsOn`, `applyTurn`, `parseYaw` and every test pinning them, replacing them with pure gates on
the new controls (`turnDeg`, `order`) and hand-witnessed `seen` flags.

## Read

- `docs/lessons/linear-algebra.md` lines 251–275 — the six steps, their challenges and checks.
- `docs/build/cards/a30-matrices-model.md` — `OrderId`, `MAX_TURN_DEG`, `det3`, `matrixForStep`, `FLAT_THRESHOLD`.
- `docs/build/cards/p81-mle-checks.md` — house pattern for `START`, typed `Seen`, and `checkMet`.

## Files

- Modify: `src/viz/linear-algebra/matrices-as-transformations/checks.ts` (replace stub; `restsOn`, `applyTurn`, `parseYaw` stay deleted)
- Modify: `src/viz/linear-algebra/matrices-as-transformations/checks.test.ts` (replace stub; old `restsOn` tests stay deleted)

## Interface

`checks.ts` — pure TypeScript, imports only from `./model`:

- `export const TURN_AWAY_DEG = 15;` — step 0: turn the bench at least 15° away before bringing it back.
- `export const REST_DEG = 4;` — step 0: "bring it back" means `|turnDeg| <= 4°`.
- `export const INSPECT_TURN_DEG = 20;` — steps 1, 2, 3, 5: cumulative turn (or excursion) showing the reader actually turned the block to inspect its faces.
- `export const FLIP_INSPECT_DEG = 35;` — step 5: turn far enough to bring the oxide-red far side around.
- `export interface StepStart { readonly turnDeg: number; readonly order: OrderId; }`
- `export const START: readonly StepStart[]` — six entries, one per step:
  - Step 0 (`rigid`): `{ turnDeg: 0, order: "AB" }`
  - Step 1 (`shear`): `{ turnDeg: 0, order: "AB" }`
  - Step 2 (`stretch`): `{ turnDeg: 0, order: "AB" }`
  - Step 3 (`flatten`): `{ turnDeg: 0, order: "AB" }`
  - Step 4 (`order`): `{ turnDeg: 0, order: "AB" }`
  - Step 5 (`inside-out`): `{ turnDeg: 0, order: "AB" }`
- `export interface Seen`:
  - `turnedAway: boolean` — reader turned the bench past `TURN_AWAY_DEG` (`|turnDeg| >= 15°`) since arriving.
  - `turnTotalDeg: number` — cumulative absolute degrees turned by hand since arriving.
  - `abSeen: boolean` — `AB` order viewed at step 4 (true on arrival).
  - `baSeen: boolean` — `BA` order viewed by flipping the order plate.
- `export interface CheckInputs`:
  - `step: number`
  - `controls: { turnDeg: number; order: OrderId }`
  - `settled: boolean`
  - `seen: Seen`
- `export function checkMet(i: CheckInputs): boolean`:
  - Out of range (`step < 0 || step > 5`): `false`.
  - Step 0 (*One mark moves all of space*): `i.settled && i.seen.turnedAway && Math.abs(i.controls.turnDeg) <= REST_DEG`.
  - Step 1 (*A shear keeps the volume*): `i.seen.turnTotalDeg >= INSPECT_TURN_DEG && Math.abs(det3(matrixForStep(1)) - 1) < 1e-9`.
  - Step 2 (*Volume is the determinant*): `i.seen.turnTotalDeg >= INSPECT_TURN_DEG && Math.abs(det3(matrixForStep(2)) - 2) < 1e-9`.
  - Step 3 (*Flat loses information*): `i.seen.turnTotalDeg >= INSPECT_TURN_DEG && Math.abs(det3(matrixForStep(3))) < FLAT_THRESHOLD`.
  - Step 4 (*Order matters*): `i.settled && i.seen.abSeen && i.seen.baSeen`.
  - Step 5 (*Inside out*): `i.seen.turnTotalDeg >= FLIP_INSPECT_DEG && det3(matrixForStep(5)) < 0`.

Note: `restsOn`, `applyTurn`, and `parseYaw` MUST NOT be exported from `checks.ts`.

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/checks.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import * as checks from "./checks";
import {
  FLIP_INSPECT_DEG,
  INSPECT_TURN_DEG,
  REST_DEG,
  START,
  TURN_AWAY_DEG,
  checkMet,
  type CheckInputs,
  type Seen,
} from "./checks";

const fresh: Seen = { turnedAway: false, turnTotalDeg: 0, abSeen: true, baSeen: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { turnDeg: 0, order: "AB" },
  settled: true,
  seen: fresh,
  ...over,
});

describe("matrices checks contract", () => {
  it("does not export the removed restsOn helper", () => {
    expect("restsOn" in checks).toBe(false);
    expect("applyTurn" in checks).toBe(false);
    expect("parseYaw" in checks).toBe(false);
  });

  it("provides six starting states, all square at 0° and order AB", () => {
    expect(START).toHaveLength(6);
    for (const s of START) {
      expect(s).toEqual({ turnDeg: 0, order: "AB" });
    }
    expect(TURN_AWAY_DEG).toBe(15);
    expect(REST_DEG).toBe(4);
  });
});

describe("checkMet — six steps of the cutter's bench", () => {
  it("step 0: turned away past 15° and brought back to rest within 4°", () => {
    expect(checkMet(at({ step: 0 }))).toBe(false);
    expect(checkMet(at({ step: 0, controls: { turnDeg: 20, order: "AB" }, seen: { ...fresh, turnedAway: true } }))).toBe(false);
    expect(checkMet(at({ step: 0, settled: false, seen: { ...fresh, turnedAway: true } }))).toBe(false);
    expect(checkMet(at({ step: 0, controls: { turnDeg: REST_DEG, order: "AB" }, seen: { ...fresh, turnedAway: true } }))).toBe(true);
    expect(checkMet(at({ step: 0, controls: { turnDeg: 0, order: "AB" }, seen: { ...fresh, turnedAway: true } }))).toBe(true);
  });

  it("step 1 (shear): turned at least INSPECT_TURN_DEG to judge stroke density", () => {
    expect(checkMet(at({ step: 1, seen: { ...fresh, turnTotalDeg: INSPECT_TURN_DEG - 1 } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...fresh, turnTotalDeg: INSPECT_TURN_DEG } }))).toBe(true);
  });

  it("step 2 (stretch): turned at least INSPECT_TURN_DEG with det A = 2", () => {
    expect(checkMet(at({ step: 2, seen: { ...fresh, turnTotalDeg: INSPECT_TURN_DEG - 1 } }))).toBe(false);
    expect(checkMet(at({ step: 2, seen: { ...fresh, turnTotalDeg: INSPECT_TURN_DEG } }))).toBe(true);
  });

  it("step 3 (flatten): turned at least INSPECT_TURN_DEG to search for lost depth", () => {
    expect(checkMet(at({ step: 3, seen: { ...fresh, turnTotalDeg: INSPECT_TURN_DEG - 1 } }))).toBe(false);
    expect(checkMet(at({ step: 3, seen: { ...fresh, turnTotalDeg: INSPECT_TURN_DEG } }))).toBe(true);
  });

  it("step 4 (order matters): both AB and BA seen, settled", () => {
    expect(checkMet(at({ step: 4, seen: { ...fresh, abSeen: true, baSeen: false } }))).toBe(false);
    expect(checkMet(at({ step: 4, settled: false, seen: { ...fresh, abSeen: true, baSeen: true } }))).toBe(false);
    expect(checkMet(at({ step: 4, controls: { turnDeg: 0, order: "BA" }, seen: { ...fresh, abSeen: true, baSeen: true } }))).toBe(true);
  });

  it("step 5 (inside out): turned at least FLIP_INSPECT_DEG to inspect the far side", () => {
    expect(checkMet(at({ step: 5, seen: { ...fresh, turnTotalDeg: FLIP_INSPECT_DEG - 1 } }))).toBe(false);
    expect(checkMet(at({ step: 5, seen: { ...fresh, turnTotalDeg: FLIP_INSPECT_DEG } }))).toBe(true);
  });

  it("rejects out-of-range steps", () => {
    expect(checkMet(at({ step: -1 }))).toBe(false);
    expect(checkMet(at({ step: 6 }))).toBe(false);
  });
});
```

## Steps

1. Replace `checks.test.ts` with the test file above; run vitest on it — red.
2. Replace `checks.ts` with the implementation above; rerun — green.
3. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): add START and six step gates for matrices-as-transformations, removing restsOn
