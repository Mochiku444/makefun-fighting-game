# BANNERCLASH — Two-Player Arena Fighter

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player arena fighting game for the make.fun bounty
[Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
Static files, no build step, no network: open `game/index.html` in a desktop
browser (or serve `game/` statically) and play.

## The game

Four fighters whose differences are data, not palette swaps:

| Fighter | Role | HP | Speed | Light | Heavy | Special (50 meter) |
|---|---|---|---|---|---|---|
| ROOK | Armored knight, longsword | 112 | 235 | 6 dmg · 98px | 12 dmg · 108px | Shield Charge — charging strike |
| VALE | Duelist rogue, twin daggers | 90 | 330 | 4 dmg · 64px | 9 dmg · 74px | Knife Throw — projectile |
| BRAMM | Pit brawler, iron maul | 132 | 195 | 7 dmg · 60px | 15 dmg · 70px | Shockwave — ground wave |
| SOLENNE | Storm adept, storm staff | 86 | 285 | 5 dmg · 86px | 10 dmg · 96px | Storm Bolt — fast projectile |

- **Moves with ranges, shown two ways:** the character-select move list
  publishes every move's damage and range, and during play each strike draws
  a translucent wedge exactly as long as its range on its active frames,
  labelled with the move's name and reach.
- **Real fighting systems:** startup/active/recovery timing per move,
  blocking with chip damage, knockback, hitstop, KO slow motion, a meter
  that builds as you fight and buys each fighter's special, projectile
  clashes, and body-push so fighters never overlap.
- **Match structure:** best-of-three rounds, 60-second clock, round pips,
  health bars with damage ghosts, K.O. and time-up decisions, a winner
  screen with rematch.
- **Modes:** 1P versus a spacing-driven CPU that approaches, blocks, jumps
  in and spends its own meter — or 2P versus on one shared keyboard.
- **Three arenas:** Vale Courtyard at dusk, the rainy Storm Rooftop, and the
  Iron Foundry, each with its own palette and weather.
- **Sound:** fully synthesized Web Audio effects (swings, hits, blocks,
  bolts, the round bell) with a mute toggle; quality presets (Low/Med/High)
  on the title screen scale weather and particle density.

## Controls

- **P1:** A/D move · W jump · S block · F light · G heavy · H special
- **P2:** ←/→ move · ↑ jump · ↓ block · K light · L heavy · O special

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes the dossier with the vendored kit library.
- `game/` — the playable game (index.html + ES modules under `game/src/`:
  data, input, fighter, ai, audio, render, main).
- `screenshots/` — four real renders of the game: a mid-strike cover with
  the range wedge visible, the character select with move lists and ranges,
  a Storm Bolt special in flight, and a K.O. match finish.
- `vendor/makefun-game.ts` — the kit library, unchanged.

MIT licensed.
