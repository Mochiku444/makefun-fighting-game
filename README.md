# VEIL//BOUND

An original two-player arena fighter built from a clean slate for the make.fun two-player fighting game bounty.

## Play
Open `game/index.html` in a desktop browser, or serve the `game/` directory with any static HTTP server.

## Controls
- **Player 1:** A / D move, W jump, S guard, F quick strike, G heavy strike, H Echo Art, Shift dash.
- **Player 2:** ← / → move, ↑ jump, ↓ guard, K quick strike, L heavy strike, ; Echo Art, Enter dash.
- **Pause:** Escape. **Mute:** M.

## Design notes
The combat draws on broad genre lessons rather than copying a specific game: readable spacing and punish windows from traditional 2D fighters, resource-driven momentum and expressive character identity from anime fighters, and approachable local-versus readability from platform fighters. All characters, art, arenas, effects, names, and code here are original.

## Build
The static game has no runtime dependencies or network requests. `main.ts` builds the make.fun dossier using the unchanged vendored kit. `scripts/capture.mjs` uses Playwright in CI to capture four actual browser screenshots.

