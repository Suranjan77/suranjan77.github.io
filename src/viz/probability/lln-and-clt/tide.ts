import { meanSd, observation, rowMean } from "./experiment";
import { encodeSettings, readView, sizes } from "./settings";

export type View = ReturnType<typeof readView>;

export function sample(view: View, gate?: number) {
  const rows = view["v.rows"], step = view["v.size"], size = sizes[step], wild = !!view["v.law"];
  const row = Math.min(rows - 1, view["v.row"]);
  const waits = Array.from({ length: size }, (_, i) => observation(row, i, wild));
  const means = Array.from({ length: rows }, (_, i) => rowMean(i, size, wild));
  const half = wild ? 0 : gate ?? meanSd(size);
  const caught = wild ? 0 : means.filter(m => Math.abs(m - 1) <= half).length;
  return { rows, row, step, size, wild, waits, means, half, caught };
}

export function races(replay: number) {
  const r = replay % 3;
  return [.5, .25, [.25, .125, 1 / Math.sqrt(32)][r]].map((half, i) => {
    const start = encodeSettings({ rows: 64, row: r, size: i === 1 ? 1 : 0, law: 0, standard: 0 });
    const min = [35 + 5 * r, 85 + 5 * r, 35][i], max = i === 2 ? 45 : 64;
    return { start, half, min, max, wins: (count: number, run: boolean, rows = 64) =>
      i === 1 ? count * 100 >= min * rows : count >= min && count <= max && (i !== 2 || run) };
  });
}
