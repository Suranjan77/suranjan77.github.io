import { DAY, helped, NEVER, PER_MINUTE, stepsEach, type Day, type Method } from "./world";

export const NAMES: Record<Method, string> = {
  row: "One long row", order: "One row, in number order", ten: "10 shelves, by last digit",
  thousand: "1,000 shelves, by last three digits", rule: "Your rule",
};
export const HOW: Record<Method, string> = {
  row: "New parcels go at the end. To find one, start at the front.",
  order: "To find one, look in the middle and drop the wrong half. A new parcel pushes every later one along.",
  ten: "The last digit is the shelf. Then look along that shelf.",
  thousand: "The last three digits are the shelf. Then look along that shelf.",
  rule: "Your program names the shelf. Then the clerk looks along that shelf.",
};

/** Steps, said as a person would: "12 steps", or the time they take when there are many. */
export function took(steps: number): string {
  const n = Math.max(1, Math.round(steps)), minutes = n / PER_MINUTE;
  const time = minutes < 1 ? `${n * 3} seconds` : minutes < 90 ? `${Math.round(minutes)} minute${Math.round(minutes) === 1 ? "" : "s"}` : `${(minutes / 60).toFixed(1)} hours`;
  return `${n.toLocaleString("en-GB")} step${n === 1 ? "" : "s"}, or ${time}`;
}

/** One sentence or two on how a depot's day went, with the reason. */
export function verdict(day: Day): string {
  const all = day.visits.length, done = helped(day, DAY), courier = day.visits[0].kind === "courier";
  const start = done === all ? `helped all ${all} visitors.` : `helped ${done} of ${all}, and ${all - done} left with nothing done.`;
  const main = stepsEach(day, courier ? "courier" : "collect"), bring = stepsEach(day, "deliver");
  const what = courier ? "A round" : "Finding a parcel";
  if (day.method === "order" && !courier) {
    const stuck = day.visits.find((v) => v.starts !== NEVER && v.ends === NEVER && v.kind === "deliver");
    if (stuck) return `${start} Finding is quick here, but at closing time the clerk was still moving parcels along to make room for a new one.`;
    if (main && bring) return `${start} Finding a parcel took ${took(main)}. Making room for a new one took ${took(bring)}.`;
  }
  if (main === null) return `${start} The first visitor’s parcel was still not found at closing time.`;
  return `${start} ${what} took ${took(main)} on average.`;
}
/** The largest shelf, for a rule that crowds one. */
export function fullest(day: Day): { shelf: number; parcels: number; used: number } | null {
  if (!day.shelfOf) return null;
  const load = new Map<number, number>();
  for (const s of day.shelfOf.subarray(0, day.stock)) load.set(s, (load.get(s) ?? 0) + 1);
  let shelf = 0, parcels = 0;
  for (const [s, n] of load) if (n > parcels) { shelf = s; parcels = n; }
  return { shelf, parcels, used: load.size };
}
