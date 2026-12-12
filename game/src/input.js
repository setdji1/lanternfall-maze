// Keyboard, mouse and touch: held keys steer, a click or tap on a corridor
// walks the shortest path there, and a swipe nudges one cell.
import { DIRS } from "./maze.js";

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3,
};

export function attachInput(canvas, hooks) {
  const held = [];
  window.addEventListener("keydown", (event) => {
    if (event.code in KEY_DIRS) {
      event.preventDefault();
      const dir = KEY_DIRS[event.code];
      if (!held.includes(dir)) held.push(dir);
      hooks.onSteer(DIRS[dir]);
    } else if (event.code === "Space") {
      event.preventDefault();
      hooks.onDash();
    } else if (event.code === "KeyH") hooks.onCompass();
    else if (event.code === "KeyP" || event.code === "Escape") hooks.onPause();
    else if (event.code === "KeyR") hooks.onRestart();
    else if (event.code === "KeyM") hooks.onSound();
    else if (event.code === "Enter") hooks.onConfirm();
  });
  window.addEventListener("keyup", (event) => {
    if (!(event.code in KEY_DIRS)) return;
    const dir = KEY_DIRS[event.code];
    const at = held.indexOf(dir);
    if (at >= 0) held.splice(at, 1);
    if (held.length > 0) hooks.onSteer(DIRS[held[held.length - 1]]);
    else hooks.onSteer(null);
  });

  let touchStart = null;
  const cellFromEvent = (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    return hooks.cellAt(px, py);
  };
  canvas.addEventListener("pointerdown", (event) => {
    touchStart = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x, dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.hypot(dx, dy) > 42) {
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS[1] : DIRS[3]) : (dy > 0 ? DIRS[2] : DIRS[0]);
      hooks.onSwipe(dir);
      return;
    }
    const cell = cellFromEvent(event);
    if (cell) hooks.onWalkTo(cell);
  });
}
