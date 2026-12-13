import { catchWindow, FIELD_LENGTH } from "./rules";
import type {
    BallState,
    FieldPlayer,
    LivePlay,
    PlayCall,
    PlayResult,
    RatedPlayer,
    Route,
    TeamRecord
} from "./types";

const WIDTH = 53.3;

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
    return Math.hypot(ax - bx, ay - by);
}

function playerOf(roster: RatedPlayer[], role: RatedPlayer["role"], index = 0): RatedPlayer {
    const matches = roster.filter((entry) => entry.role === role);
    return matches[index] || roster[0] as RatedPlayer;
}

function toField(
    person: RatedPlayer,
    side: FieldPlayer["side"],
    x: number,
    y: number,
    route?: Route,
    coverId?: string
): FieldPlayer {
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

export function createLivePlay(
    call: PlayCall,
    offense: TeamRecord,
    defense: TeamRecord,
    los: number,
    direction: 1 | -1
): LivePlay {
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

    const routeFor = (kind: Route["kind"]): Route => ({ kind, elapsed: 0 });
    const passRoutes: Route["kind"][] = call === "deep_pass"
        ? ["go", "post", "go", "out"]
        : call === "screen"
            ? ["screen", "flat", "block", "block"]
            : ["slant", "out", "slant", "flat"];

    const wrX = toField(wr0, "offense", line - 1 * dir, 8, routeFor(passRoutes[0] as Route["kind"]));
    const wrY = toField(wr1, "offense", line - 1 * dir, WIDTH - 8, routeFor(passRoutes[1] as Route["kind"]));
    const wrB = toField(wr2, "offense", line - 2 * dir, yMid - 10, routeFor(passRoutes[2] as Route["kind"]));
    const teP = toField(te, "offense", line - 1 * dir, yMid + 8, routeFor(passRoutes[3] as Route["kind"]));
    const rbP = toField(rb, "offense", qbX - 2 * dir, yMid + 2, routeFor(call === "run" || call === "screen" ? "flat" : "block"));
    const qbP = toField(qb, "offense", qbX, yMid);

    const cbX = toField(cb0, "defense", line + 1 * dir, 8, undefined, wrX.id);
    const cbY = toField(cb1, "defense", line + 1 * dir, WIDTH - 8, undefined, wrY.id);
    const cbB = toField(cb2, "defense", line + 2 * dir, yMid - 10, undefined, wrB.id);
    const sP = toField(safety, "defense", line + 12 * dir, yMid, undefined, teP.id);
    const r0 = toField(rush0, "defense", line + 1 * dir, yMid - 3);
    const r1 = toField(rush1, "defense", line + 1 * dir, yMid + 3);

    const ball: BallState = {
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

export function receivers(play: LivePlay): FieldPlayer[] {
    return play.players.filter((player) => player.side === "offense" && (player.role === "wr" || player.role === "te" || player.role === "rb"));
}

function routeTarget(player: FieldPlayer, play: LivePlay, dt: number): PointLike {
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

interface PointLike { x: number; y: number }

function moveToward(player: FieldPlayer, target: PointLike, dt: number, scale = 1): void {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const length = Math.hypot(dx, dy) || 1;
    const speed = player.speed * scale;
    const step = Math.min(speed * dt, length);
    player.vx = (dx / length) * speed;
    player.vy = (dy / length) * speed;
    player.x += (dx / length) * step;
    player.y += (dy / length) * step;
    player.y = clamp(player.y, 1, WIDTH - 1);
    player.x = clamp(player.x, -8, FIELD_LENGTH + 8);
}

function find(play: LivePlay, id: string | null): FieldPlayer | undefined {
    return play.players.find((player) => player.id === id);
}

export function snapPlay(play: LivePlay): void {
    if (play.phase !== "pre_snap") return;
    play.phase = "live";
    if (play.call === "run") {
        const rb = play.players.find((player) => player.role === "rb");
        if (rb) play.ball.carrierId = rb.id;
    }
}

export function throwScreenPass(play: LivePlay): boolean {
    const back = play.players.find((player) => player.role === "rb");
    if (!back) return false;
    const wasInAir = play.ball.inAir;
    throwPass(play, back, false);
    return play.ball.inAir && !wasInAir;
}

export function throwPass(
    play: LivePlay,
    target: FieldPlayer,
    bullet: boolean
): void {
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

export function stepPlay(
    play: LivePlay,
    dt: number,
    move: { x: number; y: number },
    dive: boolean,
    scramble: boolean
): PlayResult | null {
    if (play.phase === "pre_snap") return null;
    if (play.phase === "whistle") {
        play.whistleAt += dt;
        return play.whistleAt > 0.55 ? play.result : null;
    }

    play.elapsed += dt;
    play.scramble = scramble;
    const dir = play.offenseDirection;
    const qb = play.players.find((player) => player.role === "qb") as FieldPlayer;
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
        if (carrier.x * dir >= FIELD_LENGTH || (dir === 1 && carrier.x >= FIELD_LENGTH) || (dir === -1 && carrier.x <= 0)) {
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
                return whistle(play, { kind: "safety", yards: yards, description: "Safety" });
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

function playStartLos(play: LivePlay): number {
    const qb = play.players.find((player) => player.role === "qb");
    return qb ? qb.x + 4 * play.offenseDirection : 25;
}

function nearest(play: LivePlay, x: number, y: number, side: FieldPlayer["side"]): FieldPlayer | undefined {
    let best: FieldPlayer | undefined;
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

function whistle(play: LivePlay, result: PlayResult): PlayResult {
    play.phase = "whistle";
    play.whistleAt = 0;
    play.result = result;
    play.ball.inAir = false;
    return result;
}

export const RECEIVER_BUTTONS: { id: string; buttons: number[]; roleHint: string }[] = [
    { id: "X", buttons: [2, 16], roleHint: "wr-top" },
    { id: "Y", buttons: [3, 17], roleHint: "wr-bottom" },
    { id: "B", buttons: [1, 18], roleHint: "wr-slot" },
    { id: "RB", buttons: [5], roleHint: "te-or-rb" }
];

export function receiverForButton(play: LivePlay, label: "X" | "Y" | "B" | "RB"): FieldPlayer | undefined {
    const list = receivers(play);
    if (label === "X") return list.find((player) => player.role === "wr" && player.y < 18);
    if (label === "Y") return list.find((player) => player.role === "wr" && player.y > WIDTH - 18);
    if (label === "B") return list.find((player) => player.role === "wr" && player.y >= 18 && player.y <= WIDTH - 18);
    return list.find((player) => player.role === "te") || list.find((player) => player.role === "rb");
}
