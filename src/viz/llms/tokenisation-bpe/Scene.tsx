"use client";

/**
 * Tokenisation with BPE — the ligature case.
 *
 * A typesetter's composing bench: one galley strip carrying the corpus as loose
 * single sorts, a count bar above it, a casting furnace with a raised ladle that
 * fuses the most frequent adjacent pair into a wider ligature sort, a pair ledger
 * counting every adjacent pair with tally strokes, a merge crank (notches 0 to 16)
 * with a return lever beside it, and three brass sample pegs.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createPathHandle } from "@/viz/plate/controls/index.js";
import { B, borderInk, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
import { checkMet, START, type CheckInputs } from "./checks";
import { MAX_MERGES, pairCounts, SAMPLE_TEXTS, trainBpe, type BpeTrace, type SampleId } from "./model";
import { drawGalley, drawGalleyLetters, layoutGalley, type GalleyRect, type SortBox } from "./draw-galley";
import { drawCountBar, drawCountBarLabel, type CountBarMetrics, type CountBarRect } from "./draw-count-bar";
import { drawFurnace, drawFurnaceLabel, type FurnaceSpec } from "./draw-furnace";
import {
  drawLedger,
  drawLedgerText,
  layoutLedgerRows,
  statusAnnouncement,
  type LedgerRect,
  type LedgerRow,
} from "./draw-ledger";
import { crankPoint, drawCrankFrame, drawCrankLive, type CrankSpec } from "./draw-crank";
import { drawPegLabels, drawPegs, SAMPLE_PEGS } from "./draw-pegs";

/** Frozen 1920 × 1080 world coordinates for every figure on the composing bench. */
export const LAYOUT = {
  border: [70, 44, 1850, 1016] as readonly [number, number, number, number],
  head: [120, 84] as readonly [number, number],
  countBar: { x0: 140, x1: 1780, y: 214, height: 22 } satisfies CountBarRect,
  galley: { x0: 140, x1: 1780, y: 300, height: 64 } satisfies GalleyRect,
  ledger: [140, 520, 900, 855] as LedgerRect,
  legend: [140, 872, 760, 108] as readonly [number, number, number, number],
  crank: {
    pivot: [1280, 695],
    radius: 136,
    startAngle: Math.PI * 0.85,
    endAngle: Math.PI * 1.48,
    returnAt: [1030, 720],
  } satisfies CrankSpec,
  furnace: { cx: 1555, cy: 690 } satisfies FurnaceSpec,
  captionBox: [140, 988, 1640, 44] as readonly [number, number, number, number],
} as const;

const CRANK_LABEL = "merge crank, pull upward from 0 to 16 merges";
const PEGS_LABEL = "sample pegs, choose which line of text sits on the galley";
const RETURN_LABEL = "return lever, reset the galley to loose letters";

function toMerges(p: number): number {
  return Math.max(0, Math.min(MAX_MERGES, Math.round(p * MAX_MERGES)));
}

