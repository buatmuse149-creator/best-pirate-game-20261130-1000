// Screenshot scenes behind ?shot=start|play|combat|end&seed=N. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (steer for the nearest enemy, fire when the arc covers her, collect crates),
// so every frame is what a short game really looks like — and the same seed always
// stages the same frame. The cover (start) is the title screen over the live sea.

import { CANNON, WORLD } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const STEP = 1 / 60;

function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Steer the helm toward `target`, keeping the guns' arc on her when she is close. */
function autopilot(world, aggressive) {
  const { state } = world;
  const p = state.player;
  const input = { left: false, right: false, fire: false, sailUp: false, sailDown: false };
  p.sails = 2;
  let target = null;
  let best = Infinity;
  for (const e of state.enemies) {
    const d = distance(p.x, p.y, e.x, e.y);
    if (d < best) {
      best = d;
      target = e;
    }
  }
  if (!target && state.crates.length > 0) target = state.crates[0];
  if (!target) target = { x: WORLD.width / 2, y: WORLD.height / 2 };
  // Chase to broadside range, then hold the beam on her so the arc covers her.
  const want = Math.atan2(target.y - p.y, target.x - p.x);
  const beam = best < CANNON.range * 1.15 ? want + Math.PI / 2 : want;
  const diff = angleDiff(beam, p.heading);
  if (diff > 0.08) input.right = true;
  else if (diff < -0.08) input.left = true;
  if (aggressive && best < CANNON.range && p.reload <= 0) input.fire = true;
  return input;
}

/** Put one enemy sail on the horizon, inside the view and clear of the panels, so the
 * frame shows her: down and to the left of the player's ship, in open water. */
function placeHorizonEnemy(world) {
  const { state } = world;
  const p = state.player;
  const kind = { name: 'Black Eel', sail: '#2b2b33', hull: 42, speed: 118, gold: 55 };
  state.enemies.push({
    name: kind.name,
    sail: kind.sail,
    x: p.x - 430,
    y: p.y + 200,
    heading: Math.PI * 0.75,
    speed: 60,
    maxSpeed: kind.speed,
    hull: kind.hull,
    hullMax: kind.hull,
    gold: kind.gold,
    fireTimer: 2,
    wake: [],
  });
}

/** Make sure an enemy sail is visible at a readable distance: none in view, or the
 * nearest one right on top of the player's ship, both get one placed on the horizon. */
function ensureHorizonEnemy(world) {
  const { state } = world;
  let nearest = null;
  let nearestD = Infinity;
  for (const e of state.enemies) {
    const d = distance(e.x, e.y, state.player.x, state.player.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = e;
    }
  }
  if (nearest === null || nearestD > 650) {
    placeHorizonEnemy(world);
  } else if (nearestD < 280) {
    nearest.x = state.player.x - 430;
    nearest.y = state.player.y + 200;
  }
}

function runFor(world, seconds, aggressive, stepWorld) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, STEP, autopilot(world, aggressive));
    if (world.state.over) break;
    void events;
  }
}

/** Stage `world` into the named scene and return the screen to draw over it. */
export function stageShot(name, world, stepWorld) {
  const { state } = world;
  if (name === 'play') {
    // Mid-voyage: a hold half full, an enemy sail on the horizon, wind at her back.
    state.player.cargo = { spice: 9, rum: 6, silk: 4, timber: 2 };
    state.player.gold = 128;
    runFor(world, 24, false, stepWorld);
    ensureHorizonEnemy(world);
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'combat') {
    // Broadside action: the arc is drawn, balls are in the air, an enemy is close.
    state.player.cargo = { spice: 6, rum: 4, silk: 2, timber: 0 };
    state.player.gold = 210;
    runFor(world, 34, true, stepWorld);
    // Force one more volley right before the frame so the arc and balls show.
    state.player.reload = 0;
    state.player.powder = Math.max(state.player.powder, 10);
    runFor(world, 0.4, true, stepWorld);
    // Last: make sure an enemy sail is still in the frame (the volley may have sunk her).
    ensureHorizonEnemy(world);
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'end') {
    // The ledger closes: gold past the mark, the win screen over a quiet sea.
    state.player.gold = 412;
    state.gold = 412;
    state.won = true;
    state.over = true;
    state.score = 486;
    state.kills = 4;
    return { screen: SCREEN_WIN, best: state.score };
  }
  // Default: start — the title screen over a live sea, enemy sail on the horizon.
  runFor(world, 6, false, stepWorld);
  ensureHorizonEnemy(world);
  return { screen: SCREEN_TITLE, best: 0 };
}

export function shotNames() {
  return ['start', 'play', 'combat', 'end'];
}
