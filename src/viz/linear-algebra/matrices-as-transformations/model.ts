export type Mat3 = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
];

export type Vec3 = readonly [number, number, number];

export type OrderId = "AB" | "BA";

export type SettingId =
  | "rigid"
  | "shear"
  | "stretch"
  | "flatten"
  | "turn-then-shear"
  | "shear-then-turn"
  | "inside-out";

export const MAX_TURN_DEG = 50;
export const MAX_TURN_RAD = (MAX_TURN_DEG * Math.PI) / 180;
export const FLAT_THRESHOLD = 0.05;

export function det3(m: Mat3): number {
  return (
    m[0] * (m[4] * m[8] - m[5] * m[7]) -
    m[1] * (m[3] * m[8] - m[5] * m[6]) +
    m[2] * (m[3] * m[7] - m[4] * m[6])
  );
}

export function mul3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

export function mv3(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

export function rotY(rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

export function lerpMat3(a: Mat3, b: Mat3, t: number): Mat3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
    a[3] + (b[3] - a[3]) * t,
    a[4] + (b[4] - a[4]) * t,
    a[5] + (b[5] - a[5]) * t,
    a[6] + (b[6] - a[6]) * t,
    a[7] + (b[7] - a[7]) * t,
    a[8] + (b[8] - a[8]) * t,
  ];
}

export const I3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const SHEAR3: Mat3 = [1, 0.8, 0, 0, 1, 0, 0, 0, 1];
export const STRETCH3: Mat3 = [1.6, 0.4, 0, 0, 1.25, 0, 0, 0, 1];
export const FLATTENED3: Mat3 = [1, 0.5, 1.5, 0, 1, 1, 0, 0, 0.02];
export const TURN3: Mat3 = rotY((35 * Math.PI) / 180);
export const AB: Mat3 = mul3(SHEAR3, TURN3);
export const BA: Mat3 = mul3(TURN3, SHEAR3);
export const INSIDE_OUT3: Mat3 = mul3([1, 0, 0, 0, 1, 0, 0, 0, -1], STRETCH3);

export const STRIP_SETTINGS: readonly { id: Exclude<SettingId, "inside-out">; label: string }[] = [
  { id: "rigid", label: "rigid" },
  { id: "shear", label: "shear" },
  { id: "stretch", label: "stretch" },
  { id: "flatten", label: "flatten" },
  { id: "turn-then-shear", label: "turn-then-shear" },
  { id: "shear-then-turn", label: "shear-then-turn" },
];

export function settingForStep(step: number, order: OrderId = "AB"): SettingId {
  switch (step) {
    case 0:
      return "rigid";
    case 1:
      return "shear";
    case 2:
      return "stretch";
    case 3:
      return "flatten";
    case 4:
      return order === "BA" ? "shear-then-turn" : "turn-then-shear";
    case 5:
      return "inside-out";
    default:
      return "rigid";
  }
}

export function matrixForStep(step: number, order: OrderId = "AB"): Mat3 {
  switch (settingForStep(step, order)) {
    case "rigid":
      return I3;
    case "shear":
      return SHEAR3;
    case "stretch":
      return STRETCH3;
    case "flatten":
      return FLATTENED3;
    case "turn-then-shear":
      return AB;
    case "shear-then-turn":
      return BA;
    case "inside-out":
      return INSIDE_OUT3;
  }
}

export function strokeDensity(m: Mat3): number {
  const a = Math.abs(det3(m));
  return a < 1e-12 ? Infinity : 1 / a;
}

const BASE_CORNERS: readonly Vec3[] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 0, 1],
  [0, 0, 1],
];

export function baseFootprint(m: Mat3): {
  points: readonly [number, number][];
  signedArea: number;
  reversed: boolean;
} {
  const points: [number, number][] = BASE_CORNERS.map((c) => {
    const p = mv3(m, c);
    return [p[0], p[2]];
  });
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[(i + 1) % points.length];
    sum += x0 * z1 - x1 * z0;
  }
  const signedArea = 0.5 * sum;
  return { points, signedArea, reversed: signedArea < 0 };
}
