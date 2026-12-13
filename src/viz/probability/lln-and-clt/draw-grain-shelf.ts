import { B } from "@/viz/plate/engine/index.js";
import { GRAIN_IDS, grainSpecs, type GrainId } from "./model";

export const SHELF = {
  x0: 220,
  y0: 880,
  x1: 760,
  y1: 990,
  ledgeY: 962,
  labelY: 984,
  scoopHalfW: 42,
  scoopH: 34,
  positions: [
    [290, 935],
    [425, 935],
    [560, 935],
    [695, 935],
  ] as readonly (readonly [number, number])[],
} as const;

/** Miniature grain profile inside one scoop bowl, sampled across [0, 1]. */
export function scoopProfile(id: GrainId, cx: number, baseY: number): [number, number][] {
  const f = grainSpecs[id].f;
  const n = 20;
  const raw = Array.from({ length: n + 1 }, (_, i) => Math.max(0, f(i / n)));
  const peak = Math.max(1e-9, ...raw);
  const w = SHELF.scoopHalfW * 1.6;
  const x0 = cx - w / 2;
  return raw.map((v, i) => [x0 + (i / n) * w, baseY - (v / peak) * 26]);
}

/** Cut the timber shelf ledge, four grain scoops and active ring into `ink`. */
export function drawGrainShelf(ink: B.Ink, opts: { active: GrainId; live: boolean }): void {
  const { x0, x1, ledgeY, scoopHalfW, positions } = SHELF;
  const strokeW = opts.live ? 1.6 : 0.7;

  // Timber shelf plank and end brackets.
  B.stroke(ink, [[x0, ledgeY], [x1, ledgeY]], opts.live ? 1.8 : 0.8, { taper: 2 });
  B.stroke(ink, [[x0 + 18, ledgeY], [x0 + 18, ledgeY + 14]], strokeW, { taper: 1 });
  B.stroke(ink, [[x1 - 18, ledgeY], [x1 - 18, ledgeY + 14]], strokeW, { taper: 1 });

  GRAIN_IDS.forEach((id, i) => {
    const [cx, cy] = positions[i];
    const baseY = cy + 16;

    // Scoop bowl and short handle.
    B.stroke(
      ink,
      [
        [cx - scoopHalfW, cy - 2],
        [cx - scoopHalfW + 8, baseY],
        [cx + scoopHalfW - 8, baseY],
        [cx + scoopHalfW, cy - 2],
      ],
      strokeW,
      { taper: 2 },
    );

    // Grain silhouette inside the bowl.
    const profile = scoopProfile(id, cx, baseY - 2);
    B.stroke(ink, profile, opts.live ? 1.3 : 0.6, { taper: 1 });
    if (opts.live) {
      const poly: [number, number][] = [
        [profile[0][0], baseY - 2],
        ...profile,
        [profile[profile.length - 1][0], baseY - 2],
      ];
      B.hatch(ink, [poly], {
        angle: -0.6,
        spacing: 4.5,
        tone: () => 0.45,
        thr: 0.1,
        wMax: 0.75,
        wMin: 0.25,
        taper: 1,
        seed: 40 + i,
      });
    }

    // Active double-ring highlight when the shelf is live (step 6).
    if (opts.live && id === opts.active) {
      for (const r of [48, 52]) {
        const ring: [number, number][] = Array.from({ length: 32 }, (_, k) => {
          const a = (k / 32) * Math.PI * 2;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * (r * 0.62)];
        });
        B.outline(ink, ring, { w: r === 48 ? 1.6 : 0.9 });
      }
    }
  });
}
