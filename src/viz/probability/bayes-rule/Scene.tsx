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
import { town } from "./model";
import {
  B,
  FONTS,
  SKETCH,
  borderInk,
  constructCircle,
  constructCross,
  constructLine,
  coralCallout,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
  writeScript,
} from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. Every figure module draws against these. */
export const LAYOUT = {
  border: [70, 44, 1850, 1016],
  head: [120, 90],                       // Title + Question header
  plan: [140, 170, 1220, 845],           // town slab corners
  grid: { cols: 40, rows: 25, lot: 27 }, // household lots
  lanes: [560, 980],                     // lane lines at these x, y 170 to 845
  planTitle: [680, 152],                 // "A THOUSAND HOUSEHOLDS", small caps
  wheel: { centre: [1470, 255], radius: 92, min: 0.005, max: 0.4 },
  wheelRate: [1470, 376],                // "N in 100", engraved beneath the rim
  sieve: [1400, 455, 1790, 605],         // the tilted riddle's span
  hold: { at: [1595, 530], r: 125, rate: 0.25 }, // a full shake ≈ 4 s
  cart: [1440, 685, 1770, 885],          // iron cart body and wheels
  tally: [1395, 908, 1800, 978],         // planked tally board inside SAFE
  inset: [140, 870, 690, 972],           // the last step's small plan
  legend: [735, 862, 620, 125],          // KaTeX equations in open clearing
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
    let illLotCoords: [number, number][] = [];
    const rebuild = () => {
      ink = new B.Ink();
      borderInk(ink, [LAYOUT.border[0], LAYOUT.border[1], LAYOUT.border[2], LAYOUT.border[3]]);
      const state = START[host.step].town;
      const prev = state === "fresh" ? dial.value : 0.01;
      drawTown(ink, state, prev, {
        plan: LAYOUT.plan, grid: LAYOUT.grid, lanes: LAYOUT.lanes,
      });
      illLotCoords = [];
      if (state !== "cart") {
        const t = town(prev);
        for (let i = 0; i < t.n; i++) {
          if (t.lots[i]) {
            illLotCoords.push([
              LAYOUT.plan[0] + (i % LAYOUT.grid.cols) * LAYOUT.grid.lot,
              LAYOUT.plan[1] + Math.floor(i / LAYOUT.grid.cols) * LAYOUT.grid.lot,
            ]);
          }
        }
      }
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
      const tot = seen.cartIll + seen.cartWell;
      const notes: string[] = [];
      if (step === 5 && seen.secondIll + seen.secondWell > 0) {
        notes.push(`Second test narrows ${seen.secondIll + seen.secondWell} double-positives to ${seen.secondIll} ill (${Math.round((seen.secondIll / (seen.secondIll + seen.secondWell)) * 100)}%).`);
      } else if (tot > 0) {
        notes.push(`In the cart: ${seen.cartIll} ill of ${tot} positives (${Math.round((seen.cartIll / tot) * 100)}%).`);
      }
      host.report({
        met: checkMet({
          step,
          controls: { wheel: dial.value },
          settled: !hold.dragging && dial.value === dial.target,
          seen,
        }),
        notes,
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

    host.legend(LAYOUT.legend);
    host.ready();
    return {
      build() { rebuild(); },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;

        // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
        titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], "BAYES'", { size: 28, track: 0.12 });

        // Ill-lot base-rate highlight blocks under the 40×25 grid
        if (illLotCoords.length > 0) {
          const lot = LAYOUT.grid.lot;
          ctx.save();
          ctx.globalCompositeOperation = "multiply";
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = SKETCH.ochre;
          for (const [lx, ly] of illLotCoords) {
            ctx.fillRect(lx + 4, ly + 3, lot, lot);
          }
          ctx.restore();
        }

        // Off-register chalky blocks under the iron cart and tally board
        offsetBlock(
          ctx,
          [
            [LAYOUT.cart[0], LAYOUT.cart[1]],
            [LAYOUT.cart[2], LAYOUT.cart[1]],
            [LAYOUT.cart[2], LAYOUT.cart[3] - 45],
            [LAYOUT.cart[0], LAYOUT.cart[3] - 45],
          ],
          SKETCH.ochre,
          { dx: 6, dy: 5, alpha: 0.24, seed: 5 },
        );
        offsetBlock(
          ctx,
          [
            [LAYOUT.tally[0], LAYOUT.tally[1]],
            [LAYOUT.tally[2], LAYOUT.tally[1]],
            [LAYOUT.tally[2], LAYOUT.tally[3]],
            [LAYOUT.tally[0], LAYOUT.tally[3]],
          ],
          SKETCH.mustard,
          { dx: 5, dy: 4, alpha: 0.34, seed: 7 },
        );

        // ---- Layer 2: Light construction graphite (#a8998a, overshooting guides)
        const [px0, py0, px1, py1] = LAYOUT.plan;
        constructLine(ctx, [px0, py0], [px1, py0], { overshoot: 12, alpha: 0.45 });
        constructLine(ctx, [px0, py1], [px1, py1], { overshoot: 12, alpha: 0.45 });
        constructLine(ctx, [px0, py0], [px0, py1], { overshoot: 12, alpha: 0.45 });
        constructLine(ctx, [px1, py0], [px1, py1], { overshoot: 12, alpha: 0.45 });
        for (const lx of LAYOUT.lanes) {
          constructLine(ctx, [lx, py0], [lx, py1], { overshoot: 8, dashed: true, alpha: 0.42 });
        }
        const [wcx, wcy] = LAYOUT.wheel.centre;
        constructCircle(ctx, wcx, wcy, LAYOUT.wheel.radius + 14, { dashed: true, alpha: 0.45 });
        constructLine(ctx, [wcx - 115, wcy], [wcx + 115, wcy], { overshoot: 4, alpha: 0.45 });
        constructLine(ctx, [wcx, wcy - 115], [wcx, wcy + 115], { overshoot: 4, alpha: 0.45 });
        constructCross(ctx, wcx, wcy, { size: 10 });

        // ---- Layer 3: Plotted dark graphite & lettering
        ink.draw(ctx, Infinity); // border and town — the world stands still
        const wob = hold.dragging ? Math.sin(rock * Math.PI * 2) * 3 : 0;
        sieveInk.draw(ctx, Infinity, { dx: wob }); // the riddle rocks while the hold is down
        if (cartInk) cartInk.draw(ctx, Infinity); // the cart stands still, world-cut
        tallyInk.draw(ctx, Infinity); // the plank stands still — cut once at mount, never recut
        if (host.step === 5) insetInk.draw(ctx, Infinity); // the last step's small plan, whole on arrival
        engraveText(ctx, "BAYES' RULE", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 28, weight: 600, track: 0.12, align: "left" });
        engraveText(ctx, "How should a piece of evidence change what you believe?", LAYOUT.head[0], LAYOUT.head[1] + 26, { font: FONTS.roman, size: 18, italic: true, weight: 400, align: "left" });
        engraveText(ctx, "A THOUSAND HOUSEHOLDS", LAYOUT.planTitle[0], LAYOUT.planTitle[1], { font: FONTS.roman, size: 18, track: 0.14 });
        const lines = tallyLines(host.step, seen); // the board's words — engraved, never cut
        const boardMidY = Math.round((LAYOUT.tally[1] + LAYOUT.tally[3]) / 2) + 6;
        if (lines.length === 0) {
          const illCount = Math.round(rateFor(host.step, dial.value) * 1000);
          engraveText(ctx, `town: ${illCount} ill · ${1000 - illCount} well · cart 0`, boardX, boardMidY, { font: FONTS.roman, size: 15, weight: 500, track: 0.04 });
        } else if (lines.length === 1) {
          engraveText(ctx, lines[0], boardX, boardMidY, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        } else if (lines.length === 2) {
          engraveText(ctx, lines[0], boardX, LAYOUT.tally[1] + 30, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
          writeScript(ctx, lines[1], boardX, LAYOUT.tally[1] + 56, { size: 15 }); // the tail is written in script
        }
        const [hx, hy] = dial.position();
        const u = (dial.value - LAYOUT.wheel.min) / (LAYOUT.wheel.max - LAYOUT.wheel.min);
        drawWheel(ctx, u * Math.PI * 2, [hx, hy], LAYOUT.wheel);
        engraveText(ctx, `${Math.round(dial.value * 100)} in 100`, LAYOUT.wheelRate[0], LAYOUT.wheelRate[1], { font: FONTS.roman, size: 16, track: 0.14 });

        // ---- Layer 4: Coral explaining callout & tactile handles
        const tot = seen.cartIll + seen.cartWell;
        const pctPrev = Math.round(rateFor(host.step, dial.value) * 100);
        const calloutLines =
          tot > 0
            ? seen.cartIll < seen.cartWell
              ? [
                  "False alarms outnumber ill",
                  `${seen.cartIll} ill vs ${seen.cartWell} well (${Math.round((seen.cartIll / tot) * 100)}%)`,
                ]
              : [
                  "True positives lead",
                  `${seen.cartIll} ill vs ${seen.cartWell} well (${Math.round((seen.cartIll / tot) * 100)}%)`,
                ]
            : ["Base rate sets the cart", `Prevalence ${pctPrev}% in 1,000`];
        coralCallout(ctx, [LAYOUT.cart[0] + 4, LAYOUT.cart[1] + 55], [1238, 680], calloutLines, {
          size: 14,
          curve: -12,
        });

        sketchHandle(ctx, hx, hy, { active: dial.dragging, r: 10.5 });
        sketchHandle(ctx, LAYOUT.hold.at[0], LAYOUT.hold.at[1], { active: hold.dragging, r: 12 });

        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Bayes' rule" steps={steps} />;
}
