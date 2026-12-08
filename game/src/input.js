// Keyboard and mouse input for a CSS-scaled canvas. Held keys live in a Set of lowercase
// event codes; the pointer is stored in 1280x720 logical coordinates. Edge-triggered clicks sit
// in pressMemory until the loop calls state.consumeClicks(), so a press is never lost or doubled.
import { FIELD } from './config.js';

const PREVENT = new Set(['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'space']);

export function createInput(canvas) {
  const state = {
    keys: new Set(),
    pointer: { x: FIELD.width / 2, y: FIELD.height / 2, inside: false, down: false },
    pressMemory: { shootClicked: false, passClicked: false },
    consumeClicks() {
      const clicks = { shootClicked: this.pressMemory.shootClicked, passClicked: this.pressMemory.passClicked };
      this.pressMemory.shootClicked = false;
      this.pressMemory.passClicked = false;
      return clicks;
    },
  };

  function track(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    state.pointer.x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    state.pointer.y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    state.pointer.inside = event.clientX >= rect.left && event.clientX <= rect.right
      && event.clientY >= rect.top && event.clientY <= rect.bottom;
  }

  function onKeyDown(event) {
    const code = event.code.toLowerCase();
    state.keys.add(code);
    if (code === 'space' && !event.repeat) state.pressMemory.passClicked = true;
    if (PREVENT.has(code)) event.preventDefault();
  }
  function onKeyUp(event) {
    state.keys.delete(event.code.toLowerCase());
  }
  function onBlur() {
    state.keys.clear();
    state.pointer.down = false;
    state.pressMemory.shootClicked = false;
    state.pressMemory.passClicked = false;
  }
  function onMove(event) {
    track(event);
  }
  function onPointerDown(event) {
    track(event);
    state.pointer.down = true;
    event.preventDefault();
  }
  function onPointerUp(event) {
    track(event);
    if (state.pointer.down) state.pressMemory.shootClicked = true;
    state.pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);

  return {
    state,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
    },
  };
}
