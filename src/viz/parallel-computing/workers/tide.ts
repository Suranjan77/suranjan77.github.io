export const minutes = [10, 9, 2, 2, 8, 7, 1, 1];
export const lanesOf = (share: number) => [...String(share)].map(d => Math.max(0, Math.min(3, Number(d) - 1)));
export const rounds = (replay: number) => [
  { share: 11223344, limit: [15, 16, 17][replay % 3] },
  { share: replay % 2 ? 44444444 : 11111111, limit: [11, 12, 13][replay % 3] },
  { share: replay % 2 ? 12443312 : 12343411, limit: replay % 2 ? 11 : 10 },
];
