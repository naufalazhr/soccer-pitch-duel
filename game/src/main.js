// Boot and the one loop: input is read every frame, the world advances in fixed 1/120 s steps
// (at most eight in a slow frame), then the renderer paints. ?shot=start|play|end stages one scene
// instead of looping and sets window.__gameReady; the world owns its own fixed seed.
import { FIELD } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const FIXED_STEP = 1 / 120;
const MAX_STEPS = 8;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(FIELD.width * dpr);
  canvas.height = Math.round(FIELD.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const width = Math.floor(FIELD.width * scale);
  const height = Math.floor(FIELD.height * scale);
  Object.assign(canvas.style, {
    position: 'fixed',
    width: `${width}px`,
    height: `${height}px`,
    left: `${Math.floor((window.innerWidth - width) / 2)}px`,
    top: `${Math.floor((window.innerHeight - height) / 2)}px`,
    right: 'auto',
    bottom: 'auto',
  });
  if (window.__gameReady) paint();
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '', 10);
void seed;

const world = createWorld();
const input = createInput(canvas);
const ui = { screen: SCREEN_TITLE, message: null, pointer: input.state.pointer };

function paint() {
  draw(ctx, world, ui);
  if (!window.__gameReady) window.__gameReady = true;
}

if (shot) {
  const scene = stageShot(shot, world);
  ui.screen = scene.screen;
  ui.message = scene.message;
  paint();
} else {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let wasSpace = false;
  let wasR = false;

  function start() {
    world.reset();
    input.state.consumeClicks();
    accumulator = 0;
    screen = SCREEN_PLAY;
    ui.screen = screen;
    ui.message = null;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;

    const keys = input.state.keys;
    const space = keys.has('space');
    const restart = keys.has('keyr');
    if (screen === SCREEN_TITLE && space && !wasSpace) start();
    else if (screen === SCREEN_OVER && restart && !wasR) start();
    wasSpace = space;
    wasR = restart;

    if (screen === SCREEN_PLAY) {
      const clicks = accumulator >= FIXED_STEP
        ? input.state.consumeClicks()
        : { shootClicked: false, passClicked: false };
      let steps = 0;
      while (accumulator >= FIXED_STEP && steps < MAX_STEPS) {
        world.step(FIXED_STEP, {
          up: keys.has('keyw') || keys.has('arrowup'),
          down: keys.has('keys') || keys.has('arrowdown'),
          left: keys.has('keya') || keys.has('arrowleft'),
          right: keys.has('keyd') || keys.has('arrowright'),
          sprint: keys.has('shiftleft') || keys.has('shiftright'),
          shootHeld: input.state.pointer.down,
          shootClicked: clicks.shootClicked && steps === 0,
          passClicked: clicks.passClicked && steps === 0,
          mouse: { x: input.state.pointer.x, y: input.state.pointer.y },
        });
        accumulator -= FIXED_STEP;
        steps += 1;
        if (world.state.over) break;
      }
      if (world.state.over) { screen = SCREEN_OVER; ui.screen = screen; }
    } else {
      accumulator = 0;
      input.state.consumeClicks();
    }
    paint();
  }
  requestAnimationFrame(frame);
}
