"use client";

/**
 * Universal approximation — the slatted gauge.
 *
 * A profile gauge of hinged slats adjusted against a stamped target curve,
 * a hinge ledger on the left, a gap column on the right, and a control rail
 * beneath carrying target stamps, an add-a-hinge crank, and a 200-steps lever.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createPathHandle } from "@/viz/plate/controls/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { B, FONTS, Wash, borderInk, engraveText, writeScript } from "@/viz/plate/engine/index.js";
import { START, checkMet, freshSeen, type SeenState } from "./checks";
import { LAYOUT, MAX_KINKS, pToX, xToP, xToWorld, yToWorld } from "./coords";
import { drawProfile } from "./draw-profile";
import { drawGauge, gaugeWashPolys } from "./draw-gauge";
import { drawRail } from "./draw-rail";
import { drawGaps, largestGapText } from "./draw-gaps";
import { drawLedgerFrame, ledgerRows } from "./draw-ledger";
import {
  bestKink,
  evaluate,
  fitOutputLayer,
  gapsAt,
  maxError,
  targetIds,
  targets,
  trainStep,
  trainSteps,
  type Network,
  type TargetId,
} from "./model";

/** Lightweight button-like control that plugs into PlateStage's K1 registry. */
function createActionControl(
  sheet: PlateHost["sheet"],
  opts: { at: readonly [number, number]; r: number; label: string; keys?: readonly string[]; onTrigger: () => void },
) {
  const { at, r, label, keys = ["Enter", " "], onTrigger } = opts;
  let count = 0;
  let pressed = false;
  const listeners = new Set<(v: number) => void>();

  const proxy = document.createElement("div");
  proxy.className = "plate-control";
  proxy.setAttribute("role", "button");
  proxy.setAttribute("tabindex", "0");
  proxy.setAttribute("aria-label", label);
  proxy.style.position = "absolute";
  proxy.style.width = "44px";
  proxy.style.height = "44px";
  proxy.style.margin = "-22px 0 0 -22px";
  proxy.style.pointerEvents = "none";

  const sync = () => {
    const { ox, oy, scale } = sheet.layout as unknown as { ox: number; oy: number; scale: number };
    proxy.style.left = `${ox + at[0] * scale}px`;
    proxy.style.top = `${oy + at[1] * scale}px`;
  };
  sync();

  const trigger = () => {
    count += 1;
    onTrigger();
    for (const fn of listeners) fn(count);
    sheet.invalidate();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    trigger();
  };
  proxy.addEventListener("keydown", onKeyDown);

  return {
    proxy,
    place: sync,
    grab: r,
    get value() { return count; },
    get target() { return count; },
    get dragging() { return pressed; },
    hit(wx: number, wy: number) { return Math.hypot(wx - at[0], wy - at[1]); },
    press() { pressed = true; trigger(); },
    move() { /* press action */ },
    release() { pressed = false; sheet.invalidate(); },
    set(v: number) { count = v; },
    onChange(fn: (v: number) => void) { listeners.add(fn); return () => listeners.delete(fn); },
    draw() { /* scene draws the crank and lever itself */ },
    dispose() { proxy.removeEventListener("keydown", onKeyDown); },
  };
}

function buildWash(net: Network, target: TargetId): Wash {
  const w = new Wash({ scale: 1 });
  const polys = gaugeWashPolys(net, target);
  if (typeof Path2D !== "undefined" && polys[0]?.length > 2) {
    const path = new Path2D();
    const ring = polys[0];
    path.moveTo(ring[0][0], ring[0][1]);
    for (let i = 1; i < ring.length; i++) path.lineTo(ring[i][0], ring[i][1]);
    path.closePath();
    w.add({
      path,
      polys,
      color: PIGMENT["deep-learning"],
      alpha: 0.24,
      t0: 0,
      dur: 0.01,
      spill: 1.5,
      offset: [1, 1],
    });
  }
  return w;
}

