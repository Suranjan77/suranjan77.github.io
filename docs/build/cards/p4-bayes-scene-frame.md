# Card P4: the sieve-and-cart scene frame

Owner: qwen. Depends on: P3.

## Goal

The reader gets the bayes-rule stage: its border and running head, the prevalence wheel
and the shaking sieve as keyboard-operable controls, the caption placed under the town
plan, and every step reported to the lesson through `checkMet`. No figures yet — the
town, sieve, cart and tally board are drawn by the cards after this one. This card
replaces the P1 stub `Scene.tsx` outright; it builds on P1's `model.ts`, P2's
`checks.ts` (`START`, `checkMet`) and P3's lesson text (the six step prompts the
caption reads).

## Read

- `docs/lessons/probability.md` — the "bayes-rule — The sieve and the cart" section,
  currently lines 22–121 (every coordinate and word below; find it by heading — P3 may
  have moved it).
- `docs/build/cards/p2-bayes-checks.md` lines 100–113 (the gates and the consumer
  contract this card implements).
- `src/viz/plate/host.ts` lines 1–44 (the host a scene is handed).
- `src/viz/plate/PlateStage.tsx` lines 40–116 (PlateHost, PlateMount, PlateScene) and
  lines 355–380 (the mount effect keys on `[mount, label]`; without a ruler a step
  change tells each scene listener once).
- `src/viz/plate/controls/dial.js` lines 1–124, `src/viz/plate/controls/hold.js`
  lines 1–98 (the two controls, in full).
- `src/viz/plate/PlateStage.test.tsx` lines 1–70 (the jsdom harness to copy) and lines
  224–297 (control-proxy and captionBox assertion patterns).
- `src/features/lesson/context.ts` lines 1–37 (LessonContextValue, for the test).
- `docs/build/cards/p1-bayes-model.md` lines 84–117 (the stub Scene.tsx on disk, which
  this card replaces wholesale).

## Files

- Modify: `src/viz/probability/bayes-rule/Scene.tsx`
- Create: `src/viz/probability/bayes-rule/Scene.test.tsx`

## Interface

`BayesScene` stays the default export, `label` stays "Bayes' rule", steps come from
`findLesson("bayes-rule")` as in the stub. The frozen layout below is what every figure
card draws against. Two points the design leaves open, pinned here: the wheel's arc is
its full turn from twelve o'clock (`from: -π/2`, `to: 3π/2`), and the caption aligns
"left", tying it to the plan's left edge. The value text rounds 0.005 up to "1 in 100",
the same rounding the design's own label uses.

Wiring, in short:

- `controls.add(dial)` before `add(hold)` — the overlay's DOM order is the tab order.
- `hold.js` listens for Space alone; the frame adds Enter parity (keydown/keyup on
  `hold.proxy`, both `preventDefault`). These listeners die with the proxy on cleanup.
- On every step arrival: `hold.set(0)` (the shake resets), the wheel is written from
  `START[step].wheel` **only** on the first call (a deep link lands here) and at index
  5 ("back at 1%") — elsewhere it keeps the reader's value (probability.md 72–73) —
  the town is rebuilt from `START[step].town` (its drawing lands in P5), then `feed()`.
- `feed()` reports `checkMet({ step, controls: { wheel: dial.value }, settled, seen })`
  with `notes: []`. `settled` is provisional — the wheel at rest and no shake running;
  the figure cards extend it to the sift's progress. `seen` starts at zeros; the
  sift's landings write them (P7).
- **Cut timing:** the border is cut inside the mount and re-cut by `build()` on an
  orientation flip — `createSheet` runs its build before the mount lands, so nothing
  waits for `build()`.
- No `host.legend` — the design has no legend box; the tally board carries the counts
  and is drawn later. The scene never reads `host.pull`, so the stage carries no ruler.

Behaviour checklist:

- **Refit (window resize):** the wheel and sieve proxies follow through the registry's
  `place()`; the caption follows through `placeCaption` on every draw. The frame places
  nothing itself in screen pixels.
- **Focus leaving mid-gesture:** `hold.js` stops the hold on blur; the Enter listeners
  ride the same press/release path, so leaving focus mid-Enter stops the shake too.
