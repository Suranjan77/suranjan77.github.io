/** The days in the tree and forest lessons: a kite day (0) or a beach day (1). */
export const dayNames = ["kite", "beach"] as const;
export const dayColours = ["#28584e", "#a8442b"] as const;
/** The model's two numbers as a temperature and a wind speed. */
export const warmthOf = (x: number) => 18 + 4 * x;
export const windOf = (y: number) => 15 + 5 * y;

/** A kite or a parasol, about 40 wide at size 40. Two shapes, so colour is not needed. */
export function DayMark({ kind, size }: { kind: number; size: number }) {
  return <g transform={`scale(${size / 40})`} stroke="#fffaf0" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
    {kind ? <><path d="M0-14V18" stroke="#382e27" strokeWidth="4" /><path d="M-19 2A19 19 0 0 1 19 2Q12-3 6 2 0-3-6 2-12-3-19 2Z" fill="#c2543a" stroke="#5e2415" /></>
      : <><path d="M0 12q8 3 2 6t4 6" fill="none" stroke="#382e27" strokeWidth="3" /><path d="M0-20L13-4 0 13-13-4Z" fill="#3f8a74" stroke="#12382f" /><path d="M0-20V13M-13-4H13" stroke="#dcefe4" strokeWidth="2" /></>}
  </g>;
}
