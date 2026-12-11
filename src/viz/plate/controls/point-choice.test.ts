// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createPoint } from "./point.js";
import { createChoice } from "./choice.js";
import { fakeSheet, key } from "./test-utils";

afterEach(() => { document.body.replaceChildren(); });

describe("createPoint", () => {
  const bounds = [100, 100, 900, 500];

  it("starts at the centre and clamps into its box", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker" });
    expect(p.value).toEqual([500, 300]);
    p.set([5000, -10]);
    expect(p.value).toEqual([900, 100]);
  });

  it("arrows move 4% of the box, Shift 15%", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker" });
    const e = key(p.proxy, "ArrowRight");
    expect(p.target[0]).toBeCloseTo(532, 6);
    expect(e.defaultPrevented).toBe(true);
    key(p.proxy, "ArrowDown", { shift: true });
    expect(p.target[1]).toBeCloseTo(360, 6);
  });

  it("a drag puts the target under the pointer", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker" });
    p.press(500, 300);
    p.move(200, 150);
    expect(p.target).toEqual([200, 150]);
    expect(p.dragging).toBe(true);
    p.release();
    expect(p.dragging).toBe(false);
  });

  it("hit is the distance from the point", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker", init: [200, 200] });
    expect(p.hit(230, 240)).toBeCloseTo(50, 6);
  });

  it("the proxy is a 2D handle slider", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker", init: [300, 200] });
    expect(p.proxy.getAttribute("role")).toBe("slider");
    expect(p.proxy.getAttribute("aria-roledescription")).toBe("2D handle");
    expect(p.proxy.getAttribute("aria-valuetext")).toBe("300, 200");
  });
});

describe("createChoice", () => {
  const options = [
    { id: "light", label: "Light weight", at: [200, 800] as [number, number] },
    { id: "middle", label: "Middle weight", at: [300, 800] as [number, number] },
    { id: "heavy", label: "Heavy weight", at: [400, 800] as [number, number] },
  ];

  it("starts on the first option and marks it checked", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    expect(c.value).toBe("light");
    const radios = c.proxy.querySelectorAll('[role="radio"]');
    expect(radios.length).toBe(3);
    expect(radios[0].getAttribute("aria-checked")).toBe("true");
    expect(radios[1].getAttribute("aria-checked")).toBe("false");
    expect(c.proxy.getAttribute("role")).toBe("radiogroup");
  });

  it("arrows move the choice and stop at the ends", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    const e = key(c.proxy, "ArrowRight");
    expect(c.value).toBe("middle");
    expect(e.defaultPrevented).toBe(true);
    expect(c.proxy.querySelectorAll('[role="radio"]')[1].getAttribute("aria-checked")).toBe("true");
    key(c.proxy, "End");
    key(c.proxy, "ArrowRight");
    expect(c.value).toBe("heavy");
    key(c.proxy, "Home");
    key(c.proxy, "ArrowLeft");
    expect(c.value).toBe("light");
  });

  it("a press picks the nearest option within reach", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    c.press(395, 810);
    expect(c.value).toBe("heavy");
    c.release();
    c.press(700, 100);
    expect(c.value).toBe("heavy");
  });

  it("hit is the distance to the nearest option", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    expect(c.hit(300, 830)).toBeCloseTo(30, 6);
  });

  it("set() refuses an unknown id", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    expect(() => c.set("feather")).toThrow(TypeError);
  });
});