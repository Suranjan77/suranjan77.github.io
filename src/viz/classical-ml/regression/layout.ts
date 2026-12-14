import type { Vec2 } from "@/viz/kit/math/vec";

/** Frozen 1920 × 1080 world layout for `regression` — The bench of tree rounds. */
export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 84] as const,
  bench: [100, 140, 1180, 620] as const,
  benchTitle: [640, 115] as const,
  benchOrigin: [170, 570] as const,
  benchScale: 80, // equal-unit scale on both girth (x) and age (y)
  benchRange: { xMin: 0, xMax: 12, yMin: 0, yMax: 5 } as const,
  knobX: [0.6, 11.4] as const,
  pan: [1260, 140, 1820, 380] as const,
  btnLinearStep: [1280, 336, 1545, 372] as const,
  btnLeastSquares: [1565, 336, 1805, 372] as const,
  inset: [1260, 398, 1820, 560] as const,
  legend: [1260, 574, 560, 94] as const,
  shelf: [100, 680, 1820, 985] as const,
  shelfPlot: [150, 704, 1370, 976] as const,
  shelfOrigin: [760, 840] as const,
  shelfScale: 115, // equal-unit scale so the brass weight arrow is perpendicular to p = 1/2
  arrowScale: 72, // world px per unit of ‖w‖
  btnLogisticStep: [1415, 916, 1610, 954] as const,
  btnBestFit: [1628, 916, 1808, 954] as const,
  captionBox: [100, 1025, 1200, 44] as const,
} as const;

export function benchToWorld([x, y]: Vec2): Vec2 {
  return [
    LAYOUT.benchOrigin[0] + x * LAYOUT.benchScale,
    LAYOUT.benchOrigin[1] - y * LAYOUT.benchScale,
  ];
}

export function worldToBench([wx, wy]: Vec2): Vec2 {
  return [
    (wx - LAYOUT.benchOrigin[0]) / LAYOUT.benchScale,
    (LAYOUT.benchOrigin[1] - wy) / LAYOUT.benchScale,
  ];
}

export function shelfToWorld([x1, x2]: Vec2): Vec2 {
  return [
    LAYOUT.shelfOrigin[0] + x1 * LAYOUT.shelfScale,
    LAYOUT.shelfOrigin[1] - x2 * LAYOUT.shelfScale,
  ];
}

export function worldToShelf([wx, wy]: Vec2): Vec2 {
  return [
    (wx - LAYOUT.shelfOrigin[0]) / LAYOUT.shelfScale,
    (LAYOUT.shelfOrigin[1] - wy) / LAYOUT.shelfScale,
  ];
}

export function weightToArrowTip(w: Vec2): Vec2 {
  return [
    LAYOUT.shelfOrigin[0] + w[0] * LAYOUT.arrowScale,
    LAYOUT.shelfOrigin[1] - w[1] * LAYOUT.arrowScale,
  ];
}

export function arrowTipToWeight([wx, wy]: Vec2): Vec2 {
  return [
    (wx - LAYOUT.shelfOrigin[0]) / LAYOUT.arrowScale,
    (LAYOUT.shelfOrigin[1] - wy) / LAYOUT.arrowScale,
  ];
}
