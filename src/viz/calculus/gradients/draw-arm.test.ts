// draw-arm.test.ts — the sighting arm's geometry, pinned against C4's frozen map rect and the model
// itself: from an interior pin the rule runs its full 90 px and rides y exactly where sin is zero;
// the tip's figure flips to the fall side when the tip side has no room; a clip under 2 px skips the
// rule while a legal far chord still carries the figure; quarter-turns read exact; and the ink holds
// the rule alone — nothing at all when there is no rule. The scene's wiring stays pinned by
// Scene.test.tsx; the composition on the sheet — the figure against the contours, the rule over the
// box at the pin — is Part D's eye.
import { describe, expect, it } from "vitest";

import { B } from "@/viz/plate/engine/index.js";
import { armCut, drawArm } from "./draw-arm";

const MAP: [number, number, number, number] = [140, 150, 1220, 860]; // C4's frozen LAYOUT.map

describe("the sighting arm", () => {
  it("from idx0 due east the rule runs its full 90 px, dead level, figure at the tip", () => {
    const c = armCut(MAP, { x: -1, y: -0.8 }, 0); // ∇f·[1, 0] = 0 exactly — the pin stands level east
    const [a, b] = c.rule!;
    expect(a[0]).toBeCloseTo(435.172414, 6); // the pin's own sheet x — the rule starts on the pin
    expect(b[0]).toBeCloseTo(525.172414, 6); // pin + 90 — t is 1; nothing clips an interior arm
    expect(a[1]).toBeCloseTo(700.862069, 6);
    expect(b[1]).toBe(a[1]);                 // sin 0 = 0 exactly — dead level, as a true equality
    expect(c.label!.text).toBe("+0.00");
    expect(c.label!.x).toBeCloseTo(565.172414, 6); // pin + 130 along the arm
    expect(c.label!.y).toBeCloseTo(700.862069, 6);
  });

  it("the swing turns rule and figure together — quarter-turns read exact", () => {
    const south = armCut(MAP, { x: -1, y: -0.8 }, 90); // ∇f is due south at idx0: the climb +1.08
    expect(south.label!.text).toBe("+1.08");
    expect(south.rule![1][1]).toBeCloseTo(790.862069, 6); // pin + 90 down the sheet
    expect(south.label!.y).toBeCloseTo(830.862069, 6);    // pin + 130 — the figure rides the tip
    const north = armCut(MAP, { x: -1, y: -0.8 }, -90);
    expect(north.label!.text).toBe("-1.08");
    const west = armCut(MAP, { x: -1, y: -0.8 }, 180); // ∇f due south: the west chord reads level too
    expect(west.label!.text).toBe("+0.00");
    expect(west.rule![1][0]).toBeCloseTo(345.172414, 6); // pin − 90 west — inside, full length
    // At the origin ∇f = [3, −3]: cos π/2 ≈ 6.1e-17, and 3·that rounds back into 3 — the figure never
    // shows the float noise (C7's precedent); due west gives −2.9999…, which still reads "-3.00".
    const o = { x: 0, y: 0 };
    expect(armCut(MAP, o, 0).label!.text).toBe("+3.00");
    const r90 = armCut(MAP, o, 90);
    expect(r90.label!.text).toBe("+3.00");
    expect(r90.rule![1][0]).toBe(680); // 90·cos π/2 rounds back into nothing — the rule is dead true
    expect(r90.rule![1][1]).toBe(595); // 505 + 90, exact in doubles
    expect(armCut(MAP, o, 180).label!.text).toBe("-3.00");
  });

  it("when the tip side has no room the figure flips to the fall side — idx2 due south", () => {
    const c = armCut(MAP, { x: 0, y: -1 }, 90); // rule south to y 839.8; the tip would stand at 879.8
    expect(c.rule![1][1]).toBeCloseTo(839.827586, 6); // full length — the map's edge is past it
    expect(c.label!.x).toBe(680);               // vertical chord: 130·cos π/2 rounds into nothing
    expect(c.label!.y).toBeCloseTo(619.827586, 6); // pin − 130 — the fall side; A₁ is 23.8 px past the limit
    expect(c.label!.text).toBe("+0.00");        // ∇f = [3, 0] points east; the arm asks south — level,
    // up to cos π/2's 1.8e-16, which reads +0.00 rather than −0.00 because the climb stays ≥ 0.
  });

  it("at the edges the rule clips or skips as a stub, and the figure keeps what room it can", () => {
    // South edge (0, −1.45): the pin stands on sheet y = 860 — 505 + 1.45·(710/2.9) rounds to
    // exactly that double. Due east the chord is horizontal: flipping moves x only, and both chords
    // stand at y = 860 where the box's bottom would reach 862 against a limit of 858 — no figure.
    const s0 = armCut(MAP, { x: 0, y: -1.45 }, 0);
    expect(s0.rule![0][1]).toBe(860); // the rule rides the map's south edge exactly — boundary kept
    expect(s0.rule![1][0]).toBe(770); // pin + 90 east — t is 1; the interior carries it
    expect(s0.label).toBeNull();      // both chords spill in y — the engraving is skipped, not slid
    // Due north the arm lifts off the edge and the tip chord has room: figure at [680, 730].
    const sn = armCut(MAP, { x: 0, y: -1.45 }, -90);
    expect(sn.label!.text).toBe("+3.31"); // ∇f·[0, 1] = 3.3075 — the south wall's own steepness
    expect(sn.label!.x).toBe(680);        // vertical chord at the pin's x, exactly
    expect(sn.label!.y).toBe(730);        // 860 − 130, exact in doubles
    // West edge (−2.2, 0): the pin stands 1.379 px inside the left border. Due west the rule clips
    // to 1.379 < MIN_RULE — a stub, skipped — yet the east chord holds the whole box and the figure
    // stands: the number does not depend on whether the rule can be drawn.
    const w0 = armCut(MAP, { x: -2.2, y: 0 }, 0);
    expect(w0.rule![1][0]).toBeCloseTo(231.379310, 6); // pin + 90 east — inside
    expect(w0.label!.text).toBe("-11.52"); // ∇f·[1, 0] = −11.52 — the steepest ground on the plate
    const w180 = armCut(MAP, { x: -2.2, y: 0 }, 180);
    expect(w180.rule).toBeNull();          // the west clip leaves 1.379 px — no rule at all
    expect(w180.label!.text).toBe("+11.52"); // the same ground read from the other side
    expect(w180.label!.x).toBeCloseTo(271.379310, 6); // pin + 130 — the east chord
    // Vertical arms at that pin can never fit: both chords stand at x − TW = 117.3, a further
    // 24.7 px inside the west margin — skipped (the sweep found them illegal at every pin).
    expect(armCut(MAP, { x: -2.2, y: 0 }, 90).label).toBeNull();
    expect(armCut(MAP, { x: -2.2, y: 0 }, -90).label).toBeNull();
    // SW corner (−2.2, −1.45) at −135°: the clip leaves 1.95 px — under MIN_RULE by a hair; the tip
    // chord spills west to x 49.5 and the fall chord south to y 951.9 — no rule, no figure.
    const k = armCut(MAP, { x: -2.2, y: -1.45 }, -135);
    expect(k.rule).toBeNull();
    expect(k.label).toBeNull();
  });

  it("the ink carries the rule alone — and nothing at all when there is no rule", () => {
    const ink = new B.Ink();
    drawArm(ink, armCut(MAP, { x: -1, y: -0.8 }, 0));
    expect(ink.groups()).toEqual(["main"]); // the module never switches groups
    expect(ink.count()).toBe(1);            // the rule only — the figure is engraved on canvas, never inked
    const stub = new B.Ink();
    drawArm(stub, armCut(MAP, { x: -2.2, y: -1.45 }, -135)); // corner pin: no rule, no figure
    expect(stub.count()).toBe(0);
    expect(stub.groups()).toEqual([]);
  });
});
