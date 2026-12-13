# Card C4: the survey-map scene frame

Owner: qwen. Depends on: C2, C3.

## Goal

The reader gets the gradients stage: its border and running head, the walker's pin and
the sighting arm as keyboard-operable controls, the seen-watching that feeds C2's gates,
the caption placed under the strips, and every step reported to the lesson through
`checkMet`. No figures yet — the hachured hill country, the slice strips, the climb
ledger, the witness inset and the brass pin itself are drawn by the cards after this
one. This card replaces C1's stub `Scene.tsx` outright; it builds on C1's `model.ts`,
C2's `checks.ts` (`START`, `REACH`, `checkMet`) and C3's lesson text (the five step
prompts the caption reads).

## Read

- `docs/lessons/calculus.md` lines 27–67 — the composition: map sheet (140, 150)–(1220,
  860) with its title above at (680, 125), the pin as `createPoint` with `draw: false`
  and the arm as `createDial` centre-on-pin radius 90 with `draw: false`, the two strip
  rects, the ledger, the witness inset, and the caption anchored at (140, 1010) "left"
  under the strips.
- `docs/lessons/calculus.md` lines 69–78 — Control: Tab order pin then arm; arrows move
  the pin in map steps with Shift coarse (the kit's own 4%/15% of range); arrows swing
  the arm in 2° steps and `[` `]` swing it too; the screen-reader phrasings for both.
  "← → move steps" is the lesson harness's own keybind (`useLessonSteps.ts` 39–42), and
  `PlateStage.tsx` line 258 yields arrows to focused controls — the scene adds nothing.
- `src/viz/plate/controls/point.js` lines 14–108 and `dial.js` lines 16–123 (the two
  controls in full): both take a mutable-ish options object, both expose `value`,
  `target`, `set`, `place`, `onChange` (which fires once on registration), and their
  keydown handling lives on the hidden proxy.
- `docs/build/cards/c2-gradient-checks.md` lines 30–113 — the consumer contract C4
  implements: every arrival writes pin and theta from `START`, and `seen` follows the
  pinned tolerances (REACH for both benchmarks; the 0.05/0.25 contour-walk band; 2°
  swings at the needle and its opposite).
- `docs/build/cards/p4-bayes-scene-frame.md` — the frame pattern this card follows:
  frozen LAYOUT, cut-inside-mount timing, the jsdom harness, and what the behaviour
  checklist pins.

## Files

- Modify: `src/viz/calculus/gradients/Scene.tsx` (replace C1's stub whole file)
- Create: `src/viz/calculus/gradients/Scene.test.tsx`

## Interface

`GradientsScene` stays the default export, `label` stays "Gradients", steps come from
`findLesson("gradients")`. The frozen layout below is what every figure card draws
against. Points the design leaves open, pinned here:

- **The transform.** One uniform scale, height-exact (C1): `scale = 710 / 2.9 ≈ 244.83`
  px per math unit, centres at the sheet's middle (680, 505). The window's width then
  spans 1077.2 px inside the sheet's 1080 — a ~1.4 px inset each side, absorbed as C1
  recorded. `toSheet(p) = [680 + p.x·scale, 505 − p.y·scale]` (math y up, sheet y down);
  `fromSheet` inverts it. The pin's bounds are the window's sheet rect:
  x from 141.38 to 1218.62, y exactly 150 to 860 — its keyboard steps are the kit's own
  (4% of range fine, 15% coarse), ≈ 0.176 math units per fine press.
- **The arm's angle.** `theta` is degrees from east growing **clockwise on the sheet**
  (the dial's natural canvas sense): value 90 points down-south. The climb reads
  `climb(p, [cos a, −sin a])` with `a = theta·π/180` — the math-direction flip. C2 pins
  only "0 = east", so nothing downstream changes.
- **The arm rides the pin.** `createDial` captures its centre at creation, so the frame
  passes one shared array and updates it **in place** on every pin move, then calls
  `arm.place()` — position, hit-testing and pointer angle all follow, with no new kit.
- **The caption box.** The design anchors it at the point (140, 1010), "left"; the frame
  completes the rect as `[140, 1000, 1080, 30]` — under the strips' bottom edge 990 with
  10 units clear, above the border's bottom 1036 with 6, spanning the strips' width.

Wiring, in short:

- `controls.add(pin)` before `add(arm)` — the overlay's DOM order is the tab order, and
  the design names it: pin, arm (calculus.md 72).
- The dial gets `step: 2` (the design's 2° swings) and full-turn arc `from: −π, to: π`;
  the frame adds `[` / `]` keydown listeners on the arm proxy (`[` = −2°, `]` = +2°, both
  `preventDefault`). They die with the proxy on cleanup.
- On **every** step arrival (C2's contract): `seen` resets to zeros and the walk anchor
  clears **before** the writes, then the pin and the arm are written from
  `START[step]` — deep links land fully on the design's state.
- `feed()` reports `checkMet({ step, controls: { pin: fromSheet(pin.value), theta: arm.value }, seen })`
  with `notes: []`. No `settled` — C2's gates read positions and watched facts only.
- The watching (calculus.md's story, C2's tolerances): on every pin move the frame
  checks the two benchmarks within `REACH`, and walks the contour band — height held
  within 0.05 of a multiple of 0.5 counts one stretch per 0.25 of continuous travel from
  the anchor; leaving the band clears it. On every arm move, a swing within 2° of the
  needle's direction sets `maxClimb`, within 2° of its opposite sets `minClimb`; on flat
  ground (|∇f| < 1e-9) there is no needle direction to swing toward and nothing is set.
- **Cut timing:** as in Bayes — the border is cut inside the mount and re-cut by
  `build()` on an orientation flip; `createSheet` runs its build before the mount lands,
  so nothing waits for `build()`.
- No `host.legend`; the scene never reads `host.pull`, so the stage carries no ruler.

Behaviour checklist:

- **Refit (window resize):** the pin and arm proxies follow through the registry's
  `place()` — the arm's centre is stored in world units, so its screen place rides any
  scale change; the caption follows through `placeCaption` on every draw. The frame
  places nothing itself in screen pixels.
- **Focus leaving mid-gesture:** point.js and dial.js hold no key state of their own —
  a press ends when the pointer lifts or capture is lost, exactly as in Bayes, where
  only the hold needed blur handling. The `[` / `]` listeners ride the proxy and die
  with it on cleanup.
- **Redraws (`sheet.invalidate()`):** every frame action invalidates through the
  controls — `pin.set`, `arm.set` (both inside `setTarget`). The watch's in-place centre
  write plus `arm.place()` updates only the proxy DOM; the canvas repaint that frame is
  already invalidated by the pin's own move. `feed()`/`report` changes only the caption
  text, which the sheet animates itself.
- The scene never reads `host.pull`, so the stage carries no ruler.

`Scene.tsx`, in full — replace C1's stub with this:

```tsx
"use client";

/**
 * Gradients — the survey-map scene frame.
 *
 * The frozen layout, the walker's pin and the sighting arm as controls, the watching
 * that feeds the checks, the caption under the strips, and the step wiring the lesson
 * reads. The figures — hachured hill country, strips, ledger, witness inset, the brass
 * pin itself — are drawn by the cards after this one.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createPoint, createDial } from "@/viz/plate/controls/index.js";
import { REACH, START, checkMet, type Seen } from "./checks";
import { WINDOW, climb, f, grad, type Pt } from "./model";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. Every figure card draws against these. */
const LAYOUT = {
  border: [70, 44, 1850, 1036],       // the plate's outer frame (corners)
  head: [960, 100],                   // running head "Uphill"
  mapTitle: [680, 125],               // "The hill country", above the sheet (C5)
  map: [140, 150, 1220, 860],         // the map sheet's corners (C5)
  eastStrip: [140, 885, 670, 990],    // the slice strips' corners (C6)
  northStrip: [690, 885, 1220, 990],
  ledger: [1300, 150, 1880, 640],     // the climb ledger's corners (C7)
  witness: [1300, 680, 1880, 1035],   // the contour-crossing inset's corners (C8)
  captionBox: [140, 1000, 1080, 30],  // [x,y,w,h]; the design anchors it at (140,1010)
} as const;

/** One uniform scale, height-exact (C1): 710 px over the window's 2.9 math units. */
const SHEET = { cx: 680, cy: 505, scale: 710 / 2.9 } as const; // ≈ 244.83 px per unit

const toSheet = (p: Pt): [number, number] => [SHEET.cx + p.x * SHEET.scale, SHEET.cy - p.y * SHEET.scale];
const fromSheet = (w: readonly [number, number]): Pt => ({ x: (w[0] - SHEET.cx) / SHEET.scale, y: (SHEET.cy - w[1]) / SHEET.scale });

const PIN_LABEL = "the walker's pin on the survey map";
const ARM_LABEL = "the sighting arm round the pin";

const freshSeen = (): Seen => ({ along: 0, summit: false, pit: false, maxClimb: false, minClimb: false });

export default function GradientsScene() {
  const lesson = useMemo(() => findLesson("gradients"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage's mount effect keys
  // on the mount's identity, and a remount would lose the pin mid-story.
  const mount: PlateMount = useMemo((host: PlateHost) => {
    let ink: B.Ink | null = null;
    // What the scene has watched since the step began; C2 pins the tolerances.
    let seen = freshSeen();

    // The pin: the window's sheet rect — y exactly 150..860, x inset ~1.4 px each side.
    const pin = createPoint(host.sheet, {
      bounds: [
        SHEET.cx + WINDOW.x0 * SHEET.scale, SHEET.cy - WINDOW.y1 * SHEET.scale,
        SHEET.cx + WINDOW.x1 * SHEET.scale, SHEET.cy - WINDOW.y0 * SHEET.scale,
      ],
      label: PIN_LABEL,
      valueText: (w: readonly [number, number]) => {
        const p = fromSheet(w);
        const g = grad(p.x, p.y);
        return `the pin: ${Math.round(p.x * 100)} east, ${Math.round(p.y * 100)} north; steepness ${Math.hypot(g[0], g[1]).toFixed(2)}`;
      },
      init: toSheet(START[0].pin),
      draw: false, // C9 draws the brass pin and its compass box
    });

    // The arm rides the pin: one shared centre array, updated in place on every move.
    const armCentre: [number, number] = [...toSheet(START[0].pin)];
    const arm = createDial(host.sheet, {
      centre: armCentre,
      radius: 90,
      min: -180,
      max: 180,
      from: -Math.PI,
      to: Math.PI, // a full turn; degrees grow clockwise on the sheet (canvas sense)
      label: ARM_LABEL,
      step: 2, // the design's swings: arrows in 2° steps
      valueText: (v: number) => {
        const p = fromSheet(armCentre);
        const a = (v * Math.PI) / 180;
        const c = climb(p.x, p.y, [Math.cos(a), -Math.sin(a)]); // math direction flips y
        return `the sighting arm: ${v} degrees; the climb along it is ${c.toFixed(2)}`;
      },
      init: 0,
      draw: false, // C9 draws the sighting arm itself
    });

    // Tab order is the overlay's DOM order, and the design names it: pin, then arm.
    host.controls.add(pin);
    host.controls.add(arm);

    // The design asks for `[` and `]` to swing the arm too; dial.js answers arrows alone.
    // These listeners die with the proxy when the stage cleans up.
    const onBracket = (event: Event) => {
      const key = (event as KeyboardEvent).key;
      if (key !== "[" && key !== "]") return;
      event.preventDefault();
      arm.set(arm.target + (key === "]" ? 2 : -2));
    };
    arm.proxy.addEventListener("keydown", onBracket);

    // The watching C2's gates read. REACH for both benchmarks; a contour stretch is
    // height held within 0.05 of a multiple of 0.5 while the pin travels 0.25 from the
    // anchor — leaving the band clears it; a swing within 2° of the needle sets maxClimb,
    // of its opposite minClimb; on flat ground there is no needle direction to find.
    let anchor: Pt | null = null;
    const watchPin = (w: readonly [number, number]) => {
      armCentre[0] = w[0];
      armCentre[1] = w[1];
      arm.place();
      const p = fromSheet(w);
      if (Math.hypot(p.x - 1, p.y + 1) <= REACH) seen.summit = true;
      if (Math.hypot(p.x + 1, p.y - 1) <= REACH) seen.pit = true;
      const h = f(p.x, p.y);
      const near = Math.round(h / 0.5) * 0.5;
      if (Math.abs(h - near) <= 0.05) {
        if (!anchor) anchor = p;
        else if (Math.hypot(p.x - anchor.x, p.y - anchor.y) >= 0.25) { seen.along += 1; anchor = p; }
      } else anchor = null;
    };
    const watchArm = () => {
      const p = fromSheet(pin.value);
      const g = grad(p.x, p.y);
      if (Math.hypot(g[0], g[1]) < 1e-9) return; // flat ground: nothing to swing toward
      const armDeg = -arm.value; // math degrees, counterclockwise from east
      const upDeg = (Math.atan2(g[1], g[0]) * 180) / Math.PI;
      const near = (d: number) => Math.abs(((armDeg - d + 540) % 360) - 180) <= 2;
      if (near(upDeg)) seen.maxClimb = true;
      if (near(upDeg + 180)) seen.minClimb = true;
    };

    // What the lesson is told about the step. No settled flag — C2's gates read
    // positions and watched facts, not motions in flight.
    const feed = () => {
      host.report({
        met: checkMet({
          step: host.step,
          controls: { pin: fromSheet(pin.value), theta: arm.value },
          seen,
        }),
        notes: [],
      });
    };

    // Every arrival rewrites both controls from START (C2's contract): deep links land
    // fully on the design's state. seen and the anchor reset before the writes, so an
    // arrival never counts as a walk.
    host.onStep((step) => {
      seen = freshSeen();
      anchor = null;
      pin.set(toSheet(START[step].pin));
      arm.set(START[step].theta);
      feed();
    });
    pin.onChange(watchPin);
    arm.onChange(watchArm);
    pin.onChange(feed); // fires once now, then on every move
    arm.onChange(feed);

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
        engraveText(ctx, "Uphill", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Gradients" steps={steps} />;
}
```

## Tests (copy exactly)

Create `Scene.test.tsx`:

```tsx
// @vitest-environment jsdom
/**
 * GradientsScene — the frame's wiring, not its pictures: the two proxies and their tab
 * order, the pin's walk and the arm's swings, the every-arrival rewrite, the caption's
 * place and the step report. The figures are pinned by their own cards.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import GradientsScene from "./Scene";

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

describe("GradientsScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the pin's and arm's springs are skipped, so their
    // aria values follow the keys without waiting for the frame loop.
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

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "gradients", step: 0, stepCount: 5, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <GradientsScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: the pin, then the arm.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("the pin and the arm are the overlay's two sliders, the pin first", async () => {
    await render();
    const [pin, arm] = sliders();
    expect(pin.getAttribute("aria-label")).toBe("the walker's pin on the survey map");
    expect(pin.getAttribute("aria-roledescription")).toBe("2D handle");
    expect(arm.getAttribute("aria-label")).toBe("the sighting arm round the pin");
    expect(arm.getAttribute("aria-valuemin")).toBe("-180");
    expect(arm.getAttribute("aria-valuemax")).toBe("180");
    // The screen-reader phrasings, at step one's own start: the shoulder (−1, −0.8),
    // where ∇f = [0, −1.08] — steepness 1.08, and the arm due east climbs 0.00.
    expect(pin.getAttribute("aria-valuetext")).toBe("the pin: -100 east, -80 north; steepness 1.08");
    expect(arm.getAttribute("aria-valuetext")).toBe("the sighting arm: 0 degrees; the climb along it is 0.00");
  });

  it("step one reports only once the pin has risen east and north", async () => {
    await render();
    // At the shoulder, unwalked: no.
    expect(report).toHaveBeenCalledWith({ met: false, notes: [] });
    const pin = sliders()[0];
    // One fine press is 4% of the range ≈ 0.176 math units — under C2's WALK of 0.2.
    turn(pin, "ArrowRight");
    turn(pin, "ArrowUp");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    // The second press on each axis carries it past 0.2 — met.
    turn(pin, "ArrowRight");
    turn(pin, "ArrowUp");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("the arm swings in 2° steps, and the brackets swing it too", async () => {
    await render();
    const arm = sliders()[1];
    turn(arm, "ArrowRight");
    expect(arm.getAttribute("aria-valuenow")).toBe("2");
    const close = new KeyboardEvent("keydown", { key: "]", bubbles: true, cancelable: true });
    const open = new KeyboardEvent("keydown", { key: "[", bubbles: true, cancelable: true });
    act(() => { arm.dispatchEvent(close); });
    expect(close.defaultPrevented).toBe(true);
    expect(arm.getAttribute("aria-valuenow")).toBe("4");
    act(() => { arm.dispatchEvent(open); });
    expect(open.defaultPrevented).toBe(true);
    expect(arm.getAttribute("aria-valuenow")).toBe("2");
  });

  it("every arrival rewrites the pin and the arm from its own start", async () => {
    await render();
    const [pin, arm] = sliders();
    turn(arm, "ArrowRight");
    expect(arm.getAttribute("aria-valuenow")).toBe("2");
    await render({ step: 2 });
    // C2's step-3 start stands exactly on height 2 at (0, −1), where ∇f = [3, 0]:
    // steepness 3.00 — and the arm is rewritten to due east, not kept at 2°.
    expect(pin.getAttribute("aria-valuetext")).toBe("the pin: 0 east, -100 north; steepness 3.00");
    expect(arm.getAttribute("aria-valuenow")).toBe("0");
  });

  it("the caption sits under the strips, at the scene's place", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    const pin = sliders()[0]; // its proxy sits exactly at step one's start on the sheet
    const s = 710 / 2.9;      // the frame's scale: world (680 − s, 505 + 0.8·s) ↔ cap (140, 1000)
    // Both are placed from the world through one fit; the offsets cancel in the
    // differences. World dx is 140 − (680 − s), dy is 1000 − (505 + 0.8·s).
    const scale = (parseFloat(cap.style.left) - parseFloat(pin.style.left)) / (140 - (680 - s));
    expect(parseFloat(cap.style.top) - parseFloat(pin.style.top)).toBeCloseTo((1000 - (505 + 0.8 * s)) * scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(1080 * scale, 3);
    expect(cap.style.textAlign).toBe("left");
  });
});
```

Why these numbers: the fine pin press is the kit's own 4% of the window's width —
0.04 × 4.4 = 0.176 math units, under C2's WALK of 0.2, so the met-flip needs the second
press on each axis and proves the gate reads real distances; the arm's step is the
design's own 2°, and the brackets land on the same 2° grid. The valuetexts are computed
from C1's model at the design's own start points — ∇f(−1, −0.8) = [0, −1.08] and
∇f(0, −1) = [3, 0] — so a wrong transform or a stale arm centre shows up as a wrong
string, not a vague diff. The caption test cancels the stage offset exactly as P4's did,
against the pin proxy instead of the sieve: same one-fit geometry, different anchor.

## Steps

1. Verify C2's `checks.ts` already exports `REACH` — `export const REACH = 0.3;` — and
    carries its comment pinning why: the frame watches the pin into the same country
    the gate answers with. If a stale tree lacks the word, add it and record the fix in
    the report. Run
    `npx vitest run src/viz/calculus/gradients/checks.test.ts` — still green.
2. Create `Scene.test.tsx` exactly as above. Run it: every test is red — the stub has no
    controls, no proxies and no report.
3. Replace `Scene.tsx` with the frame above. Run the check until it passes.
4. Then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients

COMMIT: feat(gradients): the survey-map scene frame — pin, arm, caption, step wiring