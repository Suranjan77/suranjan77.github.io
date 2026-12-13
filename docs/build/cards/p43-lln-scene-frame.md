# Card P43: the lln-and-clt scene frame — crank, grain shelf and layout

Owner: qwen. Depends on: P40, P41.

## Goal

Replace P40's stub `Scene.tsx` with the weighbridge-and-chalk-wall frame: a frozen `LAYOUT` shared by P44–P48, the two controls from `host.controls` (`createDial` for the crank and `createChoice` for the four grain scoops, both `draw: false`), bracket-key `[` `]` grain cycling on step 6 via `host.onKey`, the `onStep` arrival contract resetting `START` and `grainsSeen` before writing, the settled poll, screen-reader wall descriptions via `host.describe`, the caption box under the wall, and the border with running head *Averages*. Never reads `host.pull`.

## Read

- `docs/lessons/probability.md` lines 218–275 — Composition (coordinates, `draw: false`, running head *Averages*, caption under the wall), Control (Tab order: crank then scoops; `[` `]` cycles grains on step 6; steps 1–5 lock grain to exponential; screen-reader labels), and Steps.
- `src/viz/probability/lln-and-clt/model.ts` — `GRAIN_IDS`, `grainSpecs`, `parentOf`, `type GrainId`, `type ScoopCount`.
- `src/viz/probability/lln-and-clt/checks.ts` — `START`, `checkMet`, `scoopsAt`, `snapCrankIndex`.
- `src/viz/plate/controls/dial.js` lines 16–107 and `src/viz/plate/controls/choice.js` lines 12–87 — exact control options and keyboard behaviour (`ArrowLeft`/`ArrowRight`/`Home`/`End`).
- `docs/build/cards/p83-mle-scene-frame.md` — frame pattern (frozen `LAYOUT`, `useMemo` mount, `auto` guard, settled poll, jsdom test harness).

## Files

- Modify: `src/viz/probability/lln-and-clt/Scene.tsx`
- Create: `src/viz/probability/lln-and-clt/Scene.test.tsx`

## Deviation from the design (recorded for P44–P48)

- **Chalk wall right edge clamped inside border.** The design's plaster wall `(1430, 130)–(1870, 830)` runs 20 px past the ruled border at `x = 1850`. `LAYOUT.wall` uses `[1430, 130, 1830, 830]` (width 400, 20 px inside the border) and `LAYOUT.captionBox` aligns its right edge to `1830` (`[1180, 985, 650, 44]`). Every clearance is preserved: crank right edge `1330 + 85 = 1415` clears the wall left edge `1430` by 15 px; weighbridge right edge `1180` clears the crank left edge `1245` by 65 px.

## Interface — `Scene.tsx`

