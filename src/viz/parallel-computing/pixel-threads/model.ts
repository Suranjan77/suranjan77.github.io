/** How many groups hold pixels of both kinds. */
export function mixedWarps(bright: readonly number[], width: number) {
  const groups = new Map<number, number>();
  for (const index of new Set(bright)) {
    const group = Math.floor(index / width);
    groups.set(group, (groups.get(group) ?? 0) + 1);
  }
  return [...groups.values()].filter((n) => n < width).length;
}
