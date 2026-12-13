"use client";

/**
 * Bayes' rule — the sieve and the cart.
 *
 * A thousand households laid as a town plan, a cast-iron prevalence wheel, a tilted
 * shaking sieve, an iron cart that catches the positives, a tally board that counts
 * them, and a small inset plan for the second test.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createDial, createHold } from "@/viz/plate/controls/index.js";
import { START, checkMet, type CheckInputs } from "./checks";
import { drawTown } from "./draw-town";
import { drawWheel } from "./draw-wheel";
import { drawSieve } from "./draw-sieve";
import { drawCart } from "./draw-cart";
import { drawPlank, tallyLines } from "./draw-tally";
import { drawInset } from "./draw-inset";
import { arrivalBase, land, rateFor, reveal } from "./shake";
import { B, borderInk, engraveText, writeScript, FONTS } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. Every figure module draws against these. */
export const LAYOUT = {
  border: [70, 44, 1850, 1036],
  head: [960, 100],                      // running head "Bayes' rule"
  plan: [140, 170, 1220, 845],           // town slab corners
  grid: { cols: 40, rows: 25, lot: 27 }, // household lots
  lanes: [560, 980],                     // lane lines at these x, y 170 to 845
  planTitle: [680, 140],                 // "A THOUSAND HOUSEHOLDS", small caps
  wheel: { centre: [1470, 265], radius: 95, min: 0.005, max: 0.4 },
  wheelRate: [1470, 388],                // "N in 100", engraved beneath the rim
  sieve: [1400, 470, 1790, 620],         // the tilted riddle's span
  hold: { at: [1595, 545], r: 130, rate: 0.25 }, // a full shake ≈ 4 s
  cart: [1440, 700, 1770, 905],          // iron cart body and wheels
  tally: [1395, 930, 1800, 1005],        // planked tally board
  inset: [150, 890, 700, 985],           // the last step's small plan — bottom raised clear of the caption band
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
    // The counts the sift's landings write; checkMet reads them.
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
      draw: false, // the scene draws the wheel itself
    });
    const hold = createHold(host.sheet, {
      at: LAYOUT.hold.at,
      r: LAYOUT.hold.r,
      label: SIEVE_LABEL,
      rate: LAYOUT.hold.rate,
      draw: false, // the scene draws the sieve itself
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

    // The cart: its own ink, recut only when its counts move — during a shake every growth
    // frame lands new counts, so the figures drop in as the hold runs; at rest nothing is
    // recut. World coordinates, fully cut: an orientation flip leaves it be.
    let cartInk: B.Ink | null = null;
    const cartCut = { ill: -1, well: -1 }; // nothing cut yet — the first call always cuts
    const redrawCart = () => {
      if (seen.cartIll === cartCut.ill && seen.cartWell === cartCut.well) return;
      cartCut.ill = seen.cartIll;
      cartCut.well = seen.cartWell;
      cartInk = new B.Ink();
      drawCart(cartInk, seen, LAYOUT.cart);
      cartInk.build();
      host.sheet.invalidate(); // the loop paints the new cart on its next frame
    };
    redrawCart(); // the empty cart at the first lay; arrivals and shakes recut it as counts move

    // The tally board: a plank cut once at mount — the board itself never changes, so
    // nothing here is recut; only its engraved words do, and letters on canvas are not
    // cuts. The live line mirrors them for a screen reader: announced as the counts grow,
    // and identical words are never spoken twice.
    const tallyInk = new B.Ink();
    drawPlank(tallyInk, LAYOUT.tally, LAYOUT.border[3] - 9); // legs stand on the plate's hairline
    tallyInk.build();
    const boardX = (LAYOUT.tally[0] + LAYOUT.tally[2]) / 2; // the board's centre: 1597.5
    const live = document.createElement("div");
    live.className = "sr-only plate-tally"; // the hook class; the figcaption shares sr-only alone
    live.setAttribute("aria-live", "polite");
    host.overlay.appendChild(live);
    let lastTally = "";
    const announceTally = () => {
      const text = tallyLines(host.step, seen).join(", ");
      if (text === lastTally) return; // the same words are not spoken twice
      lastTally = text;
      live.textContent = text;
    };

    // The inset plan: the cart's fifty-nine re-laid for the second test — recomputed from
    // the model's own seeded sifts, never read from `seen`, and the same at every visit.
    // Cut once at mount; drawn only at the last step, so it is never recut.
    const insetInk = new B.Ink();
    drawInset(insetInk, LAYOUT.inset);
    insetInk.build();

    // The riddle is frozen: cut once at the mount into its own ink. Ink.draw carries no
    // group filter, so a second ink is what lets the wobble move the sieve alone — the
    // town's strokes never ride along. It survives orientation flips untouched.
    const sieveInk = new B.Ink();
    drawSieve(sieveInk, LAYOUT.sieve);
    sieveInk.build();

    // The town plan: rebuilt whole on every step arrival, every wheel turn at a fresh
    // rate, and every orientation flip. "fresh" lays town(wheel value); the other
    // states are the model's own deterministic 1% states; "cart" leaves the plan empty
    // — the 59 are re-laid on the small inset plan. Every stroke defaults to fully cut
    // (s0 = s1 = 0), and draw runs at Infinity: no schedule.
    const rebuild = () => {
      ink = new B.Ink();
      borderInk(ink, [LAYOUT.border[0], LAYOUT.border[1], LAYOUT.border[2], LAYOUT.border[3]]);
      const state = START[host.step].town;
      drawTown(ink, state, state === "fresh" ? dial.value : 0.01, {
        plan: LAYOUT.plan, grid: LAYOUT.grid, lanes: LAYOUT.lanes,
      });
      ink.build();
      host.sheet.invalidate(); // the loop paints the new town on its next frame
    };

    // What the lesson is told about the step. Every feed lands this step's shake first —
    // max against what the town shows, so the counts never go backwards — then reports.
    // Settled means both controls at rest: the hold released, and the wheel's spring
    // landed on its target (its snap frame emits nothing; the frame fn below watches).
    const feed = () => {
      const step = host.step;
      land(seen, step, reveal(step, rateFor(step, dial.value), hold.value));
      redrawCart(); // figures drop in as the counts move; at rest nothing is recut
      host.report({
        met: checkMet({
          step,
          controls: { wheel: dial.value },
          settled: !hold.dragging && dial.value === dial.target,
          seen,
        }),
        notes: [],
      });
      announceTally(); // the board speaks what it shows, and only when the words change
    };

    let first = true;
    host.onStep((step) => {
      hold.set(0); // a step change resets the shake
      Object.assign(seen, arrivalBase(step)); // fresh and cart show an empty cart, the
                                              // ill-done town its nine, the sifted all 59
      // The wheel keeps the reader's value across steps — the story needs it — except
      // on the first call (a deep link lands here) and at step six, "back at 1%".
      if (first || step === 5) dial.set(START[step].wheel);
      first = false;
      rebuild();
      feed();
    });
    dial.onChange(() => {
      // The wheel re-lays the town wherever the state is fresh; the deterministic
      // states keep their 1% layout whatever the wheel shows.
      if (START[host.step].town === "fresh") rebuild();
      feed();
    }); // fires once now, then on every turn
    hold.onChange(feed);

    // The rock and the rest-watch. While the hold is down the riddle shakes about three
    // times a second by up to three world units, and returning true keeps the sheet's
    // loop painting; when it lifts, the release's own invalidate draws it still. Neither
    // control emits on release, and the dial's snap frame emits nothing, so this fn feeds
    // once whenever rest arrives or leaves — exactly when a gate can open or close.
    let rock = 0;        // shakes completed, fractional; advances only while held
    let wasRest = true;  // both controls start at rest
    host.sheet.onFrame((dt: number) => {
      const atRest = !hold.dragging && dial.value === dial.target;
      if (atRest !== wasRest) { wasRest = atRest; feed(); }
      if (hold.dragging) { rock += dt * 3; return true; }
      return false;
    });

    host.captionBox(LAYOUT.captionBox, "left");
    host.ready();
    return {
      build() { rebuild(); },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity); // border and town — the world stands still
        const wob = hold.dragging ? Math.sin(rock * Math.PI * 2) * 3 : 0;
        sieveInk.draw(ctx, Infinity, { dx: wob }); // the riddle rocks while the hold is down
        if (cartInk) cartInk.draw(ctx, Infinity); // the cart stands still, world-cut
        tallyInk.draw(ctx, Infinity); // the plank stands still — cut once at mount, never recut
        if (host.step === 5) insetInk.draw(ctx, Infinity); // the last step's small plan, whole on arrival
        engraveText(ctx, "Bayes' rule", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        engraveText(ctx, "A THOUSAND HOUSEHOLDS", LAYOUT.planTitle[0], LAYOUT.planTitle[1], { font: FONTS.roman, size: 20, track: 0.14 });
        const lines = tallyLines(host.step, seen); // the board's words — engraved, never cut
        if (lines.length === 1) {
          engraveText(ctx, lines[0], boardX, 974, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        } else if (lines.length === 2) {
          engraveText(ctx, lines[0], boardX, 960, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
          writeScript(ctx, lines[1], boardX, 986, { size: 15 }); // the tail is written in script
        }
        // The wheel turns live with the value — canvas strokes on every repaint, not ink
        // (dial.js's own handle mark draws the same way), so it costs the town's cut ink
        // nothing. One sweep of travel is one full turn, and the knob rides spoke zero at
        // every value.
        const [hx, hy] = dial.position();
        const u = (dial.value - LAYOUT.wheel.min) / (LAYOUT.wheel.max - LAYOUT.wheel.min);
        drawWheel(ctx, u * Math.PI * 2, [hx, hy], LAYOUT.wheel);
        engraveText(ctx, `${Math.round(dial.value * 100)} in 100`, LAYOUT.wheelRate[0], LAYOUT.wheelRate[1], { font: FONTS.roman, size: 16, track: 0.14 });
        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Bayes' rule" steps={steps} />;
}
