/** Coordinates for the heights figure: the line on the left, the sideways pile on the right, one height scale. */
export const VIEW = { w: 720, h: 440 } as const;

/** 130 cm at y 400, 210 cm at y 40: 4.5 px per cm. */
export const yOfHeight = (cm: number) => 400 - (cm - 130) * 4.5;

/** Place 0 at x 60, place 1 at x 460. */
export const xOfPlace = (place: number) => 60 + place * 400;

export const PILE_X0 = 490;
export const PILE_LEN = 210;

/** Fixed density at the pile's right edge (per cm), the same for every group. */
export const DENSITY_MAX = 0.14;

export const barLength = (density: number) => (Math.min(density, DENSITY_MAX) / DENSITY_MAX) * PILE_LEN;

export const QUARTER_FILLS = ["#e6cfa8", "#c9a36a", "#a27f4c", "#7d6142"] as const;
