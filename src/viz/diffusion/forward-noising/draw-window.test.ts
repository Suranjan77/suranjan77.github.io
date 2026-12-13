import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawRack, drawWindowPane } from "./draw-window";
import { ROSE_SEED, ROSE_SIZE, makePicture, makeRoseWindow } from "./model";

const WINDOW = {
  centre: [480, 315] as const,
  radius: 148,
  rack: [285, 135, 675, 495] as const,
};

describe("draw-window", () => {
  const pic = makePicture(ROSE_SIZE, ROSE_SIZE, makeRoseWindow(ROSE_SIZE), ROSE_SEED);

  it("cuts the static iron weathering rack and outer hoop", () => {
    const ink = new B.Ink();
    drawRack(ink, WINDOW);
    expect(ink.groups()).toEqual(["rack", "hoop"]);
    expect(ink.count("rack")).toBeGreaterThan(8);
    expect(ink.count("hoop")).toBeGreaterThan(0);
  });

  it("draws tracery and ordered hachure at low t, and dissolves tracery to static grain at t = 1", () => {
    const clean = new B.Ink();
    drawWindowPane(clean, pic, "linear", 0.08, WINDOW);
    expect(clean.count("tracery")).toBeGreaterThan(0);
    expect(clean.count("grain")).toBeGreaterThan(50);

    const ruined = new B.Ink();
    drawWindowPane(ruined, pic, "linear", 1, WINDOW);
    expect(ruined.count("tracery")).toBe(0);
    expect(ruined.count("grain")).toBeGreaterThan(50);
  });
});