- **Redraws (`sheet.invalidate()`):** every frame action invalidates through the
  controls — `dial.setTarget`, `hold.setHeld`, `hold.set`. `feed()`/`report` changes
  only the caption text, which the sheet animates itself.

`Scene.tsx`, in full — replace the stub with this:

```tsx
"use client";

/**
 * Bayes' rule — the sieve-and-cart scene frame.
 *
 * The frozen layout, the prevalence wheel and the shaking sieve, the caption's place,
 * and the step wiring the checks read. The figures — town, sieve, cart, tally board —
 * are drawn by the cards after this one.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createDial, createHold } from "@/viz/plate/controls/index.js";
import { START, checkMet, type CheckInputs } from "./checks";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. Every figure card draws against these. */
const LAYOUT = {
  border: [70, 44, 1850, 1036],
  head: [960, 100],                      // running head "Bayes' rule"
  plan: [140, 170, 1220, 845],           // town slab corners (P5)
  grid: { cols: 40, rows: 25, lot: 27 }, // household lots (P5)
  lanes: [560, 980],                     // lane lines at these x, y 170 to 845 (P5)
  planTitle: [680, 140],                 // "A thousand households", small caps (P5)
  wheel: { centre: [1470, 265], radius: 95, min: 0.005, max: 0.4 },
  sieve: [1400, 470, 1790, 620],         // the tilted riddle's span (P7)
  hold: { at: [1595, 545], r: 130, rate: 0.25 }, // a full shake ≈ 4 s
  cart: [1440, 700, 1770, 905],          // (P8)
  tally: [1395, 930, 1800, 1005],        // (P9)
  inset: [150, 890, 700, 1015],          // the last step's small plan (P10)
  captionBox: [140, 995, 1190, 50],      // under the town plan
} as const;

const WHEEL_LABEL = "how common the sickness is, 1 in 100 households to 40 in 100";
const SIEVE_LABEL = "shake the sieve to run the test over the town";

export default function BayesScene() {
  const lesson = useMemo(() => findLesson("bayes-rule"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage's mount effect keys
  // on the mount's identity, and a remount would lose the wheel mid-story.
  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let ink: B.Ink | null = null;
    // The counts the sift's landings write; checkMet reads them (P7).
    const seen: CheckInputs["seen"] = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };

    const dial = createDial(host.sheet, {
      centre: LAYOUT.wheel.centre,
      radius: LAYOUT.wheel.radius,
      min: LAYOUT.wheel.min,
      max: LAYOUT.wheel.max,
      from: -Math.PI / 2,
      to: (3 * Math.PI) / 2, // the wheel's full turn, starting at twelve o'clock
      label: WHEEL_LABEL,
      valueText: (v: number) => `${Math.round(v * 100)} in 100 households are ill`,
      draw: false, // the scene draws the wheel itself (P6)
    });
    const hold = createHold(host.sheet, {
      at: LAYOUT.hold.at,
      r: LAYOUT.hold.r,
      label: SIEVE_LABEL,
      rate: LAYOUT.hold.rate,
      draw: false, // the scene draws the sieve itself (P7)
    });
    // Tab order is the overlay's DOM order: the wheel first, then the sieve.
    host.controls.add(dial);
    host.controls.add(hold);

    // hold.js listens for Space alone; the design asks for Space and Enter alike.
    // These two listeners die with the proxy when the stage cleans up.
    const onEnterDown = (event: Event) => {
      if ((event as KeyboardEvent).key !== "Enter") return;
      event.preventDefault();
      hold.press(0, 0);
    };
    const onEnterUp = (event: Event) => {
      if ((event as KeyboardEvent).key !== "Enter") return;
      event.preventDefault();
      hold.release();
    };
    hold.proxy.addEventListener("keydown", onEnterDown);
    hold.proxy.addEventListener("keyup", onEnterUp);

    // What the lesson is told about the step. settled is provisional — the wheel at
    // rest and no shake running; the figure cards extend it to the sift's progress.
    const feed = () => {
      host.report({
        met: checkMet({
          step: host.step,
          controls: { wheel: dial.value },
          settled: hold.value === 0 && dial.value === dial.target,
          seen,
        }),
        notes: [],
      });
    };

    let first = true;
    host.onStep((step) => {
      hold.set(0); // a step change resets the shake
      // The wheel keeps the reader's value across steps — the story needs it — except
      // on the first call (a deep link lands here) and at step six, "back at 1%".
      if (first || step === 5) dial.set(START[step].wheel);
      first = false;
      // The town is rebuilt from START[step].town here; its drawing lands in P5.
      feed();
    });
    dial.onChange(feed); // fires once now, then on every turn
    hold.onChange(feed);

    // Cut inside the mount: createSheet runs its build before the mount lands, so
    // a scene that waits for build() draws nothing until an orientation flip.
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
        engraveText(ctx, "Bayes' rule", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Bayes' rule" steps={steps} />;
}
```

