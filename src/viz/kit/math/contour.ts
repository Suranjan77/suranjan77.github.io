/**
 * Marching squares: line segments where a sampled scalar field crosses a
 * level. The grid is row-major, nx × ny samples, row 0 at the top.
 */
export type Segment = [number, number, number, number];

export interface Grid {
  nx: number;
  ny: number;
  values: Float64Array;
}

/** Samples f on an nx × ny grid over the domain (row 0 is the largest y). */
export function sampleGrid(
  f: (x: number, y: number) => number,
  domain: { x: readonly [number, number]; y: readonly [number, number] },
  nx: number,
  ny: number,
): Grid {
  const values = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const y = domain.y[1] - ((domain.y[1] - domain.y[0]) * j) / (ny - 1);
    for (let i = 0; i < nx; i++) {
      const x = domain.x[0] + ((domain.x[1] - domain.x[0]) * i) / (nx - 1);
      values[j * nx + i] = f(x, y);
    }
  }
  return { nx, ny, values };
}

/**
 * Segments of the contour at `level`, in grid coordinates (i along x from 0
 * to nx − 1, j along rows from 0 to ny − 1). Saddle cells are split by the
 * centre value.
 */
export function contourSegments(grid: Grid, level: number): Segment[] {
  const { nx, ny, values } = grid;
  const out: Segment[] = [];
  const lerp = (a: number, b: number) => (level - a) / (b - a);
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const tl = values[j * nx + i];
      const tr = values[j * nx + i + 1];
      const br = values[(j + 1) * nx + i + 1];
      const bl = values[(j + 1) * nx + i];
      const code = (tl > level ? 8 : 0) | (tr > level ? 4 : 0) | (br > level ? 2 : 0) | (bl > level ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const top: [number, number] = [i + lerp(tl, tr), j];
      const right: [number, number] = [i + 1, j + lerp(tr, br)];
      const bottom: [number, number] = [i + lerp(bl, br), j + 1];
      const left: [number, number] = [i, j + lerp(tl, bl)];
      const seg = (a: [number, number], b: [number, number]) => out.push([a[0], a[1], b[0], b[1]]);
      switch (code) {
        case 1:
        case 14:
          seg(left, bottom);
          break;
        case 2:
        case 13:
          seg(bottom, right);
          break;
        case 3:
        case 12:
          seg(left, right);
          break;
        case 4:
        case 11:
          seg(top, right);
          break;
        case 6:
        case 9:
          seg(top, bottom);
          break;
        case 7:
        case 8:
          seg(left, top);
          break;
        case 5:
        case 10: {
          const centre = (tl + tr + br + bl) / 4;
          if ((centre > level) === (code === 5)) {
            seg(left, top);
            seg(bottom, right);
          } else {
            seg(left, bottom);
            seg(top, right);
          }
          break;
        }
      }
    }
  }
  return out;
}

/** Levels evenly spaced in a transformed value (default: equally spaced). */
export function levels(min: number, max: number, count: number, transform: (t: number) => number = (t) => t): number[] {
  return Array.from({ length: count }, (_, k) => min + (max - min) * transform((k + 1) / (count + 1)));
}
