// Take the entry's screenshots with Playwright Chromium: real renders of the game's
// own code, one per staged scene in shots.json, plus a live play-test frame.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';

const SHOTS = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));
const BASE = 'http://localhost:8080/index.html';
const OUT = new URL('../screenshots/', import.meta.url).pathname;

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

for (const shot of SHOTS) {
  await page.goto(BASE + shot.query, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + shot.name, type: 'jpeg', quality: 82 });
  console.log('shot', shot.name);
}

// Live play-test: start the game, steer, fire, and grab a frame.
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.keyboard.press('Enter');
await page.waitForTimeout(500);
await page.keyboard.down('d');
await page.waitForTimeout(1200);
await page.keyboard.up('d');
await page.keyboard.press('Space');
await page.waitForTimeout(700);
await page.screenshot({ path: '/tmp/live-play.jpg', type: 'jpeg', quality: 82 });
console.log('live play-test frame saved to /tmp/live-play.jpg');

console.log('page errors:', errors.length ? errors : 'none');
await browser.close();
