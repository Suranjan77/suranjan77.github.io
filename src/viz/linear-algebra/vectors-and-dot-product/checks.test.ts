import { describe, expect, it } from "vitest";
import { START, checkMet, noteLeader, type CheckInputs, type Seen } from "./checks";
import * as checksModule from "./checks";

const empty: Seen = { rodMoved: false, leaders: ["chord"], toggledDirection: false };
const at = (step: number, over: Partial<CheckInputs> = {}): CheckInputs => ({
  step,
  controls: { ...START[Math.max(0, Math.min(step, START.length - 1))] },
  settled: true,
  seen: empty,
  ...over,
});

describe("START and legacy removal", () => {
  it("defines six step starts and drops restsOn", () => {
    expect(START).toHaveLength(6);
    expect(START[0]).toEqual({ angleDeg: 30, len: 1.8, queryDeg: 120, mode: "reach" });
    expect(START[2].angleDeg).toBeLessThan(90);
    expect(START[3].len).toBe(1);
    expect("restsOn" in checksModule).toBe(false);
  });
});

describe("checkMet — six sundial and ledger gates", () => {
  it("step 1 (Two arrows): met once rod a has moved and settled", () => {
    expect(checkMet(at(0))).toBe(false);
    expect(checkMet(at(0, { seen: { ...empty, rodMoved: true }, settled: false }))).toBe(false);
    expect(checkMet(at(0, { seen: { ...empty, rodMoved: true } }))).toBe(true);
  });

  it("step 2 (Edge on): met when a casts no shadow near 90°", () => {
    expect(checkMet(at(1))).toBe(false);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 90 } }))).toBe(true);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 92 } }))).toBe(true);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 95 } }))).toBe(false);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 90 }, settled: false }))).toBe(false);
  });

  it("step 3 (Behind): met after moving rod a into negative dot product", () => {
    expect(checkMet(at(2))).toBe(false); // arrival state without hand movement
    expect(checkMet(at(2, { controls: { ...START[2], angleDeg: 115 }, seen: { ...empty, rodMoved: true } }))).toBe(true);
    expect(checkMet(at(2, { controls: { ...START[2], angleDeg: 60 }, seen: { ...empty, rodMoved: true } }))).toBe(false);
  });

  it("step 4 (Twice as long): met when doubled near 30° without changing cos", () => {
    expect(checkMet(at(3))).toBe(false);
    expect(checkMet(at(3, { controls: { ...START[3], len: 2.0, angleDeg: 30 } }))).toBe(true);
    expect(checkMet(at(3, { controls: { ...START[3], len: 1.5, angleDeg: 30 } }))).toBe(false);
    expect(checkMet(at(3, { controls: { ...START[3], len: 2.0, angleDeg: 60 } }))).toBe(false);
  });

  it("step 5 (The words): met when two distinct leaders have been seen", () => {
    expect(checkMet(at(4))).toBe(false);
    expect(checkMet(at(4, { seen: { ...empty, leaders: ["chord", "arch"] } }))).toBe(true);
  });

  it("step 6 (Cosine): met in direction mode where reach and direction leaders disagree", () => {
    expect(checkMet(at(5))).toBe(false);
    // At 120° both agree on chord, so toggling alone does not pass:
    expect(checkMet(at(5, { controls: { ...START[5], mode: "direction" }, seen: { ...empty, toggledDirection: true } }))).toBe(false);
    // At 100° reach leads with arch and direction leads with line:
    expect(checkMet(at(5, { controls: { ...START[5], queryDeg: 100, mode: "direction" }, seen: { ...empty, toggledDirection: true } }))).toBe(true);
    // Back in reach mode at 100° does not pass:
    expect(checkMet(at(5, { controls: { ...START[5], queryDeg: 100, mode: "reach" }, seen: { ...empty, toggledDirection: true } }))).toBe(false);
  });

  it("returns false for out-of-range steps", () => {
    expect(checkMet(at(-1))).toBe(false);
    expect(checkMet(at(6))).toBe(false);
  });
});

describe("noteLeader", () => {
  it("keeps each leader once", () => {
    expect(noteLeader(["chord"], "chord")).toEqual(["chord"]);
    expect(noteLeader(["chord"], "arch")).toEqual(["chord", "arch"]);
  });
});
