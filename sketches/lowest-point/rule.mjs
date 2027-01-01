export const heights = [0, 4, 2, 3];

export function inspect(i) {
  if (!Number.isInteger(i) || i < 0 || i >= heights.length) {
    throw new RangeError('index out of range');
  }
  const neighbours = [];
  if (i > 0) neighbours.push(i - 1);
  if (i < heights.length - 1) neighbours.push(i + 1);
  let next = null;
  for (const neighbour of neighbours) {
    if (heights[neighbour] < heights[i] &&
        (next === null || heights[neighbour] < heights[next])) next = neighbour;
  }
  return { neighbours, next };
}

export function walk(i) {
  const path = [i];
  while (true) {
    const { next } = inspect(i);
    if (next === null) return path;
    i = next;
    path.push(i);
  }
}
