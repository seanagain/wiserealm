// iPad Safari zooms in when you tap fast twice (and on pinches), even with the viewport set. Game
// pages call noTapZoom() to stop that. A quick second tap still works: the zoom is cancelled and
// the tap is passed on as a normal click. Text boxes are left alone so typing works as usual.
export function noTapZoom() {
  let lastTouch = 0, sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; if (t) { sx = t.clientX; sy = t.clientY; } }, { passive: true });
  document.addEventListener('touchend', e => {
    const now = Date.now(), quick = now - lastTouch < 350;
    lastTouch = now;
    if (!quick || e.touches.length || e.changedTouches.length !== 1) return;
    const touch = e.changedTouches[0];
    if (Math.hypot(touch.clientX - sx, touch.clientY - sy) > 12) return; // a swipe or scroll, not a tap
    const t = e.target instanceof Element ? e.target : e.target.parentElement;
    if (!t || t.closest('input, textarea, select, [contenteditable]')) return;
    e.preventDefault(); // stops the zoom, but also the tap's own click…
    if (t.closest('[disabled]')) return;
    const hit = t.closest('button, a, label');
    if (hit) hit.click(); // …so pass the tap on
    else t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: touch.clientX, clientY: touch.clientY }));
  }, { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
}
