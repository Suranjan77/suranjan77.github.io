// @vitest-environment jsdom
/**
 * sheet.js in container mode (A2): the sheet lives inside a host element, never
 * takes over the page, and its pointer maths are relative to the host.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSheet } from "./sheet.js";

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) { t[prop] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
}

describe("createSheet({ host })", () => {
  let host: HTMLElement;

  beforeEach(() => {
    window.matchMedia = vi.fn((query: string) => ({ matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => stubContext());
    host = document.createElement("div");
    host.getBoundingClientRect = () => ({ left: 200, top: 100, right: 1200, bottom: 700, width: 1000, height: 600, x: 200, y: 100, toJSON: () => ({}) });
    document.body.appendChild(host);
  });

  afterEach(() => {
    host.remove();
    vi.restoreAllMocks();
  });

  it("injects no page-wide CSS: nothing sets overflow on html or body", async () => {
    const sheet = await createSheet({ host });
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).not.toMatch(/html\s*,\s*body/);
    expect(getComputedStyle(document.body).overflow).not.toBe("hidden");
    sheet.stop();
  });

  it("removes its style element on stop()", async () => {
    const sheet = await createSheet({ host });
    expect(document.getElementById("sheet-css-host")).not.toBeNull();
    sheet.stop();
    expect(document.getElementById("sheet-css-host")).toBeNull();
  });

  it("keeps the style while another sheet still uses it (refcount)", async () => {
    const other = document.createElement("div");
    other.getBoundingClientRect = host.getBoundingClientRect;
    document.body.appendChild(other);
    const a = await createSheet({ host });
    const b = await createSheet({ host: other });
    a.stop();
    expect(document.getElementById("sheet-css-host")).not.toBeNull();
    b.stop();
    expect(document.getElementById("sheet-css-host")).toBeNull();
    other.remove();
  });

  it("finds its layers inside the host, not by global id", async () => {
    const stale = document.createElement("canvas");
    stale.id = "ink";
    document.body.appendChild(stale);
    const sheet = await createSheet({ host });
    expect(host.contains(sheet.ink)).toBe(true);
    expect(sheet.ink).not.toBe(stale);
    sheet.stop();
    stale.remove();
  });

  it("maps the host's top-left to world (−ox/scale, −oy/scale)", async () => {
    const sheet = await createSheet({ host });
    sheet.ink.getBoundingClientRect = host.getBoundingClientRect;
    const { ox, oy, scale } = sheet.layout;
    const [wx, wy] = sheet.toWorld(200, 100);
    expect(wx).toBeCloseTo(-ox / scale, 8);
    expect(wy).toBeCloseTo(-oy / scale, 8);
    const [sx, sy] = sheet.toScreen(wx, wy);
    expect(sx).toBeCloseTo(200, 8);
    expect(sy).toBeCloseTo(100, 8);
    sheet.stop();
  });

  it("centres the plate by default, and alignY: 0 pins it to the top (the caption band stays below)", async () => {
    const centred = await createSheet({ host });
    expect(centred.layout.oy).toBeGreaterThan(0);
    centred.stop();
    const top = await createSheet({ host, alignY: 0 });
    expect(top.layout.oy).toBe(0);
    expect(top.layout.ox).toBeCloseTo(centred.layout.ox, 8);
    top.stop();
  });

  it("keeps a band of `bottom` CSS px clear under the plate", async () => {
    // host 1000 × 600: without a band the 16:9 world fits the width (scale 1000/1920)
    const band = await createSheet({ host, bottom: 200 });
    expect(band.layout.scale).toBeCloseTo(400 / 1080, 8);
    expect(band.layout.oy + 1080 * band.layout.scale).toBeLessThanOrEqual(400 + 1e-6);
    band.stop();
  });

  it("sizes from the host, not the window", async () => {
    const sheet = await createSheet({ host });
    expect(sheet.layout.cssW).toBe(1000);
    expect(sheet.layout.cssH).toBe(600);
    sheet.stop();
  });
});
