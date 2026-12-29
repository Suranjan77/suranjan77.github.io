// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import Explorer from "./Explorer";
import { drawPlaces, groups } from "./model";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
window.matchMedia ??= ((query: string) => ({
  matches: false, media: query, onchange: null, addListener() {}, removeListener() {},
  addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

let root: Root | null = null;
let host: HTMLDivElement;

function open(search: string) {
  history.replaceState(null, "", `/atlas/probability/distributions-and-sampling${search}`);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(<Explorer />));
}
const says = () => host.querySelector(".ls-says")!.textContent ?? "";
const button = (name: string) => Array.from(host.querySelectorAll("button")).find(b => b.textContent === name)!;
const count = (n: number, lo: number, hi: number) => drawPlaces(n).map(u => groups.everyone.quantile(u)).filter(h => h >= lo && h < hi).length;

afterEach(() => { act(() => root?.unmount()); root = null; host?.remove(); });

describe("Distributions and sampling", () => {
  it("counts the people between the gates and compares them with the area", () => {
    open("");
    expect(says()).toContain("51%");
    expect(says()).toContain(`The count is ${count(60, 164, 180)},`);
  });

  it("adds people without changing the ones already there", () => {
    open("?v.picks=80&v.lo=150&v.hi=166");
    act(() => button("Pick 20 more").click());
    expect(says()).toContain(`The count is ${count(100, 150, 166)},`);
  });

  it("stops at 500 people and can send them away", () => {
    open("");
    act(() => button("Pick 500 in all").click());
    expect(button("Pick 20 more").disabled).toBe(true);
    act(() => button("Send everyone away").click());
    expect(says()).toContain("Nobody has been picked yet");
  });

  it("works with the gates dragged past each other, and ignores the old page's settings", () => {
    open("?v.lo=180&v.hi=164&v.place=0.5&v.quarters=1");
    expect(says()).toContain("51%");
  });

  it("names its data source", () => {
    open("");
    expect(host.querySelector(".nb-working")!.textContent).toContain("Table 7");
  });
});
