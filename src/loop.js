// A steady beat: steps are planned slightly ahead on the audio clock, so timing does not
// depend on how busy the page is. onStep(step, time) returns the seconds until the next step.
export function createLoop({ now, onStep, ahead = () => 0.15, every = f => setInterval(f, 25), cancel = clearInterval }) {
  let timer = null;
  let next = 0;
  let step = 0;
  const tick = () => {
    const t = now();
    if (next < t - 0.1) next = t + 0.05; // back from a pause: carry on, do not catch up
    while (next < t + ahead()) next += onStep(step++, next);
  };
  const stop = () => { if (timer !== null) cancel(timer); timer = null; };
  return {
    start() { stop(); step = 0; next = now() + 0.08; timer = every(tick); tick(); },
    stop,
    running: () => timer !== null,
  };
}

// Browsers slow a hidden page's timers to about one per second: plan further ahead then.
export const aheadOfPage = () => (document.hidden ? 1.6 : 0.15);
