// The steps the medallion goes through when clicked. No DOM use, so it can be unit-tested.
// medallion.html styles each step through <body data-step="...">.
(function (root) {
  // ms: how long the step lasts before moving to `next`. Steps without ms wait for a click.
  // sprite: the sprite.js animation to play. clickTo: the step a click leads to.
  const STEPS = {
    badge: { clickTo: 'slam' },
    slam: { ms: 550, next: 'merged' },
    merged: { ms: 350, next: 'crack' }, // the single M on its own
    crack: { ms: 300, next: 'open' },
    open: { ms: 450, next: 'crawl' },
    crawl: { ms: 1200, next: 'rise', sprite: 'crawl' },
    rise: { ms: 600, next: 'stand', sprite: 'rise' },
    stand: { clickTo: 'spray', sprite: 'idle' },
    spray: { ms: 1600, next: 'stand', sprite: 'spray' },
  };

  // Calls onStep(name, step) on every change. With skipToStand, a click goes straight to standing.
  function createScene(onStep, { skipToStand = false } = {}) {
    let name = 'badge';
    let timer = null;

    function go(next) {
      clearTimeout(timer);
      name = next;
      const step = STEPS[name];
      onStep(name, step);
      if (step.ms) timer = setTimeout(() => go(step.next), step.ms);
    }

    return {
      reset: () => go('badge'),
      click() {
        const { clickTo } = STEPS[name];
        if (!clickTo) return; // already moving; ignore extra clicks
        go(skipToStand && name === 'badge' ? 'stand' : clickTo);
      },
    };
  }

  const api = { STEPS, createScene };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MedallionScene = api;
})(typeof window === 'undefined' ? globalThis : window);
