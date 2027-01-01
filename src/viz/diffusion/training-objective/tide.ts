import { batchLoss, makeBatch } from "./batch";

export const keys = ["low", "medium", "high"] as const;
export const levels = [.8, .5, .2];

export function loom(round: number, replay: number) {
  const odd = replay % 2;
  const mode = round === 2 && !odd ? 2 : 1;
  const index = round === 0 ? odd : 0;
  const start = { mode, index, time: 1, medium: round === 1 ? (odd ? -1 : 1) : round === 2 ? -1 : 0, hide: +(round === 2) };
  const done = (w: number, open: boolean) => {
    const batch = batchLoss(makeBatch(.5, 11, mode), w);
    return open && (round === 0 ? batch.rows[index].loss === 0 : batch.gradient === 0);
  };
  return { start, done };
}

export function loomInput(phone: boolean, alpha: number, seed: number, mode: number, index: number, w: number, open: boolean) {
  const batch = batchLoss(makeBatch(alpha, seed, mode), w);
  const i = Math.min(index, batch.rows.length - 1), draw = batch.rows[i];
  const picture = Math.sqrt(alpha) * draw.clean, portion = Math.sqrt(1 - alpha) * draw.noise;
  const reach = Math.max(2, Math.abs(draw.prediction), open ? Math.abs(draw.noise) : 0);
  const gap = mode ? 1 + Math.abs(draw.prediction) : Math.abs(draw.residual);
  const unit = Math.min((phone ? 134 : 444) / reach, (mode ? 124 : 215) / (open ? Math.max(mode ? 2 : 1.6, gap) : 1.6));
  return { batch, draw, i, picture, portion, unit, input: [+phone, picture, draw.noise, Math.sqrt(1 - alpha), w, +open, mode, unit] };
}
