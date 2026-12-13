/**
 * draw-gauge.ts — the slatted profile gauge:
 *  - faint individual hinge curves wₖ·ReLU(x − cₖ) when multiple hinges exist
 *  - each piecewise-linear segment drawn as a narrow engraved slat (plank) with
 *    cross-hatching and bevel outline
 *  - brass-style double-ring hinge pins at each kink (cₖ, f̂(cₖ)) with vertical
 *    hairline drop leaders down to the straightedge rail
 *  - heavy swelling gauge polyline tracing f̂(x), plus ribbon polygon for the
 *    hand-coloured Wash layer.
 */
import { B } from "@/viz/plate/engine/index.js";
import { LAYOUT, xToWorld, yToWorld } from "./coords";
import { evaluate, relu, sampleXs, targets, X_RANGE, type Network, type TargetId } from "./model";

const SLAT_HALF = 7.5;

/** Builds the closed polygon between the gauge and target curve for the Wash layer. */
export function gaugeWashPolys(net: Network, targetId: TargetId): [number, number][][] {
  const f = targets[targetId].f;
  const xs = sampleXs();
  const top: [number, number][] = xs.map((x) => [xToWorld(x), yToWorld(evaluate(net, x))]);
  const bot: [number, number][] = [...xs].reverse().map((x) => [xToWorld(x), yToWorld(f(x))]);
  return [[...top, ...bot]];
}

export function drawGauge(ink: B.Ink, net: Network, activeIndex = -1): void {
  const sortedKinks = [...net.kinks].sort((a, b) => a - b);
  const knots = [X_RANGE[0], ...sortedKinks, X_RANGE[1]];

  // 1. Faint individual hinge curves (shown when 2+ hinges are active)
  if (net.kinks.length >= 2) {
    ink.group("hinge-components");
    const xs = sampleXs(61);
    for (let k = 0; k < net.kinks.length; k++) {
      const c = net.kinks[k];
      const w = net.weights[k];
      const pts: [number, number][] = xs.map((x) => [xToWorld(x), yToWorld(w * relu(x - c) * 0.55)]);
      B.stroke(ink, pts, 0.55);
    }
  }

  // 2. Engraved slats (planks) along each linear segment between adjacent knots
  ink.group("gauge-slats");
  for (let i = 0; i < knots.length - 1; i++) {
    const xA = knots[i];
    const xB = knots[i + 1];
    if (xB - xA < 1e-4) continue;
    const pA: [number, number] = [xToWorld(xA), yToWorld(evaluate(net, xA))];
    const pB: [number, number] = [xToWorld(xB), yToWorld(evaluate(net, xB))];
    const dx = pB[0] - pA[0];
    const dy = pB[1] - pA[1];
    const len = Math.hypot(dx, dy);
    if (len < 2) continue;
    const nx = (-dy / len) * SLAT_HALF;
    const ny = (dx / len) * SLAT_HALF;
    const plank: [number, number][] = [
      [pA[0] + nx, pA[1] + ny],
      [pB[0] + nx, pB[1] + ny],
      [pB[0] - nx, pB[1] - ny],
      [pA[0] - nx, pA[1] - ny],
    ];
    B.outline(ink, plank, { w: 1.15, seed: 21 + i });
    // Fine diagonal slat hatching inside each plank
    const ticks = Math.max(2, Math.floor(len / 14));
    for (let t = 1; t < ticks; t++) {
      const u = t / ticks;
      const cx = pA[0] + dx * u;
      const cy = pA[1] + dy * u;
      ink.add(
        [
          [cx + nx * 0.85, cy + ny * 0.85],
          [cx - nx * 0.85, cy - ny * 0.85],
        ],
        0.55,
      );
    }
  }

  // 3. Heavy swelling gauge curve tracing the exact piecewise-linear sum
  ink.group("gauge-curve");
  const curvePts: [number, number][] = knots.map((x) => [xToWorld(x), yToWorld(evaluate(net, x))]);
  B.outline(ink, curvePts, { w: 2.6, closed: false, taper: 2, seed: 37 });

  // 4. Hinge pins at each kink + vertical hairline leader down to the straightedge rail
  ink.group("hinge-pins");
  for (let k = 0; k < net.kinks.length; k++) {
    const c = net.kinks[k];
    const kx = xToWorld(c);
    const ky = yToWorld(evaluate(net, c));
    const isActive = k === activeIndex;
    // Drop leader to rail
    ink.add([[kx, ky + 10], [kx, LAYOUT.railY - 12]], isActive ? 1.1 : 0.55);
    // Double-ring hinge pin on the gauge
    B.outline(ink, B.ellipsePts(kx, ky, isActive ? 11 : 8.5, isActive ? 11 : 8.5, 0, 24), {
      w: isActive ? 2.2 : 1.7,
      seed: 50 + k,
    });
    B.outline(ink, B.ellipsePts(kx, ky, 3.2, 3.2, 0, 14), { w: 1.3, seed: 70 + k });
    // Rail shoe handle at (kx, LAYOUT.railY)
    const shoe: [number, number][] = [
      [kx - 8, LAYOUT.railY - 9],
      [kx + 8, LAYOUT.railY - 9],
      [kx + 11, LAYOUT.railY + 9],
      [kx - 11, LAYOUT.railY + 9],
    ];
    B.outline(ink, shoe, { w: isActive ? 2.1 : 1.4, seed: 90 + k });
  }
}
