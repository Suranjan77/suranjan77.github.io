"use client";

import { useEffect, useRef, useState } from "react";
import type { Floor } from "./floor";
import type { Day } from "./world";
import type { DepotView } from "./view";

/** The 3D picture of a depot. Three.js is fetched the first time one is shown. */
export default function Picture({ day, floor, label, onView, children }: {
  day: Day | null; floor?: Floor; label: string;
  /** Called with the view when it is ready and whenever its day or size changes, and with null when it goes. */
  onView: (view: DepotView | null) => void; children?: React.ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<DepotView | null>(null);
  const [failed, setFailed] = useState(false);
  const tell = useRef(onView);
  useEffect(() => { tell.current = onView; });

  useEffect(() => {
    let made: DepotView | null = null, gone = false;
    import("./view").then(({ DepotView }) => {
      if (gone || !canvas.current) return;
      made = new DepotView(canvas.current);
      setView(made);
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; setView(null); tell.current(null); made?.dispose(); };
  }, []);

  useEffect(() => {
    if (!view || !day || !canvas.current) return;
    view.setDay(day, floor);
    tell.current(view);
    const watch = new ResizeObserver(() => { view.resize(); tell.current(view); });
    watch.observe(canvas.current);
    return () => watch.disconnect();
  }, [view, day, floor]);

  return <div className="dp-picture">
    <canvas ref={canvas} role="img" aria-label={label} />
    {failed && <p className="dp-flat">This browser can’t draw the depot in 3D. The numbers and the chart below still work.</p>}
    {children}
  </div>;
}
