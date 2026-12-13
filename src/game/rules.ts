import { createLeague, opponentForWeek, SEASON_WEEKS, teamById } from "./league";
import { mulberry32 } from "./rng";
import type { Career, DownState, PlayCall, PlayResult } from "./types";

export const FIELD_LENGTH = 100;
export const QUARTER_LENGTH = 120;
export const QUARTERS = 4;
export { SEASON_WEEKS, createLeague, opponentForWeek, standings, teamById, TEAMS } from "./league";
export { mulberry32 } from "./rng";

export function createCareer(userTeamId: string, seed = Date.now()): Career {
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

export function kickoff(homeTeamId: string, awayTeamId: string): DownState {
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

export function startUserGame(career: Career): Career {
    const user = teamById(career.teams, career.userTeamId);
    const opponent = opponentForWeek(career.teams, career.userTeamId, career.week);
    return {
        ...career,
        game: kickoff(user.team.id, opponent.team.id),
        lastResult: `${user.team.city} ${user.team.name} vs ${opponent.team.city} ${opponent.team.name}`
    };
}

export function yardsToGain(game: DownState, gained: number): number {
    return Math.max(0, Math.min(FIELD_LENGTH - game.los, gained));
}

export function isTouchdown(los: number, yards: number): boolean {
    return los + yards >= FIELD_LENGTH;
}

export function catchWindow(separation: number, bullet: boolean, hands: number): boolean {
    const need = bullet ? 1.6 : 2.4;
    const skill = (hands - 60) / 40;
    return separation >= need - skill * 0.9;
}

export function applyPlayResult(game: DownState, result: PlayResult): DownState {
    const next: DownState = { ...game };
    const clockBurn = result.kind === "incomplete" ? 4 : Math.max(5, Math.min(18, 6 + Math.abs(result.yards)));
    next.clock = Math.max(0, next.clock - clockBurn);

    const scoreForPossession = (points: number) => {
        if (next.possession === "home") next.homeScore += points;
        else next.awayScore += points;
    };

    const switchPossession = (spot: number) => {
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

export function describeDown(game: DownState): string {
    if (game.waitingOn === "final") return "Final";
    const downNames = ["1st", "2nd", "3rd", "4th"];
    const down = downNames[game.down - 1] || `${game.down}th`;
    const toGo = game.distance >= FIELD_LENGTH - game.los ? "Goal" : String(game.distance);
    return `${down} & ${toGo}`;
}

export function clockLabel(seconds: number): string {
    const whole = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
}

export function finishGame(career: Career): Career {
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
    const userWon = (game.homeTeamId === career.userTeamId && game.homeScore >= game.awayScore)
        || (game.awayTeamId === career.userTeamId && game.awayScore > game.homeScore);
    return {
        ...career,
        week: career.week + 1,
        game: null,
        lastResult: userWon
            ? `Win ${game.homeScore}-${game.awayScore}`
            : `Loss ${game.homeScore}-${game.awayScore}`
    };
}

export function simulateCpuPlay(rng: () => number, call: PlayCall): PlayResult {
    const roll = rng();
    if (call === "run") {
        const yards = Math.floor(rng() * 12) - 1;
        if (yards >= 8 && roll > 0.92) return { kind: "touchdown", yards, description: "Breakaway run" };
        return { kind: "gain", yards: Math.max(-3, yards), description: `Run for ${yards} yards` };
    }
    if (roll < 0.12) return { kind: "sack", yards: -6, description: "Quarterback sacked" };
    if (roll < 0.38) return { kind: "incomplete", yards: 0, description: "Pass incomplete" };
    const yards = call === "deep_pass" ? 12 + Math.floor(rng() * 24) : call === "screen" ? 2 + Math.floor(rng() * 8) : 6 + Math.floor(rng() * 14);
    return { kind: "gain", yards, description: `Pass for ${yards} yards` };
}

export function simulateRemainingCpuGames(career: Career): Career {
    const rng = mulberry32(career.seed + career.week * 97);
    const next = { ...career, teams: career.teams.map((team) => ({ ...team })) };
    const ids = next.teams.map((team) => team.team.id).filter((id) => id !== career.userTeamId);
    for (let i = 0; i + 1 < ids.length; i += 2) {
        let home = 10 + Math.floor(rng() * 21);
        let away = 10 + Math.floor(rng() * 21);
        if (home === away) home += 3;
        const homeTeam = teamById(next.teams, ids[i] as string);
        const awayTeam = teamById(next.teams, ids[i + 1] as string);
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

export function seasonComplete(career: Career): boolean {
    return career.week >= SEASON_WEEKS;
}

export function userHasPossession(game: DownState, userTeamId: string): boolean {
    return game.homeTeamId === userTeamId
        ? game.possession === "home"
        : game.possession === "away";
}

export function resolveUntilUserPlays(game: DownState, userTeamId: string, rng: () => number): DownState {
    let next = game;
    let steps = 0;
    while (!userHasPossession(next, userTeamId) && next.waitingOn !== "final" && steps < 16) {
        next = applyPlayResult(next, simulateCpuPlay(rng, steps % 2 === 0 ? "run" : "short_pass"));
        steps += 1;
    }
    return next;
}

export const PLAY_CALLS: { id: PlayCall; label: string; hint: string }[] = [
    { id: "short_pass", label: "Short pass", hint: "Hold a receiver, release to lob." },
    { id: "deep_pass", label: "Deep pass", hint: "Go routes. E / RT for a bullet." },
    { id: "screen", label: "Screen", hint: "Q / LT dumps to the back." },
    { id: "run", label: "Inside run", hint: "Steer with the stick. Z dives." }
];