export default function UniversalApproximationScene() {
  const lesson = useMemo(() => findLesson("universal-approximation"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let target: TargetId = START[0].target;
    let kinks: number[] = [...START[0].kinks];
    let net: Network = fitOutputLayer(kinks, targets[target].f);
    let curMaxGap = maxError(net, targets[target].f);
    let crankAngle = -Math.PI / 4;
    let leverPull = 0;
    let trainRemaining = 0;
    let activeKink = -1;
    let suppressDragFlag = false;
    const seen: SeenState = freshSeen();

    // Static outer border & ledger frame (cut once at mount)
    const staticInk = new B.Ink();
    borderInk(staticInk, [...LAYOUT.border]);
    drawLedgerFrame(staticInk);
    staticInk.build();

    let profileInk = new B.Ink();
    let gaugeInk = new B.Ink();
    let gapsInk = new B.Ink();
    let railInk = new B.Ink();
    let wash = buildWash(net, target);

    const rebuildProfile = () => {
      profileInk = new B.Ink();
      drawProfile(profileInk, target);
      profileInk.build();
    };

    const rebuildDynamic = () => {
      const f = targets[target].f;
      net = fitOutputLayer(kinks, f);
      curMaxGap = maxError(net, f);
      gaugeInk = new B.Ink();
      drawGauge(gaugeInk, net, activeKink);
      gaugeInk.build();
      gapsInk = new B.Ink();
      drawGaps(gapsInk, net, target);
      gapsInk.build();
      railInk = new B.Ink();
      drawRail(railInk, { target, crankAngle, leverPull, canAdd: kinks.length < MAX_KINKS });
      railInk.build();
      wash = buildWash(net, target);
      host.sheet.invalidate();
    };

    // Screen-reader live summary of the gauge & gap column
    const live = document.createElement("div");
    live.className = "sr-only plate-ledger";
    live.setAttribute("aria-live", "polite");
    host.overlay.appendChild(live);
    let lastLive = "";
    const announce = () => {
      const n = kinks.length;
      const text = `${n} ${n === 1 ? "hinge" : "hinges"} fitted; largest gap ${curMaxGap.toFixed(2)}`;
      if (text === lastLive) return;
      lastLive = text;
      live.textContent = text;
    };

    // 1. Kink handles (Tab visits active kinks first, one at a time)
    const kinkControls: ReturnType<typeof createPathHandle>[] = [];
    const syncKinkProxies = () => {
      for (let i = 0; i < MAX_KINKS; i++) {
        const ctrl = kinkControls[i];
        const active = i < kinks.length;
        ctrl.proxy.hidden = !active;
        ctrl.proxy.setAttribute("tabindex", active ? "0" : "-1");
        if (active) {
          ctrl.proxy.removeAttribute("aria-hidden");
          ctrl.proxy.setAttribute("aria-label", `hinge ${i + 1} of ${kinks.length}`);
          ctrl.place();
        } else {
          ctrl.proxy.setAttribute("aria-hidden", "true");
        }
      }
    };

    const isSettled = () =>
      trainRemaining === 0 &&
      kinkControls.slice(0, kinks.length).every((c) => !c.dragging && Math.abs(c.value - c.target) < 1e-4);

    const feed = () => {
      host.report({
        met: checkMet({
          step: host.step,
          controls: { target, kinks },
          settled: isSettled(),
          seen,
        }),
        notes: [`${kinks.length} ${kinks.length === 1 ? "hinge" : "hinges"} · max gap ${curMaxGap.toFixed(2)}`],
      });
      announce();
    };

    for (let i = 0; i < MAX_KINKS; i++) {
      const raw = createPathHandle(host.sheet, {
        path: (p: number) => [xToWorld(pToX(p)), LAYOUT.railY],
        label: `hinge ${i + 1}`,
        init: xToP(kinks[i] ?? 0),
        grab: 34,
        play: false,
        draw: false,
        valueText: (p: number) =>
          `hinge ${i + 1} of ${kinks.length} at ${pToX(p).toFixed(1)}; largest gap ${curMaxGap.toFixed(2)}`,
      });
      // Allow grabbing either the rail shoe OR the hinge pin directly on the curve; ignore inactive slots.
      const baseHit = raw.hit.bind(raw);
      raw.hit = (wx: number, wy: number) => {
        if (i >= kinks.length) return Infinity;
        const c = kinks[i];
        const pinDist = Math.hypot(wx - xToWorld(c), wy - yToWorld(evaluate(net, c)));
        return Math.min(baseHit(wx, wy), pinDist);
      };
      const basePress = raw.press.bind(raw);
      raw.press = (wx: number, wy: number) => {
        activeKink = i;
        basePress(wx, wy);
      };
      const baseRelease = raw.release.bind(raw);
      raw.release = () => {
        activeKink = -1;
        baseRelease();
        rebuildDynamic();
        feed();
      };
      raw.onChange((p: number) => {
        if (i >= kinks.length || suppressDragFlag) return;
        const nextX = pToX(p);
        if (Math.abs(nextX - kinks[i]) < 1e-5) return;
        kinks[i] = nextX;
        seen.dragged = true;
        rebuildDynamic();
        syncKinkProxies();
        feed();
      });
      kinkControls.push(raw);
      host.controls.add(raw);
    }

    // 2. Add-a-hinge crank (Tab order: after kinks)
    const crankControl = createActionControl(host.sheet, {
      at: LAYOUT.crank.at,
      r: LAYOUT.crank.r,
      label: "add a hinge where the gap is largest",
      onTrigger: () => {
        if (kinks.length >= MAX_KINKS) return;
        const f = targets[target].f;
        const c = bestKink(gapsAt(net, f), kinks);
        kinks = [...kinks, c];
        seen.cranks += 1;
        crankAngle += Math.PI / 3;
        suppressDragFlag = true;
        kinkControls[kinks.length - 1].set(xToP(c), true);
        suppressDragFlag = false;
        rebuildDynamic();
        syncKinkProxies();
        feed();
      },
    });
    host.controls.add(crankControl);

    // 3. 200-steps lever (Tab order: after crank)
    const leverControl = createActionControl(host.sheet, {
      at: LAYOUT.lever.at,
      r: LAYOUT.lever.r,
      label: "pull the 200-steps lever to fit the kinks",
      keys: ["Enter", " ", "ArrowDown", "ArrowRight"],
      onTrigger: () => {
        const f = targets[target].f;
        seen.maxGapBeforeLever = maxError(net, f);
        seen.leverPulls += 1;
        if (host.reduced) {
          kinks = trainSteps(kinks, f, 200);
          suppressDragFlag = true;
          kinks.forEach((c, idx) => kinkControls[idx]?.set(xToP(c), true));
          suppressDragFlag = false;
          rebuildDynamic();
          seen.maxGapAfterLever = curMaxGap;
          syncKinkProxies();
          feed();
        } else {
          trainRemaining = 200;
          leverPull = 1;
          rebuildDynamic();
          feed();
        }
      },
    });
    host.controls.add(leverControl);

    // 4. Target profile choice (straightedge stamps: Wave, Bump, Step)
    const targetChoice = createChoice(host.sheet, {
      options: targetIds.map((id) => ({
        id,
        label: `stamp the ${targets[id].label.toLowerCase()} curve`,
        at: [...LAYOUT.targets[id]],
      })),
      label: "choose the target curve to stamp",
      init: target,
      grab: 44,
      draw: false,
    });
    targetChoice.onChange((id: TargetId) => {
      if (id === target) return;
      target = id;
      trainRemaining = 0;
      leverPull = 0;
      rebuildProfile();
      rebuildDynamic();
      syncKinkProxies();
      feed();
    });
    host.controls.add(targetChoice);

    // Step changes reset controls immediately to START[step]
    host.onStep((step) => {
      const start = START[step] ?? START[0];
      target = start.target;
      kinks = [...start.kinks];
      trainRemaining = 0;
      leverPull = 0;
      activeKink = -1;
      Object.assign(seen, freshSeen());
      suppressDragFlag = true;
      targetChoice.set(target);
      kinks.forEach((c, idx) => kinkControls[idx]?.set(xToP(c), true));
      suppressDragFlag = false;
      rebuildProfile();
      rebuildDynamic();
      syncKinkProxies();
      feed();
    });

    // Frame loop: animates the 200-step descent (10 steps/frame) and settles rest state
    let wasSettled = true;
    host.sheet.onFrame(() => {
      let busy = false;
      if (trainRemaining > 0) {
        const f = targets[target].f;
        const batch = Math.min(10, trainRemaining);
        for (let i = 0; i < batch; i++) kinks = trainStep(kinks, f);
        trainRemaining -= batch;
        leverPull = trainRemaining > 0 ? Math.max(0.25, trainRemaining / 200) : 0;
        suppressDragFlag = true;
        kinks.forEach((c, idx) => kinkControls[idx]?.set(xToP(c), true));
        suppressDragFlag = false;
        rebuildDynamic();
        if (trainRemaining === 0) {
          seen.maxGapAfterLever = curMaxGap;
          syncKinkProxies();
          feed();
        }
        busy = trainRemaining > 0;
      }
      const nowSettled = isSettled();
      if (nowSettled !== wasSettled) {
        wasSettled = nowSettled;
        feed();
      }
      return busy;
    });

    host.legend(LAYOUT.legend);
    host.ready();

    return {
      build() {
        rebuildProfile();
        rebuildDynamic();
      },
      draw(ctx: CanvasRenderingContext2D) {
        wash.draw(ctx, Infinity);
        staticInk.draw(ctx, Infinity);
        profileInk.draw(ctx, Infinity);
        gaugeInk.draw(ctx, Infinity);
        gapsInk.draw(ctx, Infinity);
        railInk.draw(ctx, Infinity);

        // Running head
        engraveText(ctx, "UNIVERSAL APPROXIMATION", LAYOUT.head[0], LAYOUT.head[1], {
          font: FONTS.roman,
          size: 26,
          weight: 600,
          track: 0.12,
          align: "left",
        });
        engraveText(ctx, "How can simple hinges build any curve?", LAYOUT.head[0], LAYOUT.head[1] + 24, {
          font: FONTS.roman,
          size: 17,
          italic: true,
          weight: 400,
          align: "left",
        });

        // Hinge ledger lettering (left margin)
        const [lx0, ly0, lx1, ly1] = LAYOUT.ledger;
        const lcx = (lx0 + lx1) / 2;
        engraveText(ctx, "HINGE LEDGER", lcx, ly0 + 34, { font: FONTS.roman, size: 15, track: 0.16 });
        engraveText(ctx, "#", lx0 + 40, ly0 + 72, { font: FONTS.roman, size: 13, track: 0.1 });
        engraveText(ctx, "KINK", lx0 + 122, ly0 + 72, { font: FONTS.roman, size: 13, track: 0.12 });
        engraveText(ctx, "BEND", lx0 + 234, ly0 + 72, { font: FONTS.roman, size: 13, track: 0.12 });
        for (const row of ledgerRows(net)) {
          engraveText(ctx, String(row.index), lx0 + 40, row.y, { font: FONTS.roman, size: 15, weight: 500 });
          engraveText(ctx, row.kinkText, lx0 + 122, row.y, { font: FONTS.roman, size: 15, weight: 500 });
          engraveText(ctx, row.bendText, lx0 + 234, row.y, { font: FONTS.roman, size: 15, weight: 500 });
        }
        const slatWord = kinks.length === 1 ? "SLAT" : "SLATS";
        writeScript(ctx, `${kinks.length} ${slatWord.toLowerCase()}`, lcx, ly1 - 26, { size: 18 });

        // Target stamp labels & control rail lettering
        for (const id of targetIds) {
          const [tx, ty] = LAYOUT.targets[id];
          engraveText(ctx, targets[id].label.toUpperCase(), tx, ty + 5, {
            font: FONTS.roman,
            size: 14,
            weight: id === target ? 700 : 400,
            track: 0.14,
          });
        }
        engraveText(ctx, "TARGET", 615, LAYOUT.railBox[1] + 24, { font: FONTS.roman, size: 12, track: 0.16 });
        engraveText(ctx, "ADD A HINGE", LAYOUT.crank.at[0], LAYOUT.railBox[3] - 14, {
          font: FONTS.roman,
          size: 13,
          track: 0.14,
        });
        engraveText(ctx, "200 STEPS", LAYOUT.lever.at[0], LAYOUT.railBox[3] - 14, {
          font: FONTS.roman,
          size: 13,
          track: 0.14,
        });

        // Gap column lettering (right margin)
        const [gx0, gy0, gx1, gy1] = LAYOUT.gaps;
        const gcx = (gx0 + gx1) / 2;
        engraveText(ctx, "GAP COLUMN", gcx, gy0 + 34, { font: FONTS.roman, size: 15, track: 0.16 });
        engraveText(ctx, largestGapText(curMaxGap), gcx, gy1 - 38, {
          font: FONTS.roman,
          size: 15,
          weight: 600,
          track: 0.1,
        });

        return false;
      },
    };
  }, []);

  return <PlateStage mount={mount} label="Universal approximation" steps={steps} />;
}
