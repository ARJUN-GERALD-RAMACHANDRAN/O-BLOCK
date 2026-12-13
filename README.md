# O-BLOCK Football

This repository serves **two games**:

| URL | Game |
| --- | --- |
| `/` (`index.html`) | Original TypeScript arcade football. Keyboard or gamepad. |
| `/retrobowl.html` | Classic Retro Bowl (`html5game/RetroBowl.js`) with the Xbox/controller bridge from `main`. |

Git author, commit signature, and pull request author are three different
identities. See [docs/git-identity.md](docs/git-identity.md) for the intended
repo-local author (`ARJUN-GERALD-RAMACHANDRAN <arjun@ramachandran.xyz>`), the
`github-actions[bot]` workflow that opens PRs without a personal account, and
the limits of hosted agent signing. GitHub cannot make the organization login
the PR author.

## Run locally

```sh
python3 -m http.server 8000
```

- TypeScript game: `http://localhost:8000/`
- Classic Retro Bowl: `http://localhost:8000/retrobowl.html`

Each page links to the other (Classic Retro Bowl / TypeScript football).

### TypeScript game (`/`)

A gamepad is optional. Keyboard works immediately:

- **A / Space / Enter:** select, snap, continue
- **Arrows / D-pad:** choose team or play
- **WASD:** move the quarterback or runner
- **X (keyboard Z):** dive on a run or after a catch; dump a screen to the back while the QB still has the ball
- **Y / B / RB (keyboard X / C / V):** receivers. After **View / F**, X is the top receiver instead of a dump
- **E or Shift:** bullet pass
- **Q / LT:** screen dump (same throw as X while passing)
- **F or View:** pass-target overlay — then hold a receiver to aim
- **Ctrl / R:** scramble

Saves live in this browser under `oblockFootballCareer`.

### Classic Retro Bowl (`/retrobowl.html`)

This is the GameMaker HTML5 export plus the controller-only HUD:

- Left stick / D-pad: move the cursor
- A: confirm / snap
- RT: bullet pass (right-click pulse while aiming)
- View: show receiver badges (X / Y / B / RB)
- X: dive (not right-stick down)
- RB: receiver in pass mode, handoff otherwise

The page still requires a controller (or the smoke-test harness). Do not edit
`html5game/RetroBowl.js`.

For XREAL One, connect the glasses as a 1920x1080 external display and select
**Enter fullscreen**. The TypeScript game keeps 16:9 canvas scaling.

```sh
npm install --no-save esbuild typescript
npm run prepare-game
```

That typechecks, bundles `src/game` into `js/game.js`, and runs `node --test tests/*.test.js`.

## How a TypeScript drive works

Pick a play before the snap. **X** dives when you are running and dumps a screen to the running back while the quarterback still has the ball. Short and deep passes can also use View plus a receiver button; release to lob or press RT for a bullet. Opponent possessions are simulated until you get the ball back. A season is seven weeks. Career progress saves in this browser under `oblockFootballCareer`. The playable game at `/` is TypeScript only.

## Offline cache

`service-worker.js` precaches both shells: `js/game.js` for `/` and the
`html5game/` runtime, textures, sounds, and data files for `/retrobowl.html`.

## GameMaker files

`html5game/` holds the compiled Retro Bowl export used only by `retrobowl.html`.
Do not decompile or rewrite that runtime. The TypeScript source of truth for `/`
is `src/game/`.
