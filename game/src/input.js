// Emberfall — keyboard + mouse input, in one place.
// Keys are tracked by code (KeyW, KeyE, KeyC, KeyB, Digit1..Digit5, KeyQ,
// ShiftLeft, arrows). The mouse is tracked in canvas pixels; the game turns
// it into world space with the camera.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    clicked: false, // consumed by the game loop each frame
    clickedAt: { x: 0, y: 0 },
    justPressed: new Set(), // keys pressed this frame (consumed by the loop)
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!input.keys.has(e.code)) input.justPressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const r = canvas.getBoundingClientRect();
    input.mouseDown = true;
    input.clicked = true;
    input.clickedAt = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  // The game loop calls this after each frame to clear edge triggers.
  input.endFrame = () => {
    input.clicked = false;
    input.justPressed.clear();
  };
  return input;
}
