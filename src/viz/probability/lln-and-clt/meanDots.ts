/** Place one dot per visible mean. Appending rows keeps every earlier dot in place. */
export function placeMeans(means: readonly number[], lo: number, hi: number) {
  const dots: { index: number; x: number; level: number }[] = [];
  let below = 0;
  let above = 0;
  let highest = 0;

  means.forEach((mean, index) => {
    if (mean < lo) {
      below++;
      return;
    }
    if (mean > hi) {
      above++;
      return;
    }
    const x = (mean - lo) / (hi - lo);
    // Keep the data coordinate exact. Find an unused height near that coordinate.
    const occupied = new Set(dots.filter(dot => Math.abs(dot.x - x) < 0.021).map(dot => dot.level));
    let level = 0;
    while (occupied.has(level)) level++;
    dots.push({ index, x, level });
    highest = Math.max(highest, level);
  });

  return { dots, below, above, highest };
}