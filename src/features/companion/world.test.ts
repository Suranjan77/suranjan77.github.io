// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { between, distance, gaze, incline, onRail, railSpot, safeRest } from "./world";

describe("world geometry", () => {
  it("interpolates points and measures distance", () => {
    expect(between({ x: 2, y: 4 }, { x: 10, y: 12 }, .25)).toEqual({ x: 4, y: 6 });
    expect(distance({ x: 1, y: 2 }, { x: 4, y: 6 })).toBe(5);
  });

  it("follows rails in either slope direction and clamps at endpoints", () => {
    const rising = { a: { x: 0, y: 10 }, b: { x: 10, y: 0 }, floor: 20 };
    const falling = { a: { x: 0, y: 0 }, b: { x: 10, y: 10 }, floor: 20 };
    expect(onRail(rising, 5)).toEqual({ x: 5, y: 5 });
    expect(onRail(falling, 5)).toEqual({ x: 5, y: 5 });
    expect(onRail(rising, -4)).toEqual(rising.a);
    expect(onRail(rising, 14)).toEqual(rising.b);
  });

  it("returns signed inclination in degrees", () => {
    expect(incline({ a: { x: 0, y: 0 }, b: { x: 1, y: 1 }, floor: 2 })).toBeCloseTo(45);
    expect(incline({ a: { x: 0, y: 1 }, b: { x: 1, y: 0 }, floor: 2 })).toBeCloseTo(-45);
  });

  it("keeps the gaze on a real target through a flip and a reflection", () => {
    const foot = { x:100, y:100 };
    const eye = gaze({x:130,y:54},foot,100,0,1);
    expect(eye).toEqual({x:4.6,y:0});
    expect(gaze({x:130,y:54},foot,100,0,-1).x).toBeCloseTo(-eye.x);
    const hanging = gaze({x:130,y:146},foot,100,180,-1);
    expect(hanging.x).toBeCloseTo(eye.x);
    expect(hanging.y).toBeCloseTo(0);
  });

  it("chooses a clear spot on the line when a sample is under the intended perch", () => {
    const rail = {a:{x:0,y:200},b:{x:500,y:200},floor:340};
    const dot = document.createElement("div");
    dot.className = "bk-sample";
    dot.getBoundingClientRect = () => new DOMRect(95,165,10,10);
    document.body.append(dot);
    const spot = railSpot(rail,60,.2);
    dot.remove();
    expect(spot.y).toBe(200);
    expect(Math.abs(spot.x-100)).toBeGreaterThan(32);
  });
});

describe("safeRest", () => {
  const original = document.elementsFromPoint;
  afterEach(() => {
    if (original) document.elementsFromPoint = original;
    else Reflect.deleteProperty(document, "elementsFromPoint");
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("ignores Pip itself when background is available", () => {
    const background = document.createElement("main");
    const pip = document.createElement("div");
    pip.className = "pip-rover";
    background.append(pip);
    document.body.append(background);
    document.elementsFromPoint = vi.fn(() => [pip, background]);
    expect(safeRest({ x: 100, y: 100 }, 40)).toBe(true);
  });

  it("protects an article area when an SVG/control child is underneath", () => {
    const article = document.createElement("article");
    const control = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    article.append(control);
    document.body.append(article);
    document.elementsFromPoint = vi.fn(() => [control, article]);
    expect(safeRest({ x: 100, y: 100 }, 40)).toBe(false);
  });
});
