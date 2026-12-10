"use client";

import { useRef } from "react";
import { useCut } from "./useCut";

/** The home page's figure, engraved on arrival (see engraveFrontispiece.ts). */
export default function Frontispiece() {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useCut(canvas, () => import("./engraveFrontispiece").then(({ engraveFrontispiece }) => engraveFrontispiece()), 1200);
  return (
    <figure className="bk-frontis m-0">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Fig. 1: points scattered at random on the left gather, moving right, under a bell-shaped curve, which is engraved and washed in ochre on the right."
      />
      <figcaption className="bk-figs">
        <span className="bk-label">Fig. 1. Noise</span>
        <span className="bk-label">Fig. 2. Meaning</span>
      </figcaption>
    </figure>
  );
}
