export type Method = "plain" | "momentum" | "adam";
export const methods: readonly Method[] = ["plain", "momentum", "adam"];

/** Where the ball is, and what each method remembers: the kept speed, or Adam's average slope and squared slope. */
export type Snapshot = { at: number; first: number; second: number; time: number };
export const start: Snapshot = { at: .4, first: 0, second: 0, time: 0 };

const wall = (x: number) => Math.max(0, x - 9) + Math.min(0, x);
/** A steep side, a long stretch that is almost flat, then a valley. It rises again beyond both ends. */
const height = (x: number) => 1.2 * Math.exp(-x / 1.3) - .15 * x - 1.5 * Math.exp(-((x - 7.6) ** 2) / 2) + 1.2 * wall(x) ** 2;
export const slope = (x: number) => -1.2 / 1.3 * Math.exp(-x / 1.3) - .15 + 1.5 * (x - 7.6) * Math.exp(-((x - 7.6) ** 2) / 2) + 2.4 * wall(x);
export const bottom = (() => {
  let low = 7, high = 8.5;
  for (let i = 0; i < 40; i++) { const middle = (low + high) / 2; if (slope(middle) < 0) low = middle; else high = middle; }
  return (low + high) / 2;
})();
/** The error, counted from the lowest point. */
export const error = (x: number) => height(x) - height(bottom);

/** The next step of a method, and how much of it is speed kept from before. */
export function step(method: Method, now: Snapshot, rate: number) {
  const g = slope(now.at), time = now.time + 1;
  const first = method === "momentum" ? .9 * now.first + g : method === "adam" ? .9 * now.first + .1 * g : 0;
  const second = method === "adam" ? .999 * now.second + .001 * g * g : 0;
  const move = -rate * (method === "plain" ? g : method === "momentum" ? first
    : first / (1 - .9 ** time) / (Math.sqrt(second / (1 - .999 ** time)) + 1e-8));
  return { move, kept: method === "momentum" ? -rate * .9 * now.first : 0, next: { at: now.at + move, first, second, time } as Snapshot };
}
export const inside = (x: number) => x > -1 && x < 11;

/** Every place the ball has been. It stops early if a step throws it out of the picture. */
export function replay(method: Method, count: number, rate: number): Snapshot[] {
  const trail = [start];
  while (trail.length <= count) {
    const { next } = step(method, trail[trail.length - 1], rate);
    if (!inside(next.at)) break;
    trail.push(next);
  }
  return trail;
}
