import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import { POP_SIZE, SCENE_SEED, evolveGa, type Individual } from "./model";

export const STRUCK_BOX = [1460, 160, 1820, 520] as const;

export function collectStruckGhosts(season: number, sigma: number, seed = SCENE_SEED): Individual[] {
  const count = Math.floor(season);
  if (count <= 0) return [];
  const ghosts: Individual[] = [];
  for (let g = 0; g < count; g++) {
    const gen = evolveGa(POP_SIZE, g, sigma, seed);
    const n = gen.pop.length;
    if (n >= 1) ghosts.push(gen.pop[n - 1]);
    if (n >= 2) ghosts.push(gen.pop[n - 2]);
  }
  return ghosts;
}

export function toStruckX(x: number): number {
  const t = Math.max(0, Math.min(1, (x + 2.5) / 5.0));
  return 1480 + t * (1800 - 1480);
}

export function toStruckY(y: number): number {
  const t = Math.max(0, Math.min(1, (y + 2.1) / 4.2));
  return 490 - t * (490 - 210);
}

export function drawStruckLedger(ink: B.Ink, ghosts: readonly Individual[]): void {
  const [x0, y0, x1, y1] = STRUCK_BOX;

  // Outer ledger frame
  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.45, vary: 0.14, grain: 0.04, step: 4 },
  );

  // Header rule and footer rule
  B.stroke(
    ink,
    [
      [x0 + 12, y0 + 42],
      [x1 - 12, y0 + 42],
    ],
    0.85,
    { taper: 2, swell: false },
  );
  B.stroke(
    ink,
    [
      [x0 + 12, y1 - 32],
      [x1 - 12, y1 - 32],
    ],
    0.85,
    { taper: 2, swell: false },
  );

  // Subtle crosshair axes
  const cx = toStruckX(0);
  const cy = toStruckY(0);
  B.stroke(
    ink,
    [
      [1480, cy],
      [1800, cy],
    ],
    0.55,
    { taper: 1.5, swell: false },
  );
  B.stroke(
    ink,
    [
      [cx, 210],
      [cx, 490],
    ],
    0.55,
    { taper: 1.5, swell: false },
  );

  // Crossed ghost dots (±4 px faint X)
  for (const g of ghosts) {
    const gx = toStruckX(g.x);
    const gy = toStruckY(g.y);
    B.stroke(
      ink,
      [
        [gx - 4, gy - 4],
        [gx + 4, gy + 4],
      ],
      0.7,
      { taper: 1, swell: false },
    );
    B.stroke(
      ink,
      [
        [gx - 4, gy + 4],
        [gx + 4, gy - 4],
      ],
      0.7,
      { taper: 1, swell: false },
    );
  }
}

export function drawStruckLedgerText(ctx: CanvasRenderingContext2D, count: number): void {
  const [x0, y0, x1, y1] = STRUCK_BOX;
  const midX = (x0 + x1) / 2;

  engraveText(ctx, "Struck Ledger", midX, y0 + 28, {
    font: FONTS.roman,
    size: 18,
    weight: 600,
    track: 0.08,
  });

  const foot = count === 0 ? "none struck yet" : `${count} struck ghosts`;
  engraveText(ctx, foot, midX, y1 - 11, {
    font: FONTS.roman,
    size: 13,
    weight: 500,
    italic: true,
  });
}
