# Card P23: the distributions-and-sampling scene frame — hold gate, layout and step wiring

Owner: qwen. Depends on: P20, P21.

## Goal

Replace P20's `Scene.tsx` stub with the full plate frame for *The hopper and the ramp
board*: frozen `LAYOUT` constants matching the design's 1920 × 1080 composition, the
single live control (`createHold` at `(430, 258)`, `r = 90`, `draw: false`), `host.onStep`
writing `START[idx]` and resetting `seen`, `host.report` driven by `checkMet`,
`host.captionBox` at `(560, 1000)` left-aligned, `host.legend`, engraved border, and the
running head *Sampling*. The scene never reads `host.pull`. Drawn figures (u-rule, hopper
and gate, ramp board, floor and bins, Fig. 3 inset) are added by P24–P28.

## Read

- `docs/lessons/probability.md` lines 134–191 — Composition (coordinates), Control
  (`createHold` at `(430, 258)`, `r = 90`, `draw: false`, screen reader text `"hold to
  pour grain; n draws: 0 to 2,000"`), and Steps 1–6.
- `docs/build/cards/p20-dist-model.md` — `DEFAULT_SEED`, `PILE_N`, `distributions`,
  `drawGrains`, `type DistributionId`.
- `docs/build/cards/p21-dist-checks.md` — `START`, `checkMet`, `type Seen`.
- `docs/build/cards/p83-mle-scene-frame.md` lines 69–320 — frozen `LAYOUT`, `useMemo`
  mount, `auto` guard, `Scene.test.tsx` jsdom harness.
- `src/viz/plate/controls/hold.js` (whole, 98 lines) — `createHold` options (`at`, `r`,
  `label`, `rate`, `decay`, `valueText`, `draw`), `onBlur` releasing held state, `set(v)`,
  `dragging`, `value`.

## Files

- Modify: `src/viz/probability/distributions-and-sampling/Scene.tsx` (replace stub)
- Create: `src/viz/probability/distributions-and-sampling/Scene.test.tsx`

## Recorded deviation from the design

- **Fig. 3 inset right edge:** the design lists `(1560, 150)–(1850, 420)`, which touches
  the outer border at `x = 1850` (inner border rule sits at `1841`). `LAYOUT.inset` uses
  `[1560, 150, 1834, 420]` (16 px narrower on the right) so the panel clears the inner
  border rule by 7 px while keeping its left, top and bottom coordinates exact.
- **Keyboard hold:** `createHold` listens for Space (`keydown`/`keyup`); the design
  mentions Space/Enter, matching the same kit behaviour recorded in P83.

## Interface — `Scene.tsx`

```tsx
"use client";

/**
 * DistributionsScene — the frame for The hopper and the ramp board: frozen 1920 × 1080
 * layout, the single hold control on the hopper gate (draw: false), per-step START
 * wiring, checkMet reporting, caption box, legend, border and running head "Sampling".
 * Never reads host.pull. P24–P28 add the five drawn elements.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createHold } from "@/viz/plate/controls/index.js";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { START, checkMet, type Seen } from "./checks";
import { DEFAULT_SEED, PILE_N, distributions, drawGrains, type DistributionId } from "./model";

export const LAYOUT = {
  border: [70, 44, 1850, 1036] as const,
  head: [960, 100] as const,
  rule: { x: 215, yTop: 150, yBot: 760 } as const,
  hopper: [300, 120, 560, 260] as const,
  gate: { x: 430, y: 258, r: 90, throatY: 255 } as const,
  board: [560, 330, 1500, 700] as const,
  floor: { x0: 560, x1: 1500, y: 950, binW: 23.5, maxPileH: 220 } as const,
  inset: [1560, 150, 1834, 420] as const,
  captionBox: [560, 1000, 940, 34] as const,
  legend: [1560, 500, 270, 220] as const,
} as const;

/** Rate in hold-units per second: 0 → 1 (2,000 grains) takes 2.5 s; 1,000 grains in 1.25 s. */
const POUR_RATE = 0.4;

const freshSeen = (): Seen => ({ poured: false });

export default function DistributionsScene() {
  const lesson = useMemo(() => findLesson("distributions-and-sampling"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      let border: B.Ink | null = null;
      let stepIdx = 0;
      let board: DistributionId = START[0].board;
      let showDensity = START[0].showDensity;
      let showInset = START[0].showInset;
      let n = Math.round(START[0].hold * PILE_N);
      let settled = true;
      let seen = freshSeen();
      let auto = true;

      // Precompute seeded grains per board once so every pour is exact and deterministic.
      const grainsByBoard: Record<DistributionId, readonly { u: number; x: number }[]> = {
        normal: drawGrains(distributions.normal, PILE_N, DEFAULT_SEED),
        exponential: drawGrains(distributions.exponential, PILE_N, DEFAULT_SEED),
        bimodal: drawGrains(distributions.bimodal, PILE_N, DEFAULT_SEED),
      };

      const gate = createHold(host.sheet, {
        at: [LAYOUT.gate.x, LAYOUT.gate.y],
        r: LAYOUT.gate.r,
        label: "hold to pour grain",
        rate: POUR_RATE,
        decay: 0,
        valueText: (v: number) => `hold to pour grain; n draws: ${Math.round(v * PILE_N)} of 2,000`,
        draw: false,
      });

      const feed = () => {
        host.report({
          met: checkMet({ step: stepIdx, controls: { n }, settled, seen }),
          notes: [],
        });
      };

      const watchGate = (v: number) => {
        n = Math.round(v * PILE_N);
        if (!auto && n > 0) seen.poured = true;
        feed();
      };

      host.controls.add(gate);
      gate.onChange(watchGate);

      host.onStep((idx: number) => {
        stepIdx = Math.max(0, Math.min(START.length - 1, idx));
        const st = START[stepIdx];
        board = st.board;
        showDensity = st.showDensity;
        showInset = st.showInset;
        seen = freshSeen();
        auto = true;
        gate.set(st.hold);
        auto = false;
        settled = !gate.dragging;
        feed();
        host.sheet.invalidate();
      });

      // Poll gate.dragging so settled updates immediately when the reader presses or releases.
      host.sheet.onFrame(() => {
        const s = !gate.dragging;
        if (s !== settled) {
          settled = s;
          feed();
        }
        return false;
      });

      const cutBorder = () => {
        border = new B.Ink();
        borderInk(border, [...LAYOUT.border]);
        border.instant("main");
        border.build();
      };
      cutBorder();

      host.captionBox(LAYOUT.captionBox, "left");
      host.legend(LAYOUT.legend);
      host.ready();

      // Suppress unused-variable lint until P24–P28 wire the five draw modules.
      void board;
      void showDensity;
      void showInset;
      void grainsByBoard;

      return {
        build() {
          cutBorder();
        },
        draw(ctx: CanvasRenderingContext2D) {
          if (!border) return false;
          border.draw(ctx, Infinity);
          engraveText(ctx, "Sampling", LAYOUT.head[0], LAYOUT.head[1], {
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

  return <PlateStage mount={mount} label="Distributions and sampling" steps={steps} />;
}
```

