// Rendering: the charted sea, the ships, the cannon arcs and the panels — all drawn
// with the canvas 2D API from the game's own code. No images, no fonts from the network.

import { CANNON, CARGO_TYPES, ISLANDS, PORTS, SHIP, SHIP_NAME, VIEW, WIN_GOLD, WORLD } from './config.js';
import { cargoValue, cargoWeight, windFactor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const SEA_DEEP = '#0e3a4a';
const SEA_SHALLOW = '#17617a';
const PARCHMENT = '#e8d9a8';
const INK = '#2e2118';
const GOLD = '#e8b64c';

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

/** Camera: the view follows the player's ship, clamped to the chart's edge. */
export function cameraFor(state) {
  return {
    x: clamp(state.player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(state.player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

function drawSea(ctx, camera, time) {
  // The chart itself: deep water, then a grid, depth soundings and a compass rose.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, SEA_SHALLOW);
  grad.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.strokeStyle = 'rgba(232, 217, 168, 0.10)';
  ctx.lineWidth = 1;
  for (let gx = -((camera.x % 160) + 160) % 160; gx < VIEW.width; gx += 160) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, VIEW.height); ctx.stroke();
  }
  for (let gy = -((camera.y % 160) + 160) % 160; gy < VIEW.height; gy += 160) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(VIEW.width, gy); ctx.stroke();
  }

  // Depth soundings, fixed to the chart.
  ctx.fillStyle = 'rgba(232, 217, 168, 0.35)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  for (let ix = 0; ix < 12; ix += 1) {
    for (let iy = 0; iy < 9; iy += 1) {
      const wx = ix * 300 + 90;
      const wy = iy * 300 + 110;
      const sx = wx - camera.x;
      const sy = wy - camera.y;
      if (sx < -20 || sx > VIEW.width + 20 || sy < -20 || sy > VIEW.height + 20) continue;
      ctx.fillText(String(12 + ((ix * 7 + iy * 13) % 26)), sx, sy);
    }
  }

  // The swell: slow lines that drift with time, so the sea never sits still.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  for (let i = 0; i < 26; i += 1) {
    const wx = ((i * 397) % WORLD.width) + Math.sin(time * 0.4 + i) * 18;
    const wy = ((i * 251) % WORLD.height) + Math.cos(time * 0.3 + i * 2) * 12;
    const sx = wx - camera.x;
    const sy = wy - camera.y;
    if (sx < -40 || sx > VIEW.width + 40 || sy < -20 || sy > VIEW.height + 20) continue;
    ctx.beginPath();
    ctx.arc(sx, sy, 14 + (i % 3) * 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  drawCompassRose(ctx, VIEW.width - 150, 92, time);
  drawSeaSerpent(ctx, 300 - camera.x, 2050 - camera.y, time);
}

function drawCompassRose(ctx, cx, cy, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(232, 217, 168, 0.75)';
  ctx.fillStyle = 'rgba(232, 217, 168, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + Math.sin(time * 0.2) * 0.01;
    const long = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * (long ? 44 : 34), Math.sin(a) * (long ? 44 : 34));
    ctx.stroke();
  }
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -50);
  ctx.restore();
}

