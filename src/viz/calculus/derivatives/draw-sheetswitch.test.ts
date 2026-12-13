import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { LAYOUT } from "./sheet";
import { drawSheetSwitch, sheetSwitchCut } from "./draw-sheetswitch";

describe("draw-sheetswitch", () => {
  it("marks only the chosen sheet active and draws both hanging sheets with pins", () => {
    const passActive = sheetSwitchCut("pass", LAYOUT.sheetSwitch);
    expect(passActive.tabs[0].active).toBe(true);
    expect(passActive.tabs[1].active).toBe(false);

    const brokenActive = sheetSwitchCut("broken", LAYOUT.sheetSwitch);
    expect(brokenActive.tabs[0].active).toBe(false);
    expect(brokenActive.tabs[1].active).toBe(true);

    const ink = new B.Ink();
    drawSheetSwitch(ink, brokenActive);
    expect(ink.count()).toBeGreaterThan(12);
  });
});
