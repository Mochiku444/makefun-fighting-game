# VEIL//BOUND

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Mochiku444/makefun-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Mochiku444/makefun-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Version 1.0.0 — released 30 November 2026.**

VEIL//BOUND is an original arena fighter for two players on one
keyboard, built from a clean slate for the make.fun two-player
fighting game bounty. It is a desktop game on purpose: big stage,
full keyboard for each fighter, no mobile layout.

## Play it

[Play VEIL//BOUND in your browser](https://mochiku444.github.io/makefun-fighting-game/)

The same build runs straight from this repository: open
`game/index.html`, or serve the `game/` folder with any static file
server and visit the page it serves.

## How a match works

Pick a fighter, pick an arena, and duel. Matches are best of three
rounds on a 99-second clock. Landing hits builds the Echo meter;
spending it fires your Echo Art. Guarding is directional, a timed
guard parries, and a dash covers ground quickly. If a round ends
level, Sudden Death decides it — and when both fighters strike on
the same frame, the first clean hit wins the exchange. A Rift AI
option lets one player fight the computer instead.

## Fighters and arenas

- **Aster, Morrow, Nyx, Sol** — four fighters whose movement stats
  change how fast they accelerate and how fast they run.
- **Glass Shrine, Drowned Garden, Sky Forge** — three arenas.

## Controls

- **Player 1:** A / D move · W jump · S guard · F quick strike ·
  G heavy strike · H Echo Art · Shift dash
- **Player 2:** Arrow keys move and jump · Down guards · K quick
  strike · L heavy strike · ; Echo Art · Enter dash
- **Escape** or the on-screen button pauses; **M** mutes.

## Screenshots

`screenshots/` holds four desktop captures from the automated
browser run: the cover, fighter and arena selection, a live match,
and the Drowned Garden arena.

## Design notes

The combat borrows broad genre lessons, not any one game's content:
spacing and punish windows from traditional 2D fighters, momentum
built on a resource meter and strong character silhouettes from
anime fighters, and the readable local-versus layout of platform
fighters. Every character, arena, effect, name and line of code in
this repository is original work.

## The make.fun entry

`main.ts` is the entry program. Run it with Node.js 22.18 or later
and it stages `game/` and `screenshots/` into the output directory
(`MAKEFUN_OUTPUT_DIR`, default `/output`) and writes a deterministic
`dossier.json` using the vendored kit builder in
`vendor/makefun-game.ts`, which is included unchanged. The dossier
is a preflight artifact — the entry itself is this repository,
submitted to the bounty page linked in the badges above.

## How it is verified

The game is a single HTML file with no runtime dependencies and no
network calls. `scripts/check-inline.mjs` parses every inline script
block before any browser opens the page. The GitHub Actions workflow
then builds and validates the dossier
(`scripts/check-dossier.mjs`), serves the game, and plays it in
Chromium: `scripts/capture.mjs` walks the title screen, selection,
a keyboard-fought Rift AI duel, pause and resume, and a second
arena, saving fresh screenshots and failing on any page error, and
`scripts/record-gameplay.mjs` records a gameplay video. A test-only
route (`?qa=1`) checks the deterministic edge cases — tied-round
Sudden Death, same-frame hit priority, the best-of-three result,
and a full rematch reset. Those hooks stay out of ordinary play.
