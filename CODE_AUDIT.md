# Code Audit

**Scope:** Two entry points. `/` (`index.html` + `src/game/`) is an original
TypeScript arcade football game. `/retrobowl.html` is the classic Retro Bowl
page with the Xbox/controller bridge. This is not a full gameplay, security,
or real-hardware test. Do not decompile `html5game/RetroBowl.js`.

## TypeScript game (`/`)

### What is working well

- The playable game is TypeScript (`src/game/`), bundled to `js/game.js`.
- Input is a named Xbox/keyboard map, not a GameMaker symbol patch. Xbox **X**
  (keyboard Z) dives while you are running and dumps a screen to the running
  back while the quarterback still has the ball. View then X is the top receiver.
- Downs, scoring, catch windows, and season records are pure functions with tests.
- Live plays run on a canvas field with original teams, names, and audio.
- Keyboard play works without a physical controller so the game can be verified.

### Main issues and fixes

1. **Opponent possessions are simulated.** That keeps games moving. Live 11-on-11
   defense can be added later without changing the rules module.
2. **No GameMaker hooks on this page.** Compatibility warnings for `_c11` /
   `_I01` / `_AB1` do not apply to `/`.

### How this rewrite stays maintainable

Build in vertical slices: rules, live play, rendering, input, save. Tests cover
the rules slice. The page stays a static `index.html` plus one bundle.

## Classic Retro Bowl (`/retrobowl.html`)

The controller-bridge work that used to live in root `index.html` now lives on
this page. The GameMaker bundle in `html5game/` is untouched.

### What is working well

- `retrobowl.html` keeps the controller bridge separate from the large GameMaker
  runtime, avoiding a rewrite of the game itself.
- Stick input uses a deadzone and time-based cursor movement; sensitivity is
  clamped and saved with guarded `localStorage` access.
- Disconnect, blur, and hidden-tab paths release held inputs, reducing the risk
  of stuck buttons.
- The bridge distinguishes lob release from RT-triggered bullet passes, and
  X remains the explicit dive input.

### Main issues and fixes

1. **Receiver controls were missing from the visible UI.** The controller
   follow-up now displays X/Y/B/RB badges when View is pressed, lets the player
   drag them, and saves validated canvas-relative positions. RT sends a
   right-mouse-button pulse held across game frames while aiming, then releases
   the throw; RT also works during manual pass aiming. RB is a receiver in pass
   mode and remains handoff outside it. Simulated gamepad checks cover the
   overlay, button-to-target aiming, saved positions, and frame-held right
   clicks; physical-controller testing is still needed.

2. **The bridge depends on private GameMaker symbols.** It wraps `_c11`,
   `_I01`, `_AB1`, and reads `global._d01`. These references now live behind a
   small `GameInputAdapter`; the page shows a compatibility warning if a hook
   is missing, and tests cover missing hooks and the right-stick axis behavior.
   The adapter still depends on the generated runtime's private symbols, so
   rerun `tests/retrobowl-controller.test.js` after replacing the shipped runtime.

3. **No-controller mode blocks every normal input path.** The page displays a
   controller-required overlay and captures keyboard, mouse, and touch events
   (`retrobowl.html`). This enforces a controller-only experience but prevents
   keyboard, mouse, and mobile play. It was left unchanged to preserve the
   current controller-focused behavior; add a fallback only if that product
   decision changes.

4. **There are multiple game entry points and duplicate runtime files.**
   `retrobowl.html` loads `html5game/RetroBowl.js`, while `production.html` loads
   `js/main.js`; `fix/game.js` and `fix/game2.html` are byte-for-byte identical.
   GitHub Pages is configured to publish the repository root from `main`, so
   root `index.html` is the TypeScript game. `retrobowl.html` is the classic
   entry. The README documents this and labels the other files as legacy. They
   were not deleted because direct links or other consumers may still use them.

5. **Controller coverage is still incomplete.** A no-dependency Node smoke test
   (`tests/retrobowl-controller.test.js`) now covers receiver visibility, RT
   right-click, RB handoff, X dive versus right-stick down, missing-hook
   warnings, saved badge positions, deadzone filtering, D-pad keys, disconnect
   cleanup, and focus loss. Real hardware remains untested.

### Suggested order

1. Verify receiver targeting and RT bullet throws with a physical Xbox
   controller on `/retrobowl.html`.
2. Play a TypeScript series on `/` with keyboard or an Xbox pad.
3. Check for direct links or other consumers before deleting or consolidating
   legacy entry points (`production.html`, `fix/`).
4. Revisit keyboard/mouse/touch support on the classic page only if
   controller-only behavior is no longer the intended experience.

### How to keep the classic page maintainable

The shipped game is a compiled GameMaker bundle (`html5game/RetroBowl.js`), not
the original project source. `js/main_unpacked.js` is a large generated or
unpacked artifact, not a reliable source of truth. Rewriting those bundles
directly is likely to break the game, and future exports could overwrite the
changes.

The safe first step remains the **controller bridge**: readable, well-named
code with one small adapter to the game runtime and tests around that boundary.
Keep the existing game bundle untouched while fixing and verifying controller
behavior.

Replacing the **entire classic game** is a separate project: it needs the original
GameMaker source project and rights to use it. The TypeScript game at `/` is a
new, distinct game, not a port of that bundle.
