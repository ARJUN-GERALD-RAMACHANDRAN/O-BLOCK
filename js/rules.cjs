"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/game/rules.ts
var rules_exports = {};
__export(rules_exports, {
  FIELD_LENGTH: () => FIELD_LENGTH,
  PLAY_CALLS: () => PLAY_CALLS,
  QUARTERS: () => QUARTERS,
  QUARTER_LENGTH: () => QUARTER_LENGTH,
  SEASON_WEEKS: () => SEASON_WEEKS,
  TEAMS: () => TEAMS,
  applyPlayResult: () => applyPlayResult,
  catchWindow: () => catchWindow,
  clockLabel: () => clockLabel,
  createCareer: () => createCareer,
  createLeague: () => createLeague,
  describeDown: () => describeDown,
  finishGame: () => finishGame,
  isTouchdown: () => isTouchdown,
  kickoff: () => kickoff,
  mulberry32: () => mulberry32,
  opponentForWeek: () => opponentForWeek,
  resolveUntilUserPlays: () => resolveUntilUserPlays,
  seasonComplete: () => seasonComplete,
  simulateCpuPlay: () => simulateCpuPlay,
  simulateRemainingCpuGames: () => simulateRemainingCpuGames,
  standings: () => standings,
  startUserGame: () => startUserGame,
  teamById: () => teamById,
  userHasPossession: () => userHasPossession,
  yardsToGain: () => yardsToGain
});
module.exports = __toCommonJS(rules_exports);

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
function standings(teams) {
  return [...teams].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    const diffA = a.pointsFor - a.pointsAgainst;
    const diffB = b.pointsFor - b.pointsAgainst;
    if (diffB !== diffA) return diffB - diffA;
    return b.pointsFor - a.pointsFor;
  });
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
  { id: "short_pass", label: "Short pass", hint: "Slants and outs. Hold X/Y/B/RB, release to lob." },
  { id: "deep_pass", label: "Deep pass", hint: "Go routes. Aim and press RT for a bullet." },
  { id: "screen", label: "Screen", hint: "LT dumps to the back. Wait for the block." },
  { id: "run", label: "Inside run", hint: "Handoff. Steer with the stick, X to dive." }
];
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  FIELD_LENGTH,
  PLAY_CALLS,
  QUARTERS,
  QUARTER_LENGTH,
  SEASON_WEEKS,
  TEAMS,
  applyPlayResult,
  catchWindow,
  clockLabel,
  createCareer,
  createLeague,
  describeDown,
  finishGame,
  isTouchdown,
  kickoff,
  mulberry32,
  opponentForWeek,
  resolveUntilUserPlays,
  seasonComplete,
  simulateCpuPlay,
  simulateRemainingCpuGames,
  standings,
  startUserGame,
  teamById,
  userHasPossession,
  yardsToGain
});
