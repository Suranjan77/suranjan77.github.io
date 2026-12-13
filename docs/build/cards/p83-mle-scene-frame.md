# Card P83: the maximum-likelihood scene frame — five controls, one state seen three ways

Owner: qwen. Depends on: P80, P81.

## Goal

Replace P80's Scene stub with the plate frame: a frozen rack-yard LAYOUT that P84–P90 draw,
the design's five controls (carriage, mesh wheel, map star, bellows, lever) wired into one
`{ mu, sigma, outlier }` state seen three ways, P81's four seen flags raised by hand only,
the every-arrival START contract, the settled poll, and the caption box. The floor, heaps,
rack, stems, scale, furrows, bellows and lever plate are drawn by the cards after this one;
this frame draws only the border and the running head *Likelihood*.

## Read

- `docs/lessons/probability.md` lines 373–460 — the design. Composition 385–411 (world
  1920 × 1080), Control block 413–425 (Tab order: carriage, mesh wheel, map point, bellows,
  lever; carriage and map point are one state seen twice, both `draw: false`), Steps
  427–444.
- `docs/build/cards/p80-mle-model.md` — the model exports this frame imports: `gradient`,
  `makeData`; the fixture literals `makeData(18, 3)` and `makeData(28, 3, true)`.
- `docs/build/cards/p81-mle-checks.md` — the contract this frame implements: `START`,
  `MESHES`, `MESH_SLACK`, `checkMet`, `Seen`; every arrival writes START and resets the flags
  **before** writing (Consumer contract, line 189); the descent numbers (rate 0.3, clip
  μ ± 0.5 / σ ± 0.15, σ floor 0.1; one press from START lands at (1.0405, 0.6931)).
- `docs/build/cards/p63-entropy-scene-frame.md` — the frame template: frozen LAYOUT,
  `useMemo` mount, cut inside the mount, auto guard, seen-reset-before-writes in `host.onStep`,
  the jsdom harness.
- `src/viz/plate/controls/dial.js`, `hold.js`, `choice.js`, `point.js` — the five controls'
  exact surfaces: dial Home/End land on min/max exactly and `set(v)` is instant by default;
  hold grows only in frame ticks while held, Space keydown/keyup only, value clamps to 1 and
  emits on every change; choice is a radiogroup with radio children, instant pick; point keys
  are arrows at 4% of the bounds (Shift 15%), `set` emits even when instant.

## Files

- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (replace stub)
- Modify: `src/viz/probability/maximum-likelihood/Scene.test.tsx` (replace stub)

Nothing else. No content file is touched (P82 owns the lesson text).

## Two deviations from the design, recorded here so the picture cards inherit them

