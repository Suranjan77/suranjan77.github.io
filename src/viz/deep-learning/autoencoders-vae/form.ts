/**
 * Light form for "Autoencoders and VAEs":
 * Left sky: 2D latent constellation of 120 encoded 8×8 shapes (horizontal bars,
 * vertical bars, rings). Plain AE leaves dark unmapped chasms; VAE's KL term
 * packs every class into an overlapping Gaussian aurora around the origin.
 * Right viewer: Live 8×8 decoded photon image from the draggable probe z!
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { codeBounds, codes, decodeOne, SIDE, type Dataset, type Net } from "./model";

export interface VaeLightState {
  net: Net;
  data: Dataset;
  variational: boolean;
  probe: [number, number];
}

const KIND_COL: readonly (readonly [number, number, number])[] = [
  [0.95, 0.62, 0.28], // horizontal bar
  [0.38, 0.82, 0.96], // vertical bar
  [0.58, 0.94, 0.68], // ring
];

const MAX_PHOTONS = 900;

export class VaeLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: VaeLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: VaeLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { net, data, variational, probe } = this.state;
    const { mu, sd } = codes(net, data);
    const box = variational ? [[-2.6, 2.6], [-2.6, 2.6]] as [[number, number], [number, number]] : codeBounds(mu, 0.18);
    const { ink } = frame.palette;

    const toLatent = (zx: number, zy: number): [number, number] => [
      -3.15 + ((zx - box[0][0]) / (box[0][1] - box[0][0])) * 2.8,
      -1.4 + ((zy - box[1][0]) / (box[1][1] - box[1][0])) * 2.8,
    ];

    let slot = 0;
    // Latent constellation stars (with Gaussian aurora halo for VAE)
    const copies = variational ? 4 : 1;
    for (let s = 0; s < data.n && slot < this.count - 64; s++) {
      const col = KIND_COL[data.kinds[s]] ?? KIND_COL[0];
      const mx = mu[2 * s];
      const my = mu[2 * s + 1];
      const sx = variational ? sd[2 * s] : 0;
      const sy = variational ? sd[2 * s + 1] : 0;
      for (let c = 0; c < copies && slot < this.count - 64; c++, slot++) {
        const o = slot * 3;
        const ang = (c / copies) * Math.PI * 2 + s * 0.7;
        const rad = c === 0 ? 0 : 0.7;
        const [wx, wy] = toLatent(mx + Math.cos(ang) * sx * rad, my + Math.sin(ang) * sy * rad);
        const q = toFrame(v, Math.max(-3.15, Math.min(-0.35, wx)), Math.max(-1.4, Math.min(1.4, wy)));
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = c === 0 ? 4.4 : 6.2;
        frame.alpha[slot] = c === 0 ? 0.62 : 0.16;
        frame.free[slot] = 0;
      }
    }

    // Decoded 8×8 probe image on right bench [0.55, 3.15] × [-1.3, 1.3]
    const decoded = decodeOne(net, probe);
    for (let r = 0; r < SIDE && slot < this.count; r++) {
      for (let c = 0; c < SIDE && slot < this.count; c++, slot++) {
        const o = slot * 3;
        const val = decoded[r * SIDE + c];
        const wx = 0.65 + ((c + 0.5) / SIDE) * 2.4;
        const wy = 1.2 - ((r + 0.5) / SIDE) * 2.4;
        const q = toFrame(v, wx, wy, val * 0.1);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = ink[0]; frame.colour[o + 1] = ink[1]; frame.colour[o + 2] = ink[2];
        frame.size[slot] = 4.5 + 8.5 * val;
        frame.alpha[slot] = 0.08 + 0.75 * val;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { net, data, variational, probe } = this.state;
    const { mu } = codes(net, data);
    const box = variational ? [[-2.6, 2.6], [-2.6, 2.6]] as [[number, number], [number, number]] : codeBounds(mu, 0.18);
    const { accent, ink } = frame.palette;

    drawRectFrame(draw, v, -3.2, -1.45, -0.3, 1.45, ink, 0.16);
    drawRectFrame(draw, v, 0.55, -1.3, 3.15, 1.3, ink, 0.18);

    const toLatent = (zx: number, zy: number): [number, number] => [
      -3.15 + ((zx - box[0][0]) / (box[0][1] - box[0][0])) * 2.8,
      -1.4 + ((zy - box[1][0]) / (box[1][1] - box[1][0])) * 2.8,
    ];

    if (variational) {
      // N(0, I) 2σ prior circle
      const [ox, oy] = toLatent(0, 0);
      const rad = (2.0 / (box[0][1] - box[0][0])) * 2.8;
      drawCircle(draw, v, ox, oy, rad, ink, 0.32, 1.4, 48, 0.03, true);
    }

    const [px, py] = toLatent(probe[0], probe[1]);
    drawCircle(draw, v, Math.max(-3.15, Math.min(-0.35, px)), Math.max(-1.4, Math.min(1.4, py)), 0.1, accent, 0.98, 2.3, 24, 0.08);
  }
}
