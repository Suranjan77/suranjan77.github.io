// Single-line polite captions with Refocus's 900 ms fade-out pause and 1.4 s CSS fade-in.
export function createCaptions(elOrLines, maybeLines) {
  let cap = null, lines = maybeLines;
  if (typeof elOrLines === 'string') cap = document.querySelector(elOrLines);
  else if (elOrLines && typeof elOrLines.nodeType === 'number') cap = elOrLines;
  else { lines = elOrLines; cap = document.getElementById('cap'); }
  if (!cap) {
    cap = document.createElement('div');
    cap.id = 'cap';
    cap.setAttribute('aria-live', 'polite');
    document.body.appendChild(cap);
  }
  let capKey = '', capTimer = 0;
  function say(k = '') {
    if (k === capKey) return;
    capKey = k;
    cap.classList.remove('on');
    clearTimeout(capTimer);
    if (k) {
      const text = (lines && k in lines) ? lines[k] : k;
      if (text) capTimer = setTimeout(() => { cap.textContent = text; cap.classList.add('on'); }, 900);
    }
  }
  say.say = say;
  say.el = cap;
  Object.defineProperty(say, 'key', { get: () => capKey });
  return say;
}
