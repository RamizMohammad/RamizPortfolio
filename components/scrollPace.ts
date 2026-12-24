/** The scroll pace the animations were designed for: one screen in this many milliseconds. */
const EASY = 1200;
/** Even a full-speed flick leaves an entrance a few frames to be seen in. */
const FASTEST = 14;
/** The browser reports nothing while the page is still; after this long the scroll is over. */
const STILL = 140;

let rate = 1;
let speed = 0; // px per ms, smoothed
let y = 0;
let at = 0;
let raf = 0;

/** How much faster than normal animations should play right now: 1 at reading pace, more when scrolling fast. */
export const scrollRate = () => rate;
/** Where the page is heading, in px per ms (down only). */
export const scrollSpeed = () => speed;

/**
 * Plays every one-off animation in the page at the scroll's pace. Only its speed changes, so delays and
 * staggers keep their shape. One that is already running can speed up but never slows down half way.
 * Endless ones (the flying Shipyard logos, the marquees) and those tied to the scroll position are left alone.
 */
function pace() {
  for (const a of document.getAnimations()) {
    if (a.timeline !== document.timeline || a.playState !== "running" || a.playbackRate >= rate) continue;
    const effect = a.effect as KeyframeEffect | null;
    if (effect?.getTiming().iterations === Infinity || !effect?.target?.closest("main")) continue;
    a.updatePlaybackRate(rate);
  }
}

/** Follows the scroll and calls `onFrame` on every frame while it is faster than normal. Returns a stop function. */
export function followScroll(onFrame: () => void) {
  y = window.scrollY;
  at = performance.now();
  let last = 0;

  const frame = () => {
    raf = 0;
    if (performance.now() - last > STILL) {
      rate = 1;
      speed = 0;
      return;
    }
    if (rate > 1) {
      onFrame();
      pace();
    }
    raf = requestAnimationFrame(frame);
  };
  const onScroll = () => {
    const now = performance.now();
    // The first movement after a pause didn't take the whole pause, so the gap is capped.
    const v = (window.scrollY - y) / Math.min(Math.max(now - at, 8), 100);
    // Quick to speed up, a little slower to calm down.
    const a = Math.abs(v);
    const s = Math.abs(speed);
    speed = Math.sign(v || speed) * (a > s ? a : s + (a - s) * 0.25);
    rate = Math.min(FASTEST, Math.max(1, (Math.abs(speed) * EASY) / window.innerHeight));
    y = window.scrollY;
    at = last = now;
    if (!raf) raf = requestAnimationFrame(frame);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(raf);
    raf = 0;
    rate = 1;
    speed = 0;
  };
}
