// One lesson can have several controls on its canvas — handles, dials, choices.
// The registry routes every press on the ink to the nearest control, keeps each
// control's hidden keyboard element (its proxy) in the overlay, and draws and
// disposes them all together.

/**
 * A control is a handle, dial or choice a lesson puts on the canvas.
 *
 * @typedef {object} Control
 * @property {HTMLElement} proxy the hidden keyboard element, kept in the overlay
 * @property {number} grab the farthest world distance that still takes a press
 * @property {number} value the control's current value
 * @property {number} target the value the control is easing towards
 * @property {boolean} dragging true while a press is held on the control
 * @property {(wx: number, wy: number) => number} hit distance from a world point
 * @property {(wx: number, wy: number) => void} press a press landed on the control
 * @property {(wx: number, wy: number) => void} move the held press moved
 * @property {() => void} release the press lifted
 * @property {(v: number, instant: boolean) => void} set move the value, eased or instantly
 * @property {(fn: () => void) => void} onChange watch the value
 * @property {(ctx: CanvasRenderingContext2D) => void} draw the control
 * @property {() => void} [place] put the proxy back over the handle (after a resize)
 * @property {() => void} dispose tear the control down
 */

export function createControls(sheet, overlay) {
  /** @type {Control[]} */
  const list = [];
  /** @type {(dx: number, dy: number, phase: 'start' | 'move' | 'end') => void} */
  let freeDrag = null;
  /** @type {Control | null} */
  let active = null;
  let freeFrom = null;
  let pid = -1;

  const onPointerDown = e => {
    const [wx, wy] = sheet.toWorld(e.clientX, e.clientY);
    let best = null, dist = Infinity;
    for (const c of list) {
      if (c.proxy.hidden) continue;
      const d = c.hit(wx, wy);
      if (d <= c.grab && d < dist) { best = c; dist = d; }
    }
    pid = e.pointerId;
    try { sheet.ink.setPointerCapture(e.pointerId); } catch {}
    if (best) { active = best; best.press(wx, wy); best.proxy.focus({ preventScroll: true }); return; }
    if (freeDrag && !sheet.mobile()) { freeFrom = [e.clientX, e.clientY]; freeDrag(0, 0, 'start'); }
  };
  const onPointerMove = e => {
    if (e.pointerId !== pid) return;
    if (active) { const [wx, wy] = sheet.toWorld(e.clientX, e.clientY); active.move(wx, wy); return; }
    if (freeFrom) { freeDrag(e.clientX - freeFrom[0], e.clientY - freeFrom[1], 'move'); freeFrom = [e.clientX, e.clientY]; sheet.invalidate(); }
  };
  const onPointerUp = e => {
    if (e.pointerId !== pid) return;
    if (active) active.release(); else if (freeFrom) freeDrag(0, 0, 'end');
    active = null; freeFrom = null; pid = -1;
    sheet.invalidate();
  };

  sheet.ink.addEventListener('pointerdown', onPointerDown);
  sheet.ink.addEventListener('pointermove', onPointerMove);
  sheet.ink.addEventListener('pointerup', onPointerUp);
  sheet.ink.addEventListener('pointercancel', onPointerUp);

  return {
    /** Append a control's proxy to the overlay and remember the control. */
    add(control) { overlay.appendChild(control.proxy); list.push(control); return control; },
    /** Set the handler for presses that no control takes. */
    onFreeDrag(fn) { freeDrag = fn; },
    /** Draw every control, in the order added; each proxy follows its handle through a resize. */
    draw(ctx) { for (const c of list) { c.place?.(); c.draw(ctx); } },
    dispose() {
      sheet.ink.removeEventListener('pointerdown', onPointerDown);
      sheet.ink.removeEventListener('pointermove', onPointerMove);
      sheet.ink.removeEventListener('pointerup', onPointerUp);
      sheet.ink.removeEventListener('pointercancel', onPointerUp);
      for (const c of list) c.dispose();
      for (const c of list) c.proxy.remove();
    },
  };
}