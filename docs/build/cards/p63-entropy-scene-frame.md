# Card P63: the entropy scene frame — ten sack sliders and the step contract

Owner: qwen. Depends on: P60, P61.

## Goal

Replace P60's Scene stub with the plate frame: a frozen granary LAYOUT that p64–p67 draw
against, ten x-locked `createPoint` sack handles wired into two share rows and P61's five
seen flags, the every-arrival step contract, the caption box, and the border with the
running head *Bits*. No transfer wheel yet — p67 adds it. No pictures beyond the border
and head: the sacks *are* the handles' pictures (p64 draws them).

## Read

- `docs/lessons/probability.md` lines 290–369 — the composition (floor (160,460)–(1240,940),
  gallery (200,120)–(1240,330), slates, chalk column (1380,160)–(1840,560), wheel centre
  (1500,760) r 80, caption anchored at (1380,1010) right), the Control block (lines
  324–335: ten sacks, vertical drags, wheel pour), and the four steps' state lines.
- `docs/build/cards/c4-gradient-scene-frame.md` — the frame pattern this card copies:
  frozen LAYOUT, `useMemo` mount (a re-render must not remount), cut inside the mount,
  seen-reset-before-writes in `host.onStep`, the jsdom test harness.
- `src/viz/plate/controls/point.js` — key steps are 4% of the band; `setTarget` clamps to
  bounds and emits; reduced motion or instant `set` makes `cur = target`; `aria-valuenow`
  is the x-percent of the bounds; `onChange(fn)` fires once at registration.
- `src/viz/plate/PlateStage.tsx` lines 236–240 — `onStep(fn)` calls `fn` immediately with
  the current step index, so a deep-linked mount lands on its arrival contract.
- `docs/build/cards/p61-entropy-checks.md` — `MOVED`, `LEVEL_SLACK`, `BRIM_SLACK` exported
  for exactly this wiring; `Seen`; `checkMet({ step, controls: { p, q }, seen })`.

## Files

- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` (replace stub)
- Create: `src/viz/probability/entropy-cross-entropy-kl/Scene.test.tsx`

## The x-lock, pinned (no kit precedent exists)

`point.js` has no axis lock — `clampPt` clamps both axes. A sack locks its x with a ±1 px
band `[sx − 1, sx + 1]`: drags and key presses cannot leave the column, the share reads
only y, and `aria-valuenow` stays a valid `"50"` at init. (A zero-width band would report
`"NaN"` — invalid for the screen reader this design promises.) Keyboard ← → nudges at most
0.08 px per press — invisible and bounded; ↑ ↓ carry the share, which is the whole control.

## The bands, pinned

Truth handles live in `PBAND = [560, 900]` inside the floor; belief handles in
`QBAND = [160, 310]` inside the gallery. Both bands span exactly `1 − 5·FLOOR` of share:
the band bottom *is* the floor share 0.001 and the top *is* the brim share 0.996 — both
extremes sit on a band end, so keyboard presses alone can reach level-toward-brim states
and the brim-full arrival is one exact place (`[sx, 560]`).

## Interface — `Scene.tsx` (copy exactly)

```tsx
"use client";

/**
 * EntropyScene — the frame, not the pictures: a frozen granary layout, ten x-locked sack
 * handles wired into two share rows and P61's five seen flags, and the every-arrival step
 * contract. The sacks, walls, slates and wheel are drawn by the cards after this one.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createPoint } from "@/viz/plate/controls/index.js";
import { BRIM_SLACK, LEVEL_SLACK, MOVED, checkMet, type Seen } from "./checks";
import { CROPS, FLOOR, entropy, setProbability } from "./model";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. p64–p67 draw against these. */
const LAYOUT = {
  border: [70, 44, 1850, 1036],       // the plate's outer frame (corners)
  head: [960, 100],                   // running head "Bits"
  floor: [160, 460, 1240, 940],       // granary floor corners (p64)
  gallery: [200, 120, 1240, 330],     // mezzanine plank gallery (p64)
  chalk: [1380, 160, 1840, 560],      // three chalk slats on the right wall (p66)
  wheel: [1500, 760, 80],             // transfer dial centre and radius (p67)
  captionBox: [1380, 1000, 460, 30],  // [x,y,w,h]; the design anchors it at (1380,1010), right
} as const;

