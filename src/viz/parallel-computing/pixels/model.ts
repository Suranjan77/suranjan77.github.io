const sequence = (n: number) => Array.from({ length: n }, (_, i) => i);

export function pixelOrder(rows: number, width: number, byColumn: boolean) {
  return sequence(rows * width).map((i) => byColumn ? (i % rows) * width + Math.floor(i / rows) : i);
}

/** Each access brings its whole aligned group. The model keeps exactly one group. */
export function cacheReads(addresses: readonly number[], group: number) {
  let previous = -1;
  return addresses.map((address) => {
    const block = Math.floor(address / group);
    const hit = previous === block;
    previous = block;
    return { address, hit, first: block * group };
  });
}
