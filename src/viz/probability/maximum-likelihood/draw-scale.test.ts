// draw-scale.test.ts — the balance's geometry and tilt rule, pinned against P81's contract and
// the printer: level at the day's best, 6° per nat of shortfall to a hard stop at 24°, every part
// inside LAYOUT.balance [1690, 380, 1840, 570], and the fixture's own numbers.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { logLikelihood, makeData, mle } from "./model";
import {
  BALANCE, FACE_X, FACE_Y, MAX_TILT_DEG, TILT_DEG_PER_NAT,
  balanceShortfall, drawBalance, faceLabel, tiltDeg,
} from "./draw-scale";

const clean = makeData(18, 3); // the plate's fixture: eighteen honest heaps
const refClean = logLikelihood(clean, mle(clean).mu, mle(clean).sigma); // −18.8924 — the day's best

describe("the balance", () => {
  it("the instrument's pins sit inside the layout box", () => {
    expect(BALANCE.cx).toBe(1765);       // the box's centre, [1690 + 1840] / 2
    expect(BALANCE.pivotY).toBe(430);
    expect(BALANCE.half).toBe(56);
    expect(BALANCE.baseY).toBe(570);     // the layout line the stone rests on
    // level pans reach x 1692…1838 — two px inside [1690, 1840] each side (printer)
    expect(BALANCE.cx - BALANCE.half - BALANCE.panRx).toBeGreaterThanOrEqual(1690);
    expect(BALANCE.cx + BALANCE.half + BALANCE.panRx).toBeLessThanOrEqual(1840);
  });

  it("the stop holds — no part leaves the box at any tilt", () => {
    const s = Math.sin((MAX_TILT_DEG * Math.PI) / 180);
    const c = Math.cos((MAX_TILT_DEG * Math.PI) / 180);
    expect(BALANCE.pivotY - BALANCE.half * s).toBeGreaterThanOrEqual(380);               // risen end: 407.22
    expect(BALANCE.cx - BALANCE.half * c - BALANCE.panRx).toBeGreaterThanOrEqual(1690);  // pans: 1696.84…1833.16
    expect(BALANCE.cx + BALANCE.half * c + BALANCE.panRx).toBeLessThanOrEqual(1840);
    // the sank pan's bottom clears the plinth by 61 px (printer: 486.78 vs 548)
    expect(BALANCE.pivotY + BALANCE.half * s + BALANCE.chain + 2 * BALANCE.panRy).toBeLessThanOrEqual(BALANCE.plinthTop);
  });

  it("the tilt rule — level at the best, 6° per nat, hard stop at 24°", () => {
    expect(TILT_DEG_PER_NAT).toBe(6);
    expect(MAX_TILT_DEG).toBe(24);
    expect(tiltDeg(0)).toBe(0);
    expect(tiltDeg(-0.001)).toBe(0);                     // noise never tips up
    expect(tiltDeg(4)).toBe(24);                         // the stop — exactly at 4 nats
    expect(tiltDeg(471.4)).toBe(24);                     // the rail end — pinned
    // the arrival state: 0.0832 nats of shortfall, half a pixel at the rim — level (printer)
    const arrival = balanceShortfall(logLikelihood(clean, 1, 0.7), refClean);
    expect(arrival).toBeCloseTo(0.0832, 3);
    expect(tiltDeg(arrival)).toBeCloseTo(0.5, 1);
  });

  it("P81's stub crossings tip the beam past any doubt", () => {
    // μ = 1.48 and 0.54 on the hung mesh — the crossings where the weakest stem becomes a stub
    const near = balanceShortfall(logLikelihood(clean, 1.48, 0.7), refClean);
    const far = balanceShortfall(logLikelihood(clean, 0.54, 0.7), refClean);
    expect(near).toBeCloseTo(3.1493, 3);                 // P81's own drop: 3.1464 + the detent's 0.003
    expect(far).toBeCloseTo(5.0868, 3);                  // P81's: 5.0840
    expect(tiltDeg(near)).toBeCloseTo(18.9, 1);         // "a beam tip no reader can miss"
    expect(tiltDeg(far)).toBe(MAX_TILT_DEG);             // past the stop — the face carries it
  });

  it("both mesh failures pin the beam; the face keeps them apart", () => {
    const coarse = balanceShortfall(logLikelihood(clean, 1, 2.0), refClean); // 11.21 nats
    const fine = balanceShortfall(logLikelihood(clean, 1, 0.4), refClean);   // 8.27 nats
    expect(tiltDeg(coarse)).toBe(MAX_TILT_DEG);
    expect(tiltDeg(fine)).toBe(MAX_TILT_DEG);
    expect(faceLabel(logLikelihood(clean, 1, 2.0))).toBe("-30.10 nats");     // the stop hides the
    expect(faceLabel(logLikelihood(clean, 1, 0.4))).toBe("-27.17 nats");     // difference — the face does not
  });

  it("the heavier day re-weighs honestly", () => {
    const dirty = makeData(28, 3, true); // 29 entries: twenty-eight heaps and the sack at 4.6
    const best = mle(dirty);
    expect(best.mu).toBeCloseTo(1.126552, 5);           // the pulled carve
    expect(best.sigma).toBeCloseTo(0.921967, 5);
    const refDirty = logLikelihood(dirty, best.mu, best.sigma); // −38.7931
    expect(balanceShortfall(logLikelihood(dirty, best.mu, best.sigma), refDirty)).toBe(0);
    // at the arrival carriage (μ = 1) on the hung 0.7 mesh the sack day tips 18.8° — P82's
    // "on a heavier day each wrong setting costs more nats" performed on the beam
    expect(tiltDeg(balanceShortfall(logLikelihood(dirty, 1, 0.7), refDirty))).toBeCloseTo(18.84, 2);
  });

  it("the shortfall guards against noise; the label is the log-sum itself", () => {
    expect(balanceShortfall(refClean, refClean)).toBe(0);
    expect(balanceShortfall(refClean + 0.5, refClean)).toBe(0); // impossible, guarded anyway
    expect(faceLabel(-18.8924)).toBe("-18.89 nats");   // ASCII minus, two decimals
    expect(FACE_X).toBe(1765);
    expect(FACE_Y).toBe(563);
    // the stone is 96.6 px wide at the baseline — the label's glyphs (Part D's eye) sit inside
    const wAtFace = 2 * (BALANCE.footHalf - ((BALANCE.baseY - FACE_Y) / (BALANCE.baseY - BALANCE.plinthTop)) * (BALANCE.footHalf - BALANCE.topHalf));
    expect(wAtFace).toBeGreaterThan(90);
  });

  it("the instrument is nine entries, all in the main group", () => {
    const ink = new B.Ink();
    drawBalance(ink, logLikelihood(clean, 1, 0.7), refClean);
    // plinth, post, tick, boss, beam, two chains, two pans — nine exact entries (the card's
    // headline said "eight" but its own list of parts sums to nine; the code is right)
    expect(ink.count()).toBe(9);
    expect(ink.groups()).toEqual(["main"]);
  });
});
