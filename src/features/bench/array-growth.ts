export type GrowthRule = "+16" | "+1000" | "×2" | "×3" | "+100";

export const INITIAL_CAPACITY = 16;

/** An append to a full block copies its old items before writing the new item. */
export function growth(n: number, rule: GrowthRule): { copies: number; capacity: number } {
  if (rule === "×2" || rule === "×3") {
    const factor = rule === "×2" ? 2 : 3;
    let capacity = INITIAL_CAPACITY;
    let copies = 0;
    while (capacity < n) {
      copies += capacity;
      capacity *= factor;
    }
    return { copies, capacity };
  }

  const increment = Number(rule);
  const resizes = Math.max(0, Math.ceil((n - INITIAL_CAPACITY) / increment));
  return {
    copies: resizes * INITIAL_CAPACITY + increment * (resizes * (resizes - 1) / 2),
    capacity: INITIAL_CAPACITY + increment * resizes,
  };
}

export function growthTrial(n: number, rule: GrowthRule) {
  const { copies, capacity } = growth(n, rule);
  const empty = capacity - n;
  return {
    copies, capacity, empty,
    withinCopies: copies < 2 * n,
    withinSpace: 2 * empty <= capacity,
  };
}
