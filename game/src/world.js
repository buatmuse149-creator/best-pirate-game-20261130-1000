// The world: the ship, the wind, the sea, the enemies, the ports and the ledger.
// Everything the game simulates lives here; rendering and input only read it.

import { CANNON, CARGO_TYPES, ENEMIES, ENEMY, ISLANDS, PORTS, PORT_PRICES, SHIP, WIND, WIN_GOLD, WORLD } from './config.js';
import { makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SUNK = 1; // an enemy ship went down
export const EVENT_HIT = 2; // the player's ship took a hit
export const EVENT_LOOT = 4; // cargo or gold was picked up
export const EVENT_DOCKED = 8; // the player sold cargo at a port
export const EVENT_WIN = 16;
export const EVENT_LOST = 32;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function cargoWeight(cargo) {
  let total = 0;
  for (const key of Object.keys(cargo)) total += (cargo[key] || 0) * CARGO_TYPES[key].weight;
  return total;
}

export function cargoValue(cargo) {
  let total = 0;
  for (const key of Object.keys(cargo)) total += (cargo[key] || 0) * CARGO_TYPES[key].value;
  return total;
}

/** A fresh world, staged from `seed` so screenshot scenes are repeatable. */
export function createWorld(seed = 7) {
  const random = makeRandom(seed);
  const state = {
    seed,
    time: 0,
    day: 1,
    windDir: range(random, 0, Math.PI * 2), // where the wind blows *to*
    windSpeed: range(random, WIND.speedMin, WIND.speedMax),
    windTimer: WIND.shiftEvery,
    gold: SHIP.goldStart,
    score: 0,
    kills: 0,
    lootCollected: 0,
    shotsFired: 0,
    message: '',
    messageTimer: 0,
    over: false,
    won: false,
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2 + 260,
      heading: -Math.PI / 2,
      speed: 0,
      sails: 1, // 0 furled, 1 half, 2 full
      hull: SHIP.hullMax,
      crew: SHIP.crewStart,
      powder: SHIP.powderStart,
      cargo: { spice: 4, rum: 2, silk: 0, timber: 0 },
      reload: 0,
      waypoint: null,
      wake: [],
    },
    enemies: [],
    balls: [], // cannonballs, both sides'
    crates: [], // floating loot
    splashes: [],
    spawnTimer: 9,
    dockTimer: 0,
  };
  return { state, random };
}

function nearestPort(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const port of PORTS) {
    const d = distance(p.x, p.y, port.x, port.y);
    if (d < bestD) {
      bestD = d;
      best = port;
    }
  }
  return { port: best, dist: bestD };
}

/** Wind factor: sailing with the wind is fast, straight into it is slow. */
export function windFactor(state) {
  const p = state.player;
  const along = Math.cos(angleDiff(p.heading, state.windDir));
  // 1.25 downwind, 0.35 dead into the wind; beam reach sits in between.
  return 0.8 + 0.45 * along;
}

export function shipSpeedMax(state) {
  const p = state.player;
  const load = cargoWeight(p.cargo) / SHIP.cargoMax; // 0 empty .. 1 full
  const sailFactor = p.sails === 0 ? 0 : p.sails === 1 ? 0.55 : 1;
  return SHIP.maxSpeed * sailFactor * windFactor(state) * (1 - 0.35 * load);
}

function spawnEnemy(world) {
  const { state, random } = world;
  if (state.enemies.length >= ENEMY.maxAlive) return;
  const kind = pick(random, ENEMIES);
  // Spawn on the horizon: just off the player's view, at a random bearing.
  const bearing = range(random, 0, Math.PI * 2);
  const dist = range(random, 620, 820);
  const x = clamp(state.player.x + Math.cos(bearing) * dist, 120, WORLD.width - 120);
  const y = clamp(state.player.y + Math.sin(bearing) * dist, 120, WORLD.height - 120);
  state.enemies.push({
    name: kind.name,
    sail: kind.sail,
    x,
    y,
    heading: range(random, 0, Math.PI * 2),
    speed: 0,
    maxSpeed: kind.speed,
    hull: kind.hull,
    hullMax: kind.hull,
    gold: kind.gold,
    fireTimer: range(random, 1.5, 3),
    wake: [],
  });
}

function fireVolley(world, ship, isPlayer) {
  const { state } = world;
  const side = isPlayer ? state.player : ship;
  if (isPlayer) {
    if (state.player.powder < CANNON.powderPerVolley || state.player.reload > 0) return false;
    state.player.powder -= CANNON.powderPerVolley;
    state.player.reload = reloadTime(state);
    state.shotsFired += 1;
  }
  // A broadside from both sides: three balls fanning out on each beam.
  for (const sign of [-1, 1]) {
    const beam = ship.heading + (sign * Math.PI) / 2;
    for (const spread of [-0.16, 0, 0.16]) {
      const dir = beam + spread;
      state.balls.push({
        x: ship.x + Math.cos(beam) * 20,
        y: ship.y + Math.sin(beam) * 20,
        vx: Math.cos(dir) * CANNON.ballSpeed + Math.cos(ship.heading) * ship.speed * 0.4,
        vy: Math.sin(dir) * CANNON.ballSpeed + Math.sin(ship.heading) * ship.speed * 0.4,
        life: CANNON.range / CANNON.ballSpeed,
        fromPlayer: isPlayer,
        damage: isPlayer ? CANNON.damage : ENEMY.ballDamage,
      });
    }
  }
  return true;
}

