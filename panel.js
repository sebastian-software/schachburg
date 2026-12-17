// Shared by the junior journey and the school, whose panels repaint often.
const $ = (s) => document.querySelector(s);

// One live region from index.html outlives every repaint, so screen readers
// announce Hugo's text, including the first one.
export function announce(text) {
  const live = $("#hugoLive");
  if (live && live.textContent !== text) live.textContent = text;
}

// Repainting replaces the panel buttons; keep keyboard focus on the same one.
export function keepFocus(paint, fallback = "#study button:not(:disabled)") {
  const was = document.activeElement?.closest("#study, #top") && document.activeElement;
  const key = was && (was.id ? "#" + was.id
    : was.dataset.branch ? '[data-branch="' + was.dataset.branch + '"]' : "");
  paint();
  if (!was || was.isConnected) return;
  const target = key && document.querySelector(key);
  (target && !target.disabled && target.offsetParent ? target : $(fallback))?.focus();
}
