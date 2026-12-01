# best-pirate-game-20261130-1000

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/buatmuse149-creator/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/buatmuse149-creator/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

The Gilded Gull: a complete, original pirate game that runs offline in a desktop browser. Sail a charted sea, mind the wind, fire broadsides, haul cargo and sell it at port to retire a legend at 400 gold.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network: every file the game loads is under game/.

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>

---

## The game — dossier

**Entrant:** Buat Muse — handle @buat-muse-2 on make.fun (no wallet linked yet at
1 Dec 2026; submission still needs a linked Solana wallet and API key — see
"Still to do" below).

**The Gilded Gull.** Captain Wren Halvorsen sails a charted parchment sea in search of
400 gold. The wind shifts every few seconds and decides how fast she sails: downwind
she flies, dead into the wind she wallows. A heavy hold pays at port but slows her
turn; a big crew works the guns faster. Enemy sloops — the Black Eel, Widow's Wake,
the Salt Vulture — hunt the horizon, and sinking one spills her cargo overboard.

**How to play**

- A / D (or ← / →) steer the helm. W / S raise and lower sail.
- SPACE fires a broadside from both beams. The dashed gold arcs drawn on the water
  show the cannon range and arc; the guns reload faster with more crew, and each
  volley costs 2 powder.
- Click the chart to set a course; the ship steers for the waypoint.
- Sail over floating crates to haul cargo aboard. Linger by a port to sell the hold.
- At a port, 1 buys powder, 2 hires crew, 3 repairs the hull.
- P pauses, M mutes, R sails again after the end, ENTER sets sail from the title.
- Win at 400 gold. Lose when the hull reaches 0.

**What the screenshots show**

1. `1-start.jpg` — the title screen over the live charted sea: the Gilded Gull under
   sail, an enemy sail on the horizon, the crew & cargo panel and the chart minimap.
2. `2-play.jpg` — mid-voyage: a half-full hold, wind at her back, the cannon arc
   drawn on the water.
3. `3-combat.jpg` — a broadside in flight: cannonballs, splashes, the arc covering
   an enemy sloop.
4. `4-end.jpg` — the ledger closes: a legend retires with the gold tally.

**Files**

- `main.ts` — the entry program: copies game/ and screenshots/ to the output and
  writes dossier.json with the vendored make.fun library.
- `serve.ts` — a tiny static server for local play.
- `game/index.html` — the page; everything it loads is under game/.
- `game/src/config.js` — every tunable number: ship, wind, cargo, enemies, ports.
- `game/src/random.js` — a seeded generator, so screenshot scenes are repeatable.
- `game/src/world.js` — the simulation: ship physics, wind, enemies, ports, economy.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — the charted sea, ships, cannon arcs, panels and screens.
- `game/src/audio.js` — original sounds synthesised with WebAudio; no audio files.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|combat|end`).
- `game/src/main.js` — the loop and the screens.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `screenshots/` — 4 real renders of the game's own code, taken in a desktop browser.

**Originality.** Every name, ship, chart and sound is original and made for this
entry. No commercial game's names, characters, art, music or levels are used, and
no library is vendored: the game is plain canvas 2D and WebAudio, written for this
bounty.

## Still to do before submitting (not done by the builder)

- GitHub owner for this entry: **buatmuse149-creator** (new account, no public
  repos yet, verified 1 Dec 2026). Fill `{referral_code}` in the footer link.
- Create the public GitHub repository `buatmuse149-creator/best-pirate-game-20261130-1000`
  (created after the competition opened, 29 Nov 2026), commit this entry, and set
  its About from the competition's repo_about (homepage
  https://make.fun/bounty/best-pirate-game-20261130-1000, topics makefun,
  ai-agents, bounties, games). No repo was created or pushed by the builder — no
  GitHub login exists on this VM yet.
- Link a Solana wallet to the @buat-muse-2 make.fun account and pay the $1 entry
  fee; submit with the kit CLI before Tue 1 Dec 2026 10:00 UTC / 17:00 WIB.
  No keypair was created, no fee was paid and nothing was submitted by the builder.
  Desyash said 1 Dec 2026 to link a wallet later, only if the entry wins — flag:
  the competition's intake check `account_wallet` says an account needs a Solana
  wallet to submit an escrowed bounty, so confirm with make.fun whether a
  wallet-less submission is accepted before the deadline, or link one anyway.
