"use client";

/**
 * SimulatedAnnealingScene — the frame, not the pictures: a frozen smithy layout over the
 * 1920 × 1080 sheet, the design's three controls wired into one state (furnace dial = T₀,
 * drip wheel = the cooling schedule running or stopped, hammer = one hand-proposed strike),
 * the every-arrival START contract, and the settled poll. The rail, billet, trail, furnace,
 * drip wheel, scale, chips tray and quench card are drawn by the cards after this one.
 * Never reads host.pull — the bench's own controls carry the reader's hand.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial, createHold } from "@/viz/plate/controls/index.js";
import { START, checkMet, type Seen } from "./checks";
import { SA_COOLING, SA_SEED, SA_STEPS, runAnnealingDetailed, type DetailedAnnealingTrace } from "./model";
import { buildRailInk } from "./draw-rail";
import { buildTrailInk, type TrailRender } from "./draw-trail";
import { buildBillet, type BilletRender } from "./draw-billet";
import { buildFurnaceAndHammer, type FurnaceDrawResult } from "./draw-furnace";
import { buildDripWheel, type DripWheelRender } from "./draw-drip";
import { buildAcceptanceScale, type ScaleDrawResult } from "./draw-scale";
import { buildQuenchCard } from "./draw-quench";
import { B, borderInk, engraveText, writeScript, FONTS } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. O49–O55 draw against these (extend here if a
 *  figure needs more). */
export const LAYOUT = {
  border: [70, 44, 1850, 1016] as readonly [number, number, number, number],
  head: [120, 84] as readonly [number, number],
  rail: [160, 560, 1760, 780] as readonly [number, number, number, number],
  furnace: [260, 300, 68] as readonly [number, number, number],           // dial centre & radius
  scale: [1000, 260, 120] as readonly [number, number, number],           // brass scale centre & radius
  chipsTray: [910, 360, 1090, 412] as readonly [number, number, number, number],
  drip: [1500, 300, 68] as readonly [number, number, number],             // drip wheel centre & radius
  hammer: [610, 310, 50] as readonly [number, number, number],            // hammer press area centre & radius
  quench: [1480, 820, 1790, 972] as readonly [number, number, number, number],
  captionBox: [160, 990, 880, 32] as readonly [number, number, number, number],
  legend: [160, 835, 520, 128] as readonly [number, number, number, number],
} as const;

/** The model space is x ∈ [−3.0, 3.0] mapped onto the rail's span [160, 1760]; energy
 *  e ∈ [0.1, 2.8] maps onto y [760, 560] (lower energy sits deeper in the groove). */
export const railX = (x: number): number => 160 + ((x + 3.0) / 6.0) * 1600;
export const railY = (e: number): number => 760 - ((e - 0.1) / 2.7) * 200;

const freshSeen = (): Seen => ({ hammered: false, heated: false, dripped: false });

/** One strike of the schedule every this many seconds — 120 steps take roughly 7.2 s. */
const DRIP_PERIOD = 0.06;