export default function TokenisationBpeScene() {
  const lesson = useMemo(() => findLesson("tokenisation-bpe"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      // Precompute exact BPE traces once for all three sample lines.
      const traces: Record<SampleId, BpeTrace> = {
        observatory: trainBpe(SAMPLE_TEXTS.observatory, MAX_MERGES),
        neural: trainBpe(SAMPLE_TEXTS.neural, MAX_MERGES),
        numbers: trainBpe(SAMPLE_TEXTS.numbers, MAX_MERGES),
      };

      const seen: CheckInputs["seen"] = { touched: false, maxMerges: 0 };
      let currentSample: SampleId = "observatory";
      let currentMerges = 0;
      let returnPressed = false;
      let suppressedInteraction = false;

      // 1. Merge crank: notched quadrant path handle (0..16), Space pulls one merge.
      const crank = createPathHandle(host.sheet, {
        path: (p: number) => crankPoint(p, LAYOUT.crank),
        label: CRANK_LABEL,
        snaps: MAX_MERGES + 1,
        init: 0,
        grab: 64,
        play: false,
        draw: false,
        valueText: (p: number) => {
          const m = toMerges(p);
          const trace = traces[currentSample];
          const eff = Math.min(m, trace.merges.length);
          const toks = trace.tokensAt(eff);
          return `${eff} ${eff === 1 ? "merge" : "merges"} cast, ${toks.length} sorts`;
        },
      });

      const onCrankSpace = (event: Event) => {
        const e = event as KeyboardEvent;
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        const next = Math.min(MAX_MERGES, toMerges(crank.target) + 1);
        seen.touched = true;
        crank.set(next / MAX_MERGES, false);
      };
      crank.proxy.addEventListener("keydown", onCrankSpace);

      // 2. Sample pegs: three brass pegs hanging the sample lines.
      const pegs = createChoice(host.sheet, {
        options: SAMPLE_PEGS.map((p) => ({ id: p.id, label: p.label, at: [p.at[0], p.at[1]] })),
        label: PEGS_LABEL,
        init: "observatory",
        grab: 58,
        draw: false,
      });

      // 3. Return lever: resets the galley to loose letters (0 merges).
      const returnProxy = document.createElement("div");
      returnProxy.className = "plate-control";
      returnProxy.setAttribute("role", "button");
      returnProxy.setAttribute("tabindex", "0");
      returnProxy.setAttribute("aria-label", RETURN_LABEL);
      returnProxy.style.position = "absolute";
      returnProxy.style.width = "44px";
      returnProxy.style.height = "44px";
      returnProxy.style.margin = "-22px 0 0 -22px";
      returnProxy.style.pointerEvents = "none";

      const placeReturn = () => {
        const { ox, oy, scale } = host.sheet.layout;
        const [rx, ry] = LAYOUT.crank.returnAt;
        returnProxy.style.left = `${ox + rx * scale}px`;
        returnProxy.style.top = `${oy + ry * scale}px`;
      };
      placeReturn();

      const triggerReturn = () => {
        seen.touched = true;
        returnPressed = true;
        crank.set(0, false);
        host.sheet.invalidate();
      };

      const onReturnKey = (event: Event) => {
        const e = event as KeyboardEvent;
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        triggerReturn();
        returnPressed = false;
        feed();
      };
      returnProxy.addEventListener("keydown", onReturnKey);

      const returnControl = {
        proxy: returnProxy,
        place: placeReturn,
        grab: 48,
        get value() {
          return 0;
        },
        get target() {
          return 0;
        },
        get dragging() {
          return returnPressed;
        },
        hit(wx: number, wy: number) {
          const [rx, ry] = LAYOUT.crank.returnAt;
          return Math.hypot(wx - rx, wy - ry);
        },
        press() {
          triggerReturn();
        },
        move() {
          /* latch button does not drag */
        },
        release() {
          returnPressed = false;
          feed();
          host.sheet.invalidate();
        },
        set() {
          /* stateless latch */
        },
        onChange() {
          return () => {};
        },
        draw() {
          /* drawn by drawCrankLive */
        },
        dispose() {
          returnProxy.removeEventListener("keydown", onReturnKey);
        },
      };

      // Tab order matches the spec: crank → sample pegs → return lever.
      host.controls.add(crank);
      host.controls.add(pegs);
      host.controls.add(returnControl);

      // Static ink: border, casting furnace + ladle, crank quadrant, return bracket.
      let staticInk: B.Ink | null = null;
      const buildStatic = () => {
        staticInk = new B.Ink();
        borderInk(staticInk, [LAYOUT.border[0], LAYOUT.border[1], LAYOUT.border[2], LAYOUT.border[3]]);
        drawFurnace(staticInk, LAYOUT.furnace);
        drawCrankFrame(staticInk, LAYOUT.crank);
        staticInk.build();
      };
      buildStatic();

      // Dynamic ink + wash: rebuilt only when (sample, merges) changes.
      let dynamicInk: B.Ink | null = null;
      let dynamicWash: Wash | null = null;
      let cachedBoxes: SortBox[] = [];
      let cachedBar: CountBarMetrics = { fillX: LAYOUT.countBar.x1, ratio: 1, label: "42 sorts" };
      let cachedRows: LedgerRow[] = [];
      let cutKey = "";

      const rebuildDynamic = () => {
        const trace = traces[currentSample];
        const eff = Math.min(currentMerges, trace.merges.length);
        const key = `${currentSample}|${eff}`;
        if (key === cutKey && dynamicInk) return;
        cutKey = key;

        const rawLen = SAMPLE_TEXTS[currentSample].length;
        const tokens = trace.tokensAt(eff);
        const pairs = pairCounts(tokens);

        cachedBoxes = layoutGalley(tokens, rawLen, LAYOUT.galley);
        cachedRows = layoutLedgerRows(pairs, LAYOUT.ledger);

        const ink = new B.Ink();
        const wash = new Wash();
        drawGalley(ink, wash, cachedBoxes, LAYOUT.galley);
        cachedBar = drawCountBar(ink, wash, tokens.length, rawLen, LAYOUT.countBar);
        drawLedger(ink, wash, cachedRows, LAYOUT.ledger);
        drawPegs(ink, wash, currentSample, SAMPLE_PEGS);
        ink.build();

        dynamicInk = ink;
        dynamicWash = wash;
        host.sheet.invalidate();
      };

      // Screen-reader live region mirroring the bench state.
      const live = document.createElement("div");
      live.className = "sr-only plate-status";
      live.setAttribute("aria-live", "polite");
      host.overlay.appendChild(live);
      let lastSpoken = "";

      const announce = () => {
        const trace = traces[currentSample];
        const eff = Math.min(currentMerges, trace.merges.length);
        const tokens = trace.tokensAt(eff);
        const top = pairCounts(tokens)[0] ?? null;
        const text = statusAnnouncement(eff, tokens.length, top);
        if (text === lastSpoken) return;
        lastSpoken = text;
        live.textContent = text;
        host.describe(text);
      };

      const feed = () => {
        const m = toMerges(crank.value);
        currentMerges = m;
        if (m > seen.maxMerges) seen.maxMerges = m;
        rebuildDynamic();
        const settled = !crank.dragging && !returnPressed && crank.value === crank.target;
        host.report({
          met: checkMet({
            step: host.step,
            controls: { merges: m, sample: currentSample },
            settled,
            seen,
          }),
          notes: [],
        });
        announce();
      };

      host.onStep((step) => {
        const start = START[step] ?? START[0];
        suppressedInteraction = true;
        seen.touched = false;
        seen.maxMerges = 0;
        currentSample = start.sample;
        currentMerges = start.merges;
        pegs.set(start.sample);
        crank.set(start.merges / MAX_MERGES, true);
        suppressedInteraction = false;
        cutKey = "";
        rebuildDynamic();
        feed();
      });

      crank.onChange(() => {
        if (!suppressedInteraction) {
          const m = toMerges(crank.value);
          if (m !== currentMerges || crank.dragging) seen.touched = true;
        }
        feed();
      });

      pegs.onChange((id: string) => {
        const next = id as SampleId;
        if (!suppressedInteraction && next !== currentSample) {
          seen.touched = true;
          currentSample = next;
          // Re-laying a new sample text starts cleanly from loose letters.
          crank.set(0, true);
          cutKey = "";
          feed();
        }
      });

      let wasRest = true;
      const offFrame = host.sheet.onFrame(() => {
        const atRest = !crank.dragging && !returnPressed && crank.value === crank.target;
        if (atRest !== wasRest) {
          wasRest = atRest;
          feed();
        }
        return false;
      });

      host.legend(LAYOUT.legend);
      host.ready();

      return {
        build() {
          buildStatic();
          cutKey = "";
          rebuildDynamic();
        },
        draw(ctx: CanvasRenderingContext2D) {
          if (!staticInk || !dynamicInk) return false;

          // Hand-coloured washes go beneath the ink.
          dynamicWash?.draw(ctx, Infinity);
          staticInk.draw(ctx, Infinity);
          dynamicInk.draw(ctx, Infinity);

          // Engraved lettering on canvas.
          engraveText(ctx, "TOKENISATION WITH BPE", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 26,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          engraveText(ctx, "What does a language model actually read?", LAYOUT.head[0], LAYOUT.head[1] + 24, {
            font: FONTS.roman,
            size: 17,
            italic: true,
            weight: 400,
            align: "left",
          });

          const rawLen = SAMPLE_TEXTS[currentSample].length;
          const trace = traces[currentSample];
          const eff = Math.min(currentMerges, trace.merges.length);
          const lastMerge = eff > 0 ? trace.merges[eff - 1] : null;

          drawCountBarLabel(ctx, cachedBar, rawLen, LAYOUT.countBar);
          drawGalleyLetters(ctx, cachedBoxes);
          drawLedgerText(ctx, cachedRows, LAYOUT.ledger);
          drawFurnaceLabel(ctx, LAYOUT.furnace, lastMerge, eff);
          drawPegLabels(ctx, currentSample, SAMPLE_PEGS);
          drawCrankLive(ctx, crank.value, currentMerges, returnPressed, LAYOUT.crank);

          return false;
        },
        dispose() {
          offFrame();
          crank.proxy.removeEventListener("keydown", onCrankSpace);
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Tokenisation with BPE" steps={steps} />;
}