## Behaviour checklist

- **Refit on resize:** `PlateStage` calls `controls.place()` and re-runs `placeCaption` /
  `placeLegend` on layout change, keeping the gate proxy div, caption box and legend
  aligned in screen pixels; `build()` recuts the border on orientation flip.
- **Focus-leave mid-gesture:** `createHold` binds a `blur` listener on its proxy element
  that calls `setHeld(false)` if focus leaves while Space is held, so pouring stops
  immediately and never sticks.
- **`sheet.invalidate()` triggers:**
  1. `gate.press()` / `gate.release()` / Space `keydown` / `keyup` / `blur` (inside `hold.js`),
  2. `gate.set(st.hold)` inside `host.onStep`,
  3. explicit `host.sheet.invalidate()` inside `host.onStep`,
  4. `host.captionBox(...)` and `host.legend(...)` on mount,
  5. frame ticks returning `true` while `gate` is held and `cur < 1`.
- **Keyboard:** Tab reaches the gate proxy (`role="slider"`, `aria-roledescription="press and hold"`);
  Space pours; `←` / `→` are not swallowed by `createHold`, so page step navigation works.
- **No `host.pull`:** `Scene.tsx` never reads `host.pull`.

## Tests (copy exactly)

Create `src/viz/probability/distributions-and-sampling/Scene.test.tsx`:

```tsx
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import DistributionsScene, { LAYOUT } from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") {
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      }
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

describe("DistributionsScene frame", () => {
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
    slug: "distributions-and-sampling",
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
          <DistributionsScene />
        </LessonContext.Provider>,
      );
    });
  }

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];

  it("pins the design's layout constants", () => {
    expect(LAYOUT.gate).toEqual({ x: 430, y: 258, r: 90, throatY: 255 });
    expect(LAYOUT.floor.x1 - LAYOUT.floor.x0).toBe(40 * LAYOUT.floor.binW);
    expect(LAYOUT.inset[2]).toBeLessThan(LAYOUT.border[2]);
  });

  it("mounts a single hold control for the gate with screen-reader text and no pull ruler", async () => {
    await render({ step: 0 });
    const s = sliders();
    expect(s).toHaveLength(1);
    expect(s[0].getAttribute("aria-label")).toBe("hold to pour grain");
    expect(s[0].getAttribute("aria-roledescription")).toBe("press and hold");
    expect(s[0].getAttribute("aria-valuenow")).toBe("0");
    expect(s[0].getAttribute("aria-valuetext")).toBe("hold to pour grain; n draws: 0 of 2,000");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("step 2 starts unmet at n = 0; step 3 starts met at n = 2,000", async () => {
    await render({ step: 1 });
    expect(sliders()[0].getAttribute("aria-valuenow")).toBe("0");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });

    await render({ step: 2 });
    expect(sliders()[0].getAttribute("aria-valuenow")).toBe("100");
    expect(sliders()[0].getAttribute("aria-valuetext")).toBe("hold to pour grain; n draws: 2000 of 2,000");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
```

## Steps

1. Create `Scene.test.tsx` exactly as above. Run
   `npx vitest run src/viz/probability/distributions-and-sampling/Scene.test.tsx` — red.
2. Replace `Scene.tsx` with the frame implementation in Interface.
3. Run the CHECK below and confirm all tests, typecheck and lint pass.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): frame the hopper and ramp board scene with hold gate
