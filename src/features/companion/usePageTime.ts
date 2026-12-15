import { useEffect, useState } from "react";

// Count time with this page visible. There is no ticking timer while Pip is exploring.
export function usePageTime(open: boolean) {
  const [seconds, setSeconds] = useState(0);
  const [clock] = useState(() => ({ elapsed: 0, since: document.hidden ? null : performance.now() }));
  useEffect(() => {
    let timer: number | undefined;
    function update() {
      const now = performance.now();
      if (clock.since !== null) clock.elapsed += now - clock.since;
      clock.since = document.hidden ? null : now;
      if (open) setSeconds(Math.floor(clock.elapsed / 1000));
    }
    function visibility() {
      window.clearInterval(timer);
      update();
      if (open && !document.hidden) timer = window.setInterval(update, 1000);
    }
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [clock, open]);
  return seconds;
}
