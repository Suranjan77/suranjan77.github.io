/**
 * draw-trail — the scored heat trail on the iron rail: behind the billet, every accepted
 * proposal cuts a scored notch at its landing and a short hop arc along the groove (a higher
 * arc when it vaulted the ridge), and every refused uphill climb cuts a small crossed notch at
 * the proposed landing point. The trace reads flight by flight straight off the metal. Pure
 * module — no DOM, no Path2D; the scene owns ink.build() and the frame.
 */
import { B } from "@/viz/plate/engine/index.js";
import { energy, type AnnealingProposal } from "./model";

export interface TrailRender {
  readonly ink: B.Ink;
  readonly acceptedCount: number;
  readonly refusedCount: number;
  readonly ridgeVaultCount: number;
}

/** Builds B.Ink for proposals[0..strikes - 1]:
 *  - accepted step: a short vertical scored notch on the groove at toX plus a low hop arc from
 *    fromX to toX (higher arc when crossedRidge is true);
 *  - refused uphill step: a small X-crossed notch above the groove at toX. */
export function buildTrailInk(
  proposals: readonly AnnealingProposal[],
  strikes: number,
  toX: (x: number) => number,
  toY: (e: number) => number,
): TrailRender {
  const ink = new B.Ink();
  let acceptedCount = 0;
  let refusedCount = 0;
  let ridgeVaultCount = 0;
  const n = Math.max(0, Math.min(proposals.length, strikes));
  for (let k = 0; k < n; k++) {
    const p = proposals[k];
    if (!p.accepted) {
      // Refused uphill: a small X-crossed notch above the groove at the proposed landing.
      refusedCount++;
      const px = toX(p.toX);
      const py = toY(energy(p.toX));
      B.stroke(ink, [[px - 4, py - 10], [px + 4, py - 2]], 1.1);
      B.stroke(ink, [[px - 4, py - 2], [px + 4, py - 10]], 1.1);
      continue;
    }
    acceptedCount++;
    if (p.crossedRidge) ridgeVaultCount++;
    // Accepted: a scored notch cut into the groove at the landing…
    const lx = toX(p.toX);
    const ly = toY(energy(p.toX));
    B.stroke(ink, [[lx, ly + 1], [lx, ly + 7]], 1.3);
    // …and a low hop arc from where it started — higher when the step vaulted the ridge.
    const h = p.crossedRidge ? 44 : 12;
    const x0 = toX(p.fromX);
    const y0 = toY(energy(p.fromX));
    const pts: [number, number][] = [];
    const m = 10;
    for (let j = 0; j <= m; j++) {
      const u = j / m;
      pts.push([x0 + (lx - x0) * u, y0 + (ly - y0) * u - h * Math.sin(Math.PI * u)]);
    }
    B.stroke(ink, pts, p.crossedRidge ? 1.3 : 1.0);
  }
  return { ink, acceptedCount, refusedCount, ridgeVaultCount };
}