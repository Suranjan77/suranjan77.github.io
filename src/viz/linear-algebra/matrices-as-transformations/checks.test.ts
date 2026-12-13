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
