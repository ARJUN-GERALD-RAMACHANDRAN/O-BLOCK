# O-BLOCK Football

The playable game is an original TypeScript arcade football sim. It is not a GameMaker project and it does not load `html5game/RetroBowl.js`.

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

Open `http://localhost:8000/` in a browser. A gamepad is optional. Keyboard works immediately:

- **A / Space / Enter:** select, snap, continue
- **Arrows / D-pad:** choose team or play
- **WASD:** move the quarterback or runner
- **Z / X / C / V:** receivers X / Y / B / RB
- **E or Shift:** bullet pass
- **Q:** screen dump
- **F or View:** pass-target overlay hint
- **Z on a run:** dive
- **Ctrl / R:** scramble

For XREAL One, connect the glasses as a 1920x1080 external display and select
**Enter fullscreen**. The game keeps 16:9 canvas scaling.

```sh
npm install --no-save esbuild typescript
npm run prepare-game
```

That typechecks, bundles `src/game` into `js/game.js`, and runs `node --test tests/*.test.js`.

## How a drive works

Pick a play before the snap. Short and deep passes use the receiver buttons; release to lob or press RT for a bullet. Screen dumps to the running back. Runs hand off — steer with the stick and dive with X. Opponent possessions are simulated until you get the ball back. A season is seven weeks.

Saves live in this browser under `oblockFootballCareer`.

## GameMaker files

`html5game/` still holds the old compiled Retro Bowl export. Do not load or edit that runtime for this game. The TypeScript source of truth is `src/game/`.