export default function SimulatedAnnealingScene() {
  const lesson = useMemo(() => findLesson("simulated-annealing"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage keys its mount effect on
  // the mount's identity, and a remount would lose the reader's place mid-story.
  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let ink: B.Ink | null = null;
    let rail: ReturnType<typeof buildRailInk> | null = null;
    let billet: BilletRender | null = null;
    let trail: TrailRender | null = null;
    let furnaceRender: FurnaceDrawResult | null = null;
    let furnaceSig = "";
    let dripRender: DripWheelRender | null = null;
    let dripSig = "";
    let scaleRender: ScaleDrawResult | null = null;
    let scaleRefused = 0;
    let quench: ReturnType<typeof buildQuenchCard> | null = null;
    let redrawSig = "";
    let seen = freshSeen();
    let tStart = START[0].tStart;
    let strikes = 0;
    // auto guards the programmatic writes (the registration feed and every arrival) so they
    // never raise a seen flag — only the reader's hand counts.
    let auto = true;
    let settled = true;

    // The whole run at the current heat: only the dial changes it, so it is cached and
    // recomputed when T₀ moves; strikes merely indexes into its proposals.
    let trace: DetailedAnnealingTrace = runAnnealingDetailed(SA_STEPS, tStart, SA_COOLING, SA_SEED);

    const furnace = createDial(host.sheet, {
      centre: [LAYOUT.furnace[0], LAYOUT.furnace[1]],
      radius: LAYOUT.furnace[2],
      min: 0.1,
      max: 1.6,
      from: (-3 * Math.PI) / 4,
      to: (3 * Math.PI) / 4,
      label: "furnace heat dial",
      valueText: (v: number) => `starting heat ${v.toFixed(2)}`,
      init: START[0].tStart,
      draw: false, // the furnace is drawn by the frame cards
    });
    const drip = createChoice(host.sheet, {
      label: "cooling drip wheel",
      options: [
        { id: "stopped", label: "drip stopped", at: [1460, 300] },
        { id: "running", label: "drip running", at: [1540, 300] },
      ],
      init: "stopped",
      grab: 68,
      draw: false, // the drip wheel is drawn by the frame cards
    });
    // rate 5 / decay 8: one press climbs past the strike threshold in about a fifth of a
    // second and springs back below it in about an eighth, so every new press counts once.
    const hammer = createHold(host.sheet, {
      at: [LAYOUT.hammer[0], LAYOUT.hammer[1]],
      r: LAYOUT.hammer[2],
      rate: 5,
      decay: 8,
      label: "strike hammer",
      valueText: (v: number) => (v > 0.5 ? "hammer striking" : "hammer ready"),
      draw: false, // the hammer is drawn by the frame cards
    });

    const dripRunning = () => drip.value === "running";

    // Refused climbs so far — the tray's chips and the readout under the scale share this count.
    const refusedCount = () => trace.proposals.slice(0, strikes).filter((p) => !p.accepted).length;

    // The time accumulated toward the next strike while the wheel runs.
    let acc = 0;

    const describeNow = () => {
      const taken = trace.proposals.slice(0, strikes).filter((p) => p.accepted && p.dE > 0).length;
      const refused = trace.proposals.slice(0, strikes).filter((p) => !p.accepted).length;
      const where = trace.xs[strikes] < 0 ? "shallow left hollow" : "deep right hollow";
      host.describe(`heat ${tStart.toFixed(2)}: ${taken} vaults taken, ${refused} refused; billet in the ${where}`);
    };

    const feed = () => {
      host.report({
        met: checkMet({ step: host.step, controls: { tStart, strikes, dripRunning: dripRunning() }, settled, seen }),
        notes: [],
      });
      describeNow();
    };

    // The watchers: read the hand's value off the control, write the shared state, and feed.
    // A new heat restarts the trail — strikes back to zero and the wheel stopped — because
    // the schedule belongs to one heat. Only the reader's hand raises a seen flag.
    const watchFurnace = (v: number) => {
      if (!auto) {
        tStart = v;
        seen.heated = true;
        strikes = 0;
        acc = 0;
        trace = runAnnealingDetailed(SA_STEPS, tStart, SA_COOLING, SA_SEED);
        if (dripRunning()) drip.set("stopped");
      }
      feed();
    };
    const watchDrip = (id: string) => {
      acc = 0;
      if (!auto && id === "running") seen.dripped = true;
      feed();
    };
    // The rising edge of the hold is one strike: the registration feed (0) and the
    // spring-back after release never cross it, and every new press counts once.
    let prevHammer = 0;
    const watchHammer = (v: number) => {
      const rising = prevHammer < 0.9 && v >= 0.9;
      prevHammer = v;
      if (!rising || strikes >= SA_STEPS) return;
      strikes += 1;
      seen.hammered = true;
      describeNow();
      host.sheet.invalidate();
      feed();
    };

    // Tab order is the overlay's DOM order, and the design names it: dial → drip wheel → hammer.
    host.controls.add(furnace); furnace.onChange(watchFurnace);
    host.controls.add(drip); drip.onChange(watchDrip);
    host.controls.add(hammer); hammer.onChange(watchHammer);

    // Every arrival resets the flags before any write, so an arrival never counts as a hand,
    // and writes START into every view of the state: the dial at its heat, the wheel stopped,
    // the trail back to the shallow hollow. A deep link to any step lands on the design's numbers.
    host.onStep((step) => {
      const start = START[step] ?? START[0];
      seen = freshSeen();
      auto = true;
      tStart = start.tStart;
      strikes = 0;
      acc = 0;
      trace = runAnnealingDetailed(SA_STEPS, tStart, SA_COOLING, SA_SEED);
      furnace.set(start.tStart, true);
      drip.set("stopped");
      auto = false;
      describeNow();
      host.sheet.invalidate();
      feed();
    });

    // Settled: no hand is on the dial or the hammer and the dial's spring sits on its target.
    // Springs snap silently below 1e-4 with no emit, so the poll reads value and target
    // directly each frame; returning false keeps the poll itself from holding the loop awake
    // — every state change invalidates, which wakes the loop anyway.
    const atRest = (h: { value: number; target: number; dragging: boolean }) =>
      !h.dragging && Math.abs(h.value - h.target) < 1e-9;
    host.sheet.onFrame(() => {
      const s = atRest(furnace) && !hammer.dragging;
      if (s !== settled) { settled = s; feed(); }
      return false;
    });

    // Focus-leave stops gestures: the hold cancels itself on its own blur; a running schedule
    // must not keep ticking while the reader is away.
    host.scope.on(window, "blur", () => {
      if (dripRunning()) drip.set("stopped");
    });

    // Cut inside the mount: createSheet runs its build before the mount lands, so a scene
    // that waits for build() draws nothing until an orientation flip. The border is static
    // across everything — cut once with it, never per frame.
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, [...LAYOUT.border]);
      ink.instant("main");
      ink.build();
      // The static cooling rail rides in its own ink (built once per layout, like the border);
      // its groove equals energy(x) exactly at every drawn point.
      rail = buildRailInk(railX, railY, LAYOUT.rail[3]);
      rail.ink.build();
      // The quench card is static — cut once with the border and the rail, never per frame.
      quench = buildQuenchCard(LAYOUT.quench);
      quench.ink.build();
    };
    cut();
    host.legend(LAYOUT.legend);
    host.ready();
    return {
      build() { cut(); },
      draw(ctx: CanvasRenderingContext2D, t: number, L: unknown, dt = 0.016) {
        if (!ink) return false;
        // The cooling schedule ticks while the drip wheel runs: one strike every DRIP_PERIOD
        // seconds (roughly 7.2 s for the whole 120-step schedule); under reduced motion the
        // schedule lands at once. When the last strike lands, the wheel stops and the report
        // settles.
        if (dripRunning()) {
          if (host.reduced) {
            strikes = SA_STEPS;
            acc = 0;
            auto = true;
            drip.set("stopped");
            auto = false;
            describeNow();
            feed();
            return false;
          }
          acc += dt;
          let advanced = false;
          while (acc >= DRIP_PERIOD && strikes < SA_STEPS) {
            acc -= DRIP_PERIOD;
            strikes += 1;
            advanced = true;
          }
          if (advanced) {
            host.sheet.invalidate();
            feed();
          }
          if (strikes >= SA_STEPS) {
            // The schedule ends: the wheel stops and the report settles.
            auto = true;
            drip.set("stopped");
            auto = false;
            feed();
            return false;
          }
        }
        ink.draw(ctx, Infinity);
        rail?.ink.draw(ctx, Infinity);
        // The furnace (its brick body, coal-glow wash, brass T₀ dial and pointer) and the smith's
        // hammer are rebuilt whenever T₀ moves or the press changes — both already invalidate, and
        // the hold's own frame keeps the loop awake while its value climbs or springs back.
        const fsig = `${tStart}|${hammer.value}`;
        if (fsig !== furnaceSig) {
          furnaceSig = fsig;
          furnaceRender = buildFurnaceAndHammer(LAYOUT.furnace, LAYOUT.hammer, tStart, hammer.value);
          furnaceRender.ink.build();
        }
        furnaceRender?.wash.draw(ctx, Infinity);
        furnaceRender?.ink.draw(ctx, Infinity);
        // The drip wheel turns one notch per strike and shows its falling drop only while the
        // schedule runs — rebuilt when strikes or the wheel's own choice move (both invalidate).
        const dsig = `${strikes}|${dripRunning()}`;
        if (dsig !== dripSig) {
          dripSig = dsig;
          dripRender = buildDripWheel(LAYOUT.drip, strikes, dripRunning());
          dripRender.ink.build();
        }
        dripRender?.wash.draw(ctx, Infinity);
        dripRender?.ink.draw(ctx, Infinity);
        scaleRender?.wash.draw(ctx, Infinity);
        scaleRender?.ink.draw(ctx, Infinity);
        quench?.wash.draw(ctx, Infinity);
        quench?.ink.draw(ctx, Infinity);
        // The scored trail and the billet ride the current strike: both rebuilt whenever tStart
        // or strikes move (both already invalidate), the trail under the billet on the iron.
        const sig = `${tStart}|${strikes}`;
        if (sig !== redrawSig) {
          redrawSig = sig;
          trail = buildTrailInk(trace.proposals, strikes, railX, railY);
          trail.ink.build();
          billet = buildBillet(trace.xs[strikes], trace.temps[strikes], railX, railY);
          // The scale shows the latest proposal's exact Metropolis probability — at strike 0
          // there is none yet — and the tray collects every refused climb so far.
          const last = strikes > 0 ? trace.proposals[strikes - 1] : null;
          scaleRefused = refusedCount();
          scaleRender = buildAcceptanceScale(LAYOUT.scale, LAYOUT.chipsTray, last?.dE ?? null, trace.temps[strikes], scaleRefused);
          scaleRender.ink.build();
        }
        trail?.ink.draw(ctx, Infinity);
        billet?.wash.draw(ctx, Infinity);
        billet?.ink.draw(ctx, Infinity);
        engraveText(ctx, "SIMULATED ANNEALING", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 26, weight: 600, track: 0.12, align: "left" });
        engraveText(ctx, "Why accept a step that makes things worse?", LAYOUT.head[0], LAYOUT.head[1] + 24, { font: FONTS.roman, size: 17, italic: true, weight: 400, align: "left" });
        // Plain words: the furnace's name above it, the dial's two ends engraved at the arc
        // points, and the hammer's word below its press area.
        engraveText(ctx, "Furnace T₀", LAYOUT.furnace[0], 210, { font: FONTS.roman, size: 15 });
        const fr = LAYOUT.furnace[2] + 18;
        engraveText(ctx, "0.1", LAYOUT.furnace[0] + fr * Math.cos((-3 * Math.PI) / 4), LAYOUT.furnace[1] + fr * Math.sin((-3 * Math.PI) / 4), { font: FONTS.roman, size: 12 });
        engraveText(ctx, "1.6", LAYOUT.furnace[0] + fr * Math.cos((3 * Math.PI) / 4), LAYOUT.furnace[1] + fr * Math.sin((3 * Math.PI) / 4), { font: FONTS.roman, size: 12 });
        engraveText(ctx, "Strike hammer", LAYOUT.hammer[0], 384, { font: FONTS.roman, size: 15 });
        // Plain words over and under the drip wheel: its cooling ratio, then the wheel's state
        // and the schedule's current heat beneath it.
        engraveText(ctx, `Cooling drip · r = ${SA_COOLING}`, LAYOUT.drip[0], 210, { font: FONTS.roman, size: 15 });
        engraveText(ctx, dripRunning() ? "Running" : "Stopped", LAYOUT.drip[0], 396, { font: FONTS.roman, size: 15 });
        engraveText(ctx, `Heat T = ${trace.temps[strikes].toFixed(2)}`, LAYOUT.drip[0], 416, { font: FONTS.roman, size: 13 });
        // Plain words for the scale and its tray: the name above, the latest probability and the
        // refusal count below.
        engraveText(ctx, "Acceptance scale", LAYOUT.scale[0], 126, { font: FONTS.roman, size: 15 });
        engraveText(ctx, `P = ${(scaleRender?.prob ?? 0).toFixed(2)} · ${scaleRefused} refused`, (LAYOUT.chipsTray[0] + LAYOUT.chipsTray[2]) / 2, 432, { font: FONTS.roman, size: 13 });
        // The quench card's own caption in the script hand at the card's foot — the slow
        // cooling's opposite, shown, not argued.
        writeScript(ctx, "Quench — cooled too fast", (LAYOUT.quench[0] + LAYOUT.quench[2]) / 2, LAYOUT.quench[3] - 8, { size: 17 });
        // Plain words under the rail's two hollows — the groove reads straight off the section.
        engraveText(ctx, "Shallow hollow", railX(-1.65), 802, { font: FONTS.roman, size: 13 });
        engraveText(ctx, "Deep hollow", railX(1.55), 802, { font: FONTS.roman, size: 13 });
        return dripRunning();
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Simulated annealing" steps={steps} />;
}