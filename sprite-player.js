// Plays sprite.js animations on a canvas. Shared by the mascot and the medallion pages.
(function () {
  const { SIZE, ANIMATIONS } = window.Sprite;

  // Returns play(name): plays that animation from its first frame, looping unless it is marked
  // `once`. play(null) stops and clears.
  window.createSpritePlayer = (canvas) => {
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    let timer = null;

    function draw(frame) {
      ctx.clearRect(0, 0, SIZE, SIZE);
      frame.forEach((row, y) => row.forEach((color, x) => {
        if (!color) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }));
    }

    return (name) => {
      clearInterval(timer);
      if (!name) {
        ctx.clearRect(0, 0, SIZE, SIZE);
        return;
      }
      const { frames, frameMs, once } = ANIMATIONS[name];
      let i = 0;
      draw(frames[0]);
      timer = setInterval(() => {
        if (once && i === frames.length - 1) return;
        i = (i + 1) % frames.length;
        draw(frames[i]);
      }, frameMs);
    };
  };
})();
