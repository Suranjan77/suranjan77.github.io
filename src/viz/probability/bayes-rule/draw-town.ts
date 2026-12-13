// draw-town.ts — the town plan: a stone-cut slab of household lots, ill lots shuttered
// by cross-hatch, healthy lots carrying one shallow stroke. Pure: strokes into a B.Ink
// under named groups; no canvas, no DOM, no clock. The scene rebuilds the whole ink on
// every step arrival and every wheel turn at a fresh rate.
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { town, sift } from "./model";

/** Which town the plan lays — the arrival state from checks.ts's START. */
export type TownState = "fresh" | "ill-done" | "sifted" | "cart";

export interface TownDraw {
  /** Slab corners [x0, y0, x1, y1]. */
  plan: readonly [number, number, number, number];
  grid: { cols: number; rows: number; lot: number };
  /** Lane-line x positions, running from the slab's top to its bottom. */
  lanes: readonly number[];
}

/** The lots the plan lays for one state: grid index and ill-or-healthy. "cart" lays none. */
function laid(state: TownState, prevalence: number): { i: number; ill: boolean }[] {
  if (state === "cart") return [];
  // "fresh" re-lays at the wheel; the other states are the model's own deterministic 1%
  // sifts — ill-done keeps every healthy householder home (specificity 1), sifted is the
  // full default sift. Either way the lots that tumbled through are off the plan.
  const t = town(state === "fresh" ? prevalence : 0.01);
  const s = state === "ill-done" ? sift(t.lots, 0.9, 1) : state === "sifted" ? sift(t.lots) : null;
  const out: { i: number; ill: boolean }[] = [];
  for (let i = 0; i < t.n; i++) if (!s || !s.inCart[i]) out.push({ i, ill: t.lots[i] });
  return out;
}

const cellOf = (i: number, o: TownDraw): [number, number] => [
  o.plan[0] + (i % o.grid.cols) * o.grid.lot,
  o.plan[1] + Math.floor(i / o.grid.cols) * o.grid.lot,
];

export function drawTown(ink: B.Ink, state: TownState, prevalence: number, o: TownDraw): void {
  ink.group("plan");
  borderInk(ink, [o.plan[0], o.plan[1], o.plan[2], o.plan[3]]);
  ink.group("lanes");
  for (const x of o.lanes) ink.add([[x, o.plan[1]], [x, o.plan[3]]], 0.6);
  const lots = laid(state, prevalence);
  const s = o.grid.lot;
  ink.group("lots");
  for (const { i } of lots) {
    const [x, y] = cellOf(i, o);
    ink.add([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]], 0.5);
  }
  ink.group("ill");
  for (const { i, ill } of lots) if (ill) {
    const [x, y] = cellOf(i, o);
    ink.add([[x, y], [x + s, y + s]], 1.0);
    ink.add([[x + s, y], [x, y + s]], 1.0);
  }
  ink.group("healthy");
  for (const { i, ill } of lots) if (!ill) {
    const [x, y] = cellOf(i, o);
    ink.add([[x, y + s], [x + s, y]], 0.7);
  }
}
