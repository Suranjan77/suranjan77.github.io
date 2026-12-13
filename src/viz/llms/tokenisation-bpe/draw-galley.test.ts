import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { SAMPLE_TEXTS, trainBpe } from "./model";
import { drawGalley, layoutGalley, type GalleyRect } from "./draw-galley";

const RECT: GalleyRect = { x0: 140, x1: 1780, y: 300, height: 64 };

describe("draw-galley", () => {
  it("lays one sort per character at 0 merges with bare space gaps", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, 16);
    const tokens = trace.tokensAt(0);
    const boxes = layoutGalley(tokens, SAMPLE_TEXTS.observatory.length, RECT);

    expect(boxes).toHaveLength(42);
    expect(boxes.filter((b) => b.isSpace)).toHaveLength(6);
    expect(boxes.filter((b) => b.isLigature)).toHaveLength(0);
    // Sorts sit inside the composing stick from left to right.
    expect(boxes[0].x).toBeGreaterThanOrEqual(RECT.x0);
    expect(boxes[boxes.length - 1].x + boxes[boxes.length - 1].w).toBeLessThanOrEqual(RECT.x1);
  });

  it("shrinks the galley leftwards as ligature sorts are cast", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, 16);
    const rawBoxes = layoutGalley(trace.tokensAt(0), SAMPLE_TEXTS.observatory.length, RECT);
    const mergedBoxes = layoutGalley(trace.tokensAt(7), SAMPLE_TEXTS.observatory.length, RECT);

    const rawRight = rawBoxes[rawBoxes.length - 1].x + rawBoxes[rawBoxes.length - 1].w;
    const mergedRight = mergedBoxes[mergedBoxes.length - 1].x + mergedBoxes[mergedBoxes.length - 1].w;

    expect(mergedBoxes).toHaveLength(24);
    expect(mergedBoxes.some((b) => b.isLigature)).toBe(true);
    expect(mergedRight).toBeLessThan(rawRight);
  });

  it("cuts strokes into B.Ink for stick and sorts without throwing", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, 16);
    const boxes = layoutGalley(trace.tokensAt(7), SAMPLE_TEXTS.observatory.length, RECT);
    const ink = new B.Ink();
    const wash = new Wash();
    drawGalley(ink, wash, boxes, RECT);
    expect(ink.S.length).toBeGreaterThan(20);
  });
});
