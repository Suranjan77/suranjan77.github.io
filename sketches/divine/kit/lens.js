// Pointer parallax with Refocus's 3/s easing and per-mote depth-of-field parallax GLSL helper.
export const LENS_GLSL = `vec2 lens(vec2 pos,float z,float foc,float scale,vec2 par,float unit){ return pos*scale+par*z*(1.-foc)*unit*30.; }\n`;

export function createLens(canvas = '#c', opts = {}) {
  const c = typeof canvas === 'string' ? document.querySelector(canvas) : canvas;
  // parallax: 0 keeps every grain where the maths puts it (lesson scenes); 1 is Refocus's multiplane drift.
  const rate = opts.rate ?? 3, amount = opts.parallax ?? 1, reduced = (opts.reduced ?? matchMedia('(prefers-reduced-motion: reduce)').matches) || amount === 0;
  const par = [0, 0], parT = [0, 0];
  let ptr = null;

  c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    if (!reduced) { parT[0] = ((e.clientX - r.left) / (r.width || 1) - 0.5) * 2 * amount; parT[1] = -((e.clientY - r.top) / (r.height || 1) - 0.5) * 2 * amount; }
    ptr = { x: e.clientX - r.left, y: e.clientY - r.top };
  });
  c.addEventListener('pointerleave', () => { ptr = null; parT[0] = parT[1] = 0; });

  function step(dt) {
    if (reduced) { par[0] = par[1] = 0; return par; }
    const a = Math.min(1, dt * rate);
    par[0] += (parT[0] - par[0]) * a; par[1] += (parT[1] - par[1]) * a;
    return par;
  }

  function world(W, H, scale = Math.min(W, H) * 0.44) {
    if (!ptr) return null;
    const cw = c.clientWidth || W, ch = c.clientHeight || H;
    return [((ptr.x / cw - 0.5) * W) / scale, -((ptr.y / ch - 0.5) * H) / scale];
  }

  return { par, step, update: step, world, get ptr() { return ptr; }, get pointer() { return ptr; } };
}