/** Sack columns and handle bands. The band bottom is exactly FLOOR and the top exactly
 *  1 − 4·FLOOR — brim and floor both sit on a band end. */
const XS = [300, 500, 700, 900, 1100] as const;
const PBAND = [560, 900] as const; // truth handles, inside the floor
const QBAND = [160, 310] as const; // belief handles, inside the gallery

const shareFromY = (y: number, b: readonly [number, number]) =>
  FLOOR + ((b[1] - y) / (b[1] - b[0])) * (1 - 5 * FLOOR);
const pct = (s: number) => { const t = (s * 100).toFixed(1); return t.endsWith(".0") ? t.slice(0, -2) : t; };

/** The two start rows and the handles' init places — printer-verified round trips. */
const P_START = [0.45, 0.25, 0.2, 0.07, 0.03] as const;
const Q_START = [0.5, 0.2, 0.15, 0.1, 0.05] as const;
const P_INIT: readonly (readonly [number, number])[] = [[300, 746.57], [500, 814.91], [700, 832], [900, 876.42], [1100, 890.09]];
const Q_INIT: readonly (readonly [number, number])[] = [[300, 234.77], [500, 280], [700, 287.54], [900, 295.08], [1100, 302.61]];
const BRIM_ROW = [1 - 4 * FLOOR, FLOOR, FLOOR, FLOOR, FLOOR]; // step four's given start

const freshSeen = (): Seen => ({ qMoved: false, poured: false, pNudged: false, pLevel: false, pCertain: false });

