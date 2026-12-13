import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { gradient, makeData, mle } from "./model";
import { MESHES, START, checkMet } from "./checks";

describe("maximum-likelihood finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("maximum-likelihood")).toBe(true);
  });

  it("the folder hangs together: the model, the checks and the rack all answer", () => {
    expect(typeof makeData).toBe("function");
    expect(typeof mle).toBe("function");
    expect(typeof gradient).toBe("function");
    expect(typeof checkMet).toBe("function");
    expect(MESHES).toHaveLength(5);                       // five meshes hang on the rack (P81, P85)
    expect(START.meshIndex).toBeLessThan(MESHES.length);  // the arrival hangs a real mesh
  });

  it("the design's numbers hold end to end", () => {
    const xs = makeData(18, 3);             // the plate's fixture: eighteen honest heaps (P80)
    expect(xs).toHaveLength(18);
    const clean = mle(xs);
    expect(clean.mu).toBeCloseTo(1.07, 2);       // the carve stands near mid-rail — ≈ 1.066 (P80's printer)
    expect(clean.sigma).toBeCloseTo(0.69, 2);    // and its spread ≈ 0.691
    expect(START.mu).toBeLessThan(clean.mu);     // START sits just short of the carve — mid-rail, not yet arrived
    const [gm, gs] = gradient(xs, START.mu, MESHES[START.meshIndex]);
    expect(gm).toBeLessThan(0);               // from START one press rolls μ up and σ down —
    expect(gs).toBeGreaterThan(0);            // P83's pinned landing (1.0405, 0.6931), cited not recomputed
    const dirty = mle(makeData(18, 3, true)); // eighteen heaps and the sack — nineteen points (line 441)
    expect(dirty.mu).toBeGreaterThan(clean.mu);       // the centre slides toward 4.6 (line 442)…
    expect(dirty.sigma).toBeGreaterThan(clean.sigma); // … and the mesh coarsens to cover it
  });
});
