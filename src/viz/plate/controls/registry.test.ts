// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createControls } from "./registry.js";
import { fakeSheet, pointer } from "./test-utils";

function fakeControl(at: [number, number], grab = 70) {
  const c = {
    proxy: document.createElement("div"),
    grab,
    dragging: false,
    presses: [] as [number, number][],
    hit: (x: number, y: number) => Math.hypot(x - at[0], y - at[1]),
    press(x: number, y: number) { c.dragging = true; c.presses.push([x, y]); },
    move(x: number, y: number) { c.presses.push([x, y]); },
    release() { c.dragging = false; },
    draw: vi.fn(),
    dispose: vi.fn(),
  };
  return c;
}

function setup() {
  const sheet = fakeSheet();
  const overlay = document.createElement("div");
  const controls = createControls(sheet, overlay);
  const a = fakeControl([100, 100]);
  const b = fakeControl([140, 100]);
  controls.add(a);
  controls.add(b);
  return { sheet, overlay, controls, a, b };
}

describe("createControls", () => {
  afterEach(() => { document.body.replaceChildren(); });

  it("puts each control's proxy in the overlay", () => {
    const { overlay, a, b } = setup();
    expect(overlay.contains(a.proxy)).toBe(true);
    expect(overlay.contains(b.proxy)).toBe(true);
  });

  it("gives a press to the nearest control within its grab", () => {
    const { sheet, a, b } = setup();
    pointer(sheet.ink, "pointerdown", 135, 100);
    expect(b.dragging).toBe(true);
    expect(a.dragging).toBe(false);
  });

  it("skips a control whose grab is smaller than the distance", () => {
    const sheet = fakeSheet();
    const controls = createControls(sheet, document.createElement("div"));
    const a = controls.add(fakeControl([100, 100], 10));
    const free = vi.fn();
    controls.onFreeDrag(free);
    pointer(sheet.ink, "pointerdown", 150, 100);
    expect(a.dragging).toBe(false);
    expect(free).toHaveBeenCalledWith(0, 0, "start");
  });

  it("sends moves and the release to the control that took the press", () => {
    const { sheet, a, b } = setup();
    pointer(sheet.ink, "pointerdown", 135, 100);
    pointer(sheet.ink, "pointermove", 150, 120);
    pointer(sheet.ink, "pointerup", 150, 120);
    expect(b.presses[b.presses.length - 1]).toEqual([150, 120]);
    expect(b.dragging).toBe(false);
    expect(a.presses.length).toBe(0);
  });

  it("sends a press on empty paper to the free-drag handler, in client pixels", () => {
    const { sheet, controls } = setup();
    const free = vi.fn();
    controls.onFreeDrag(free);
    pointer(sheet.ink, "pointerdown", 900, 900);
    pointer(sheet.ink, "pointermove", 910, 905);
    pointer(sheet.ink, "pointerup", 910, 905);
    expect(free.mock.calls).toEqual([[0, 0, "start"], [10, 5, "move"], [0, 0, "end"]]);
  });

  it("draws every control in the order added", () => {
    const { controls, a, b } = setup();
    const order: string[] = [];
    a.draw = vi.fn(() => { order.push("a"); });
    b.draw = vi.fn(() => { order.push("b"); });
    controls.draw({} as CanvasRenderingContext2D);
    expect(order).toEqual(["a", "b"]);
  });

  it("dispose removes the proxies, disposes the controls and stops listening", () => {
    const { sheet, overlay, controls, a } = setup();
    controls.dispose();
    expect(overlay.children.length).toBe(0);
    expect(a.dispose).toHaveBeenCalled();
    pointer(sheet.ink, "pointerdown", 100, 100);
    expect(a.presses.length).toBe(0);
  });

  it("a free drag asks for a redraw as it moves", () => {
    const { sheet, controls } = setup();
    const invalidate = vi.spyOn(sheet, "invalidate");
    controls.onFreeDrag(() => {});
    pointer(sheet.ink, "pointerdown", 900, 900);
    pointer(sheet.ink, "pointermove", 910, 905);
    expect(invalidate).toHaveBeenCalled();
  });

  it("draw puts each proxy back over its handle first", () => {
    const { controls, a } = setup();
    const order: string[] = [];
    Object.assign(a, { place: vi.fn(() => { order.push("place"); }) });
    a.draw = vi.fn(() => { order.push("draw"); });
    controls.draw({} as CanvasRenderingContext2D);
    expect(order).toEqual(["place", "draw"]);
  });
});