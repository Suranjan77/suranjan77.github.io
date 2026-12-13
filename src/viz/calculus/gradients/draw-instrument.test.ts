// draw-instrument.test.ts — the brass pin's compass geometry, pinned against the frozen sheet and
// the model itself: the box stands 56 px each side of the pin with its face baselines below, the
// needle runs at min(|∇f|, CAP)·13 with the cap firing exactly at the origin, flat ground draws no
// needle, the four cardinal ticks run six pixels each, and the ink carries seven strokes in one
// group. The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet — the box
// against the contours at a south pin, the face against the strips — is Part D's eye.
import { describe, expect, it } from "vitest";

import { B } from "@/viz/plate/engine/index.js";
import { drawInstrument, instrumentCut } from "./draw-instrument";

describe("the brass pin's compass", () => {
  it("the box stands dead around the pin — the face reads coordinates and steepness", () => {
    const c = instrumentCut({ x: -1, y: -0.8 }); // idx0, the design's first pin
    expect(c.center[0]).toBeCloseTo(435.172414, 6);
    expect(c.center[1]).toBeCloseTo(700.862069, 6);
    const [tl, , br] = c.box;
    expect(tl[0]).toBeCloseTo(379.172414, 6); // centre − 56 east, centre − 48 above
    expect(tl[1]).toBeCloseTo(652.862069, 6);
    expect(br[0]).toBeCloseTo(491.172414, 6); // centre + 56 east, centre + 84 below — the skirt runs deep
    expect(br[1]).toBeCloseTo(784.862069, 6);
    expect(c.face.coords).toBe("-1.00 E · -0.80 N");
    expect(c.face.steepness).toBe("steepness 1.08"); // m = 1.07999…; toFixed(2) hides the noise
    expect(c.face.baselineYs[0]).toBeCloseTo(752.862069, 6);
    expect(c.face.baselineYs[1]).toBeCloseTo(774.862069, 6);
  });

  it("the needle points along ∇f — at idx0 due south, its x exactly the pin's", () => {
    const c = instrumentCut({ x: -1, y: -0.8 }); // ∇f = [0, −1.07999…]: straight down the sheet
    expect(c.m).toBeCloseTo(1.08, 9);
    const [tail, head] = c.needle!;
    // û's components are 0/m and −g₁/m — the same double over its own absolute value, sign-flipped —
    // exactly 0 and 1, so both ends stand on the pin's x as true equalities, not closeness.
    expect(tail[0]).toBe(c.center[0]);
    expect(head[0]).toBe(c.center[0]);
    expect(tail[1]).toBeCloseTo(686.822069, 6); // centre − 14.04 — m·13
    expect(head[1]).toBeCloseTo(714.902069, 6); // centre + 14.04 — the head runs south, downhill in math-y
    expect(Math.hypot(head[0] - tail[0], head[1] - tail[1])).toBeCloseTo(28.08, 9); // 2·14.04 to subtraction noise
  });

  it("at the origin the cap fires — the needle is exactly 52 long, dead on its diagonal", () => {
    const c = instrumentCut({ x: 0, y: 0 }); // ∇f = [3, −3] exact; m = √18 ≈ 4.24 over CAP = 2
    expect(c.face.steepness).toBe("steepness 4.24");
    const h = Math.min(c.m, 2) * 13;
    expect(h).toBe(26); // the cap: min(4.24…, 2)·13 is 2·13 exactly
    const [tail, head] = c.needle!;
    // û's two components are the same division 3/m — the same double — so the head's and tail's
    // offsets from the centre are equal to within the float noise of the centre subtraction.
    expect((head[0] - c.center[0]) - (head[1] - c.center[1])).toBeCloseTo(0, 9);
    expect(Math.hypot(head[0] - tail[0], head[1] - tail[1])).toBeCloseTo(52, 9);
    // The literals: 26/√2 = 18.3847763… each side of the centre (680, 505).
    expect(head[0]).toBeCloseTo(698.384776, 6);
    expect(head[1]).toBeCloseTo(523.384776, 6);
    expect(tail[0]).toBeCloseTo(661.615224, 6);
    expect(tail[1]).toBeCloseTo(486.615224, 6);
  });

  it("flat ground has no needle — the summit and the pit both stand m = 0 exactly", () => {
    for (const p of [{ x: 1, y: -1 }, { x: -1, y: 1 }]) { // ∇f = [−3+3, 3−3] = [0, 0] in exact doubles
      const c = instrumentCut(p);
      expect(c.m).toBe(0);
      expect(c.needle).toBeNull(); // the dot stands where the needle would
      expect(c.face.steepness).toBe("steepness 0.00");
    }
  });

  it("the rose carries four cardinal ticks, six pixels each — E, S, W, N on the sheet", () => {
    const c = instrumentCut({ x: -1, y: -0.8 });
    expect(c.ticks).toHaveLength(4);
    for (const t of c.ticks) {
      expect(Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1])).toBeCloseTo(6, 9); // r 32 → r 38
    }
    const [e, s, w, n] = c.ticks;
    expect(e[0][0]).toBeGreaterThan(c.center[0]); // E — right of the pin
    expect(s[0][1]).toBeGreaterThan(c.center[1]); // S — below: y runs down on the sheet
    expect(w[0][0]).toBeLessThan(c.center[0]);    // W — left
    expect(n[0][1]).toBeLessThan(c.center[1]);    // N — above
  });

  it("the ink carries box, rose, four ticks and needle-or-dot — seven strokes, one group", () => {
    const standing = new B.Ink();
    drawInstrument(standing, { x: -1, y: -0.8 });
    expect(standing.groups()).toEqual(["main"]); // the module never switches groups
    expect(standing.count()).toBe(7);            // box 1 + rose 1 + ticks 4 + needle 1
    const flat = new B.Ink();
    drawInstrument(flat, { x: 1, y: -1 });       // the summit — the dot stands where the needle would
    expect(flat.count()).toBe(7);                // box 1 + rose 1 + ticks 4 + dot 1 (width 6 > minW)
  });
});
