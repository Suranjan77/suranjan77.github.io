import { drawPlaces, GROUP_IDS, groups } from "./model";

export function hopper(group: number, n: number) {
  const g = groups[GROUP_IDS[group]];
  const feed = Array.from({ length: 61 }, (_, i) => g.cdf(i + 140));
  const grains = drawPlaces(n).flatMap(u => [u, g.quantile(u)]);
  const catchAt = (a: number, b: number) => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const share = feed[hi - 140] - feed[lo - 140];
    const count = grains.filter((h, i) => i % 2 && h >= lo && h < hi).length;
    return { share, count };
  };
  return { feed, grains, catchAt };
}

export function hunts(replay: number) {
  const r = replay % 3;
  return [0, 1, 2].map(i => {
    const width = [16, 10, 12][i], lo = [160, 184, 140][i];
    const min = [20 + 5 * r, 130 + r * 10, 70 + r * 20][i], max = i === 2 ? min + 20 : 500;
    const start = { group: [2, r % 2, 2][i], picks: i === 1 ? 500 : 0, lo, hi: lo + width };
    return { start, width, min, max, wins: (count: number) => count >= min && count <= max };
  });
}
