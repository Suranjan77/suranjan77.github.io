/** Eight of the twelve codes have digits that add up to 10. */
export const parcels = ["0019", "9100", "1234", "4321", "2341", "2530", "5311", "5410", "6664", "1618", "9721", "6499"] as const;
export const shelves = 10;

/** Start with 0. For each digit, multiply what you have and add the digit. Returns every total on the way. */
export function totals(code: string, times: number): number[] {
  let total = 0;
  return [...code].map(digit => (total = total * times + Number(digit)));
}

export function shelfFor(code: string, times: number): number {
  return totals(code, times).at(-1)! % shelves;
}

/** Every shelf with its parcels, in the order they arrived. */
export function stock(codes: readonly string[], times: number): string[][] {
  const all = Array.from({ length: shelves }, () => [] as string[]);
  for (const code of codes) all[shelfFor(code, times)].push(code);
  return all;
}

/** Go to one shelf and read its labels until the code turns up. If it never does, every label there was read. */
export function lookUp(code: string, shelf: readonly string[]) {
  const at = shelf.indexOf(code);
  return { found: at >= 0, read: at < 0 ? shelf.length : at + 1 };
}
