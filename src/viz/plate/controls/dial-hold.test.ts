// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createControls, createDial, createHold, createPathHandle, createPoint, createChoice } from "./index.js";
import { fakeSheet, key } from "./test-utils";

afterEach(() => { document.body.replaceChildren(); });

describe("createDial", () => {
  it("keeps the hit target on the drawn mathematical angle", () => {
    const dial = createDial(fakeSheet(), { ...opts, from: 0, max: 360, counterclockwise: true, init: 90 });
    expect(dial.hit(500, 300)).toBeCloseTo(0);
    dial.press(500, 300);
    dial.move(300, 500);
    expect(dial.target).toBeCloseTo(180);
  });

  // A half dial over the top: from the left (angle π) through the top (3π/2) to the right (2π).
  const opts = { centre: [500, 500] as [number, number], radius: 200, min: 0, max: 10, from: Math.PI, to: 2 * Math.PI, label: "Prevalence" };

  it("starts at min with the handle at the start of the arc", () => {
    const d = createDial(fakeSheet(), opts);
    expect(d.value).toBe(0);
    expect(d.hit(300, 500)).toBeCloseTo(0, 6);
  });

  it("dragging to the top of the arc gives the middle value", () => {
    const d = createDial(fakeSheet(), opts);
    d.press(300, 500);
    d.move(500, 300);
    expect(d.target).toBeCloseTo(5, 6);
  });

  it("a pointer off the arc snaps to the nearer end", () => {
    const d = createDial(fakeSheet(), opts);
    d.press(300, 500);
    d.move(690, 560);
    expect(d.target).toBeCloseTo(10, 6);
    d.move(310, 560);
    expect(d.target).toBeCloseTo(0, 6);
  });

  it("arrows move by step, Shift by four steps", () => {
    const d = createDial(fakeSheet(), opts);
    const e = key(d.proxy, "ArrowRight");
    expect(d.target).toBeCloseTo(0.4, 10);
    expect(e.defaultPrevented).toBe(true);
    key(d.proxy, "ArrowRight", { shift: true });
    expect(d.target).toBeCloseTo(2, 10);
    key(d.proxy, "End");
    expect(d.target).toBe(10);
  });

  it("the proxy is a slider over min..max", () => {
    const d = createDial(fakeSheet(), { ...opts, init: 2.5 });
    expect(d.proxy.getAttribute("role")).toBe("slider");
    expect(d.proxy.getAttribute("aria-valuemin")).toBe("0");
    expect(d.proxy.getAttribute("aria-valuemax")).toBe("10");
    expect(d.proxy.getAttribute("aria-valuenow")).toBe("2.5");
  });
});

describe("createHold", () => {
  const opts = { at: [800, 600] as [number, number], r: 40, label: "Pour", rate: 0.8 };

  it("grows at its rate while pressed and stops on release", () => {
    const sheet = fakeSheet();
    const h = createHold(sheet, opts);
    h.press(800, 600);
    expect(h.dragging).toBe(true);
    sheet.tick(30);
    expect(h.value).toBeCloseTo(0.4, 2);
    h.release();
    sheet.tick(30);
    expect(h.value).toBeCloseTo(0.4, 2);
  });

  it("Space held on the proxy holds it, and the value stops at 1", () => {
    const sheet = fakeSheet();
    const h = createHold(sheet, opts);
    const down = key(h.proxy, " ");
    expect(down.defaultPrevented).toBe(true);
    sheet.tick(120);
    key(h.proxy, " ", { type: "keyup" });
    expect(h.value).toBe(1);
    expect(h.dragging).toBe(false);
  });

  it("decays when not held, if asked", () => {
    const sheet = fakeSheet();
    const h = createHold(sheet, { ...opts, decay: 0.5 });
    h.set(1);
    sheet.tick(60);
    expect(h.value).toBeCloseTo(0.5, 2);
  });

  it("the proxy is a press-and-hold slider", () => {
    const h = createHold(fakeSheet(), opts);
    expect(h.proxy.getAttribute("role")).toBe("slider");
    expect(h.proxy.getAttribute("aria-roledescription")).toBe("press and hold");
  });

  it("letting go of the keyboard focus ends a hold", () => {
    const sheet = fakeSheet();
    const h = createHold(sheet, opts);
    document.body.appendChild(h.proxy);
    key(h.proxy, " ");
    expect(h.dragging).toBe(true);
    h.proxy.dispatchEvent(new FocusEvent("blur"));
    expect(h.dragging).toBe(false);
    const v = h.value;
    sheet.tick(30);
    expect(h.value).toBe(v);
  });
});

describe("index", () => {
  it("exports the registry and all five controls", () => {
    for (const f of [createControls, createPathHandle, createPoint, createChoice, createDial, createHold]) expect(typeof f).toBe("function");
  });
});