```tsx
"use client";

/**
 * LlnCltScene — the weighbridge and the chalk wall frame: frozen LAYOUT, crank dial
 * (1 · 2 · 5 · 30 scoops), four-scoop grain shelf (live on step 6 only, plus [ / ] keys),
 * START arrival contract, settled poll, screen-reader wall summary, border and running head.
 * P44–P48 draw the five elements against LAYOUT. Never reads host.pull.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial } from "@/viz/plate/controls/index.js";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { START, checkMet, scoopsAt, snapCrankIndex } from "./checks";
import { GRAIN_IDS, grainSpecs, parentOf, type GrainId, type ScoopCount } from "./model";

export const LAYOUT = {
  border: [70, 44, 1850, 1036],
  head: [960, 100],
  parentBand: [200, 130, 1150, 400],
  scoopWheel: [1180, 300, 46],
  weighbridge: [420, 620, 1180, 780],
  crank: [1330, 700, 85],
  wall: [1430, 130, 1830, 830],
  shelf: [220, 880, 760, 990],
  scoopPos: [
    [290, 935],
    [425, 935],
    [560, 935],
    [695, 935],
  ],
  captionBox: [1180, 985, 650, 44],
} as const;

export default function LlnCltScene() {
  const lesson = useMemo(() => findLesson("lln-and-clt"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      let ink: B.Ink | null = null;
      let auto = true;
      let settled = true;
      let stepIdx = 0;
      let crankIdx = START[0].crankIndex;
      let scoops: ScoopCount = scoopsAt(crankIdx);
      let grain: GrainId = START[0].grain;
      let wallOpen: boolean = START[0].wallOpen;
      let shelfLive: boolean = START[0].shelfLive;
      let grainsSeen = new Set<GrainId>([grain]);

      const crank = createDial(host.sheet, {
        centre: [LAYOUT.crank[0], LAYOUT.crank[1]],
        radius: LAYOUT.crank[2],
        min: 0,
        max: 3,
        step: 1,
        from: (-3 * Math.PI) / 4,
        to: (3 * Math.PI) / 4,
        label: "scoops per sack: 1, 2, 5 or 30",
        valueText: (v: number) => {
          const n = scoopsAt(v);
          return `${n} ${n === 1 ? "scoop" : "scoops"} per sack`;
        },
        init: START[0].crankIndex,
        draw: false,
      });

      const shelf = createChoice(host.sheet, {
        options: GRAIN_IDS.map((id, i) => ({
          id,
          label: grainSpecs[id].label,
          at: [LAYOUT.scoopPos[i][0], LAYOUT.scoopPos[i][1]],
        })),
        label: "grain in the bin",
        init: START[0].grain,
        grab: 55,
        draw: false,
      });

      const describeWall = () => {
        if (!wallOpen) {
          host.describe("Exponential parent shown; chalk wall empty");
          return;
        }
        const p = parentOf(grain);
        const sd = p.sd / Math.sqrt(scoops);
        host.describe(`1,500 sacks chalked; spread about ${sd.toFixed(2)}`);
      };

      const feed = () => {
        describeWall();
        host.report({
          met: checkMet({
            step: stepIdx,
            controls: { scoops, grain },
            settled,
            seen: { grainsCount: grainsSeen.size },
          }),
          notes: [],
        });
      };

      const watchCrank = (v: number) => {
        if (!auto) {
          const snapped = snapCrankIndex(v);
          if (snapped !== crankIdx) {
            crankIdx = snapped;
            scoops = scoopsAt(crankIdx);
          }
          if (Math.abs(v - snapped) > 1e-6 && !crank.dragging) {
            auto = true;
            crank.set(snapped, false);
            auto = false;
          }
          host.sheet.invalidate();
        }
        feed();
      };

      const watchShelf = (id: string) => {
        if (!auto) {
          if (!shelfLive) {
            auto = true;
            shelf.set(START[stepIdx]?.grain ?? "skewed");
            auto = false;
            return;
          }
          grain = id as GrainId;
          grainsSeen.add(grain);
          host.sheet.invalidate();
        }
        feed();
      };

      // Tab order matches design: crank first, then grain shelf.
      host.controls.add(crank);
      crank.onChange(watchCrank);
      host.controls.add(shelf);
      shelf.onChange(watchShelf);

      // Bracket keys [ and ] cycle grains while step 6 is open.
      host.onKey((e) => {
        if (!shelfLive) return;
        if (e.key !== "[" && e.key !== "]") return;
        e.preventDefault();
        const dir = e.key === "]" ? 1 : -1;
        const next = GRAIN_IDS[(GRAIN_IDS.indexOf(grain) + dir + GRAIN_IDS.length) % GRAIN_IDS.length];
        shelf.set(next);
      });

      // Release guard on window blur so focus-leave never leaves a drag stuck.
      host.scope.on(window, "blur", () => {
        crank.release();
        shelf.release();
      });

      host.onStep((idx) => {
        stepIdx = Math.max(0, Math.min(START.length - 1, idx));
        const st = START[stepIdx];
        // Reset seen before writing START so arrival never counts as a second grain.
        grainsSeen = new Set<GrainId>([st.grain]);
        auto = true;
        crankIdx = st.crankIndex;
        scoops = scoopsAt(crankIdx);
        grain = st.grain;
        wallOpen = st.wallOpen;
        shelfLive = st.shelfLive;
        crank.set(crankIdx, true);
        shelf.set(grain);
        auto = false;
        host.sheet.invalidate();
        feed();
      });

      host.sheet.onFrame(() => {
        const s = !crank.dragging && Math.abs(crank.value - crank.target) < 1e-4;
        if (s !== settled) {
          settled = s;
          feed();
        }
        return false;
      });

      const cut = () => {
        ink = new B.Ink();
        borderInk(ink, LAYOUT.border);
        ink.instant("main");
        ink.build();
      };
      cut();
      host.captionBox(LAYOUT.captionBox, "right");
      host.ready();

      return {
        build() {
          cut();
        },
        draw(ctx: CanvasRenderingContext2D) {
          if (!ink) return false;
          ink.draw(ctx, Infinity);
          engraveText(ctx, "Averages", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 30,
            track: 0.14,
          });
          return false;
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Expectation, the LLN and the CLT" steps={steps} />;
}
```