## Tests (copy exactly)

```tsx
// @vitest-environment jsdom
/**
 * BayesScene — the frame's wiring, not its pictures: the two proxies and their tab
 * order, the wheel's keys, the step rules, the caption's place and the step report.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import BayesScene from "./Scene";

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

describe("BayesScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the wheel's spring is skipped, so its
    // aria-valuenow follows the keys without waiting for the frame loop.
    window.matchMedia = vi.fn((query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)", media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
    // jsdom ships no Path2D, and Ink.build() buckets every stroke into one — without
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

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "bayes-rule", step: 0, stepCount: 6, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <BayesScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: the wheel, then the sieve.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("the wheel and the sieve are the overlay's two sliders, the wheel first", async () => {
    await render();
    const [wheel, sieve] = sliders();
    expect(wheel.getAttribute("aria-label")).toBe("how common the sickness is, 1 in 100 households to 40 in 100");
    expect(wheel.getAttribute("aria-valuemin")).toBe("0.005");
    expect(wheel.getAttribute("aria-valuemax")).toBe("0.4");
    expect(sieve.getAttribute("aria-label")).toBe("shake the sieve to run the test over the town");
    expect(sieve.getAttribute("aria-roledescription")).toBe("press and hold");
    expect(sieve.getAttribute("aria-valuemin")).toBe("0");
    expect(sieve.getAttribute("aria-valuemax")).toBe("100");
  });

  it("an arrow key turns the wheel one step of its travel, from its start value", async () => {
    await render();
    const wheel = sliders()[0];
    // One step is (0.4 − 0.005) / 25 = 0.0158. From the start value 0.01 the wheel
    // lands on 0.0258, which reads as 0.03 — the 0.01 is what proves the step's write.
    turn(wheel, "ArrowRight");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.03");
  });

  it("Enter on the sieve is kept, as Space is", async () => {
    await render();
    const sieve = sliders()[1];
    const down = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    const up = new KeyboardEvent("keyup", { key: "Enter", bubbles: true, cancelable: true });
    act(() => { sieve.dispatchEvent(down); sieve.dispatchEvent(up); });
    expect(down.defaultPrevented).toBe(true);
    expect(up.defaultPrevented).toBe(true);
  });

  it("the wheel keeps the reader's value across steps, and step six lays it at 1 in 100", async () => {
    await render();
    const wheel = sliders()[0];
    turn(wheel, "ArrowRight");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.03");
    await render({ step: 3 });
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.03"); // kept, not rewritten
    await render({ step: 5 });
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.01"); // "back at 1%"
  });

  it("the caption sits under the town plan, at the scene's place", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    const sieve = sliders()[1]; // its proxy sits exactly at the hold's point (1595, 545)
    // Both are placed from the world through one fit. The differences pin the box:
    // x from 140 to 1595, y from 545 to 995, width 1190.
    const scale = (parseFloat(sieve.style.left) - parseFloat(cap.style.left)) / 1455;
    expect(parseFloat(cap.style.top) - parseFloat(sieve.style.top)).toBeCloseTo(450 * scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(1190 * scale, 3);
    expect(cap.style.textAlign).toBe("left");
  });

  it("the scene reports the step's check to the lesson", async () => {
    await render();
    // Step one wants the wheel at 1 in 100 — where it starts, at rest.
    expect(report).toHaveBeenCalledWith({ met: true, notes: [] });
  });
});
```

## Steps

1. Create `Scene.test.tsx` exactly as above. Run the check: it fails — the stub on disk
   has no controls, no proxies and no report, so every test here is red.
2. Replace `Scene.tsx` with the frame above.
3. Run the check until it passes. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule
COMMIT: feat(bayes): the sieve-and-cart scene frame — layout, wheel, sieve hold, caption