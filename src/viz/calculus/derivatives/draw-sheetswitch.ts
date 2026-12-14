// draw-sheetswitch.ts — lower-right hanging sheet switch: "the pass" and "the broken road".
// Pure: active ProfileId in, strokes into B.Ink; no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";
import type { ProfileId } from "./model";
import type { Pt2, Rect } from "./sheet";

export interface SheetTab {
  readonly id: ProfileId;
  readonly label: string;
  readonly rect: Rect;
  readonly pinAt: Pt2;
  readonly labelAt: Pt2;
  readonly active: boolean;
}

export interface SheetSwitchCut {
  readonly rect: Rect;
  readonly tabs: readonly [SheetTab, SheetTab];
}

export function sheetSwitchCut(active: ProfileId, rect: Rect): SheetSwitchCut {
  const [x0, y0, x1, y1] = rect;
  const gap = 14;
  const padX = 8;
  const w = Math.floor((x1 - x0 - 2 * padX - gap) / 2);
  const passRect: Rect = [x0 + padX, y0 + 16, x0 + padX + w, y1 - 14];
  const brokenRect: Rect = [x0 + padX + w + gap, y0 + 16, x1 - padX, y1 - 14];

  const passTab: SheetTab = {
    id: "pass",
    label: "the pass",
    rect: passRect,
    pinAt: [(passRect[0] + passRect[2]) / 2, passRect[1] + 20],
    labelAt: [(passRect[0] + passRect[2]) / 2, passRect[3] - 24],
    active: active === "pass",
  };
  const brokenTab: SheetTab = {
    id: "broken",
    label: "broken road",
    rect: brokenRect,
    pinAt: [(brokenRect[0] + brokenRect[2]) / 2, brokenRect[1] + 20],
    labelAt: [(brokenRect[0] + brokenRect[2]) / 2, brokenRect[3] - 24],
    active: active === "broken",
  };

  return { rect, tabs: [passTab, brokenTab] };
}

function drawBrassPin(ink: B.Ink, at: Pt2, active: boolean): void {
  const [cx, cy] = at;
  const r = active ? 6.5 : 5;
  const ring: Pt2[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  B.outline(ink, ring, { closed: true, w: active ? 1.6 : 1.1, run: 0 });
  ink.dot(cx, cy, active ? 2.4 : 1.6);
}

function drawMiniature(ink: B.Ink, tab: SheetTab): void {
  const [x0, y0, x1, y1] = tab.rect;
  const mx0 = x0 + 26;
  const mx1 = x1 - 26;
  const my = (y0 + y1) / 2 + 6;
  const pts: Pt2[] = [];
  if (tab.id === "pass") {
    for (let i = 0; i <= 24; i++) {
      const t = -2 + (4 * i) / 24;
      const y = 0.25 * t * t * t - t;
      pts.push([mx0 + ((mx1 - mx0) * i) / 24, my - y * 14]);
    }
  } else {
    pts.push([mx0, my + 12], [(mx0 + mx1) / 2, my + 12], [mx1, my - 22]);
  }
  B.stroke(ink, pts, tab.active ? 1.7 : 1.0);
}

function drawOneTab(ink: B.Ink, tab: SheetTab): void {
  const [x0, y0, x1, y1] = tab.rect;
  const fold = 18;
  const corner: Pt2[] = [
    [x0, y0],
    [x1, y0],
    [x1, y1 - fold],
    [x1 - fold, y1],
    [x0, y1],
  ];
  B.outline(ink, corner, { closed: true, w: tab.active ? 1.9 : 1.0, run: 0 });
  // Folded paper dog-ear at bottom right.
  ink.add([[x1 - fold, y1], [x1 - fold, y1 - fold]], tab.active ? 1.2 : 0.7);
  ink.add([[x1 - fold, y1 - fold], [x1, y1 - fold]], tab.active ? 1.2 : 0.7);

  if (tab.active) {
    // Crisp inner border on the forward sheet.
    const inner: Pt2[] = [
      [x0 + 5, y0 + 5],
      [x1 - 5, y0 + 5],
      [x1 - 5, y1 - fold - 3],
      [x1 - fold - 3, y1 - 5],
      [x0 + 5, y1 - 5],
    ];
    B.outline(ink, inner, { closed: true, w: 0.75, run: 0 });
  }

  drawBrassPin(ink, tab.pinAt, tab.active);
  drawMiniature(ink, tab);
}

export function drawSheetSwitch(ink: B.Ink, cut: SheetSwitchCut): void {
  // Draw the tucked-behind sheet first, then the active forward sheet on top.
  const ordered = [...cut.tabs].sort((a, b) => Number(a.active) - Number(b.active));
  for (const tab of ordered) {
    drawOneTab(ink, tab);
  }
}
