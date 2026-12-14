import { mul, type Mat2 } from "@/viz/kit/math/mat2";

const rotate: Mat2 = [0, -1, 1, 0];
const shear: Mat2 = [1, 1, 0, 1];

export const floorPlan = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]] as const;

export const orderExample = (order: number): Mat2 => order === 1 ? mul(shear, rotate) : mul(rotate, shear);
