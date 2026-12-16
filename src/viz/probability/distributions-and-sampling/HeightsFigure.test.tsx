// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import HeightsFigure from "./HeightsFigure";
import { GROUP_IDS, drawPlaces, groups, personHeight, pileDensities, type GroupId } from "./heights";
import { PILE_LEN, PILE_X0, VIEW, yOfHeight } from "./layout";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement;

function draw(props: Partial<{ group: GroupId; places: number[]; newFrom: number; place: number; quarters: boolean }>) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  const places = props.places ?? [];
  act(() => root!.render(<HeightsFigure group={props.group ?? "everyone"} places={places} newFrom={props.newFrom ?? places.length} place={props.place ?? 0.61} quarters={props.quarters ?? false} />));
  return host;
}
const parts = (name: string) => Array.from(host.querySelectorAll(`[data-part="${name}"]`));
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host?.remove();
});

describe("HeightsFigure", () => {
  it("draws one skyline and one bar per non-empty bin", () => {
    const places = drawPlaces(500);
    draw({ places });
    const heights = places.map((u) => personHeight(groups.everyone, Math.min(999, Math.floor(u * 1000))));
    expect(parts("skyline")).toHaveLength(1);
    expect(parts("bar")).toHaveLength(pileDensities(heights).filter((d) => d > 0).length);
  });

  it("puts the thread at the picked person's height", () => {
    draw({ place: 0.5 });
    const [thread] = parts("thread");
    const pts = thread.getAttribute("points")!.trim().split(/\s+/).map((p) => p.split(",").map(Number));
    const last = pts[pts.length - 1];
    const turn = pts[pts.length - 2];
    const y = yOfHeight(personHeight(groups.everyone, 500));
    expect(Math.abs(last[1] - y)).toBeLessThan(0.01);
    expect(Math.abs(turn[1] - y)).toBeLessThan(0.01);
    expect(last[0]).toBe(PILE_X0);
  });

  it("clips bars over the fixed scale and marks them", () => {
    draw({ places: drawPlaces(1) });
    const bars = parts("bar");
    expect(bars).toHaveLength(1);
    expect(num(bars[0], "width")).toBeCloseTo(PILE_LEN, 6);
    expect(parts("overflow")).toHaveLength(1);
  });

  it("shows four quarter bands whose middle two are thinner than the outer two", () => {
    draw({ quarters: true });
    const bands = parts("quarter-band");
    expect(bands).toHaveLength(4);
    const want = [21.43, 7.23, 7.6, 23.07].map((w) => w * 4.5);
    bands.forEach((b, k) => expect(Math.abs(num(b, "height") - want[k])).toBeLessThan(0.1));
    expect(parts("quarter-line")).toHaveLength(4);
  });

  it("colours each quarter of the people in its band's colour", () => {
    draw({ quarters: true });
    const people = parts("quarter-people");
    const bands = parts("quarter-band");
    expect(people).toHaveLength(4);
    people.forEach((p, k) => expect(p.getAttribute("fill")).toBe(bands[k].getAttribute("fill")));
    expect(new Set(bands.map((b) => b.getAttribute("fill"))).size).toBe(4);
  });

  it("marks only new picks as animated", () => {
    draw({ places: drawPlaces(20), newFrom: 10 });
    const picks = parts("pick");
    expect(picks).toHaveLength(20);
    expect(picks.filter((p) => p.classList.contains("hs-new"))).toHaveLength(10);
  });

  it("draws no quarters, bars or picks when there are none", () => {
    draw({});
    expect(parts("bar")).toHaveLength(0);
    expect(parts("pick")).toHaveLength(0);
    expect(parts("quarter-band")).toHaveLength(0);
  });

  it("keeps every mark inside the view box", () => {
    for (const group of GROUP_IDS) {
      draw({ group, places: drawPlaces(2000), quarters: true, place: 0.999 });
      const xs: number[] = [];
      const ys: number[] = [];
      for (const el of host.querySelectorAll("rect")) {
        xs.push(num(el, "x"), num(el, "x") + num(el, "width"));
        ys.push(num(el, "y"), num(el, "y") + num(el, "height"));
      }
      for (const el of host.querySelectorAll("circle")) {
        xs.push(num(el, "cx") - num(el, "r"), num(el, "cx") + num(el, "r"));
        ys.push(num(el, "cy") - num(el, "r"), num(el, "cy") + num(el, "r"));
      }
      for (const el of host.querySelectorAll("polyline, path, text, line")) {
        const raw = el.getAttribute("points") ?? el.getAttribute("d") ?? "";
        const nums = raw.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
        for (let i = 0; i + 1 < nums.length; i += 2) { xs.push(nums[i]); ys.push(nums[i + 1]); }
        if (el.tagName === "text") { xs.push(num(el, "x")); ys.push(num(el, "y")); }
        if (el.tagName === "line") { xs.push(num(el, "x1"), num(el, "x2")); ys.push(num(el, "y1"), num(el, "y2")); }
      }
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...xs)).toBeLessThanOrEqual(VIEW.w);
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...ys)).toBeLessThanOrEqual(VIEW.h);
      act(() => root?.unmount());
      host.remove();
    }
    root = null;
  });
});