/** Reload time: more crew works the guns faster; a skeleton crew is slow. */
export function reloadTime(state) {
  const crewFactor = clamp(state.player.crew / SHIP.crewStart, 0.45, 1.6);
  return Math.max(CANNON.reloadMin, CANNON.reloadBase / crewFactor);
}

function hitIsland(x, y, margin = 0) {
  for (const island of ISLANDS) {
    if (distance(x, y, island.x, island.y) < island.r + margin) return island;
  }
  return null;
}

function stepPlayer(world, dt, input) {
  const { state } = world;
  const p = state.player;
  if (state.over) return EVENT_NONE;

  // Helm: turn rate grows with way on, and a heavy hold makes her sluggish.
  const load = cargoWeight(p.cargo) / SHIP.cargoMax;
  const turn = SHIP.turnRate * (0.35 + 0.65 * clamp(p.speed / 80, 0, 1)) * (1 - 0.3 * load);
  if (input.left) p.heading -= turn * dt;
  if (input.right) p.heading += turn * dt;

  // Sails: W/S raise and lower sail; 0 furled stops her.
  if (input.sailUp) p.sails = Math.min(2, p.sails + 1);
  if (input.sailDown) p.sails = Math.max(0, p.sails - 1);
  input.sailUp = false;
  input.sailDown = false;

  // Mouse waypoint: click the chart and she steers for it.
  if (p.waypoint) {
    const d = distance(p.x, p.y, p.waypoint.x, p.waypoint.y);
    if (d < 40) p.waypoint = null;
    else {
      const want = Math.atan2(p.waypoint.y - p.y, p.waypoint.x - p.x);
      const diff = angleDiff(want, p.heading);
      p.heading += clamp(diff, -turn * dt, turn * dt);
    }
  }

  const target = shipSpeedMax(state);
  p.speed += clamp(target - p.speed, -SHIP.accel * dt * 1.6, SHIP.accel * dt);
  const nx = p.x + Math.cos(p.heading) * p.speed * dt;
  const ny = p.y + Math.sin(p.heading) * p.speed * dt;
  // Land stops her: she bumps off islands and the chart's edge.
  if (!hitIsland(nx, ny, 26) && nx > 60 && nx < WORLD.width - 60 && ny > 60 && ny < WORLD.height - 60) {
    p.x = nx;
    p.y = ny;
  } else {
    p.speed *= 0.4;
  }
  p.wake.push({ x: p.x, y: p.y, t: 0 });
  if (p.wake.length > 26) p.wake.shift();
  for (const w of p.wake) w.t += dt;

  if (p.reload > 0) p.reload -= dt;
  if (input.fire) fireVolley(world, p, true);

  // Docking: linger by a port to sell the hold and refit.
  const near = nearestPort(state);
  if (near.dist < 170) {
    state.dockTimer += dt;
    if (state.dockTimer > 1.2) {
      state.dockTimer = 0;
      const value = cargoValue(p.cargo);
      if (value > 0) {
        state.gold += value;
        state.score += value;
        p.cargo = { spice: 0, rum: 0, silk: 0, timber: 0 };
        state.message = `Sold the hold at ${near.port.name} for ${value} gold.`;
        state.messageTimer = 3;
        if (state.gold >= WIN_GOLD) {
          state.won = true;
          state.over = true;
          return EVENT_WIN | EVENT_DOCKED;
        }
        return EVENT_DOCKED;
      }
    }
  } else {
    state.dockTimer = 0;
  }
  return EVENT_NONE;
}

function stepEnemies(world, dt) {
  const { state } = world;
  let events = EVENT_NONE;
  for (const e of state.enemies) {
    const p = state.player;
    const d = distance(e.x, e.y, p.x, p.y);
    const want = Math.atan2(p.y - e.y, p.x - e.x);
    if (d < ENEMY.chaseRange) {
      const diff = angleDiff(want, e.heading);
      e.heading += clamp(diff, -1.3 * dt, 1.3 * dt);
      e.speed += clamp(e.maxSpeed - e.speed, -60 * dt, 60 * dt);
    } else {
      e.speed = Math.max(0, e.speed - 40 * dt);
    }
    e.x += Math.cos(e.heading) * e.speed * dt;
    e.y += Math.sin(e.heading) * e.speed * dt;
    e.x = clamp(e.x, 60, WORLD.width - 60);
    e.y = clamp(e.y, 60, WORLD.height - 60);
    e.wake.push({ x: e.x, y: e.y, t: 0 });
    if (e.wake.length > 18) e.wake.shift();
    for (const w of e.wake) w.t += dt;
    e.fireTimer -= dt;
    if (d < ENEMY.fireRange && e.fireTimer <= 0) {
      e.fireTimer = ENEMY.fireEvery;
      fireVolley(world, e, false);
    }
  }
  return events;
}