export default function EntropyScene() {
  const lesson = useMemo(() => findLesson("entropy-cross-entropy-kl"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage keys its mount effect on
  // the mount's identity, and a remount would lose every sack mid-story.
  const mount: PlateMount = useMemo((host: PlateHost) => {
    let ink: B.Ink | null = null;
    let seen = freshSeen();
    let rowsP = [...P_START];
    let rowsQ = [...Q_START];
    // auto guards the programmatic writes (the registration feed and every arrival) so
    // they never raise a seen flag — only the reader's hand counts. p67's wheel pour
    // writes under this same guard.
    let auto = true;

    const sack = (i: number, row: "truth" | "belief", band: readonly [number, number], init: readonly [number, number]) =>
      createPoint(host.sheet, {
        // x locked to ±1 px around the column: vertical drag only. A zero-width band would
        // report aria-valuenow "NaN"; this stays a valid 50 and drifts at most 1 px.
        bounds: [XS[i] - 1, band[0], XS[i] + 1, band[1]],
        label: `${CROPS[i]}, ${row}`,
        valueText: (w: readonly [number, number]) => `${CROPS[i]}, ${row}: ${pct(shareFromY(w[1], band))} per cent`,
        init,
        draw: false, // p64 draws the sacks — they are the handles' pictures
      });

    const pHandles = CROPS.map((_, i) => sack(i, "truth", PBAND, P_INIT[i]));
    const qHandles = CROPS.map((_, i) => sack(i, "belief", QBAND, Q_INIT[i]));

    // Baselines for MOVED: where each sack stood when the step began.
    let baseP = P_INIT.map((pt) => shareFromY(pt[1], PBAND));
    let baseQ = Q_INIT.map((pt) => shareFromY(pt[1], QBAND));

    const feed = () => {
      host.report({
        met: checkMet({ step: host.step, controls: { p: rowsP, q: rowsQ }, seen }),
        notes: [],
      });
    };

    // The watcher C2's pattern made ordinary: read the share off y, let the other four
    // sacks flow through setProbability, count the hand. The witnesses read H itself, so
    // a flag and an engraving can never disagree (P61).
    const watchTruth = (i: number) => (w: readonly [number, number]) => {
      const s = shareFromY(w[1], PBAND);
      if (!auto) {
        rowsP = setProbability(rowsP, i, s);
        if (Math.abs(s - baseP[i]) >= MOVED) seen.pNudged = true;
        const h = entropy(rowsP);
        if (Math.abs(h - Math.log2(5)) <= LEVEL_SLACK) seen.pLevel = true;
        if (h <= BRIM_SLACK) seen.pCertain = true;
      }
      feed();
    };
    const watchBelief = (i: number) => (w: readonly [number, number]) => {
      const s = shareFromY(w[1], QBAND);
      if (!auto) {
        rowsQ = setProbability(rowsQ, i, s);
        if (Math.abs(s - baseQ[i]) >= MOVED) seen.qMoved = true;
      }
      feed();
    };

    // Tab order is the overlay's DOM order, and the design names it: truth row, then belief.
    pHandles.forEach((pt, i) => { host.controls.add(pt); pt.onChange(watchTruth(i)); });
    qHandles.forEach((pt, i) => { host.controls.add(pt); pt.onChange(watchBelief(i)); });

    // Every arrival resets the flags before any write, so an arrival never counts as a
    // hand. Step zero stands both rows on their starts; step four fills the wheat sack to
    // the brim — the band's top — and floors the rest, while q keeps whatever the reader
    // left. Steps one and two keep the reader's state; only the flags reset.
    host.onStep((step) => {
      seen = freshSeen();
      auto = true;
      if (step === 0) {
        pHandles.forEach((pt, i) => pt.set(P_INIT[i]));
        qHandles.forEach((pt, i) => pt.set(Q_INIT[i]));
        rowsP = [...P_START];
        rowsQ = [...Q_START];
      } else if (step === 3) {
        pHandles[0].set([XS[0], PBAND[0]]);
        pHandles.slice(1).forEach((pt) => pt.set([pt.value[0], PBAND[1]]));
        rowsP = [...BRIM_ROW];
      }
      baseP = pHandles.map((pt) => shareFromY(pt.value[1], PBAND));
      baseQ = qHandles.map((pt) => shareFromY(pt.value[1], QBAND));
      auto = false;
      feed();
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
    host.captionBox(LAYOUT.captionBox, "right");
    host.ready();
    return {
      build() { cut(); },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        engraveText(ctx, "Bits", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Entropy, cross-entropy and KL" steps={steps} />;
}
```

## Tests (copy exactly)

Create `Scene.test.tsx`:

```tsx
// @vitest-environment jsdom
/**
 * EntropyScene — the frame's wiring, not its pictures: the ten sack sliders and their tab
 * order, the two-press met-flip on a belief sack, the arrival contract, the caption's
 * place. The sacks, walls, slates and wheel are pinned by their own cards.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import EntropyScene from "./Scene";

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

describe("EntropyScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the springs are skipped, so the sacks' aria values
    // follow the keys without waiting for the frame loop.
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

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "entropy-cross-entropy-kl", step: 0, stepCount: 4, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <EntropyScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: the truth row, then the belief row.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("the ten sacks are the overlay's sliders, truth row first", async () => {
    await render();
    const sacks = sliders();
    expect(sacks).toHaveLength(10); // no wheel yet — p67 adds it
    expect(sacks[0].getAttribute("aria-label")).toBe("wheat, truth");
    expect(sacks[0].getAttribute("aria-roledescription")).toBe("2D handle");
    expect(sacks[5].getAttribute("aria-label")).toBe("wheat, belief");
    // Printer-verified round trips at the init places: the start rows read back whole.
    expect(sacks.map((s) => s.getAttribute("aria-valuetext"))).toEqual([
      "wheat, truth: 45 per cent",
      "barley, truth: 25 per cent",
      "oats, truth: 20 per cent",
      "rye, truth: 7 per cent",
      "beans, truth: 3 per cent",
      "wheat, belief: 50 per cent",
      "barley, belief: 20 per cent",
      "oats, belief: 15 per cent",
      "rye, belief: 10 per cent",
      "beans, belief: 5 per cent",
    ]);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("a belief sack needs two presses before step one is met", async () => {
    await render();
    const barley = sliders()[6];
    // One fine press is 4% of the 150 px band = 6 px ≈ 4.0 points of share — under MOVED's
    // five points, so the step is not met by a nudge.
    turn(barley, "ArrowUp");
    expect(barley.getAttribute("aria-valuetext")).toBe("barley, belief: 24 per cent");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    // The second press carries it 8.0 points from where it stood — met.
    turn(barley, "ArrowUp");
    expect(barley.getAttribute("aria-valuetext")).toBe("barley, belief: 28 per cent");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    // The x-lock holds: the handle never leaves its column (valuenow stays 50).
    expect(barley.getAttribute("aria-valuenow")).toBe("50");
  });

  it("step four arrives with the wheat sack brim-full and the gap already shut", async () => {
    await render();
    turn(sliders()[0], "ArrowDown"); // a hand on the truth row — must not survive the arrival
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    await render({ step: 3 });
    // The brim is the band's top: share 0.996, printed honestly with the floor behind it.
    expect(sliders()[0].getAttribute("aria-valuetext")).toBe("wheat, truth: 99.6 per cent");
    // q keeps whatever the reader left — untouched by the arrival.
    expect(sliders()[6].getAttribute("aria-valuetext")).toBe("barley, belief: 20 per cent");
    // Brim-full truth over Q50 pays a collapse diff of 0.0087 bits — inside 0.1 — so the
    // step's own state fact holds the moment the plate lands on it.
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("the caption sits under the chalk slats, right-aligned at the scene's place", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    const wheat = sliders()[0]; // its proxy sits at the init place (300, 746.57)
    // Both are placed from the world through one fit; the offsets cancel in the
    // differences. World dx is 1380 − 300, dy is 1000 − 746.57.
    const scale = (parseFloat(cap.style.left) - parseFloat(wheat.style.left)) / (1380 - 300);
    expect(parseFloat(cap.style.top) - parseFloat(wheat.style.top)).toBeCloseTo((1000 - 746.57) * scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(460 * scale, 3);
    expect(cap.style.textAlign).toBe("right");
  });
});
```

Why these numbers (all printer-verified, `p63-print.js`): a fine press on the belief band
is 4% of 150 px = 6 px, which moves the share 0.0398 — under MOVED's 0.05 — so the two
press pattern proves the gate reads real displacement, and the valuetexts "24" then "28
per cent" are the exact round trips of y 274 and 268. The ten init literals round-trip to
the whole start rows ("45", "25", "20", "7", "3" / "50", "20", "15", "10", "5"), so a wrong
band or a stale transform shows up as a wrong string. The brim-full arrival is exact: the
band top y 560 reads share 0.996, and with Q50 the collapse diff is 0.0087 ≤ 0.1 — the
step's met-true-on-arrival is arithmetic, not hope. The caption test cancels the stage fit
exactly against the wheat proxy, as P4's and C4's did, with "right" alignment this time.

## Behaviour checklist

- No pictures beyond the border and the running head — the sacks, walls, slates and wheel
  are p64–p67, drawing against the frozen LAYOUT above (extend it there if a figure needs
  one more anchor; never move an existing entry).
- No wheel: `poured` stays false until p67. The pour must write under this card's `auto`
  guard so it never raises `qMoved` or `pNudged`.
- Steps one and two keep the reader's rows by design (the design gives them no forced
  state); only the flags reset on arrival.
- Keyboard: Tab walks the ten sacks truth-row-first; ↑ ↓ move the share; ← → drift the
  x-lock ≤ 0.08 px per press; ← → on the plate moves steps (PlateStage owns that).

## Steps

1. Verify P61's `checks.ts` exports `MOVED`, `LEVEL_SLACK`, `BRIM_SLACK` alongside `Seen`
     and `checkMet` — the frame watches into the same numbers the gates answer with. Run
     `npx vitest run src/viz/probability/entropy-cross-entropy-kl/checks.test.ts` — green.
2. Create `Scene.test.tsx` exactly as above. Run it: every test is red — the stub has no
     controls, no proxies and no report.
3. Replace `Scene.tsx` with the frame above. Run the check until it passes.
4. Then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl

COMMIT: feat(entropy): the granary scene frame — ten sack sliders, step contract, caption