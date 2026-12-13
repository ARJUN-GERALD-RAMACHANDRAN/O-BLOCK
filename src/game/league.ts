import { mulberry32, pick } from "./rng";
import type { RatedPlayer, TeamInfo, TeamRecord } from "./types";

export const TEAMS: TeamInfo[] = [
    { id: "harbor", name: "Breakers", city: "Iron Harbor", abbr: "IH", primary: "#0b3d5c", secondary: "#f4c542", endzone: "#0e4d6e" },
    { id: "mesa", name: "Hawks", city: "Red Mesa", abbr: "RM", primary: "#8b1e1e", secondary: "#f3e6c4", endzone: "#6d1515" },
    { id: "lake", name: "Wolves", city: "Lake City", abbr: "LC", primary: "#1c3d2e", secondary: "#d7e4dc", endzone: "#163226" },
    { id: "pine", name: "Timber", city: "Pine Ridge", abbr: "PR", primary: "#2f4a22", secondary: "#c9a227", endzone: "#243a1a" },
    { id: "steel", name: "Forge", city: "Steel Valley", abbr: "SV", primary: "#3a3f45", secondary: "#ff6b2d", endzone: "#2b3036" },
    { id: "cape", name: "Gales", city: "Cape Storm", abbr: "CS", primary: "#123a6b", secondary: "#9fd3ff", endzone: "#0d2d54" },
    { id: "plains", name: "Outlaws", city: "High Plains", abbr: "HP", primary: "#5c3b16", secondary: "#efd3a2", endzone: "#4a2f12" },
    { id: "bay", name: "Lanterns", city: "Bay Lights", abbr: "BL", primary: "#1a2744", secondary: "#f0b429", endzone: "#121c33" }
];

const FIRST = [
    "Avery", "Brooks", "Cam", "Drew", "Ellis", "Finn", "Gray", "Hale", "Ike", "Jules",
    "Kai", "Lane", "Moss", "Nico", "Oak", "Penn", "Quinn", "Reed", "Shea", "Tate",
    "Uma", "Vale", "Wes", "York", "Zane", "Ari", "Blair", "Cody", "Dev", "Ezra"
];

const LAST = [
    "Alden", "Beck", "Crow", "Dunne", "East", "Frost", "Glen", "Hart", "Ives", "Jett",
    "Kerr", "Lang", "Merritt", "Nash", "Ott", "Pike", "Quill", "Rook", "Shaw", "True",
    "Underwood", "Voss", "Wade", "Young", "Zell", "Ash", "Boone", "Cole", "Dale", "Fox"
];

function rating(rng: () => number, min: number, max: number): number {
    return Math.round(min + rng() * (max - min));
}

function makePlayer(rng: () => number, role: RatedPlayer["role"], index: number): RatedPlayer {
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

export function createLeague(seed: number): TeamRecord[] {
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

export function teamById(teams: TeamRecord[], id: string): TeamRecord {
    const found = teams.find((entry) => entry.team.id === id);
    if (!found) throw new Error(`Unknown team ${id}`);
    return found;
}

export function opponentForWeek(teams: TeamRecord[], userTeamId: string, week: number): TeamRecord {
    const others = teams.filter((entry) => entry.team.id !== userTeamId);
    return others[week % others.length] as TeamRecord;
}

export function standings(teams: TeamRecord[]): TeamRecord[] {
    return [...teams].sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        const diffA = a.pointsFor - a.pointsAgainst;
        const diffB = b.pointsFor - b.pointsAgainst;
        if (diffB !== diffA) return diffB - diffA;
        return b.pointsFor - a.pointsFor;
    });
}

export const SEASON_WEEKS = 7;
