// Top-left position that puts a square window in the bottom-right corner of a display.
function cornerPosition(bounds, size, margin) {
  return {
    x: bounds.x + bounds.width - size - margin,
    y: bounds.y + bounds.height - size - margin,
  };
}

module.exports = { cornerPosition };
