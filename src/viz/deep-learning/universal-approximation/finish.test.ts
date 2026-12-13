import { describe, expect, it } from "vitest";
import { bestKink, evaluate, fitOutputLayer, gapsAt, hingeSum, maxError, mse, sampleXs, targets, trainSteps } from "./model";
import { START, checkMet, freshSeen } from "./checks";

describe("universal-approximation finish", () => {
  it("the folder hangs together: model, checks, and all five steps answer", () => {
    expect(typeof hingeSum).toBe("function");
    expect(typeof bestKink).toBe("function");
    expect(typeof trainSteps).toBe("function");
    expect(START).toHaveLength(5);
    expect(typeof checkMet).toBe("function");
  });

  it("the honesty invariants hold end to end across all 121 samples", () => {
    const xs = sampleXs();
    expect(xs).toHaveLength(121);
    const f = targets.wave.f;
    let kinks = [...START[3].kinks];
    const net0 = fitOutputLayer(kinks, f, xs);
    for (const x of xs) expect(hingeSum(kinks, x, f, xs)).toBeCloseTo(evaluate(net0, x), 12);

    const added = bestKink(gapsAt(net0, f, xs), kinks);
    const netAdded = fitOutputLayer([...kinks, added], f, xs);
    expect(mse(netAdded, f, xs)).toBeLessThanOrEqual(mse(net0, f, xs) + 1e-12);

    const beforeGap = maxError(net0, f, xs);
    kinks = trainSteps(kinks, f, 200, xs);
    const afterGap = maxError(fitOutputLayer(kinks, f, xs), f, xs);
    expect(afterGap).toBeLessThan(beforeGap);
    expect(
      checkMet({
        step: 3,
        controls: { target: "wave", kinks },
        settled: true,
        seen: { ...freshSeen(), leverPulls: 1, maxGapBeforeLever: beforeGap, maxGapAfterLever: afterGap },
      }),
    ).toBe(true);
  });
});
