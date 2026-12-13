/**
 * draw-gaps.ts — the right-side gap column:
 * a narrow window of hatched sliver shapes, one per hinge (showing the local
 * gap between gauge and stamp at each hinge's span), plus the largest-gap
 * reading formatted for engraving beneath the window.
 */
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { LAYOUT } from "./coords";
import { evaluate, maxError, sampleXs, targets, X_RANGE, type Network, type TargetId } from "./model";

export interface GapSliver {
  index: number;
  x: number;
  gap: number;
  isLargest: boolean;
}

/**
 * Computes one gap sliver per hinge (sorted left-to-right): the largest
 * |gauge(x) − target(x)| in the neighborhood owned by that hinge.
 */
export function gapSlivers(net: Network, targetId: TargetId): GapSliver[] {
  const f = targets[targetId].f;
  const xs = sampleXs();
  const sorted = [...net.kinks].sort((a, b) => a - b);
  if (sorted.length === 0) {
    return [{ index: 0, x: 0, gap: maxError(net, f, xs), isLargest: true }];
  }
  const slivers: GapSliver[] = sorted.map((c, i) => {
    const lo = i === 0 ? X_RANGE[0] : (sorted[i - 1] + c) / 2;
    const hi = i === sorted.length - 1 ? X_RANGE[1] : (c + sorted[i + 1]) / 2;
    let worst = 0;
    for (const x of xs) {
      if (x >= lo - 1e-9 && x <= hi + 1e-9) {
        worst = Math.max(worst, Math.abs(evaluate(net, x) - f(x)));
      }
    }
    return { index: i, x: c, gap: worst, isLargest: false };
  });
  let maxIdx = 0;
  for (let i = 1; i < slivers.length; i++) {
    if (slivers[i].gap > slivers[maxIdx].gap) maxIdx = i;
  }
  if (slivers.length > 0) slivers[maxIdx].isLargest = true;
  return slivers;
}

export function largestGapText(gap: number): string {
  return `LARGEST GAP  ${gap.toFixed(2)}`;
}

export function drawGaps(ink: B.Ink, net: Network, targetId: TargetId): void {
  const [x0, y0, x1, y1] = LAYOUT.gaps;
  ink.group("gaps-frame");
  borderInk(ink, [x0, y0, x1, y1]);
  // Inner window dividing header and bottom reading
  ink.add([[x0 + 18, y0 + 52], [x1 - 18, y0 + 52]], 0.8);
  ink.add([[x0 + 18, y1 - 88], [x1 - 18, y1 - 88]], 0.8);

  const slivers = gapSlivers(net, targetId);
  const winTop = y0 + 72;
  const winBot = y1 - 108;
  const winLeft = x0 + 36;
  const maxWidth = x1 - x0 - 72;
  const rowPitch = Math.min(54, (winBot - winTop) / Math.max(1, slivers.length));

  ink.group("gap-slivers");
  // Baseline vertical rule along left edge of sliver window
  ink.add([[winLeft, winTop], [winLeft, winBot]], 0.9);

  for (let i = 0; i < slivers.length; i++) {
    const s = slivers[i];
    const cy = winTop + (i + 0.5) * rowPitch;
    const halfH = Math.min(13, rowPitch * 0.32);
    // Scale gap against 1.6 full-scale so even small residuals remain readable
    const w = Math.max(6, Math.min(maxWidth, (s.gap / 1.6) * maxWidth));
    // Tapered sliver polygon (pointed at its right tip like a feeler-gauge wedge)
    const poly: [number, number][] = [
      [winLeft, cy - halfH],
      [winLeft + w * 0.72, cy - halfH * 0.65],
      [winLeft + w, cy],
      [winLeft + w * 0.72, cy + halfH * 0.65],
      [winLeft, cy + halfH],
    ];
    B.outline(ink, poly, { w: s.isLargest ? 2.0 : 1.15, seed: 201 + i });
    // Hatching inside the sliver
    const spacing = s.isLargest ? 5 : 8;
    for (let hx = winLeft + spacing; hx < winLeft + w - 4; hx += spacing) {
      const frac = (hx - winLeft) / w;
      const hh = frac < 0.72 ? halfH * (1 - 0.35 * (frac / 0.72)) : halfH * 0.65 * (1 - (frac - 0.72) / 0.28);
      ink.add([[hx, cy - hh], [hx - 3, cy + hh]], s.isLargest ? 0.95 : 0.55);
    }
  }
}
