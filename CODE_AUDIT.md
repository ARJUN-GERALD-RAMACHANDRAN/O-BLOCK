# Code Audit

**Scope:** Original TypeScript arcade football game in `src/game/`, plus
controller/keyboard input and Node tests. This is not a review of the unused
GameMaker HTML5 export.

## What is working well

- The playable game is TypeScript (`src/game/`), bundled to `js/game.js`.
- Input is a named Xbox/keyboard map, not a GameMaker symbol patch.
- Downs, scoring, catch windows, and season records are pure functions with tests.
- Live plays run on a canvas field with original teams, names, and audio.
- Keyboard play works without a physical controller so the game can be verified.

## Main issues and fixes

1. **The old GameMaker bundle is no longer the game.** `index.html` loads
   `js/game.js`. Leave `html5game/RetroBowl.js` untouched; do not decompile it.
2. **Opponent possessions are simulated.** That keeps games moving. Live 11-on-11
   defense can be added later without changing the rules module.
3. **No GameMaker hooks.** Compatibility warnings for `_c11` / `_I01` / `_AB1`
   are gone because this runtime does not use them.

## Suggested order

1. Play a series with keyboard or an Xbox pad.
2. Keep adding formation/route variety inside `src/game/play.ts`.
3. Do not start from the minified GameMaker file.

## How this rewrite stays maintainable

Build in vertical slices: rules, live play, rendering, input, save. Tests cover
the rules slice. The page stays a static `index.html` plus one bundle.
