// Lifetime of one mounted Divine scene: every frame, timer, listener, worker and
// late async result goes through a scope, so unmounting (client-side navigation
// between lessons) stops everything at once and nothing touches a dead context.

/** @typedef {ReturnType<typeof createScope>} Scope */

export function createScope() {
  const cleanups = [];
  const rafs = new Set();
  const timers = new Set();
  let disposed = false;

  const scope = {
    get disposed() { return disposed; },
    /** requestAnimationFrame that is cancelled on dispose. */
    raf(fn) {
      if (disposed) return 0;
      const id = requestAnimationFrame((t) => { rafs.delete(id); if (!disposed) fn(t); });
      rafs.add(id);
      return id;
    },
    caf(id) { cancelAnimationFrame(id); rafs.delete(id); },
    timeout(fn, ms = 0) {
      if (disposed) return 0;
      const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms);
      timers.add(id);
      return id;
    },
    clearTimeout(id) { clearTimeout(id); timers.delete(id); },
    /** addEventListener that is removed on dispose. */
    on(target, type, fn, opts) {
      if (disposed || !target) return () => {};
      const wrapped = (e) => { if (!disposed) fn(e); };
      target.addEventListener(type, wrapped, opts);
      const off = () => target.removeEventListener(type, wrapped, opts);
      cleanups.push(off);
      return off;
    },
    /** Track a Worker (terminated on dispose) and return it. */
    worker(w) { cleanups.push(() => { try { w.terminate(); } catch { /* ignore */ } }); return w; },
    /** Run fn on dispose. */
    add(fn) { if (disposed) fn(); else cleanups.push(fn); },
    /** A promise that never settles once the scope is gone, so late results are dropped. */
    guard(promise) {
      return new Promise((resolve, reject) => {
        promise.then((v) => { if (!disposed) resolve(v); }, (e) => { if (!disposed) reject(e); });
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      rafs.forEach((id) => cancelAnimationFrame(id)); rafs.clear();
      timers.forEach((id) => clearTimeout(id)); timers.clear();
      for (let i = cleanups.length - 1; i >= 0; i--) { try { cleanups[i](); } catch { /* ignore */ } }
      cleanups.length = 0;
    },
  };
  return scope;
}

const scopes = new WeakMap();
export const bindScope = (gl, scope) => scopes.set(gl, scope);
/** The scope a GL context was created in (kit modules use it for their own timers). */
export const scopeOf = (gl) => scopes.get(gl) || null;
