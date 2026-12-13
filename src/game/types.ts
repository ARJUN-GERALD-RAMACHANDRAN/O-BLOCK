export type PlayCall = "short_pass" | "deep_pass" | "screen" | "run";

export type PlayerRole = "qb" | "rb" | "wr" | "te" | "rush" | "cb" | "s";

export interface TeamInfo {
    id: string;
    name: string;
    city: string;
    abbr: string;
    primary: string;
    secondary: string;
    endzone: string;
}

export interface RatedPlayer {
    id: string;
    name: string;
    role: PlayerRole;
    speed: number;
    hands: number;
    throwPower: number;
    power: number;
}

export interface TeamRecord {
    team: TeamInfo;
    roster: RatedPlayer[];
    wins: number;
    losses: number;
    pointsFor: number;
    pointsAgainst: number;
}

export interface DownState {
    quarter: number;
    clock: number;
    down: number;
    distance: number;
    los: number;
    firstDownLine: number;
    possession: "home" | "away";
    homeScore: number;
    awayScore: number;
    homeTeamId: string;
    awayTeamId: string;
    waitingOn: "kickoff" | "play" | "halftime" | "final";
}

export interface PlayResult {
    kind: "gain" | "incomplete" | "sack" | "touchdown" | "turnover_on_downs" | "safety";
    yards: number;
    description: string;
    scorer?: string;
}

export interface FieldPlayer {
    id: string;
    name: string;
    side: "offense" | "defense";
    role: PlayerRole;
    x: number;
    y: number;
    vx: number;
    vy: number;
    speed: number;
    hands: number;
    throwPower: number;
    power: number;
    route?: Route;
    coverId?: string;
}

export interface Route {
    kind: "slant" | "go" | "out" | "screen" | "post" | "flat" | "block";
    elapsed: number;
}

export interface BallState {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    carrierId: string | null;
    inAir: boolean;
    targetId: string | null;
    hang: number;
}

export type LivePhase = "pre_snap" | "live" | "whistle";

export interface LivePlay {
    phase: LivePhase;
    call: PlayCall;
    offenseDirection: 1 | -1;
    players: FieldPlayer[];
    ball: BallState;
    elapsed: number;
    whistleAt: number;
    result: PlayResult | null;
    scramble: boolean;
}

export interface Career {
    version: 1;
    seed: number;
    week: number;
    userTeamId: string;
    teams: TeamRecord[];
    game: DownState | null;
    lastResult: string;
}

export interface Point {
    x: number;
    y: number;
}
