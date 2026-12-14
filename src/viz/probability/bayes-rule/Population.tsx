"use client";

import { useEffect, useRef } from "react";
import type { counts } from "./experiment";

const columns = 40;
const rows = 25;
const spacing = 24;
const mark = 17;
const capacity = columns * rows;

export default function Population({ tally, filtered }: { tally: ReturnType<typeof counts>; filtered: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, columns * spacing, rows * spacing);

    for (let index = 0; index < Math.min(capacity, Math.ceil(tally.total)); index++) {
      const x = (index % columns) * spacing + (spacing - mark) / 2;
      const y = Math.floor(index / columns) * spacing + (spacing - mark) / 2;
      context.strokeStyle = "#978576";
      context.lineWidth = 1.25;
      context.strokeRect(x, y, mark, mark);
    }

    const segments = [
      { end: tally.truePositive, affected: true, positive: true },
      { end: tally.affected, affected: true, positive: false },
      { end: tally.affected + tally.falsePositive, affected: false, positive: true },
      { end: tally.total, affected: false, positive: false },
    ];
    let start = 0;
    for (const { end, affected, positive } of segments) {
      if (end <= start) continue;
      for (let index = Math.floor(start); index < Math.min(capacity, Math.ceil(end)); index++) {
        const x = (index % columns) * spacing + (spacing - mark) / 2;
        const y = Math.floor(index / columns) * spacing + (spacing - mark) / 2;
        const left = Math.max(index, start) - index;
        const right = Math.min(index + 1, end) - index;
        context.save();
        context.beginPath();
        context.rect(x + left * mark, y, (right - left) * mark, mark);
        context.clip();
        context.globalAlpha = filtered && !positive ? 0.08 : 1;
        context.fillStyle = affected ? "#e7af97" : "#c4d2ca";
        context.fillRect(x, y, mark, mark);
        context.strokeStyle = affected ? "#91412a" : "#3a6255";
        context.lineWidth = 1.65;
        context.beginPath();
        context.moveTo(x + 1, y + mark - 1);
        context.lineTo(x + mark - 1, y + 1);
        if (affected) {
          context.moveTo(x + 1, y + 1);
          context.lineTo(x + mark - 1, y + mark - 1);
        }
        context.stroke();
        context.restore();
      }
      start = end;
    }
  }, [tally.affected, tally.falsePositive, tally.total, tally.truePositive, filtered]);

  return <canvas ref={canvas} className="bayes-population" width={columns * spacing} height={rows * spacing} aria-hidden="true" />;
}
