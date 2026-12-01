// The Gilded Gull — entry point. Owns the game loop, the screens (title, play, win,
// sunk), the pause and mute keys, and the shop keys at port. The world, the renderer
// and the sound each do one job; this file only wires them together.

import { VIEW } from './config.js';
import { buyAtPort, createWorld, stepWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, cameraFor } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

let world = createWorld(seed);
let screen = SCREEN_TITLE;
let paused = false;
let lastTime = performance.now();
let shotMode = Boolean(shotName);

const audio = createAudio();

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  // The game is laid out for 1280x720; scale the view so it fills any desktop window.
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
}
window.addEventListener('resize', resize);
resize();

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  world = createWorld(seed + Math.floor(Math.random() * 1000));
  screen = SCREEN_PLAY;
  paused = false;
  audio.ensure();
  setStatus('Sailing. A and D steer, W and S set sail, Space fires.');
}

const input = createInput(canvas, (screenX, screenY) => {
  if (screen !== SCREEN_PLAY || paused) return;
  audio.ensure();
  // A click on the FIRE button looses a volley; a click on the chart sets a course.
  const fireBox = { x: VIEW.width - 118, y: VIEW.height - 40, w: 96, h: 30 };
  // Convert the click from window pixels back into view coordinates.
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const ox = (canvas.width - VIEW.width * scale) / 2;
  const oy = (canvas.height - VIEW.height * scale) / 2;
  const vx = (screenX - ox) / scale;
  const vy = (screenY - oy) / scale;
  if (vx >= fireBox.x && vx <= fireBox.x + fireBox.w && vy >= fireBox.y && vy <= fireBox.y + fireBox.h) {
    input.fire = true;
    setTimeout(() => { input.fire = false; }, 120);
    return;
  }
  const camera = cameraFor(world.state);
  world.state.player.waypoint = { x: vx + camera.x, y: vy + camera.y };
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.repeat) return;
  if (key === 'enter' && screen === SCREEN_TITLE) startGame();
  if (key === 'r' && (screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
  if (key === 'p' && screen === SCREEN_PLAY) {
    paused = !paused;
    setStatus(paused ? 'Paused.' : 'Sailing.');
  }
  if (key === 'm') {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound off.' : 'Sound on.');
  }
  if (screen === SCREEN_PLAY && !paused) {
    if (key === '1') buyAtPort(world.state, 'powder');
    if (key === '2') buyAtPort(world.state, 'crew');
    if (key === '3') buyAtPort(world.state, 'repair');
  }
});

let lastEvents = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!paused && screen === SCREEN_PLAY) {
    const events = stepWorld(world, dt, input);
    if (events !== lastEvents) {
      lastEvents = events;
      if (events & 2) audio.splash();
      if (events & 4) audio.coin();
      if (events & 1) { audio.boom(); audio.coin(); }
      if (events & 8) audio.coin();
    }
    if (input.fire && world.state.player.reload <= 0) audio.boom();
    if (world.state.over) {
      screen = world.state.won ? SCREEN_WIN : SCREEN_OVER;
      setStatus(world.state.won ? 'A legend retires.' : 'The Gilded Gull goes down.');
    }
  }
  audio.setWind(world.state.windSpeed / 16);
  render(ctx, world.state, screen, now / 1000);
  if (!shotMode) requestAnimationFrame(frame);
}

// Screenshot mode: stage one fixed scene, draw it once, and hold the frame still.
if (shotMode) {
  const staged = stageShot(shotName, world, stepWorld);
  screen = staged.screen;
  document.title = `The Gilded Gull — ${shotName}`;
  render(ctx, world.state, screen, 4.2);
} else {
  requestAnimationFrame(frame);
}
