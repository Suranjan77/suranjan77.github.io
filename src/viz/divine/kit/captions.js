// Single-line polite captions with Refocus's 900 ms fade-out pause and 1.4 s CSS fade-in.
// In the site the caption element is the stage's own (host.caption); the fade is the
// .divine-cap / .divine-cap.on rule in site.css.
export function createCaptions(el, lines) {
  const cap = el;
  let capKey = '', capTimer = 0;
  function say(k = '') {
    if (k === capKey || !cap) return;
    capKey = k;
    cap.classList.remove('on');
    clearTimeout(capTimer);
    if (k) {
      const text = (lines && k in lines) ? lines[k] : k;
      if (text) capTimer = setTimeout(() => { if (!cap.isConnected) return; cap.textContent = text; cap.classList.add('on'); }, 900);
    }
  }
  say.say = say;
  say.el = cap;
  Object.defineProperty(say, 'key', { get: () => capKey });
  return say;
}
