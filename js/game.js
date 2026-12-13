"use strict";
(() => {
  // src/game/audio.ts
  var GameAudio = class {
    constructor() {
      this.context = null;
    }
    get suspended() {
      return Boolean(this.context && this.context.state === "suspended");
    }
    get missing() {
      return !this.context;
    }
    resume() {
      this.ensure();
      if (!this.context) return Promise.resolve();
      return this.context.resume().then(() => void 0);
    }
    play(kind) {
      this.ensure();
      const ctx = this.context;
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      const tones = {
        snap: [180, 120],
        throw: [420, 280],
        catch: [520, 640],
        tackle: [90, 70],
        whistle: [1400, 1100],
        score: [440, 554, 659],
        select: [330]
      };
      const notes = tones[kind] || [220];
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === "tackle" ? "square" : "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.16 + index * 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + index * 0.07);
        osc.stop(now + 0.22 + index * 0.08);
      });
    }
    ensure() {
      if (this.context) return;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
    }
  };

  // src/game/input.ts
  var BUTTON = {
    A: 0,
    B: 1,
    X: 2,
    Y: 3,
    LB: 4,
    RB: 5,
    LT: 6,
    RT: 7,
    VIEW: 8,
    MENU: 9,
    L3: 10,
    R3: 11,
    UP: 12,
    DOWN: 13,
    LEFT: 14,
    RIGHT: 15
  };
  var KEY_AXIS = {
    KeyA: { axis: 0, dir: -1 },
    KeyD: { axis: 0, dir: 1 },
    KeyW: { axis: 1, dir: -1 },
    KeyS: { axis: 1, dir: 1 }
  };
  var KEY_BUTTON = {
    Space: BUTTON.A,
    Enter: BUTTON.A,
    KeyZ: BUTTON.X,
    KeyX: BUTTON.Y,
    KeyC: BUTTON.B,
    KeyV: BUTTON.RB,
    KeyQ: BUTTON.LT,
    KeyE: BUTTON.RT,
    ShiftLeft: BUTTON.RT,
    ShiftRight: BUTTON.RT,
    KeyF: BUTTON.VIEW,
    Tab: BUTTON.VIEW,
    ControlLeft: BUTTON.R3,
    KeyR: BUTTON.R3,
    ArrowUp: BUTTON.UP,
    ArrowDown: BUTTON.DOWN,
    ArrowLeft: BUTTON.LEFT,
    ArrowRight: BUTTON.RIGHT
  };
  var InputManager = class {
    constructor() {
      this.sensitivity = 1;
      this.keys = /* @__PURE__ */ new Set();
      this.prevPressed = [];
      this.latchedButtons = /* @__PURE__ */ new Set();
      window.addEventListener("keydown", (event) => {
        if (event.code === "Tab") event.preventDefault();
        const wasHeld = this.keys.has(event.code);
        this.keys.add(event.code);
        const button = KEY_BUTTON[event.code];
        if (!wasHeld && button !== void 0) this.latchedButtons.add(button);
      });
      window.addEventListener("keyup", (event) => {
        this.keys.delete(event.code);
      });
      window.addEventListener("blur", () => {
        this.keys.clear();
        this.latchedButtons.clear();
      });
    }
    snapshot() {
      const pad = this.readGamepad();
      if (pad.connected) {
        this.prevPressed = pad.pressed;
        return pad;
      }
      const keyboard = this.readKeyboard();
      this.prevPressed = keyboard.pressed;
      return keyboard;
    }
    justPressed(snap, index) {
      return snap.pressed[index] === true && this.prevPressed[index] !== true;
    }
    readGamepad() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let chosen = null;
      for (const pad of pads) {
        if (!pad || !pad.connected) continue;
        if (!chosen) chosen = pad;
        if (/xbox|elite/i.test(pad.id)) {
          chosen = pad;
          break;
        }
      }
      if (!chosen) {
        return {
          connected: false,
          source: "none",
          id: "",
          axes: [0, 0, 0, 0],
          pressed: emptyButtons(),
          sensitivity: this.sensitivity
        };
      }
      const pressed = emptyButtons();
      chosen.buttons.forEach((button, index) => {
        pressed[index] = Boolean(button && (button.pressed || button.value > 0.5));
      });
      return {
        connected: true,
        source: "gamepad",
        id: chosen.id,
        axes: [chosen.axes[0] || 0, chosen.axes[1] || 0, chosen.axes[2] || 0, chosen.axes[3] || 0],
        pressed,
        sensitivity: this.sensitivity
      };
    }
    readKeyboard() {
      const axes = [0, 0, 0, 0];
      for (const code of this.keys) {
        const axis = KEY_AXIS[code];
        if (axis) axes[axis.axis] += axis.dir;
      }
      const pressed = emptyButtons();
      for (const code of this.keys) {
        const button = KEY_BUTTON[code];
        if (button !== void 0) pressed[button] = true;
      }
      for (const button of this.latchedButtons) pressed[button] = true;
      this.latchedButtons.clear();
      const mag = Math.hypot(axes[0], axes[1]) || 1;
      if (mag > 1) {
        axes[0] /= mag;
        axes[1] /= mag;
      }
      return {
        connected: true,
        source: "keyboard",
        id: "Keyboard",
        axes,
        pressed,
        sensitivity: this.sensitivity
      };
    }
  };
  function emptyButtons() {
    return Array.from({ length: 19 }, () => false);
  }
  function applyDeadzone(x, y, deadzone) {
    const magnitude = Math.hypot(x, y);
    if (magnitude <= deadzone) return { x: 0, y: 0 };
    const scaled = Math.min(1, (magnitude - deadzone) / (1 - deadzone));
    return { x: x / magnitude * scaled, y: y / magnitude * scaled };
  }

  // src/game/rng.ts
  function mulberry32(seed) {
    let t = seed >>> 0;
    return () => {
      t += 1831565813;
      let r = Math.imul(t ^ t >>> 15, 1 | t);
      r ^= r + Math.imul(r ^ r >>> 7, 61 | r);
      return ((r ^ r >>> 14) >>> 0) / 4294967296;
    };
  }
  function pick(rng, items) {
    return items[Math.floor(rng() * items.length)];
  }

  // src/game/league.ts
  var TEAMS = [
    { id: "harbor", name: "Breakers", city: "Iron Harbor", abbr: "IH", primary: "#0b3d5c", secondary: "#f4c542", endzone: "#0e4d6e" },
    { id: "mesa", name: "Hawks", city: "Red Mesa", abbr: "RM", primary: "#8b1e1e", secondary: "#f3e6c4", endzone: "#6d1515" },
    { id: "lake", name: "Wolves", city: "Lake City", abbr: "LC", primary: "#1c3d2e", secondary: "#d7e4dc", endzone: "#163226" },
    { id: "pine", name: "Timber", city: "Pine Ridge", abbr: "PR", primary: "#2f4a22", secondary: "#c9a227", endzone: "#243a1a" },
    { id: "steel", name: "Forge", city: "Steel Valley", abbr: "SV", primary: "#3a3f45", secondary: "#ff6b2d", endzone: "#2b3036" },
    { id: "cape", name: "Gales", city: "Cape Storm", abbr: "CS", primary: "#123a6b", secondary: "#9fd3ff", endzone: "#0d2d54" },
    { id: "plains", name: "Outlaws", city: "High Plains", abbr: "HP", primary: "#5c3b16", secondary: "#efd3a2", endzone: "#4a2f12" },
    { id: "bay", name: "Lanterns", city: "Bay Lights", abbr: "BL", primary: "#1a2744", secondary: "#f0b429", endzone: "#121c33" }
  ];
  var FIRST = [
    "Avery",
    "Brooks",
    "Cam",
    "Drew",
    "Ellis",
    "Finn",
    "Gray",
    "Hale",
    "Ike",
    "Jules",
    "Kai",
    "Lane",
    "Moss",
    "Nico",
    "Oak",
    "Penn",
    "Quinn",
    "Reed",
    "Shea",
    "Tate",
    "Uma",
    "Vale",
    "Wes",
    "York",
    "Zane",
    "Ari",
    "Blair",
    "Cody",
    "Dev",
    "Ezra"
  ];
  var LAST = [
    "Alden",
    "Beck",
    "Crow",
    "Dunne",
    "East",
    "Frost",
    "Glen",
    "Hart",
    "Ives",
    "Jett",
    "Kerr",
    "Lang",
    "Merritt",
    "Nash",
    "Ott",
    "Pike",
    "Quill",
    "Rook",
    "Shaw",
    "True",
    "Underwood",
    "Voss",
    "Wade",
    "Young",
    "Zell",
    "Ash",
    "Boone",
    "Cole",
    "Dale",
    "Fox"
  ];
  function rating(rng, min, max) {
    return Math.round(min + rng() * (max - min));
  }
  function makePlayer(rng, role, index) {
    const speedBase = role === "wr" || role === "cb" ? 78 : role === "qb" ? 68 : 72;
    return {
      id: `${role}-${index}-${Math.floor(rng() * 1e6)}`,
      name: `${pick(rng, FIRST)} ${pick(rng, LAST)}`,
      role,
      speed: rating(rng, speedBase, speedBase + 18),
      hands: rating(rng, role === "wr" || role === "te" ? 72 : 58, 94),
      throwPower: rating(rng, role === "qb" ? 78 : 40, role === "qb" ? 96 : 60),
      power: rating(rng, role === "rush" || role === "rb" ? 74 : 60, 93)
    };
  }
  function createLeague(seed) {
    const rng = mulberry32(seed);
    return TEAMS.map((team) => ({
      team,
      roster: [
        makePlayer(rng, "qb", 1),
        makePlayer(rng, "rb", 2),
        makePlayer(rng, "wr", 3),
        makePlayer(rng, "wr", 4),
        makePlayer(rng, "wr", 5),
        makePlayer(rng, "te", 6),
        makePlayer(rng, "rush", 7),
        makePlayer(rng, "rush", 8),
        makePlayer(rng, "cb", 9),
        makePlayer(rng, "cb", 10),
        makePlayer(rng, "cb", 11),
        makePlayer(rng, "s", 12)
      ],
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0
    }));
  }
  function teamById(teams, id) {
    const found = teams.find((entry) => entry.team.id === id);
    if (!found) throw new Error(`Unknown team ${id}`);
    return found;
  }
  function opponentForWeek(teams, userTeamId, week) {
    const others = teams.filter((entry) => entry.team.id !== userTeamId);
    return others[week % others.length];
  }
  var SEASON_WEEKS = 7;

  // src/game/rules.ts
  var FIELD_LENGTH = 100;
  var QUARTER_LENGTH = 120;
  var QUARTERS = 4;
  function createCareer(userTeamId, seed = Date.now()) {
    return {
      version: 1,
      seed,
      week: 0,
      userTeamId,
      teams: createLeague(seed),
      game: null,
      lastResult: "New career. Win the league."
    };
  }
  function kickoff(homeTeamId, awayTeamId) {
    return {
      quarter: 1,
      clock: QUARTER_LENGTH,
      down: 1,
      distance: 10,
      los: 25,
      firstDownLine: 35,
      possession: "home",
      homeScore: 0,
      awayScore: 0,
      homeTeamId,
      awayTeamId,
      waitingOn: "play"
    };
  }
  function startUserGame(career) {
    const user = teamById(career.teams, career.userTeamId);
    const opponent = opponentForWeek(career.teams, career.userTeamId, career.week);
    return {
      ...career,
      game: kickoff(user.team.id, opponent.team.id),
      lastResult: `${user.team.city} ${user.team.name} vs ${opponent.team.city} ${opponent.team.name}`
    };
  }
  function yardsToGain(game, gained) {
    return Math.max(0, Math.min(FIELD_LENGTH - game.los, gained));
  }
  function isTouchdown(los, yards) {
    return los + yards >= FIELD_LENGTH;
  }
  function catchWindow(separation, bullet, hands) {
    const need = bullet ? 1.6 : 2.4;
    const skill = (hands - 60) / 40;
    return separation >= need - skill * 0.9;
  }
  function applyPlayResult(game, result) {
    const next = { ...game };
    const clockBurn = result.kind === "incomplete" ? 4 : Math.max(5, Math.min(18, 6 + Math.abs(result.yards)));
    next.clock = Math.max(0, next.clock - clockBurn);
    const scoreForPossession = (points) => {
      if (next.possession === "home") next.homeScore += points;
      else next.awayScore += points;
    };
    const switchPossession = (spot) => {
      next.possession = next.possession === "home" ? "away" : "home";
      next.los = Math.max(1, Math.min(99, spot));
      next.down = 1;
      next.distance = 10;
      next.firstDownLine = Math.min(FIELD_LENGTH, next.los + 10);
    };
    if (result.kind === "touchdown") {
      scoreForPossession(7);
      switchPossession(25);
    } else if (result.kind === "safety") {
      if (next.possession === "home") next.awayScore += 2;
      else next.homeScore += 2;
      switchPossession(25);
    } else if (result.kind === "incomplete") {
      next.down += 1;
    } else if (result.kind === "sack") {
      const lost = Math.min(next.los - 1, Math.max(0, -result.yards));
      next.los -= lost;
      next.distance += lost;
      next.down += 1;
      if (next.los <= 0) {
        return applyPlayResult(game, {
          kind: "safety",
          yards: -next.los,
          description: "Sacked in the end zone"
        });
      }
    } else {
      const gained = yardsToGain(next, result.yards);
      if (isTouchdown(next.los, gained)) {
        scoreForPossession(7);
        switchPossession(25);
      } else {
        next.los += gained;
        if (gained >= next.distance) {
          next.down = 1;
          next.distance = 10;
          next.firstDownLine = Math.min(FIELD_LENGTH, next.los + 10);
        } else {
          next.down += 1;
          next.distance -= gained;
        }
      }
    }
    if (next.down > 4 && result.kind !== "touchdown" && result.kind !== "safety") {
      switchPossession(FIELD_LENGTH - next.los);
    }
    if (next.clock <= 0) {
      if (next.quarter >= QUARTERS) next.waitingOn = "final";
      else {
        next.quarter += 1;
        next.clock = QUARTER_LENGTH;
        if (next.quarter === 3) {
          next.possession = "away";
          next.los = 25;
          next.down = 1;
          next.distance = 10;
          next.firstDownLine = 35;
          next.waitingOn = "play";
        }
      }
    }
    return next;
  }
  function describeDown(game) {
    if (game.waitingOn === "final") return "Final";
    const downNames = ["1st", "2nd", "3rd", "4th"];
    const down = downNames[game.down - 1] || `${game.down}th`;
    const toGo = game.distance >= FIELD_LENGTH - game.los ? "Goal" : String(game.distance);
    return `${down} & ${toGo}`;
  }
  function clockLabel(seconds) {
    const whole = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }
  function finishGame(career) {
    const game = career.game;
    if (!game) return career;
    const home = teamById(career.teams, game.homeTeamId);
    const away = teamById(career.teams, game.awayTeamId);
    home.pointsFor += game.homeScore;
    home.pointsAgainst += game.awayScore;
    away.pointsFor += game.awayScore;
    away.pointsAgainst += game.homeScore;
    if (game.homeScore === game.awayScore) {
      home.wins += 1;
      away.wins += 1;
    } else if (game.homeScore > game.awayScore) {
      home.wins += 1;
      away.losses += 1;
    } else {
      away.wins += 1;
      home.losses += 1;
    }
    const userWon = game.homeTeamId === career.userTeamId && game.homeScore >= game.awayScore || game.awayTeamId === career.userTeamId && game.awayScore > game.homeScore;
    return {
      ...career,
      week: career.week + 1,
      game: null,
      lastResult: userWon ? `Win ${game.homeScore}-${game.awayScore}` : `Loss ${game.homeScore}-${game.awayScore}`
    };
  }
  function simulateCpuPlay(rng, call) {
    const roll = rng();
    if (call === "run") {
      const yards2 = Math.floor(rng() * 12) - 1;
      if (yards2 >= 8 && roll > 0.92) return { kind: "touchdown", yards: yards2, description: "Breakaway run" };
      return { kind: "gain", yards: Math.max(-3, yards2), description: `Run for ${yards2} yards` };
    }
    if (roll < 0.12) return { kind: "sack", yards: -6, description: "Quarterback sacked" };
    if (roll < 0.38) return { kind: "incomplete", yards: 0, description: "Pass incomplete" };
    const yards = call === "deep_pass" ? 12 + Math.floor(rng() * 24) : call === "screen" ? 2 + Math.floor(rng() * 8) : 6 + Math.floor(rng() * 14);
    return { kind: "gain", yards, description: `Pass for ${yards} yards` };
  }
  function simulateRemainingCpuGames(career) {
    const rng = mulberry32(career.seed + career.week * 97);
    const next = { ...career, teams: career.teams.map((team) => ({ ...team })) };
    const ids = next.teams.map((team) => team.team.id).filter((id) => id !== career.userTeamId);
    for (let i = 0; i + 1 < ids.length; i += 2) {
      let home = 10 + Math.floor(rng() * 21);
      let away = 10 + Math.floor(rng() * 21);
      if (home === away) home += 3;
      const homeTeam = teamById(next.teams, ids[i]);
      const awayTeam = teamById(next.teams, ids[i + 1]);
      homeTeam.pointsFor += home;
      homeTeam.pointsAgainst += away;
      awayTeam.pointsFor += away;
      awayTeam.pointsAgainst += home;
      if (home > away) {
        homeTeam.wins += 1;
        awayTeam.losses += 1;
      } else {
        awayTeam.wins += 1;
        homeTeam.losses += 1;
      }
    }
    return next;
  }
  function seasonComplete(career) {
    return career.week >= SEASON_WEEKS;
  }
  function userHasPossession(game, userTeamId) {
    return game.homeTeamId === userTeamId ? game.possession === "home" : game.possession === "away";
  }
  function resolveUntilUserPlays(game, userTeamId, rng) {
    let next = game;
    let steps = 0;
    while (!userHasPossession(next, userTeamId) && next.waitingOn !== "final" && steps < 16) {
      next = applyPlayResult(next, simulateCpuPlay(rng, steps % 2 === 0 ? "run" : "short_pass"));
      steps += 1;
    }
    return next;
  }
  var PLAY_CALLS = [
    { id: "short_pass", label: "Short pass", hint: "X dumps. View then hold a receiver." },
    { id: "deep_pass", label: "Deep pass", hint: "Go routes. E bullet. X dumps." },
    { id: "screen", label: "Screen", hint: "X or LT dumps to the back." },
    { id: "run", label: "Inside run", hint: "Steer. X dives." }
  ];

  // src/game/controls.ts
  function xButtonAction(opts) {
    if (opts.carrierRole && opts.carrierRole !== "qb") return "dive";
    if (opts.call === "run") return "dive";
    if (opts.receiverMode) return "receiver";
    return "screen";
  }

  // src/game/play.ts
  var WIDTH = 53.3;
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }
  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }
  function playerOf(roster, role, index = 0) {
    const matches = roster.filter((entry) => entry.role === role);
    return matches[index] || roster[0];
  }
  function toField(person, side, x, y, route, coverId) {
    return {
      id: person.id,
      name: person.name,
      side,
      role: person.role,
      x,
      y,
      vx: 0,
      vy: 0,
      speed: 6 + person.speed / 20,
      hands: person.hands,
      throwPower: person.throwPower,
      power: person.power,
      route,
      coverId
    };
  }
  function createLivePlay(call, offense, defense, los, direction) {
    const qb = playerOf(offense.roster, "qb");
    const rb = playerOf(offense.roster, "rb");
    const wr0 = playerOf(offense.roster, "wr", 0);
    const wr1 = playerOf(offense.roster, "wr", 1);
    const wr2 = playerOf(offense.roster, "wr", 2);
    const te = playerOf(offense.roster, "te");
    const rush0 = playerOf(defense.roster, "rush", 0);
    const rush1 = playerOf(defense.roster, "rush", 1);
    const cb0 = playerOf(defense.roster, "cb", 0);
    const cb1 = playerOf(defense.roster, "cb", 1);
    const cb2 = playerOf(defense.roster, "cb", 2);
    const safety = playerOf(defense.roster, "s");
    const dir = direction;
    const line = los;
    const qbX = line - 4 * dir;
    const yMid = WIDTH / 2;
    const routeFor = (kind) => ({ kind, elapsed: 0 });
    const passRoutes = call === "deep_pass" ? ["go", "post", "go", "out"] : call === "screen" ? ["screen", "flat", "block", "block"] : ["slant", "out", "slant", "flat"];
    const wrX = toField(wr0, "offense", line - 1 * dir, 8, routeFor(passRoutes[0]));
    const wrY = toField(wr1, "offense", line - 1 * dir, WIDTH - 8, routeFor(passRoutes[1]));
    const wrB = toField(wr2, "offense", line - 2 * dir, yMid - 10, routeFor(passRoutes[2]));
    const teP = toField(te, "offense", line - 1 * dir, yMid + 8, routeFor(passRoutes[3]));
    const rbP = toField(rb, "offense", qbX - 2 * dir, yMid + 2, routeFor(call === "run" || call === "screen" ? "flat" : "block"));
    const qbP = toField(qb, "offense", qbX, yMid);
    const cbX = toField(cb0, "defense", line + 1 * dir, 8, void 0, wrX.id);
    const cbY = toField(cb1, "defense", line + 1 * dir, WIDTH - 8, void 0, wrY.id);
    const cbB = toField(cb2, "defense", line + 2 * dir, yMid - 10, void 0, wrB.id);
    const sP = toField(safety, "defense", line + 12 * dir, yMid, void 0, teP.id);
    const r0 = toField(rush0, "defense", line + 1 * dir, yMid - 3);
    const r1 = toField(rush1, "defense", line + 1 * dir, yMid + 3);
    const ball = {
      x: line,
      y: yMid,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      carrierId: call === "run" ? rb.id : qb.id,
      inAir: false,
      targetId: null,
      hang: 0
    };
    return {
      phase: "pre_snap",
      call,
      offenseDirection: dir,
      players: [qbP, rbP, wrX, wrY, wrB, teP, cbX, cbY, cbB, sP, r0, r1],
      ball,
      elapsed: 0,
      whistleAt: 0,
      result: null,
      scramble: false
    };
  }
  function receivers(play) {
    return play.players.filter((player) => player.side === "offense" && (player.role === "wr" || player.role === "te" || player.role === "rb"));
  }
  function routeTarget(player, play, dt) {
    const dir = play.offenseDirection;
    const route = player.route;
    if (!route) return { x: player.x, y: player.y };
    route.elapsed += dt;
    const t = route.elapsed;
    if (route.kind === "go") return { x: player.x + dir * player.speed * dt, y: player.y };
    if (route.kind === "slant") return { x: player.x + dir * player.speed * 0.9 * dt, y: player.y + (player.y < WIDTH / 2 ? 1 : -1) * player.speed * 0.45 * dt };
    if (route.kind === "out") {
      if (t < 0.7) return { x: player.x + dir * player.speed * dt, y: player.y };
      return { x: player.x, y: player.y + (player.y < WIDTH / 2 ? -1 : 1) * player.speed * dt };
    }
    if (route.kind === "post") {
      if (t < 0.8) return { x: player.x + dir * player.speed * dt, y: player.y };
      return { x: player.x + dir * player.speed * 0.7 * dt, y: WIDTH / 2 };
    }
    if (route.kind === "screen" || route.kind === "flat") {
      if (t < 0.35) return { x: player.x - dir * player.speed * 0.4 * dt, y: player.y };
      return { x: player.x + dir * player.speed * 0.5 * dt, y: player.y + (player.y < WIDTH / 2 ? -8 : 8) * dt };
    }
    return { x: player.x, y: player.y };
  }
  function moveToward(player, target, dt, scale = 1) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const length = Math.hypot(dx, dy) || 1;
    const speed = player.speed * scale;
    const step = Math.min(speed * dt, length);
    player.vx = dx / length * speed;
    player.vy = dy / length * speed;
    player.x += dx / length * step;
    player.y += dy / length * step;
    player.y = clamp(player.y, 1, WIDTH - 1);
    player.x = clamp(player.x, -8, FIELD_LENGTH + 8);
  }
  function find(play, id) {
    return play.players.find((player) => player.id === id);
  }
  function snapPlay(play) {
    if (play.phase !== "pre_snap") return;
    play.phase = "live";
    if (play.call === "run") {
      const rb = play.players.find((player) => player.role === "rb");
      if (rb) play.ball.carrierId = rb.id;
    }
  }
  function throwScreenPass(play) {
    const back = play.players.find((player) => player.role === "rb");
    if (!back) return false;
    const wasInAir = play.ball.inAir;
    throwPass(play, back, false);
    return play.ball.inAir && !wasInAir;
  }
  function throwPass(play, target, bullet) {
    if (play.phase !== "live" || play.ball.inAir || play.call === "run") return;
    const qb = play.players.find((player) => player.role === "qb");
    if (!qb || play.ball.carrierId !== qb.id) return;
    const flight = dist(qb.x, qb.y, target.x, target.y);
    const speed = (bullet ? 28 : 18) * (0.7 + qb.throwPower / 200);
    play.ball.inAir = true;
    play.ball.carrierId = null;
    play.ball.targetId = target.id;
    play.ball.hang = bullet ? Math.max(0.18, flight / speed) : Math.max(0.28, flight / speed);
    play.ball.vx = (target.x - qb.x) / play.ball.hang;
    play.ball.vy = (target.y - qb.y) / play.ball.hang;
    play.ball.vz = bullet ? 7 : 12;
    play.ball.z = 1.2;
  }
  function stepPlay(play, dt, move, dive, scramble) {
    if (play.phase === "pre_snap") return null;
    if (play.phase === "whistle") {
      play.whistleAt += dt;
      return play.whistleAt > 0.55 ? play.result : null;
    }
    play.elapsed += dt;
    play.scramble = scramble;
    const dir = play.offenseDirection;
    const qb = play.players.find((player) => player.role === "qb");
    const carrier = find(play, play.ball.carrierId);
    for (const player of play.players) {
      if (player.side === "offense") {
        if (player.role === "qb" && play.ball.carrierId === player.id) {
          const speed = (scramble ? 1 : 0.55) * player.speed;
          player.x += move.x * speed * dt * dir;
          player.y += move.y * speed * dt;
          player.x = clamp(player.x, -6, FIELD_LENGTH + 6);
          player.y = clamp(player.y, 1, WIDTH - 1);
        } else if (player.role === "rb" && play.ball.carrierId === player.id) {
          const speed = player.speed * (dive ? 1.25 : 1);
          player.x += (move.x * dir + dir * 0.35) * speed * dt;
          player.y += move.y * speed * dt;
          player.y = clamp(player.y, 1, WIDTH - 1);
        } else {
          moveToward(player, routeTarget(player, play, dt), dt, player.role === "wr" ? 1 : 0.9);
        }
      } else if (player.coverId) {
        const mark = find(play, player.coverId);
        if (mark) moveToward(player, { x: mark.x + dir * 1.2, y: mark.y }, dt, 0.92);
      } else {
        const rushDelay = play.call === "run" ? 0.45 : 0.7;
        if (play.elapsed < rushDelay) continue;
        const hunt = carrier || qb;
        moveToward(player, { x: hunt.x, y: hunt.y }, dt, 0.88);
      }
    }
    if (play.ball.inAir) {
      play.ball.x += play.ball.vx * dt;
      play.ball.y += play.ball.vy * dt;
      play.ball.z = Math.max(0, play.ball.z + play.ball.vz * dt - 18 * dt);
      play.ball.hang -= dt;
      if (play.ball.hang <= 0 || play.ball.z <= 0) {
        const target = find(play, play.ball.targetId);
        play.ball.inAir = false;
        play.ball.z = 0;
        if (!target) {
          return whistle(play, { kind: "incomplete", yards: 0, description: "Pass incomplete" });
        }
        const defender = nearest(play, target.x, target.y, "defense");
        const separation = defender ? dist(target.x, target.y, defender.x, defender.y) : 8;
        const bullet = play.ball.vz < 9;
        if (catchWindow(separation, bullet, target.hands)) {
          play.ball.carrierId = target.id;
          play.ball.x = target.x;
          play.ball.y = target.y;
        } else {
          return whistle(play, { kind: "incomplete", yards: 0, description: "Pass broken up" });
        }
      }
    } else if (carrier) {
      play.ball.x = carrier.x;
      play.ball.y = carrier.y;
      if (carrier.x * dir >= FIELD_LENGTH || dir === 1 && carrier.x >= FIELD_LENGTH || dir === -1 && carrier.x <= 0) {
        const yards = Math.round((carrier.x - (dir === 1 ? playStartLos(play) : playStartLos(play))) * dir);
        return whistle(play, {
          kind: "touchdown",
          yards: Math.max(1, yards),
          description: `${carrier.name} scores`,
          scorer: carrier.name
        });
      }
      const defender = nearest(play, carrier.x, carrier.y, "defense");
      const tackleRange = dive && carrier.role === "rb" ? 0.7 : 1.05;
      if (defender && dist(carrier.x, carrier.y, defender.x, defender.y) < tackleRange) {
        const yards = Math.round((carrier.x - playStartLos(play)) * dir);
        if (carrier.role === "qb" && play.elapsed < 1.4 && play.call !== "run") {
          return whistle(play, { kind: "sack", yards: Math.min(-1, yards), description: `${defender.name} sacks the quarterback` });
        }
        if (carrier.x <= 0 && dir === 1) {
          return whistle(play, { kind: "safety", yards, description: "Safety" });
        }
        return whistle(play, {
          kind: "gain",
          yards,
          description: `${carrier.name} for ${yards} yards`
        });
      }
    }
    if (play.elapsed > 8.5) {
      const carrierNow = find(play, play.ball.carrierId);
      const yards = carrierNow ? Math.round((carrierNow.x - playStartLos(play)) * dir) : 0;
      return whistle(play, { kind: play.ball.inAir ? "incomplete" : "gain", yards, description: "Play over" });
    }
    return null;
  }
  function playStartLos(play) {
    const qb = play.players.find((player) => player.role === "qb");
    return qb ? qb.x + 4 * play.offenseDirection : 25;
  }
  function nearest(play, x, y, side) {
    let best;
    let bestDist = Infinity;
    for (const player of play.players) {
      if (player.side !== side) continue;
      const d = dist(player.x, player.y, x, y);
      if (d < bestDist) {
        best = player;
        bestDist = d;
      }
    }
    return best;
  }
  function whistle(play, result) {
    play.phase = "whistle";
    play.whistleAt = 0;
    play.result = result;
    play.ball.inAir = false;
    return result;
  }
  function receiverForButton(play, label) {
    const list = receivers(play);
    if (label === "X") return list.find((player) => player.role === "wr" && player.y < 18);
    if (label === "Y") return list.find((player) => player.role === "wr" && player.y > WIDTH - 18);
    if (label === "B") return list.find((player) => player.role === "wr" && player.y >= 18 && player.y <= WIDTH - 18);
    return list.find((player) => player.role === "te") || list.find((player) => player.role === "rb");
  }

  // src/game/render.ts
  var VIEW_W = 1280;
  var VIEW_H = 720;
  function resizeCanvas(canvas2) {
    const ratio = window.devicePixelRatio || 1;
    canvas2.width = VIEW_W * ratio;
    canvas2.height = VIEW_H * ratio;
    canvas2.style.width = "100%";
    canvas2.style.height = "100%";
    const ctx = canvas2.getContext("2d");
    if (ctx) ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function yardsToX(play, yards, cameraX) {
    const shown = 46;
    return (yards - cameraX) / shown * VIEW_W;
  }
  function yToCanvas(y) {
    return 90 + y / 53.3 * 520;
  }
  function renderFrame(ctx, career, screen, live, selectedCall, selectedTeam, hint) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "#071018";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (screen === "title") drawTitle(ctx, career);
    else if (screen === "team") drawTeamSelect(ctx, career, selectedTeam);
    else if (screen === "hub") drawHub(ctx, career);
    else if (screen === "game" && career.game) drawGame(ctx, career, career.game, live, selectedCall, hint);
    else if (screen === "final" && career.game) drawFinal(ctx, career);
    else if (screen === "season") drawSeason(ctx, career);
  }
  function drawTitle(ctx, career) {
    paintBackdrop(ctx);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 72px Trebuchet MS, sans-serif";
    ctx.fillText("O-BLOCK", 80, 220);
    ctx.fillStyle = "#e8eef4";
    ctx.font = "32px Trebuchet MS, sans-serif";
    ctx.fillText("Arcade Football", 84, 270);
    ctx.font = "20px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#9db0c0";
    ctx.fillText("A new TypeScript game. Not a GameMaker port.", 84, 312);
    ctx.fillStyle = "#fff";
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A / Space  Play", 84, 420);
    ctx.fillText("D-pad / arrows  choose   \xB7   Keyboard or gamepad", 84, 460);
    ctx.fillStyle = "#9db0c0";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText("Classic Retro Bowl with the Xbox bridge: retrobowl.html", 84, 510);
  }
  function drawTeamSelect(ctx, career, selected) {
    paintBackdrop(ctx);
    ctx.fillStyle = "#fff";
    ctx.font = "700 36px Trebuchet MS, sans-serif";
    ctx.fillText("Choose your club", 80, 90);
    career.teams.forEach((team, index) => {
      const x = 80 + index % 4 * 290;
      const y = 140 + Math.floor(index / 4) * 210;
      ctx.fillStyle = team.team.primary;
      roundRect(ctx, x, y, 260, 180, 16);
      ctx.fill();
      if (index === selected) {
        ctx.strokeStyle = "#f4c542";
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.fillStyle = team.team.secondary;
      ctx.font = "700 28px Trebuchet MS, sans-serif";
      ctx.fillText(team.team.abbr, x + 22, y + 56);
      ctx.fillStyle = "#fff";
      ctx.font = "20px Trebuchet MS, sans-serif";
      ctx.fillText(team.team.city, x + 22, y + 96);
      ctx.fillText(team.team.name, x + 22, y + 126);
    });
    ctx.fillStyle = "#c5d0da";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText("A to lock in this team", 80, 680);
  }
  function drawHub(ctx, career) {
    paintBackdrop(ctx);
    const user = career.teams.find((team) => team.team.id === career.userTeamId);
    if (!user) return;
    ctx.fillStyle = user.team.secondary;
    ctx.font = "700 40px Trebuchet MS, sans-serif";
    ctx.fillText(`${user.team.city} ${user.team.name}`, 80, 90);
    ctx.fillStyle = "#fff";
    ctx.font = "24px Trebuchet MS, sans-serif";
    ctx.fillText(`Record ${user.wins}-${user.losses}   Week ${career.week + 1}`, 80, 136);
    ctx.fillStyle = "#9db0c0";
    ctx.font = "20px Trebuchet MS, sans-serif";
    ctx.fillText(career.lastResult, 80, 176);
    ctx.fillStyle = "rgba(15,22,28,0.82)";
    roundRect(ctx, 80, 220, 700, 380, 18);
    ctx.fill();
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.fillText("Standings", 110, 260);
    const ranked = [...career.teams].sort((a, b) => b.wins - a.wins || b.pointsFor - b.pointsAgainst - (a.pointsFor - a.pointsAgainst));
    ranked.forEach((team, index) => {
      ctx.fillStyle = team.team.id === career.userTeamId ? "#f4c542" : "#e8eef4";
      ctx.font = "18px Trebuchet MS, sans-serif";
      ctx.fillText(
        `${index + 1}. ${team.team.abbr}  ${team.wins}-${team.losses}   ${team.pointsFor}-${team.pointsAgainst}`,
        110,
        300 + index * 34
      );
    });
    ctx.fillStyle = "#fff";
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A  Play this week     B  New career", 80, 640);
    ctx.fillStyle = "#9db0c0";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText("Classic Retro Bowl: use the Classic Retro Bowl link", 80, 676);
  }
  function drawFinal(ctx, career) {
    const game = career.game;
    if (!game) return;
    paintBackdrop(ctx);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 48px Trebuchet MS, sans-serif";
    ctx.fillText("Final", 80, 180);
    ctx.fillStyle = "#fff";
    ctx.font = "36px Trebuchet MS, sans-serif";
    ctx.fillText(`${scoreboardName(career, game.homeTeamId)}  ${game.homeScore}`, 80, 280);
    ctx.fillText(`${scoreboardName(career, game.awayTeamId)}  ${game.awayScore}`, 80, 340);
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A  Return to hub", 80, 460);
  }
  function drawSeason(ctx, career) {
    paintBackdrop(ctx);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 48px Trebuchet MS, sans-serif";
    ctx.fillText("Season complete", 80, 180);
    const user = career.teams.find((team) => team.team.id === career.userTeamId);
    ctx.fillStyle = "#fff";
    ctx.font = "28px Trebuchet MS, sans-serif";
    if (user) ctx.fillText(`${user.team.name} finished ${user.wins}-${user.losses}`, 80, 260);
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A  Start a new career", 80, 360);
  }
  function drawGame(ctx, career, game, live, selectedCall, hint) {
    const camera = live ? live.ball.x - 18 : game.los - 18;
    drawField(ctx, live, camera, game, career);
    drawScorebar(ctx, career, game);
    if (!live || live.phase === "pre_snap") drawPlayCall(ctx, selectedCall);
    if (live && live.phase !== "pre_snap") drawPlayers(ctx, live, camera);
    if (hint) {
      ctx.fillStyle = "rgba(7,16,24,0.82)";
      roundRect(ctx, 40, 640, 1200, 52, 12);
      ctx.fill();
      ctx.fillStyle = "#e8eef4";
      ctx.font = "18px Trebuchet MS, sans-serif";
      ctx.fillText(hint, 58, 672);
    }
  }
  function drawField(ctx, live, camera, game, career) {
    const home = career.teams.find((team) => team.team.id === game.homeTeamId);
    const away = career.teams.find((team) => team.team.id === game.awayTeamId);
    ctx.fillStyle = "#147a3a";
    ctx.fillRect(0, 70, VIEW_W, 560);
    for (let yard = Math.floor(camera / 5) * 5; yard < camera + 50; yard += 5) {
      const x = (yard - camera) / 46 * VIEW_W;
      const major = yard % 10 === 0;
      ctx.fillStyle = yard % 10 === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.08)";
      ctx.fillRect(x, 70, major ? 3 : 1, 560);
      if (yard > 0 && yard < FIELD_LENGTH && yard % 10 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = "700 28px Trebuchet MS, sans-serif";
        const label = String(yard <= 50 ? yard : 100 - yard);
        ctx.fillText(label, x + 8, 130);
        ctx.fillText(label, x + 8, 600);
      }
    }
    const endHome = (0 - camera) / 46 * VIEW_W;
    const endAway = (FIELD_LENGTH - camera) / 46 * VIEW_W;
    ctx.fillStyle = (home == null ? void 0 : home.team.endzone) || "#0d2d54";
    ctx.fillRect(endHome - 200, 70, 200, 560);
    ctx.fillStyle = (away == null ? void 0 : away.team.endzone) || "#6d1515";
    ctx.fillRect(endAway, 70, 200, 560);
    const losX = (game.los - camera) / 46 * VIEW_W;
    ctx.fillStyle = "#f4c542";
    ctx.fillRect(losX, 70, 4, 560);
    ctx.fillStyle = "#7ec8ff";
    ctx.fillRect((game.firstDownLine - camera) / 46 * VIEW_W, 70, 3, 560);
    if (live) {
      ctx.fillStyle = "#6d3b1e";
      const bx = yardsToX(live, live.ball.x, camera);
      const by = yToCanvas(live.ball.y) - live.ball.z * 6;
      ctx.beginPath();
      ctx.ellipse(bx, by, 7, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawPlayers(ctx, live, camera) {
    for (const player of live.players) {
      const x = yardsToX(live, player.x, camera);
      const y = yToCanvas(player.y);
      ctx.fillStyle = player.side === "offense" ? "#e8eef4" : "#c45c4a";
      ctx.beginPath();
      ctx.arc(x, y, player.role === "qb" ? 14 : 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.font = "700 11px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(labelFor(player), x, y + 4);
      ctx.textAlign = "left";
      if (live.ball.carrierId === player.id) {
        ctx.strokeStyle = "#f4c542";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  function labelFor(player) {
    if (player.role === "qb") return "QB";
    if (player.role === "rb") return "RB";
    if (player.role === "te") return "TE";
    if (player.role === "wr") return player.y < 18 ? "X" : player.y > 35 ? "Y" : "B";
    if (player.role === "s") return "S";
    return player.side === "defense" ? "D" : "O";
  }
  function drawScorebar(ctx, career, game) {
    ctx.fillStyle = "rgba(7,16,24,0.92)";
    ctx.fillRect(0, 0, VIEW_W, 70);
    ctx.fillStyle = "#fff";
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.fillText(`${scoreboardName(career, game.homeTeamId)}  ${game.homeScore}`, 24, 32);
    ctx.fillText(`${scoreboardName(career, game.awayTeamId)}  ${game.awayScore}`, 24, 58);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 26px Trebuchet MS, sans-serif";
    ctx.fillText(`Q${game.quarter}  ${clockLabel(game.clock)}   ${describeDown(game)}   Ball ${game.los}`, 420, 46);
  }
  function drawPlayCall(ctx, selected) {
    PLAY_CALLS.forEach((call, index) => {
      const x = 36 + index * 248;
      ctx.fillStyle = index === selected ? "rgba(244,197,66,0.98)" : "rgba(7,16,24,0.94)";
      roundRect(ctx, x, 528, 232, 86, 12);
      ctx.fill();
      ctx.fillStyle = index === selected ? "#1b1404" : "#fff";
      ctx.font = "700 20px Trebuchet MS, sans-serif";
      ctx.fillText(call.label, x + 14, 564);
      ctx.font = "13px Trebuchet MS, sans-serif";
      ctx.fillText(call.hint, x + 14, 592);
    });
  }
  function scoreboardName(career, id) {
    var _a;
    return ((_a = career.teams.find((team) => team.team.id === id)) == null ? void 0 : _a.team.abbr) || id;
  }
  function paintBackdrop(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#102033");
    g.addColorStop(1, "#071018");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "#147a3a";
    ctx.fillRect(0, 500, VIEW_W, 220);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // src/game/save.ts
  var KEY = "oblockFootballCareer";
  function loadCareer() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.version !== 1 || !parsed.userTeamId || !Array.isArray(parsed.teams)) return null;
      return parsed;
    } catch (error) {
      console.error("Could not load career.", error);
      return null;
    }
  }
  function saveCareer(career) {
    try {
      localStorage.setItem(KEY, JSON.stringify(career));
    } catch (error) {
      console.error("Could not save career.", error);
    }
  }
  function clearCareer() {
    try {
      localStorage.removeItem(KEY);
    } catch (error) {
      console.error("Could not clear career.", error);
    }
  }

  // src/game/hud.ts
  function bindHud() {
    return {
      status: el("controller-status"),
      required: el("controller-required"),
      requiredMessage: el("controller-required-message"),
      audio: el("controller-audio"),
      fullscreen: el("controller-fullscreen"),
      hint: el("controller-hint"),
      sensitivity: el("controller-sensitivity-input"),
      sensitivityValue: el("controller-sensitivity-value"),
      offline: el("offline-status")
    };
  }
  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing #${id}`);
    return node;
  }
  function renderHud(hud, pad, audioHidden, receiverMode) {
    hud.required.classList.toggle("visible", !pad.connected);
    hud.requiredMessage.innerHTML = pad.connected ? "" : "<strong>Controller or keyboard</strong>Connect a gamepad, or press WASD / Space to play with the keyboard.";
    if (!pad.connected) {
      hud.status.textContent = "Controller disconnected";
      hud.status.classList.remove("connected");
      hud.status.title = "";
      return;
    }
    const name = /xbox|elite/i.test(pad.id) ? "Xbox Elite" : pad.source === "keyboard" ? "Keyboard" : "Controller";
    hud.status.textContent = `${name} connected \xB7 ${receiverMode ? "passes enabled" : "View: pass mode"}`;
    hud.status.title = pad.id;
    hud.status.classList.add("connected");
    hud.audio.hidden = audioHidden;
    hud.hint.textContent = receiverMode ? "Hold X/Y/B/RB (Z/X/C/V) to aim. Release to lob or press RT (E) for a bullet. X still dives when you are running." : "X / Z dives on a run or after a catch, and dumps a screen while the QB has the ball. View then X/Y/B/RB to aim receivers. Q / LT also dumps.";
  }
  function wireFullscreen(button) {
    const update = () => {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      button.textContent = active ? "Exit fullscreen" : "Enter fullscreen";
      button.setAttribute("aria-pressed", String(active));
    };
    const toggle = () => {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      const target = document.documentElement;
      const action = active ? document.exitFullscreen || document.webkitExitFullscreen : target.requestFullscreen || target.webkitRequestFullscreen;
      if (typeof action !== "function") return;
      Promise.resolve(action.call(active ? document : target)).then(update, () => {
        button.title = "Fullscreen could not be changed in this browser.";
      });
    };
    button.addEventListener("click", toggle);
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("webkitfullscreenchange", update);
    update();
  }
  function registerOffline(hud) {
    if (!("serviceWorker" in navigator)) return;
    hud.offline.hidden = false;
    hud.offline.textContent = "Preparing offline game\u2026";
    navigator.serviceWorker.register("./service-worker.js").then(() => navigator.serviceWorker.ready).then(() => {
      hud.offline.textContent = "Offline game ready";
      hud.offline.title = "The TypeScript game is available offline.";
    }).catch((error) => {
      console.error("Could not prepare the game for offline use.", error);
      hud.offline.textContent = "Offline setup failed";
    });
  }

  // src/game/app.ts
  var callAtSafe = (index) => {
    var _a;
    return ((_a = PLAY_CALLS[index]) == null ? void 0 : _a.id) || "short_pass";
  };
  function boot(canvas2) {
    const ctx = canvas2.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable");
    const input = new InputManager();
    const audio = new GameAudio();
    const hud = bindHud();
    wireFullscreen(hud.fullscreen);
    registerOffline(hud);
    hud.audio.addEventListener("click", () => {
      void audio.resume();
    });
    hud.sensitivity.addEventListener("input", () => {
      input.sensitivity = Number(hud.sensitivity.value);
      hud.sensitivityValue.textContent = input.sensitivity.toFixed(1);
      hud.sensitivityValue.value = input.sensitivity.toFixed(1);
    });
    window.addEventListener("pointerdown", (event) => {
      if (event.isTrusted) void audio.resume();
    }, true);
    let career = loadCareer() || createCareer("harbor");
    let screen = loadCareer() ? "title" : "title";
    let selectedTeam = Math.max(0, career.teams.findIndex((team) => team.team.id === career.userTeamId));
    let selectedCall = 0;
    let live = null;
    let receiverMode = false;
    let activeReceiver = null;
    let last = performance.now();
    let prev = [];
    resizeCanvas(canvas2);
    window.addEventListener("resize", () => resizeCanvas(canvas2));
    const just = (snap, index) => snap.pressed[index] && !prev[index];
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1e3);
      last = now;
      const playable = input.snapshot();
      if (playable.pressed[BUTTON.A]) void audio.resume();
      handleInput(playable, dt);
      renderFrame(ctx, career, screen, live, selectedCall, selectedTeam, hintFor());
      renderHud(hud, playable, !audio.suspended, receiverMode);
      prev = playable.pressed.slice();
      requestAnimationFrame(loop);
    };
    function hintFor() {
      var _a;
      if (screen === "game" && (live == null ? void 0 : live.phase) === "live") {
        return live.call === "run" ? "WASD / stick to run. X / Z dives. Get to the gold line." : "X / Z dumps a screen. View then hold a receiver. E / RT for a bullet.";
      }
      if (screen === "game") return ((_a = PLAY_CALLS[selectedCall]) == null ? void 0 : _a.hint) || "";
      return "";
    }
    function handleInput(snap, dt) {
      var _a;
      if (just(snap, BUTTON.VIEW)) receiverMode = !receiverMode;
      if (screen === "title" && just(snap, BUTTON.A)) {
        screen = loadCareer() ? "hub" : "team";
        audio.play("select");
        return;
      }
      if (screen === "team") {
        if (just(snap, BUTTON.RIGHT)) selectedTeam = (selectedTeam + 1) % career.teams.length;
        if (just(snap, BUTTON.LEFT)) selectedTeam = (selectedTeam + career.teams.length - 1) % career.teams.length;
        if (just(snap, BUTTON.DOWN)) selectedTeam = (selectedTeam + 4) % career.teams.length;
        if (just(snap, BUTTON.UP)) selectedTeam = (selectedTeam + career.teams.length - 4) % career.teams.length;
        if (just(snap, BUTTON.A)) {
          const team = career.teams[selectedTeam];
          if (team) {
            career = createCareer(team.team.id);
            saveCareer(career);
            screen = "hub";
            audio.play("select");
          }
        }
        return;
      }
      if (screen === "hub") {
        if (just(snap, BUTTON.B)) {
          clearCareer();
          career = createCareer(career.userTeamId);
          screen = "team";
          return;
        }
        if (just(snap, BUTTON.A)) {
          if (seasonComplete(career)) {
            screen = "season";
            return;
          }
          career = startUserGame(career);
          live = null;
          selectedCall = 0;
          screen = "game";
          audio.play("select");
          saveCareer(career);
        }
        return;
      }
      if (screen === "final" && just(snap, BUTTON.A)) {
        career = simulateRemainingCpuGames(finishGame(career));
        saveCareer(career);
        screen = seasonComplete(career) ? "season" : "hub";
        return;
      }
      if (screen === "season" && just(snap, BUTTON.A)) {
        clearCareer();
        screen = "team";
        career = createCareer(career.userTeamId);
        return;
      }
      if (screen === "game" && career.game) {
        if (career.game.waitingOn === "final") {
          screen = "final";
          audio.play("score");
          return;
        }
        if (!live || live.phase === "pre_snap") {
          if (just(snap, BUTTON.LEFT)) selectedCall = (selectedCall + 3) % 4;
          if (just(snap, BUTTON.RIGHT)) selectedCall = (selectedCall + 1) % 4;
          if (just(snap, BUTTON.A)) {
            const offense = career.game.possession === "home" ? teamById(career.teams, career.game.homeTeamId) : teamById(career.teams, career.game.awayTeamId);
            const defense = career.game.possession === "home" ? teamById(career.teams, career.game.awayTeamId) : teamById(career.teams, career.game.homeTeamId);
            const dir = 1;
            live = createLivePlay(callAtSafe(selectedCall), offense, defense, career.game.los, dir);
            snapPlay(live);
            audio.play("snap");
          }
          return;
        }
        const play = live;
        const stick = applyDeadzone(snap.axes[0] || 0, snap.axes[1] || 0, 0.15);
        const move = {
          x: stick.x * snap.sensitivity,
          y: stick.y * snap.sensitivity
        };
        const carrier = play.players.find((player) => player.id === play.ball.carrierId);
        const xAction = xButtonAction({
          call: play.call,
          receiverMode,
          carrierRole: carrier ? carrier.role : null
        });
        if (play.call !== "run" && play.phase === "live") {
          const held = [];
          if (xAction === "receiver" && snap.pressed[BUTTON.X]) held.push("X");
          if (snap.pressed[BUTTON.Y]) held.push("Y");
          if (snap.pressed[BUTTON.B]) held.push("B");
          if (snap.pressed[BUTTON.RB]) held.push("RB");
          if (held.length && !activeReceiver) activeReceiver = held[0];
          if (activeReceiver && !held.includes(activeReceiver)) {
            const target = receiverForButton(play, activeReceiver);
            if (target) {
              throwPass(play, target, snap.pressed[BUTTON.RT] || false);
              audio.play("throw");
            }
            activeReceiver = null;
          } else if (activeReceiver && snap.pressed[BUTTON.RT] && play.ball.carrierId) {
            const target = receiverForButton(play, activeReceiver);
            if (target) {
              throwPass(play, target, true);
              audio.play("throw");
            }
          } else if (just(snap, BUTTON.X) && xAction === "screen" || snap.pressed[BUTTON.LT]) {
            if (throwScreenPass(play)) audio.play("throw");
          }
        }
        const result = stepPlay(play, dt, move, xAction === "dive" && snap.pressed[BUTTON.X], snap.pressed[BUTTON.R3]);
        if (result && play.whistleAt > 0.55) {
          audio.play(result.kind === "touchdown" ? "score" : result.kind === "incomplete" ? "whistle" : "tackle");
          const afterPlay = applyPlayResult(career.game, result);
          const rng = mulberry32(career.seed + afterPlay.clock * 13 + afterPlay.down * 7);
          career = {
            ...career,
            game: resolveUntilUserPlays(afterPlay, career.userTeamId, rng),
            lastResult: result.description
          };
          live = null;
          activeReceiver = null;
          saveCareer(career);
          if (((_a = career.game) == null ? void 0 : _a.waitingOn) === "final") screen = "final";
        }
      }
    }
    requestAnimationFrame(loop);
  }

  // src/game/index.ts
  var canvas = document.getElementById("canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Game canvas is missing");
  }
  boot(canvas);
})();
//# sourceMappingURL=game.js.map