function stepBalls(world, dt) {
  const { state } = world;
  let events = EVENT_NONE;
  for (const ball of state.balls) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.life -= dt;
    const p = state.player;
    if (ball.fromPlayer) {
      for (const e of state.enemies) {
        if (distance(ball.x, ball.y, e.x, e.y) < 34) {
          e.hull -= ball.damage;
          ball.life = 0;
          state.splashes.push({ x: ball.x, y: ball.y, t: 0, big: true });
          if (e.hull <= 0) {
            events |= EVENT_SUNK;
            state.kills += 1;
            state.gold += e.gold;
            state.score += e.gold + 25;
            state.message = `Sank the ${e.name}! +${e.gold} gold and her cargo.`;
            state.messageTimer = 3.5;
            // Her cargo goes overboard as floating crates.
            const kinds = Object.keys(CARGO_TYPES);
            for (let i = 0; i < 3; i += 1) {
              state.crates.push({
                x: e.x + (Math.random() - 0.5) * 90,
                y: e.y + (Math.random() - 0.5) * 90,
                kind: kinds[Math.floor(Math.random() * kinds.length)],
                amount: 2 + Math.floor(Math.random() * 3),
              });
            }
            state.enemies = state.enemies.filter((other) => other !== e);
          }
          break;
        }
      }
    } else if (distance(ball.x, ball.y, p.x, p.y) < 34) {
      p.hull -= ball.damage;
      ball.life = 0;
      events |= EVENT_HIT;
      state.splashes.push({ x: ball.x, y: ball.y, t: 0, big: true });
      if (p.hull <= 0) {
        p.hull = 0;
        state.over = true;
        events |= EVENT_LOST;
      }
    }
    if (ball.life <= 0 && !state.splashes.some((s) => s.x === ball.x && s.y === ball.y)) {
      state.splashes.push({ x: ball.x, y: ball.y, t: 0, big: false });
    }
  }
  state.balls = state.balls.filter((b) => b.life > 0);
  for (const s of state.splashes) s.t += dt;
  state.splashes = state.splashes.filter((s) => s.t < 0.9);

  // Sail over a crate to haul it aboard.
  for (const crate of [...state.crates]) {
    if (distance(crate.x, crate.y, state.player.x, state.player.y) < 46) {
      const room = SHIP.cargoMax - cargoWeight(state.player.cargo);
      const take = Math.min(crate.amount, Math.floor(room / CARGO_TYPES[crate.kind].weight));
      if (take > 0) {
        state.player.cargo[crate.kind] = (state.player.cargo[crate.kind] || 0) + take;
        state.lootCollected += take;
        events |= EVENT_LOOT;
        state.message = `Hauled aboard ${take} ${CARGO_TYPES[crate.kind].name}.`;
        state.messageTimer = 2.5;
      }
      state.crates = state.crates.filter((c) => c !== crate);
    }
  }
  return events;
}

/** Buy powder, hire crew or repair the hull at a port. Returns true when it paid. */
export function buyAtPort(state, what) {
  const p = state.player;
  const near = nearestPort(state);
  if (near.dist >= 170 || state.over) return false;
  if (what === 'powder' && state.gold >= PORT_PRICES.powder) {
    state.gold -= PORT_PRICES.powder;
    p.powder += 10;
    state.message = 'Bought 10 powder.';
  } else if (what === 'crew' && state.gold >= PORT_PRICES.crew && p.crew < SHIP.crewMax) {
    state.gold -= PORT_PRICES.crew;
    p.crew += 1;
    state.message = 'A sailor signs on.';
  } else if (what === 'repair' && state.gold >= PORT_PRICES.repair && p.hull < SHIP.hullMax) {
    state.gold -= PORT_PRICES.repair;
    p.hull = Math.min(SHIP.hullMax, p.hull + 40);
    state.message = 'The hull is patched.';
  } else {
    return false;
  }
  state.messageTimer = 2.5;
  return true;
}

/** Advance the world one step. `input` is the live keyboard/mouse state. */
export function stepWorld(world, dt, input) {
  const { state, random } = world;
  if (state.over) return EVENT_NONE;
  state.time += dt;
  state.day = 1 + Math.floor(state.time / 60);
  if (state.messageTimer > 0) state.messageTimer -= dt;

  // The wind shifts every so often, and the helm must answer it.
  state.windTimer -= dt;
  if (state.windTimer <= 0) {
    state.windTimer = WIND.shiftEvery;
    state.windDir += (random() - 0.5) * 2 * WIND.shiftMax;
    state.windSpeed = range(random, WIND.speedMin, WIND.speedMax);
    state.message = 'The wind shifts…';
    state.messageTimer = 2;
  }

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    state.spawnTimer = ENEMY.spawnEvery;
    spawnEnemy(world);
  }

  let events = stepPlayer(world, dt, input);
  events |= stepEnemies(world, dt);
  events |= stepBalls(world, dt);
  return events;
}