1. **The balance moves.** The design's (1720, 560)–(1880, 760) runs past the border
   (x 1880 > 1850) and into the design's own map inset. The right column is rebuilt: board +
   wheel where the design has them, balance at [1690, 380, 1840, 570] below the board (right
   edge 1840 — inside the border's 1850; left edge clears the rack frame at 1660 by 30 px), the
   furrow map beneath that at [1540, 590, 1870, 870]. Clearances (printer): the called-in
   sack's stem at x 1490 clears the map's left edge by 50 px; the map bottom clears the floor
   axis top by 30 px; the balance bottom clears the map top by 20 px.
2. **The star band is the mesh range.** The furrow-map axes run μ −4…6 across x 1560…1800
   (24 px per unit) and σ 2.0…0.4 down y 630…820 — top is coarse, bottom is fine, matching
   the wheel's sweep. A key press on the star moves μ by exactly 0.4 (9.6 px) and σ by
   0.064 (7.6 px); the wheel's step is 0.064 with Home/End landing exactly on the two extreme
   meshes. Consequence, honestly stated: **keyboard alone can never park the star on the clean
   carve** (μ moves in 0.4 quanta from 1 and lands on 0.6 or 1.4, never inside 0.15 of
   1.0661) — step 3's gate is answered by dragging the star or pumping the bellows, and the
   keyboard path through step 4 works (μ 1.4 past the midpoint, σ 2.0 past it). The wheel is
   continuous between detents; P85 hangs the sieve of the nearest detent when drawing it.

## Interface — `Scene.tsx`

Every literal below is printer-verified (`print-mle5.mjs`): star init [1680, 784.375],
valuenow 50, valuetext "centre 1.0, spread 0.70"; one ArrowLeft on the star → x 1670.4, μ
0.6, valuenow 46, carriage mirror at x 890.0000000000006 / valuenow 46; carriage two
ArrowLefts → μ 0.2, valuenow 42; wheel valuenows init 0.7 / End 2 / Home 0.4; bellows circle
x 1175…1285, y 585…695.

```tsx
"use client";

/**
 * MaximumLikelihoodScene — the frame, not the pictures: a frozen rack-yard layout, the
 * design's five controls wired into one state seen three ways (carriage = μ on the rail,
 * wheel = σ on the board, map star = both at once), P81's four seen flags raised by hand
 * only, the every-arrival START contract, and the settled poll. The floor, heaps, rack,
 * stems, scale, furrows, bellows and lever are drawn by the cards after this one.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial, createHold, createPoint } from "@/viz/plate/controls/index.js";
import { MESH_SLACK, MESHES, START, checkMet, type Seen } from "./checks";
import { gradient, makeData } from "./model";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. P84–P90 draw against these (extend here if a
 *  figure needs more). Deviations from the design are recorded in the card header. */
const LAYOUT = {
  border: [70, 44, 1850, 1036],        // the plate's outer frame (corners)
  head: [960, 100],                    // running head "Likelihood"
  axis: [200, 900, 1700, 930],         // floor axis band, engraved −4…6 (P84)
  rack: [240, 150, 1660, 480],         // racking frame (P85)
  railY: 300,                          // the rail; it spans the axis width 200…1700 so the
                                       // carriage and the heaps share one scale
  board: [1380, 160, 1660, 290],       // the rack's side board with five spare meshes (P85)
  wheel: [1560, 225, 60],              // mesh dial centre and radius
  balance: [1690, 380, 1840, 570],     // the balance (P87) — right edge inside the border
  map: [1540, 590, 1870, 870],         // furrow-map inset frame (P88)
  bellows: [1230, 640, 55],            // press-and-hold centre and radius (P89)
  lever: [240, 980, 620, 1040],        // the lever plate (P90)
  captionBox: [700, 1000, 460, 30],    // the design anchors it at (700, 1010), left
} as const;

/** The three coordinate maps. μ −4…6 spans x 200…1700 on the rail and axis (150 px per unit)
 *  and x 1560…1800 on the map star band (24 px per unit); σ MESHES[4]…MESHES[0] runs down
 *  y 630…820 (top coarse, bottom fine). Round trips are exact to printer precision. */
const MU_LO = -4;
const MU_HI = 6;
const xForMu = (mu: number) => 200 + ((mu - MU_LO) / (MU_HI - MU_LO)) * 1500;
const muForX = (x: number) => MU_LO + ((x - 200) / 1500) * (MU_HI - MU_LO);
const starX = (mu: number) => 1560 + ((mu - MU_LO) / (MU_HI - MU_LO)) * 240;
const muForStarX = (x: number) => MU_LO + ((x - 1560) / 240) * (MU_HI - MU_LO);
const starY = (sigma: number) =>
  820 - ((sigma - MESHES[0]) / (MESHES[MESHES.length - 1] - MESHES[0])) * 190;
const sigForY = (y: number) =>
  MESHES[0] + ((820 - y) / 190) * (MESHES[MESHES.length - 1] - MESHES[0]);

/** The day being weighed — the same fixture literals checks.ts pins (P80's seeds). */
const dataFor = (outlier: boolean): readonly number[] =>
  outlier ? makeData(28, 3, true) : makeData(18, 3);

const freshSeen = (): Seen => ({ coarseSeen: false, fineSeen: false, starDragged: false, bellowsPressed: false });

export default function MaximumLikelihoodScene() {
  const lesson = useMemo(() => findLesson("maximum-likelihood"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage keys its mount effect on
  // the mount's identity, and a remount would lose the reader's place mid-story.
  const mount: PlateMount = useMemo((host: PlateHost) => {
    let ink: B.Ink | null = null;
    let seen = freshSeen();
    let ctrl = { mu: START.mu, sigma: MESHES[START.meshIndex], outlier: START.outlier };
    // auto guards the programmatic writes (the registration feed, every arrival, and every
    // mirror between the three views) so they never raise a seen flag — only the reader's
    // hand counts. Mirror writes bracket themselves in auto = true.
    let auto = true;
    let settled = true;

    const carriage = createPoint(host.sheet, {
      // y locked to ±1 px around the rail: horizontal slide only. A zero-height band would
      // report aria-valuenow "NaN"; this stays a valid 50 and drifts at most 1 px.
      bounds: [200, LAYOUT.railY - 1, 1700, LAYOUT.railY + 1],
      label: "where the sieve hangs",
      valueText: (w: readonly number[]) => `centre ${muForX(w[0]).toFixed(1)}`,
      init: [xForMu(START.mu), LAYOUT.railY],
      draw: false, // P85 draws the carriage and sieve — it is the handle's picture
    });
    const wheel = createDial(host.sheet, {
      centre: [LAYOUT.wheel[0], LAYOUT.wheel[1]],
      radius: LAYOUT.wheel[2],
      // min/max pinned to the mesh extremes: Home lands exactly on the finest detent, End
      // exactly on the coarsest — both witnessed failures reachable by keyboard alone.
      min: MESHES[0],
      max: MESHES[MESHES.length - 1],
      from: (-3 * Math.PI) / 4, // the sweep runs over the top of the board, finer left, coarser right
      to: (3 * Math.PI) / 4,
      label: "mesh fineness",
      valueText: (v: number) => `mesh spread ${v.toFixed(2)}`,
      init: MESHES[START.meshIndex],
    });
    const star = createPoint(host.sheet, {
      bounds: [1560, 630, 1800, 820],
      label: "centre and spread at once",
      valueText: (w: readonly number[]) =>
        `centre ${muForStarX(w[0]).toFixed(1)}, spread ${sigForY(w[1]).toFixed(2)}`,
      init: [starX(START.mu), starY(MESHES[START.meshIndex])], // [1680, 784.375] — printer
      draw: false, // P88 draws the furrow map — the star is carved into it
    });
    // rate 1: a full squeeze takes one second of hold; decay 4: the bellows springs back in a
    // quarter second, so every new squeeze climbs to 1 again and can be counted again.
    const bellows = createHold(host.sheet, {
      at: [LAYOUT.bellows[0], LAYOUT.bellows[1]],
      r: LAYOUT.bellows[2],
      label: "the bellows",
      rate: 1,
      decay: 4,
      valueText: (v: number) => `squeezed ${Math.round(v * 100)} per cent`,
      draw: false, // P89 draws the bellows around this wiring
    });
    const lever = createChoice(host.sheet, {
      options: [
        { id: "heaps", label: "the day's heaps", at: [330, 1010] },
        { id: "sack", label: "the heaps and the stray sack", at: [530, 1010] },
      ],
      label: "which data to weigh",
      init: START.outlier ? "sack" : "heaps",
      draw: false, // P90 draws the lever plate and the pick
    });

    const feed = () => {
      host.report({
        met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
        notes: [],
      });
    };

    // The watchers: read the hand's value off the control, write the shared state, mirror
    // the other views under the auto guard, count the hand. Mirrors bracket themselves so a
    // mirrored write never re-enters as a hand — one pass, no recursion.
    const watchCarriage = (w: readonly number[]) => {
      if (!auto) {
        ctrl.mu = muForX(w[0]);
        auto = true;
        star.set([starX(ctrl.mu), starY(ctrl.sigma)]);
        auto = false;
      }
      feed();
    };
    const watchWheel = (v: number) => {
      if (!auto) {
        ctrl.sigma = v;
        if (Math.abs(v - MESHES[MESHES.length - 1]) <= MESH_SLACK) seen.coarseSeen = true;
        if (Math.abs(v - MESHES[0]) <= MESH_SLACK) seen.fineSeen = true;
        auto = true;
        star.set([starX(ctrl.mu), starY(ctrl.sigma)]);
        auto = false;
      }
      feed();
    };
    const watchStar = (w: readonly number[]) => {
      if (!auto) {
        ctrl.mu = muForStarX(w[0]);
        ctrl.sigma = sigForY(w[1]);
        seen.starDragged = true;
        auto = true;
        carriage.set([xForMu(ctrl.mu), LAYOUT.railY]);
        wheel.set(ctrl.sigma);
        auto = false;
      }
      feed();
    };
    // A full press is the rising edge of the hold value to 1: the registration feed (0) and
    // the spring-back after release never count, and every new squeeze counts once. The
    // descent is P81's pinned contract — rate 0.3 on the average-NLL gradient, clipped per
    // press to μ ± 0.5 and σ ± 0.15, σ floored at 0.1 (a floor no reachable state needs; it
    // keeps a wild press from tearing the star out of the world). P89 draws around this and
    // adds nothing here.
    let squeeze = 0;
    const watchBellows = (v: number) => {
      const full = v >= 1 && squeeze < 1;
      squeeze = v;
      if (!full) return;
      const [gm, gs] = gradient(dataFor(ctrl.outlier), ctrl.mu, ctrl.sigma);
      ctrl.mu += Math.max(-0.5, Math.min(0.5, -0.3 * gm));
      ctrl.sigma = Math.max(0.1, ctrl.sigma + Math.max(-0.15, Math.min(0.15, -0.3 * gs)));
      seen.bellowsPressed = true;
      auto = true;
      carriage.set([xForMu(ctrl.mu), LAYOUT.railY]);
      star.set([starX(ctrl.mu), starY(ctrl.sigma)]);
      wheel.set(ctrl.sigma);
      auto = false;
      feed();
    };
    const watchLever = (id: string) => {
      if (!auto) ctrl.outlier = id === "sack";
      feed();
    };

    // Tab order is the overlay's DOM order, and the design names it (probability.md 419):
    // carriage, mesh wheel, map point, bellows, lever.
    host.controls.add(carriage); carriage.onChange(watchCarriage);
    host.controls.add(wheel); wheel.onChange(watchWheel);
    host.controls.add(star); star.onChange(watchStar);
    host.controls.add(bellows); bellows.onChange(watchBellows);
    host.controls.add(lever); lever.onChange(watchLever);

    // Every arrival resets the flags before any write, so an arrival never counts as a hand,
    // and writes START into every view of the state (P81's consumer contract): carriage
    // mid-rail, the correct mesh hung, the star at the same place, the lever on the day's
    // heaps. A deep link to any step lands on the design's numbers.
    host.onStep(() => {
      seen = freshSeen();
      auto = true;
      ctrl = { mu: START.mu, sigma: MESHES[START.meshIndex], outlier: START.outlier };
      carriage.set([xForMu(START.mu), LAYOUT.railY]);
      wheel.set(MESHES[START.meshIndex]);
      star.set([starX(START.mu), starY(MESHES[START.meshIndex])]);
      lever.set(START.outlier ? "sack" : "heaps");
      auto = false;
      feed();
    });

    // Settled: the three spring views all sit on their targets. Springs snap silently below
    // 1e-4 with no emit, so the poll reads value and target directly each frame instead of
    // waiting for a last emission; returning false keeps the poll itself from holding the
    // loop awake — every state change invalidates, which wakes the loop anyway.
    const restPoint = (h: { value: readonly number[]; target: readonly number[] }) =>
      Math.abs(h.value[0] - h.target[0]) < 1e-9 && Math.abs(h.value[1] - h.target[1]) < 1e-9;
    host.sheet.onFrame(() => {
      const s = restPoint(carriage) && restPoint(star) && Math.abs(wheel.value - wheel.target) < 1e-9;
      if (s !== settled) { settled = s; feed(); }
      return false;
    });

    // Cut inside the mount: createSheet runs its build before the mount lands, so a scene
    // that waits for build() draws nothing until an orientation flip.
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, LAYOUT.border);
      ink.instant("main");
      ink.build();
    };
    cut();
    host.captionBox(LAYOUT.captionBox, "left");
    host.ready();
    return {
      build() { cut(); },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        engraveText(ctx, "Likelihood", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Maximum likelihood" steps={steps} />;
}
```

## Tests (copy exactly)

Create `Scene.test.tsx`:

```tsx
// @vitest-environment jsdom
/**
 * MaximumLikelihoodScene â€” the frame's wiring, not its pictures: the five controls and their
 * tab order, the stub flip on two carriage presses, both mesh extremes witnessed by hand,
 * the starâ€“carriage mirror, and the keyboard path through step 4. The bellows' full press
 * needs frame ticks jsdom does not run â€” its descent is verified in the browser (Part D);
 * here only its registration and aria are pinned.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import MaximumLikelihoodScene from "./Scene";

// PlateStage navigates client-side; the test never does.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

/** jsdom ships no 2D canvas context; the sheet needs one, so hand it a no-op context. */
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

describe("MaximumLikelihoodScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the springs are skipped, so every set lands on its target
    // instantly and the aria values follow the keys without waiting for the frame loop.
    window.matchMedia = vi.fn((query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)", media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
    // jsdom ships no Path2D, and Ink.build() buckets every stroke into one â€” without
    // this the sheet's rebuild throws before the scene's controls ever exist.
    (globalThis as { Path2D?: unknown }).Path2D = class {
      moveTo() { /* the stub keeps no path */ }
      lineTo() { /* the stub keeps no path */ }
      closePath() { /* the stub keeps no path */ }
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => stubContext());
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    report = vi.fn();
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
  });

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "maximum-likelihood", step: 0, stepCount: 4, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <MaximumLikelihoodScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: carriage, wheel, star, bellows. The lever is a
  // radiogroup, not a slider.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const radios = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("five controls in the design's tab order, reading the arrival state", async () => {
    await render();
    const s = sliders();
    expect(s).toHaveLength(4); // carriage, wheel, star, bellows â€” the lever is a radiogroup
    expect(s[0].getAttribute("aria-label")).toBe("where the sieve hangs");
    expect(s[0].getAttribute("aria-roledescription")).toBe("2D handle");
    expect(s[0].getAttribute("aria-valuenow")).toBe("50");            // Î¼ = 1 is mid-rail
    expect(s[0].getAttribute("aria-valuetext")).toBe("centre 1.0");
    expect(s[1].getAttribute("aria-label")).toBe("mesh fineness");
    expect(s[1].getAttribute("aria-valuemin")).toBe("0.4");           // the mesh extremesâ€¦
    expect(s[1].getAttribute("aria-valuemax")).toBe("2");             // â€¦are the dial's ends
    expect(s[1].getAttribute("aria-valuenow")).toBe("0.7");           // the correct mesh hung
    expect(s[1].getAttribute("aria-valuetext")).toBe("mesh spread 0.70");
    expect(s[2].getAttribute("aria-label")).toBe("centre and spread at once");
    expect(s[2].getAttribute("aria-valuenow")).toBe("50");
    expect(s[2].getAttribute("aria-valuetext")).toBe("centre 1.0, spread 0.70");
    expect(s[3].getAttribute("aria-label")).toBe("the bellows");
    expect(s[3].getAttribute("aria-roledescription")).toBe("press and hold");
    expect(s[3].getAttribute("aria-valuetext")).toBe("squeezed 0 per cent");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["the day's heaps", "the heaps and the stray sack"]);
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    // Step 0 at the arrival state: the mesh is right but no stem is a stub yet (ratio 0.204).
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("the carriage needs two presses before one stub stem drags the scale down", async () => {
    await render();
    const carriage = sliders()[0];
    turn(carriage, "ArrowLeft"); // Î¼ 0.6 â€” ratio 0.062, past neither crossing yet
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    turn(carriage, "ArrowLeft"); // Î¼ 0.2 â€” ratio 0.014: one stub stem in the tail
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    expect(carriage.getAttribute("aria-valuenow")).toBe("42");
    expect(carriage.getAttribute("aria-valuetext")).toBe("centre 0.2");
  });

  it("both mesh extremes are witnessed by hand â€” End coarse, Home fine", async () => {
    await render({ step: 1 });
    const wheel = sliders()[1];
    turn(wheel, "End");          // Ïƒ = 2.0 exactly: the coarsest detent
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // half the check
    expect(wheel.getAttribute("aria-valuenow")).toBe("2");
    expect(sliders()[2].getAttribute("aria-valuetext")).toBe("centre 1.0, spread 2.00"); // the star follows
    turn(wheel, "Home");         // Ïƒ = 0.4 exactly: the finest detent
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.4");
    expect(sliders()[2].getAttribute("aria-valuetext")).toBe("centre 1.0, spread 0.40");
  });

  it("the map star drives the carriage â€” one press is 9.6 px, a quarter of the way", async () => {
    await render({ step: 2 });
    const star = sliders()[2];
    turn(star, "ArrowLeft");     // Î¼ 1 â†’ 0.6: off the carve (a real drag or the pump answers step 3)
    expect(star.getAttribute("aria-valuenow")).toBe("46");
    expect(star.getAttribute("aria-valuetext")).toBe("centre 0.6, spread 0.70");
    expect(sliders()[0].getAttribute("aria-valuenow")).toBe("46");   // the carriage mirrors
    expect(sliders()[0].getAttribute("aria-valuetext")).toBe("centre 0.6");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("step 4 runs on the keyboard alone: lever, one star press, End on the wheel", async () => {
    await render({ step: 3 });
    const group = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]');
    expect(group).not.toBeNull();
    turn(group!, "ArrowRight");  // the stray sack joins the day
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // nothing has moved yet
    turn(sliders()[2], "ArrowRight"); // Î¼ 1 â†’ 1.4, past the midpoint 1.0963
    turn(sliders()[1], "End");        // Ïƒ â†’ 2.0, past the midpoint 0.8066
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
```

## Behaviour checklist

- Five controls, one state: carriage (Î¼ on the rail), wheel (Ïƒ), star (both) are the same
  `{ mu, sigma }` seen three ways; every hand move mirrors the others under an `auto = true`
  bracket so a mirror never re-enters as a hand. The lever flips `outlier`.
- The four seen flags rise by hand only: coarse/fine when a wheel move lands within
  MESH_SLACK of Ïƒ = 2.0 / 0.4 (Home/End land exactly there); starDragged on any star move;
  bellowsPressed on the rising edge of a full squeeze. All reset before START is written on
  every arrival â€” P81's contract, verbatim.
- Bellows: one second of hold (or pointer press) fills the value to 1 and counts one clipped
  gradient step down the current data; release springs it back in a quarter second so the next
  squeeze counts again. Space only â€” the design says Space/Enter, but `createHold` listens for
  Space alone; the deviation is recorded here so P89 does not "fix" it. A full press cannot be
  completed in jsdom (no frame ticks run), so its descent is browser-verified in Part D; the
  gate itself is unit-tested in P81 with `bellowsPressed: true`.
- Settled is polled, not emitted: springs snap silently below 1e-4, so the frame poll reads
  value against target directly and feeds only when rest changes. Under reduced motion every
  set lands instantly, which is what lets the jsdom tests above run without a single frame.
- Keyboard reach, honestly: step 0 (two carriage presses), step 1 (End + Home) and step 4
  (lever + star press + End) are keyboard-only; step 2's star-on-carve needs a pointer drag or
  the bellows, because Î¼ moves in 0.4 quanta on keys. This is a property of the bands, not a
  bug â€” and step 3's gate asks for work precisely so resting cannot pass untouched.
- No behaviour for the pictures: this card draws only the border and *Likelihood*. P84â€“P90
  extend `LAYOUT` and `draw` against the frozen coordinates above; the wheel keeps its own
  surveyor mark (the design never says otherwise), everything else is `draw: false`.

## Steps

1. Replace `Scene.test.tsx` with the file above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` â€” red: the stub Scene
   has none of these controls, labels or gates.
2. Replace `Scene.tsx` with the file in Interface, verbatim. Same command â€” green.
3. Run the check below, then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): frame the sieve rack â€” five controls, one state seen three ways
