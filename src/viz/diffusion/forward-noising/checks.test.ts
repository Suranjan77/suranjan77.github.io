import { describe, expect, it } from "vitest";
import { START, checkMet, freshSeen, recordProgress } from "./checks";
import { halfwayTime } from "./model";

describe("forward-noising checks", () => {
  it("defines five starting states, none of which are met on arrival", () => {
    expect(START).toHaveLength(5);
    START.forEach((s, step) => {
      expect(
        checkMet({ step, controls: { ...s }, settled: true, seen: freshSeen() }),
      ).toBe(false);
    });
  });

  it("step 1 (A pinch of noise): not met at START, met by nudging the crank in low noise", () => {
    const start = START[0];
    const seen = freshSeen();
    expect(checkMet({ step: 0, controls: { ...start }, settled: true, seen })).toBe(false);
    const next = { ...start, t: 0.12 };
    recordProgress(seen, next, start.t, start.t);
    expect(checkMet({ step: 0, controls: next, settled: false, seen })).toBe(false);
    expect(checkMet({ step: 0, controls: next, settled: true, seen })).toBe(true);
    // Too noisy no longer reads as a pinch.
    expect(checkMet({ step: 0, controls: { ...next, t: 0.6 }, settled: true, seen })).toBe(false);
  });

  it("step 2 (Jump straight to any t): not met at START, met by turning to 0.5 then back to 0", () => {
    const start = START[1];
    const seen = freshSeen();
    expect(checkMet({ step: 1, controls: { ...start }, settled: true, seen })).toBe(false);
    const mid = { ...start, t: 0.5 };
    recordProgress(seen, mid, start.t, start.t);
    expect(checkMet({ step: 1, controls: mid, settled: true, seen })).toBe(false);
    const home = { ...start, t: 0 };
    recordProgress(seen, home, start.t, mid.t);
    expect(checkMet({ step: 1, controls: home, settled: true, seen })).toBe(true);
  });

  it("step 3 (Nothing left): not met at START, met by pushing the crank to 1", () => {
    const start = START[2];
    const seen = freshSeen();
    expect(checkMet({ step: 2, controls: { ...start }, settled: true, seen })).toBe(false);
    expect(checkMet({ step: 2, controls: { ...start, t: 1 }, settled: true, seen })).toBe(true);
  });

  it("step 4 (Schedules differ): not met at START, met by flipping the lever to cosine", () => {
    const start = START[3];
    const seen = freshSeen();
    expect(checkMet({ step: 3, controls: { ...start }, settled: true, seen })).toBe(false);
    expect(checkMet({ step: 3, controls: { ...start, schedule: "cosine" }, settled: true, seen })).toBe(true);
  });

  it("step 5 (Follow single points): not met at START, met by sweeping across halfwayTime with tags on", () => {
    const start = START[4];
    const seen = freshSeen();
    expect(checkMet({ step: 4, controls: { ...start }, settled: true, seen })).toBe(false);
    const past = { ...start, t: halfwayTime(start.schedule) + 0.1 };
    recordProgress(seen, past, start.t, start.t);
    expect(checkMet({ step: 4, controls: past, settled: true, seen })).toBe(true);
    // Turning tags off hides the journeys, so the gate closes.
    expect(checkMet({ step: 4, controls: { ...past, tags: false }, settled: true, seen })).toBe(false);
  });
});
