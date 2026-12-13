import { describe, expect, it } from "vitest";
import { START, checkMet, freshSeen } from "./checks";
import { bestKink, fitOutputLayer, gapsAt, maxError, targets, trainSteps } from "./model";

describe("universal-approximation checks", () => {
  it("has five starting states, none met on arrival", () => {
    expect(START).toHaveLength(5);
    START.forEach((s, step) => {
      expect(checkMet({ step, controls: s, settled: true, seen: freshSeen() })).toBe(false);
    });
  });

  it("step 1: met when the single kink is dragged into the main turn", () => {
    expect(
      checkMet({ step: 0, controls: { target: "wave", kinks: [0.6] }, settled: true, seen: freshSeen() }),
    ).toBe(true);
    expect(
      checkMet({ step: 0, controls: { target: "wave", kinks: [0.6] }, settled: false, seen: freshSeen() }),
    ).toBe(false);
  });

  it("step 2: met after pressing the add-a-hinge crank three times", () => {
    const f = targets.wave.f;
    let kinks = [...START[1].kinks];
    for (let i = 0; i < 3; i++) {
      const net = fitOutputLayer(kinks, f);
      kinks = [...kinks, bestKink(gapsAt(net, f), kinks)];
    }
    const seen = { ...freshSeen(), cranks: 3 };
    expect(checkMet({ step: 1, controls: { target: "wave", kinks }, settled: true, seen })).toBe(true);
  });

  it("step 3: met when the reader drags a kink under the wave trough by hand", () => {
    const kinks = [-2.6, -1.39, 0.0, 2.25, 2.6];
    expect(
      checkMet({ step: 2, controls: { target: "wave", kinks }, settled: true, seen: { ...freshSeen(), dragged: true } }),
    ).toBe(true);
    expect(
      checkMet({ step: 2, controls: { target: "wave", kinks }, settled: true, seen: freshSeen() }),
    ).toBe(false);
  });

  it("step 4: met when the 200-steps lever lowers the largest gap", () => {
    const f = targets.wave.f;
    const before = maxError(fitOutputLayer(START[3].kinks, f), f);
    const trained = trainSteps(START[3].kinks, f, 200);
    const after = maxError(fitOutputLayer(trained, f), f);
    const seen = {
      ...freshSeen(),
      leverPulls: 1,
      maxGapBeforeLever: before,
      maxGapAfterLever: after,
    };
    expect(checkMet({ step: 3, controls: { target: "wave", kinks: trained }, settled: true, seen })).toBe(true);
  });

  it("step 5: met on the step after cranking hinges and pulling the lever", () => {
    const f = targets.step.f;
    let kinks = [...START[4].kinks];
    for (let i = 0; i < 3; i++) {
      const net = fitOutputLayer(kinks, f);
      kinks = [...kinks, bestKink(gapsAt(net, f), kinks)];
    }
    kinks = trainSteps(kinks, f, 200);
    const seen = { ...freshSeen(), cranks: 3, leverPulls: 1 };
    expect(checkMet({ step: 4, controls: { target: "step", kinks }, settled: true, seen })).toBe(true);
  });
});
