import { readStill, stillKey } from "./memory";

/** Whether Thopa stays still, and a change event, in place of the bare media query. */
export type Stillness = {
  readonly matches: boolean;
  addEventListener(type: "change", listener: () => void, options?: AddEventListenerOptions): void;
};

/**
 * Thopa stays still only when the device asks for reduced motion and the reader chose
 * "keep still" on this device. Mirrors the answer on <html data-pip-still> for the stylesheets.
 */
export function stillness(signal: AbortSignal): Stillness {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const events = new EventTarget();
  const decide = () => {
    const value = query.matches && readStill();
    root.toggleAttribute("data-pip-still", value);
    return value;
  };
  let still = decide();
  const update = () => {
    const next = decide();
    if (next === still) return;
    still = next;
    events.dispatchEvent(new Event("change"));
  };
  query.addEventListener("change", update, { signal });
  window.addEventListener("pip:motion", update, { signal });
  window.addEventListener("storage", e => { if (e.key === stillKey || e.key === null) update(); }, { signal });
  signal.addEventListener("abort", () => root.removeAttribute("data-pip-still"), { once: true });
  return {
    get matches() { return still; },
    addEventListener: (type, listener, options) => events.addEventListener(type, listener, options),
  };
}
