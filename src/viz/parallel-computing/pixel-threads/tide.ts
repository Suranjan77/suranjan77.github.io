import { mixedWarps } from "./model";

export const slots = Array.from({length:8}, (_, i) => i);
export const sun = (mask: number, i: number) => !!(mask >> i & 1);
export const waste = (mask: number) => 4 * mixedWarps(slots.filter(i => sun(mask, i)), 4);
export const swap = (mask: number, a: number, b: number) => sun(mask,a) === sun(mask,b) ? mask : mask ^ 1 << a ^ 1 << b;
export const orders = (replay: number) => [
  { mask: [0x17,0x8e,0xe8][replay%3], limit: 0 },
  { mask: [0x65,0x5a,0x3c][replay%3], limit: 0 },
  { mask: [0x67,0x52,0x99,0x77][replay%4], limit: replay%4 === 2 ? 0 : 4 },
];
