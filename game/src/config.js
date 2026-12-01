// The Gilded Gull — configuration: every tunable number of the game in one place.
// Original names, art and sounds: nothing here copies a commercial game.

export const GAME_TITLE = 'The Gilded Gull';
export const CAPTAIN = 'Captain Wren Halvorsen';
export const SHIP_NAME = 'Gilded Gull';

// Charted sea: the world is a parchment chart, bigger than one screen.
export const WORLD = { width: 3400, height: 2600 };

// Viewport the game is designed for (desktop browser, 1280x720 screenshots).
export const VIEW = { width: 1280, height: 720 };

// Winning: retire a legend once the chest holds this much gold.
export const WIN_GOLD = 400;

export const SHIP = {
  length: 64,
  beam: 26,
  turnRate: 1.55, // radians per second at full way
  accel: 26, // px/s^2 per sail setting step
  maxSpeed: 165, // px/s before wind and cargo
  hullMax: 100,
  crewStart: 12,
  crewMax: 24,
  cargoMax: 100,
  powderStart: 24,
  goldStart: 15,
};

export const CANNON = {
  range: 300, // px; the arc drawn on the water matches this exactly
  arcHalf: 0.62, // radians either side of each broadside line
  ballSpeed: 460,
  damage: 14,
  reloadBase: 2.6, // seconds with a full crew
  reloadMin: 1.1,
  powderPerVolley: 2,
  ballsPerVolley: 3,
};

export const WIND = {
  speedMin: 6,
  speedMax: 16, // knots shown on the compass
  shiftEvery: 14, // seconds between wind shifts
  shiftMax: 0.55, // radians a shift can turn the wind
};

// Cargo: weight slows the ship, value pays at port. Heavy cargo is a real trade-off.
export const CARGO_TYPES = {
  spice: { name: 'Spice', weight: 2, value: 9, color: '#c98a2e' },
  rum: { name: 'Rum', weight: 3, value: 12, color: '#8a5a2b' },
  silk: { name: 'Silk', weight: 1, value: 14, color: '#b06a9e' },
  timber: { name: 'Timber', weight: 5, value: 8, color: '#7a5a34' },
};

export const PORT_PRICES = {
  powder: 5, // gold for 10 powder
  crew: 25, // gold per sailor
  repair: 20, // gold for 40 hull
};

// Enemy sloops that hunt the horizon.
export const ENEMIES = [
  { name: 'Black Eel', sail: '#2b2b33', hull: 42, speed: 118, gold: 55 },
  { name: "Widow's Wake", sail: '#3d2b2b', hull: 55, speed: 104, gold: 70 },
  { name: 'Salt Vulture', sail: '#24303a', hull: 34, speed: 132, gold: 45 },
];

export const ENEMY = {
  spawnEvery: 22, // seconds
  maxAlive: 3,
  chaseRange: 760,
  fireRange: 330,
  fireEvery: 4.6, // seconds between enemy volleys
  ballDamage: 6,
};

// Ports where cargo is sold and the ship is refitted.
export const PORTS = [
  { name: "Port Kelp", x: 420, y: 420 },
  { name: "Gull's Rest", x: 2980, y: 2140 },
];

// Islands and rocks: land the ship must not cross.
export const ISLANDS = [
  { name: 'Cask Isle', x: 1150, y: 620, r: 150 },
  { name: 'Widow Rock', x: 2100, y: 480, r: 90 },
  { name: 'Tern Cay', x: 2650, y: 1250, r: 130 },
  { name: 'Salt Tooth', x: 900, y: 1900, r: 110 },
  { name: 'Mermaid Shoal', x: 1900, y: 1750, r: 140 },
];
