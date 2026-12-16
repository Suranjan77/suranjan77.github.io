// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import Explorer from "./Explorer";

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
const reading = () => host.querySelector(".nb-reading")!.textContent ?? "";
const button = (name: string) => Array.from(host.querySelectorAll("button")).find((b) => b.textContent === name)!;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host?.remove();
});

describe("Distributions and sampling explorer", () => {
  it("reads the default place", () => {
    open("");
    expect(reading()).toContain("Place 61.0% → person 611 of 1,000, 171.1 cm.");
  });

  it("caps picks at 2000", () => {
    open("?v.picks=1800");
    act(() => button("Pick 500").click());
    expect(reading()).toContain("2000 picked so far");
    for (const name of ["Pick 1", "Pick 10", "Pick 500"]) expect(button(name).disabled).toBe(true);
  });

  it("adds picks and clears them", () => {
    open("");
    act(() => button("Pick 10").click());
    expect(reading()).toContain("10 picked so far");
    act(() => button("Clear picks").click());
    expect(reading()).not.toContain("picked so far");
  });

  it("ignores the old page's URL keys", () => {
    open("?v.law=2&v.u=0.5&v.count=128&v.start=0.75");
    expect(reading()).toContain("Place 61.0% → person 611 of 1,000, 171.1 cm.");
  });

  it("step 6 lands on the middle of the line", () => {
    open("?step=6");
    expect(reading()).toContain("person 501 of 1,000, 167.9 cm");
  });

  it("cites the CDC centimetre table, Table 7, and describes the sideways pile", () => {
    open("");
    const working = host.querySelector(".nb-working")!.textContent ?? "";
    expect(working).toContain("Table 7");
    expect(working).not.toContain("Table 8");
    expect(working).toContain("bars are longest");
  });

  it("quarters reading lists the four widths", () => {
    open("?v.quarters=1");
    expect(reading()).toContain("21.4, 7.2, 7.6 and 23.1 cm");
  });
});
