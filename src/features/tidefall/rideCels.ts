type Spot = readonly [number, number];
/** Measured from the paintings, as fractions of a cell: where a rider sits, where the feet or the water meet the picture.
    Rows are headings (right, down and right, down, up and right, up). The dragon has six poses in each. */
export const boatSeat: readonly { seat: Spot; water: number }[] = [
  { seat: [0.5,0.481], water: 0.569 },
  { seat: [0.5,0.481], water: 0.569 },
  { seat: [0.5,0.481], water: 0.569 },
  { seat: [0.5,0.481], water: 0.569 },
  { seat: [0.5,0.481], water: 0.569 },
];
export const dragonCels: readonly (readonly { seat: Spot; feet: Spot }[])[] = [
  [{ seat: [0.629,0.451], feet: [0.565,0.634] }, { seat: [0.629,0.451], feet: [0.565,0.634] }, { seat: [0.629,0.451], feet: [0.565,0.634] }, { seat: [0.614,0.415], feet: [0.565,0.634] }, { seat: [0.629,0.408], feet: [0.565,0.634] }, { seat: [0.629,0.54], feet: [0.565,0.634] }],
  [{ seat: [0.589,0.493], feet: [0.54,0.625] }, { seat: [0.589,0.493], feet: [0.54,0.625] }, { seat: [0.589,0.493], feet: [0.54,0.625] }, { seat: [0.585,0.433], feet: [0.54,0.625] }, { seat: [0.589,0.433], feet: [0.54,0.625] }, { seat: [0.589,0.551], feet: [0.54,0.625] }],
  [{ seat: [0.5,0.529], feet: [0.5,0.618] }, { seat: [0.5,0.529], feet: [0.5,0.618] }, { seat: [0.5,0.529], feet: [0.5,0.618] }, { seat: [0.5,0.4], feet: [0.5,0.618] }, { seat: [0.5,0.35], feet: [0.5,0.618] }, { seat: [0.5,0.56], feet: [0.5,0.618] }],
  [{ seat: [0.592,0.402], feet: [0.54,0.594] }, { seat: [0.592,0.402], feet: [0.54,0.594] }, { seat: [0.592,0.402], feet: [0.54,0.594] }, { seat: [0.583,0.391], feet: [0.54,0.594] }, { seat: [0.592,0.371], feet: [0.54,0.594] }, { seat: [0.592,0.458], feet: [0.54,0.594] }],
  [{ seat: [0.5,0.35], feet: [0.5,0.563] }, { seat: [0.5,0.35], feet: [0.5,0.563] }, { seat: [0.5,0.35], feet: [0.5,0.563] }, { seat: [0.5,0.357], feet: [0.5,0.563] }, { seat: [0.5,0.337], feet: [0.5,0.563] }, { seat: [0.5,0.415], feet: [0.5,0.563] }],
];
