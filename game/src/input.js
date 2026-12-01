// Keyboard and mouse: the helm answers at once, and a click on the chart sets a course.
// Keys are read live each frame; edge-triggered actions (sails, buying) fire once per press.

export function createInput(canvas, onWaypoint) {
  const input = {
    left: false,
    right: false,
    fire: false, // held: the guns keep firing as they reload
    sailUp: false,
    sailDown: false,
    keys: {},
  };

  const down = (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    input.keys[key] = true;
    if (key === 'a' || key === 'arrowleft') input.left = true;
    if (key === 'd' || key === 'arrowright') input.right = true;
    if (key === ' ') input.fire = true;
    if (key === 'w' || key === 'arrowup') input.sailUp = true;
    if (key === 's' || key === 'arrowdown') input.sailDown = true;
  };
  const up = (event) => {
    const key = event.key.toLowerCase();
    input.keys[key] = false;
    if (key === 'a' || key === 'arrowleft') input.left = false;
    if (key === 'd' || key === 'arrowright') input.right = false;
    if (key === ' ') input.fire = false;
  };

  // Click the chart to steer for that point; click the FIRE button to loose a volley.
  const click = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    onWaypoint(x, y);
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('click', click);
  return input;
}