function drawSeaSerpent(ctx, x, y, time) {
  if (x < -160 || x > VIEW.width + 160 || y < -60 || y > VIEW.height + 60) return;
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 0.8) * 5);
  ctx.strokeStyle = 'rgba(232, 217, 168, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.quadraticCurveTo(-35, -26, 0, 0);
  ctx.quadraticCurveTo(35, 26, 70, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232, 217, 168, 0.5)';
  ctx.beginPath(); ctx.arc(-78, -6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawIslands(ctx, camera) {
  for (const island of ISLANDS) {
    const sx = island.x - camera.x;
    const sy = island.y - camera.y;
    if (sx < -island.r - 40 || sx > VIEW.width + island.r + 40 || sy < -island.r - 40 || sy > VIEW.height + island.r + 40) continue;
    ctx.fillStyle = '#d9c48a';
    ctx.beginPath(); ctx.arc(sx, sy, island.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d7d4a';
    ctx.beginPath(); ctx.arc(sx - island.r * 0.25, sy - island.r * 0.2, island.r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f6b3a';
    for (const [ox, oy] of [[-30, -20], [10, -34], [34, 4]]) {
      ctx.beginPath();
      ctx.moveTo(sx + ox, sy + oy - 26);
      ctx.lineTo(sx + ox - 12, sy + oy + 6);
      ctx.lineTo(sx + ox + 12, sy + oy + 6);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = INK;
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(island.name, sx, sy + island.r + 18);
  }
}

function drawPorts(ctx, camera, state) {
  for (const port of PORTS) {
    const sx = port.x - camera.x;
    const sy = port.y - camera.y;
    if (sx < -80 || sx > VIEW.width + 80 || sy < -80 || sy > VIEW.height + 80) continue;
    const near = Math.hypot(state.player.x - port.x, state.player.y - port.y) < 170;
    ctx.fillStyle = near ? '#f2e2a0' : '#c9b078';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(sx - 14, sy - 22, 28, 20);
    ctx.fillStyle = '#a33';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 34); ctx.lineTo(sx + 16, sy - 28); ctx.lineTo(sx, sy - 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(port.name, sx, sy + 52);
    if (near) {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('DOCKED — sell cargo (1/2/3 to buy)', sx, sy + 70);
    }
  }
}

function drawCrates(ctx, camera, state) {
  for (const crate of state.crates) {
    const sx = crate.x - camera.x;
    const sy = crate.y - camera.y;
    ctx.fillStyle = CARGO_TYPES[crate.kind].color;
    ctx.fillRect(sx - 9, sy - 7, 18, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 9, sy - 7, 18, 14);
    ctx.beginPath(); ctx.moveTo(sx - 9, sy); ctx.lineTo(sx + 9, sy); ctx.stroke();
  }
}

/** The ship under sail: a hull, two masts, billowing sails and a red pennant. */
function drawShip(ctx, x, y, heading, sailColor, hullColor, scale = 1, enemy = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading + Math.PI / 2);
  ctx.scale(scale, scale);
  // Hull
  ctx.fillStyle = hullColor;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(15, -18, 13, 12);
  ctx.quadraticCurveTo(11, 30, 0, 34);
  ctx.quadraticCurveTo(-11, 30, -13, 12);
  ctx.quadraticCurveTo(-15, -18, 0, -34);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-13, -6, 26, 4);
  // Masts and sails
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 22); ctx.stroke();
  const billow = enemy ? 0.85 : 1;
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(15 * billow, -14, 11, 2);
  ctx.lineTo(-11, 2);
  ctx.quadraticCurveTo(-15 * billow, -14, 0, -26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,33,24,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(11 * billow, 12, 8, 22);
  ctx.lineTo(-8, 22);
  ctx.quadraticCurveTo(-11 * billow, 12, 0, 4);
  ctx.fill();
  ctx.stroke();
  // Pennant
  ctx.fillStyle = enemy ? '#1a1a1a' : '#b03030';
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(14, -22); ctx.lineTo(0, -18);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWake(ctx, camera, wake) {
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (const w of wake) {
    const alpha = 1 - w.t / 2.4;
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha * 0.5;
    ctx.beginPath();
    ctx.arc(w.x - camera.x, w.y - camera.y, 4 + w.t * 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The cannon arc, drawn on the water: dashed gold arcs on both broadsides, range ticks. */
function drawCannonArc(ctx, camera, state) {
  const p = state.player;
  const sx = p.x - camera.x;
  const sy = p.y - camera.y;
  const ready = p.reload <= 0 && p.powder >= 2;
  ctx.save();
  ctx.strokeStyle = ready ? 'rgba(232,182,76,0.9)' : 'rgba(232,182,76,0.35)';
  ctx.fillStyle = ready ? 'rgba(232,182,76,0.10)' : 'rgba(232,182,76,0.04)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  for (const sign of [-1, 1]) {
    const beam = p.heading + (sign * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, CANNON.range, beam - CANNON.arcHalf, beam + CANNON.arcHalf);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Range ticks along the arc's edge.
    for (let i = -2; i <= 2; i += 1) {
      const a = beam + (i * CANNON.arcHalf) / 2;
      const x1 = sx + Math.cos(a) * (CANNON.range - 12);
      const y1 = sy + Math.sin(a) * (CANNON.range - 12);
      const x2 = sx + Math.cos(a) * CANNON.range;
      const y2 = sy + Math.sin(a) * CANNON.range;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.fillStyle = ready ? GOLD : 'rgba(232,182,76,0.6)';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  const labelAngle = p.heading + Math.PI / 2;
  ctx.fillText(
    ready ? 'CANNON RANGE' : 'RELOADING…',
    sx + Math.cos(labelAngle) * (CANNON.range * 0.62),
    sy + Math.sin(labelAngle) * (CANNON.range * 0.62),
  );
  ctx.restore();
}

function drawBalls(ctx, camera, state) {
  for (const ball of state.balls) {
    const sx = ball.x - camera.x;
    const sy = ball.y - camera.y;
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,90,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - ball.vx * 0.03, sy - ball.vy * 0.03);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  for (const s of state.splashes) {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    const r = 6 + s.t * (s.big ? 60 : 30);
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.7 - s.t)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawWaypoint(ctx, camera, state) {
  const w = state.player.waypoint;
  if (!w) return;
  const sx = w.x - camera.x;
  const sy = w.y - camera.y;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx - 18, sy); ctx.lineTo(sx + 18, sy);
  ctx.moveTo(sx, sy - 18); ctx.lineTo(sx, sy + 18);
  ctx.stroke();
}

/** The crew and cargo panel: who sails her, what she carries, and what it costs in speed. */
function drawCrewPanel(ctx, state) {
  const p = state.player;
  const x = 14;
  const y = 64;
  const w = 238;
  const h = 232;
  ctx.fillStyle = 'rgba(20, 26, 30, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('⚓ CREW & CARGO', x + 12, y + 24);
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Captain: ${'Wren Halvorsen'}`, x + 12, y + 48);
  ctx.fillText(`Crew: ${p.crew} sailors`, x + 12, y + 70);
  ctx.fillText(`Reload: ${p.reload > 0 ? p.reload.toFixed(1) + 's' : 'READY'}`, x + 12, y + 92);
  ctx.fillText(`Powder: ${p.powder} kegs`, x + 12, y + 114);
  const weight = cargoWeight(p.cargo);
  const value = cargoValue(p.cargo);
  ctx.fillText(`Hold: ${weight}/${SHIP.cargoMax} — worth ${value}g`, x + 12, y + 136);
  let line = y + 156;
  for (const key of Object.keys(CARGO_TYPES)) {
    const n = p.cargo[key] || 0;
    if (n === 0) continue;
    ctx.fillStyle = CARGO_TYPES[key].color;
    ctx.fillRect(x + 12, line - 10, 10, 10);
    ctx.fillStyle = PARCHMENT;
    ctx.fillText(`${CARGO_TYPES[key].name} ×${n}`, x + 28, line);
    line += 18;
    if (line > y + h - 24) break;
  }
  ctx.fillStyle = '#c9b078';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Heavy hold slows her ${Math.round((weight / SHIP.cargoMax) * 35)}%`, x + 12, y + h - 10);
}

function drawMinimap(ctx, state) {
  const x = VIEW.width - 214;
  const y = 14;
  const w = 200;
  const h = 150;
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.fillStyle = 'rgba(20, 26, 30, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART', x + 8, y + 16);
  for (const island of ISLANDS) {
    ctx.fillStyle = '#d9c48a';
    ctx.beginPath(); ctx.arc(x + island.x * sx, y + island.y * sy, 5, 0, Math.PI * 2); ctx.fill();
  }
  for (const port of PORTS) {
    ctx.fillStyle = GOLD;
    ctx.fillRect(x + port.x * sx - 4, y + port.y * sy - 4, 8, 8);
  }
  for (const e of state.enemies) {
    ctx.fillStyle = '#e05a5a';
    ctx.beginPath(); ctx.arc(x + e.x * sx, y + e.y * sy, 4, 0, Math.PI * 2); ctx.fill();
  }
  const p = state.player;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x + p.x * sx, y + p.y * sy - 7);
  ctx.lineTo(x + p.x * sx + 5, y + p.y * sy + 5);
  ctx.lineTo(x + p.x * sx - 5, y + p.y * sy + 5);
  ctx.closePath(); ctx.fill();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(20, 26, 30, 0.85)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('☠  THE GILDED GULL', 14, 22);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(`Gold ${state.gold} / ${WIN_GOLD}`, 14, 42);
  // Hull bar
  const bx = 300;
  ctx.fillStyle = '#3a2a2a';
  ctx.fillRect(bx, 12, 180, 14);
  ctx.fillStyle = state.player.hull > 40 ? '#7fb069' : '#c0392b';
  ctx.fillRect(bx, 12, 180 * (state.player.hull / SHIP.hullMax), 14);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Hull ${Math.ceil(state.player.hull)}`, bx + 188, 24);
  ctx.fillText(`Day ${state.day}  •  Kills ${state.kills}  •  Score ${state.score}`, bx, 44);
  // Wind compass
  const wx = VIEW.width - 330;
  const wy = 26;
  const deg = Math.round(((state.windDir * 180) / Math.PI + 360) % 360);
  ctx.strokeStyle = PARCHMENT;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(wx, wy, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.lineTo(wx + Math.cos(state.windDir) * 15, wy + Math.sin(state.windDir) * 15);
  ctx.stroke();
  ctx.fillStyle = PARCHMENT;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Wind ${deg}° ${Math.round(state.windSpeed)} kn`, wx + 24, wy + 5);
  const wf = windFactor(state);
  ctx.fillStyle = wf > 0.9 ? '#7fb069' : wf < 0.6 ? '#c0392b' : GOLD;
  ctx.fillText(wf > 0.9 ? 'Fair wind!' : wf < 0.6 ? 'In irons!' : 'Beam reach', wx + 24, wy + 20);
}

function drawBottomBar(ctx, state) {
  const y = VIEW.height - 46;
  ctx.fillStyle = 'rgba(20, 26, 30, 0.85)';
  ctx.fillRect(0, y, VIEW.width, 46);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  const sails = ['Furled', 'Half sail', 'Full sail'][state.player.sails];
  ctx.fillText(`A/D steer  •  W/S sails (${sails})  •  SPACE fire broadside  •  Click chart to set course`, 14, y + 19);
  ctx.fillText(`1 powder  2 crew  3 repair — at a port  •  P pause  •  M sound`, 14, y + 37);
  // Reload bar + FIRE button for the mouse.
  const bx = VIEW.width - 250;
  ctx.fillStyle = '#3a2a2a';
  ctx.fillRect(bx, y + 10, 120, 12);
  const frac = state.player.reload > 0 ? 1 - state.player.reload / 2.6 : 1;
  ctx.fillStyle = frac >= 1 ? GOLD : '#c98a2e';
  ctx.fillRect(bx, y + 10, 120 * Math.max(0, frac), 12);
  ctx.fillStyle = PARCHMENT;
  ctx.fillText('GUNS', bx, y + 36);
  ctx.fillStyle = state.player.reload <= 0 && state.player.powder >= 2 ? '#a33' : '#555';
  ctx.fillRect(bx + 132, y + 6, 96, 30);
  ctx.strokeStyle = GOLD;
  ctx.strokeRect(bx + 132, y + 6, 96, 30);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('💥 FIRE', bx + 180, y + 27);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0 || !state.message) return;
  ctx.fillStyle = 'rgba(20, 26, 30, 0.85)';
  const w = ctx.measureText(state.message).width + 28;
  ctx.fillRect((VIEW.width - w) / 2, 62, w, 30);
  ctx.strokeStyle = GOLD;
  ctx.strokeRect((VIEW.width - w) / 2, 62, w, 30);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, VIEW.width / 2, 82);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 26, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('THE GILDED GULL', VIEW.width / 2, 210);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A pirate’s ledger: wind, powder and a heavy hold', VIEW.width / 2, 250);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Sail the charted sea. Sink enemy sloops, haul their cargo,', VIEW.width / 2, 300);
  ctx.fillText(`sell it at port — and retire a legend at ${WIN_GOLD} gold.`, VIEW.width / 2, 324);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press ENTER to set sail', VIEW.width / 2, 390);
  ctx.fillStyle = '#c9b078';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('A/D steer  •  W/S sails  •  SPACE fire  •  Click the chart to set a course', VIEW.width / 2, 430);
  ctx.fillText('Heavy cargo slows you. A big crew reloads faster. Mind the wind.', VIEW.width / 2, 454);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, won) {
  ctx.fillStyle = won ? 'rgba(20, 30, 12, 0.72)' : 'rgba(30, 10, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? 'A LEGEND RETIRES' : 'THE GULL GOES DOWN', VIEW.width / 2, 220);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(
    won
      ? `Captain Wren Halvorsen sails home with ${state.gold} gold.`
      : `The Gilded Gull sinks with ${state.gold} gold still in her chest.`,
    VIEW.width / 2,
    268,
  );
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Score ${state.score}  •  Ships sunk ${state.kills}  •  Loot hauled ${state.lootCollected}  •  Days at sea ${state.day}`, VIEW.width / 2, 310);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R to sail again', VIEW.width / 2, 380);
  ctx.textAlign = 'left';
}

/** Draw one frame of the game. */
export function render(ctx, state, screen, time) {
  const camera = cameraFor(state);
  drawSea(ctx, camera, time);
  drawIslands(ctx, camera);
  drawPorts(ctx, camera, state);
  drawCrates(ctx, camera, state);
  drawWake(ctx, camera, state.player.wake);
  for (const e of state.enemies) drawWake(ctx, camera, e.wake);
  drawCannonArc(ctx, camera, state);
  for (const e of state.enemies) {
    drawShip(ctx, e.x - camera.x, e.y - camera.y, e.heading, e.sail, '#3a2a26', 0.92, true);
    // Enemy sail on the horizon: name and hull above her.
    ctx.fillStyle = '#e05a5a';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(e.name, e.x - camera.x, e.y - camera.y - 52);
    ctx.fillStyle = '#3a2a2a';
    ctx.fillRect(e.x - camera.x - 22, e.y - camera.y - 48, 44, 5);
    ctx.fillStyle = '#e05a5a';
    ctx.fillRect(e.x - camera.x - 22, e.y - camera.y - 48, 44 * (e.hull / e.hullMax), 5);
    ctx.textAlign = 'left';
  }
  const p = state.player;
  drawShip(ctx, p.x - camera.x, p.y - camera.y, p.heading, '#f2e8c9', '#5a3a22', 1, false);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(SHIP_NAME, p.x - camera.x, p.y - camera.y - 52);
  ctx.textAlign = 'left';
  drawBalls(ctx, camera, state);
  drawWaypoint(ctx, camera, state);
  drawTopBar(ctx, state);
  drawCrewPanel(ctx, state);
  drawMinimap(ctx, state);
  drawBottomBar(ctx, state);
  drawMessage(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (screen === SCREEN_OVER) drawEnd(ctx, state, false);
  if (screen === SCREEN_WIN) drawEnd(ctx, state, true);
}
