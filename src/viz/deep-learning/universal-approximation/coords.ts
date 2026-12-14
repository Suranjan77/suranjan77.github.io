/**
 * Frozen world coordinates (1920 × 1080) and data-to-world mappings for
 * `universal-approximation`. Shared by Scene.tsx and every draw-*.ts module.
 */
import { X_RANGE, type TargetId } from "./model";

export const MAX_KINKS = 12;
export const KINK_X_RANGE: readonly [number, number] = [-2.85, 2.85];
export const Y_RANGE: readonly [number, number] = [-2.1, 2.1];

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as readonly [number, number, number, number],
  head: [120, 84] as readonly [number, number],
  ledger: [105, 145, 395, 880] as readonly [number, number, number, number],
  field: [430, 145, 1470, 685] as readonly [number, number, number, number],
  plotX: [465, 1435] as readonly [number, number],
  plotY: [185, 645] as readonly [number, number],
  railY: 716,
  railBox: [430, 748, 1470, 880] as readonly [number, number, number, number],
  targets: {
    wave: [510, 814] as readonly [number, number],
    bump: [615, 814] as readonly [number, number],
    step: [720, 814] as readonly [number, number],
  } as Record<TargetId, readonly [number, number]>,
  crank: { at: [980, 814] as readonly [number, number], r: 44 },
  lever: { at: [1310, 814] as readonly [number, number], r: 46 },
  gaps: [1505, 145, 1815, 880] as readonly [number, number, number, number],
  legend: [430, 895, 1040, 88] as readonly [number, number, number, number],
  captionBox: [430, 912, 1040, 76] as readonly [number, number, number, number],
} as const;

export function xToWorld(x: number): number {
  const u = (x - X_RANGE[0]) / (X_RANGE[1] - X_RANGE[0]);
  return LAYOUT.plotX[0] + u * (LAYOUT.plotX[1] - LAYOUT.plotX[0]);
}

export function worldToX(wx: number): number {
  const u = (wx - LAYOUT.plotX[0]) / (LAYOUT.plotX[1] - LAYOUT.plotX[0]);
  return X_RANGE[0] + u * (X_RANGE[1] - X_RANGE[0]);
}

export function yToWorld(y: number): number {
  const clamped = Math.max(Y_RANGE[0], Math.min(Y_RANGE[1], y));
  const u = (clamped - Y_RANGE[0]) / (Y_RANGE[1] - Y_RANGE[0]);
  return LAYOUT.plotY[1] - u * (LAYOUT.plotY[1] - LAYOUT.plotY[0]);
}

export function pToX(p: number): number {
  const c = Math.max(0, Math.min(1, p));
  return KINK_X_RANGE[0] + c * (KINK_X_RANGE[1] - KINK_X_RANGE[0]);
}

export function xToP(x: number): number {
  const u = (x - KINK_X_RANGE[0]) / (KINK_X_RANGE[1] - KINK_X_RANGE[0]);
  return Math.max(0, Math.min(1, u));
}
