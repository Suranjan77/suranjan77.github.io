/**
 * draw-rail.ts — the straightedge track and control rail under the gauge:
 *  - straightedge rail with scale ticks along LAYOUT.railY
 *  - target profile stamp selectors (Wave, Bump, Step)
 *  - the add-a-hinge crank (wheel, ratchet teeth, rotating handle)
 *  - the 200-steps self-acting weighting lever (quadrant slot, tilted bar, knob).
 */
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { LAYOUT, xToWorld } from "./coords";
import { targetIds, type TargetId } from "./model";

export interface RailState {
  target: TargetId;
  crankAngle: number;
  leverPull: number; // 0 at rest (up-left), 1 fully pulled (down-right)
  canAdd: boolean;
}

export function drawRail(ink: B.Ink, state: RailState): void {
  const [x0, y0, x1, y1] = LAYOUT.railBox;

  // 1. Straightedge track where kink shoes ride
  ink.group("straightedge-rail");
  const ry = LAYOUT.railY;
  ink.add([[LAYOUT.plotX[0] - 12, ry - 4], [LAYOUT.plotX[1] + 12, ry - 4]], 1.4);
  ink.add([[LAYOUT.plotX[0] - 12, ry + 4], [LAYOUT.plotX[1] + 12, ry + 4]], 1.4);
  for (let x = -3; x <= 3; x++) {
    const wx = xToWorld(x);
    ink.add([[wx, ry - 8], [wx, ry + 8]], x === 0 ? 1.3 : 0.85);
  }

  // 2. Control rail frame & vertical dividers
  ink.group("control-rail");
  borderInk(ink, [x0, y0, x1, y1]);
  ink.add([[810, y0 + 12], [810, y1 - 12]], 0.7);
  ink.add([[1145, y0 + 12], [1145, y1 - 12]], 0.7);

  // 3. Target stamp tabs (Wave, Bump, Step)
  ink.group("target-stamps");
  for (const id of targetIds) {
    const [tx, ty] = LAYOUT.targets[id];
    const hw = 44;
    const hh = 24;
    const rect: [number, number][] = [
      [tx - hw, ty - hh],
      [tx + hw, ty - hh],
      [tx + hw, ty + hh],
      [tx - hw, ty + hh],
    ];
    const active = id === state.target;
    B.outline(ink, rect, { w: active ? 2.1 : 1.0, seed: 101 });
    if (active) {
      const inner: [number, number][] = [
        [tx - hw + 4, ty - hh + 4],
        [tx + hw - 4, ty - hh + 4],
        [tx + hw - 4, ty + hh - 4],
        [tx - hw + 4, ty + hh - 4],
      ];
      B.outline(ink, inner, { w: 0.9, seed: 103 });
    }
  }

  // 4. Add-a-hinge crank (wheel, teeth, rotating arm + handle)
  ink.group("crank");
  const [cx, cy] = LAYOUT.crank.at;
  const cr = 34;
  B.outline(ink, B.ellipsePts(cx, cy, cr, cr, 0, 32), { w: state.canAdd ? 2.0 : 1.1, seed: 111 });
  B.outline(ink, B.ellipsePts(cx, cy, cr - 6, cr - 6, 0, 28), { w: 0.9, seed: 113 });
  B.outline(ink, B.ellipsePts(cx, cy, 7, 7, 0, 16), { w: 1.5, seed: 115 });
  // Ratchet teeth around the rim
  for (let i = 0; i < 12; i++) {
    const a = state.crankAngle + (i * Math.PI * 2) / 12;
    ink.add(
      [
        [cx + Math.cos(a) * cr, cy + Math.sin(a) * cr],
        [cx + Math.cos(a) * (cr + 5), cy + Math.sin(a) * (cr + 5)],
      ],
      0.9,
    );
  }
  // Rotating crank arm & handle knob
  const armLen = cr + 10;
  const hx = cx + Math.cos(state.crankAngle) * armLen;
  const hy = cy + Math.sin(state.crankAngle) * armLen;
  ink.add([[cx, cy], [hx, hy]], 2.4);
  B.outline(ink, B.ellipsePts(hx, hy, 8, 8, 0, 18), { w: 1.8, seed: 117 });

  // 5. 200-steps self-acting weighting lever (slotted quadrant, lever bar, knob)
  ink.group("lever");
  const [lx, ly] = LAYOUT.lever.at;
  const lr = 38;
  // Quadrant arc from -135° to -45° (top fan)
  const arcPts: [number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const a = -Math.PI * 0.78 + (i / 20) * (Math.PI * 0.56);
    arcPts.push([lx + Math.cos(a) * lr, ly + 14 + Math.sin(a) * lr]);
  }
  B.outline(ink, arcPts, { w: 1.5, closed: false, seed: 121 });
  // Base pivot block
  B.outline(ink, B.ellipsePts(lx, ly + 14, 9, 9, 0, 18), { w: 1.8, seed: 123 });
  // Lever bar sweeps from left (-125°) to right (-55°) as leverPull goes 0 → 1
  const la = -Math.PI * 0.72 + state.leverPull * (Math.PI * 0.44);
  const tipX = lx + Math.cos(la) * (lr + 8);
  const tipY = ly + 14 + Math.sin(la) * (lr + 8);
  ink.add([[lx, ly + 14], [tipX, tipY]], 2.6);
  B.outline(ink, B.ellipsePts(tipX, tipY, 9, 9, 0, 18), { w: 2.0, seed: 125 });
}