## Behaviour checklist

- **Refit on resize:** `PlateStage` calls `place()` on every registered control and `placeCaption()` on resize; all drawn geometry is in 1920 × 1080 world coordinates so it scales with the sheet.
- **Focus-leave stops gestures:** `window` `blur` listener calls `crank.release()` and `shelf.release()` via `host.scope`, so nothing remains held if focus leaves mid-drag.
- **`sheet.invalidate()` triggers:**
  1. `watchCrank` (whenever the reader turns the crank).
  2. `watchShelf` (whenever the reader picks a grain on step 6).
  3. `host.onStep` (every step change).
  4. `createDial` / `createChoice` internally on `set` / `release`.

## Tests (copy exactly)

Create `src/viz/probability/lln-and-clt/Scene.test.tsx`:

```tsx
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import LlnCltScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData")
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe("LlnCltScene frame", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.matchMedia = vi.fn((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = {
      load: () => Promise.resolve([]),
    };
    (globalThis as { Path2D?: unknown }).Path2D = class {
      moveTo() {}
      lineTo() {}
      closePath() {}
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => stubContext());
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    report = vi.fn();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({
    slug: "lln-and-clt",
    step: 0,
    stepCount: 6,
    setStep: () => {},
    markReady: () => {},
    report,
    ...over,
  });

  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <LlnCltScene />
        </LessonContext.Provider>,
      );
    });
  }

  const slider = () => document.querySelector<HTMLElement>('[data-layer="overlay"] [role="slider"]')!;
  const group = () => document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]')!;
  const radios = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
  const press = (el: HTMLElement | Window, key: string) => {
    act(() => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  };

  it("mounts crank and grain shelf in tab order with expected aria labels", async () => {
    await render({ step: 0 });
    expect(slider().getAttribute("aria-label")).toBe("scoops per sack: 1, 2, 5 or 30");
    expect(slider().getAttribute("aria-valuetext")).toBe("1 scoop per sack");
    expect(group().getAttribute("aria-label")).toBe("grain in the bin");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual([
      "Exponential",
      "Two kinds",
      "Level",
      "Spike",
    ]);
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("turns the crank through 1, 2, 5, 30 scoops with arrow keys", async () => {
    await render({ step: 1 });
    expect(slider().getAttribute("aria-valuetext")).toBe("1 scoop per sack");
    press(slider(), "ArrowRight");
    expect(slider().getAttribute("aria-valuetext")).toBe("2 scoops per sack");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    press(slider(), "ArrowRight");
    expect(slider().getAttribute("aria-valuetext")).toBe("5 scoops per sack");
    press(slider(), "End");
    expect(slider().getAttribute("aria-valuetext")).toBe("30 scoops per sack");
  });

  it("locks grain to Exponential on steps 1–5", async () => {
    await render({ step: 3 });
    press(group(), "ArrowRight");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false", "false", "false"]);
    press(window, "]");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false", "false", "false"]);
  });

  it("unlocks grain swapping on step 6 via radiogroup or bracket keys", async () => {
    await render({ step: 5 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    press(window, "]");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false", "false"]);
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
```

## Steps

1. Create `Scene.test.tsx` as above and run `npx vitest run src/viz/probability/lln-and-clt/Scene.test.tsx` — red against the P40 stub.
2. Replace `Scene.tsx` with the frame above. Re-run — green.
3. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): frame lln-and-clt scene with crank, grain shelf and layout
