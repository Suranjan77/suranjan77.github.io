// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createPathHandle } from "./path.js";
import { fakeSheet, key } from "./test-utils";

const line = (p: number): [number, number] => [100 + 800 * p, 500];
function make(opts: Record<string, unknown> = {}) {
  const sheet = fakeSheet();
  const h = createPathHandle(sheet, { path: line, label: "Prevalence", ...opts });
  document.body.appendChild(h.proxy);
  return { sheet, h };
}

describe("createPathHandle", () => {
  afterEach(() => { document.body.replaceChildren(); window.history.replaceState(null, "", "/"); });

  it("starts at init, and set() jumps by default and clamps", () => {
    const { h } = make({ init: 0.25 });
    expect(h.value).toBe(0.25);
    h.set(0.5);
    expect(h.value).toBe(0.5);
    h.set(1.4);
    expect(h.value).toBe(1);
    h.set(-1);
    expect(h.value).toBe(0);
  });

  it("springs toward the target when set(v, false)", () => {
    const { sheet, h } = make();
    h.set(1, false);
    expect(h.target).toBe(1);
    sheet.tick(1);
    expect(h.value).toBeGreaterThan(0);
    expect(h.value).toBeLessThan(1);
    sheet.tick(180);
    expect(h.value).toBeCloseTo(1, 3);
  });

  it("jumps without a spring under reduced motion", () => {
    const sheet = fakeSheet();
    sheet.reduced = true;
    const h = createPathHandle(sheet, { path: line, label: "P" });
    h.set(1, false);
    expect(h.value).toBe(1);
  });

  it("arrow keys on the proxy move the target 0.04, Shift 0.15, and are consumed", () => {
    const { h } = make({ init: 0.25 });
    const e = key(h.proxy, "ArrowRight");
    expect(h.target).toBeCloseTo(0.29, 10);
    expect(e.defaultPrevented).toBe(true);
    key(h.proxy, "ArrowLeft", { shift: true });
    expect(h.target).toBeCloseTo(0.14, 10);
    key(h.proxy, "End");
    expect(h.target).toBe(1);
    key(h.proxy, "Home");
    expect(h.target).toBe(0);
  });

  it("with snaps, arrows move between rest positions", () => {
    const { h } = make({ snaps: 5 });
    key(h.proxy, "ArrowRight");
    expect(h.target).toBeCloseTo(0.25, 10);
    key(h.proxy, "ArrowRight");
    expect(h.target).toBeCloseTo(0.5, 10);
    h.set(0.3);
    key(h.proxy, "ArrowLeft");
    expect(h.target).toBeCloseTo(0.25, 10);
  });

  it("a drag follows the nearest point on the path", () => {
    const { h } = make();
    h.press(100, 500);
    h.move(500, 520);
    expect(h.dragging).toBe(true);
    expect(h.target).toBeCloseTo(0.5, 2);
    h.release();
    expect(h.dragging).toBe(false);
  });

  it("hit is the distance from the handle", () => {
    const { h } = make({ init: 0.5 });
    expect(h.hit(500, 500)).toBeCloseTo(0, 5);
    expect(h.hit(500, 560)).toBeCloseTo(60, 5);
  });

  it("the proxy is a labelled slider with value text, over the handle", () => {
    const sheet = fakeSheet();
    sheet.layout = { ox: 10, oy: 20, scale: 0.5 };
    const h = createPathHandle(sheet, { path: line, label: "Prevalence", init: 0.5, valueText: (p: number) => `${Math.round(p * 100)} in 100` });
    expect(h.proxy.getAttribute("role")).toBe("slider");
    expect(h.proxy.getAttribute("tabindex")).toBe("0");
    expect(h.proxy.getAttribute("aria-label")).toBe("Prevalence");
    expect(h.proxy.getAttribute("aria-valuenow")).toBe("50");
    expect(h.proxy.getAttribute("aria-valuetext")).toBe("50 in 100");
    expect(h.proxy.classList.contains("plate-control")).toBe(true);
    expect(h.proxy.style.left).toBe("260px");
    expect(h.proxy.style.top).toBe("270px");
  });

  it("reads its start from the URL when given a param", () => {
    window.history.replaceState(null, "", "/?p=0.3");
    const { h } = make({ param: "p" });
    expect(h.value).toBeCloseTo(0.3, 10);
  });

  it("onChange hears the value now and on each change, until switched off", () => {
    const { h } = make();
    const seen: number[] = [];
    const off = h.onChange((v: number) => { seen.push(v); });
    h.set(0.2);
    off();
    h.set(0.4);
    expect(seen).toEqual([0, 0.2]);
  });

  it("Space plays through to the end", () => {
    const { sheet, h } = make();
    key(h.proxy, " ");
    sheet.tick(600);
    expect(h.target).toBe(1);
  });

  it("dispose stops the frame callback and the keys", () => {
    const { sheet, h } = make();
    h.set(1, false);
    h.dispose();
    const v = h.value;
    sheet.tick(30);
    expect(h.value).toBe(v);
    key(h.proxy, "Home");
    expect(h.target).toBe(1);
  });

  it("place() moves the proxy after the canvas is refitted", () => {
    const { sheet, h } = make({ init: 0.5 });
    expect(h.proxy.style.left).toBe("500px");
    sheet.layout = { ox: 10, oy: 20, scale: 0.5 };
    h.place();
    expect(h.proxy.style.left).toBe("260px");
    expect(h.proxy.style.top).toBe("270px");
  });
});